"""Static, paged news archive shared by the backfill and scheduled fetch."""

import hashlib
import gzip
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs" / "data"
ARCHIVE = DATA / "archive"
PAGE_SIZE = 50
CATEGORIES = ("business", "entertainment", "general", "health", "science", "sports", "technology")
FEEDS = ("global",) + tuple(f"{country}-{category}" for country in ("in", "us") for category in CATEGORIES)
TRACKING = {"fbclid", "gclid", "mc_cid", "mc_eid", "igshid"}


def feed_for_filename(filename):
    if filename == "everything-en-news.json":
        return "global"
    match = re.fullmatch(r"(in|us)-en-(business|entertainment|general|health|science|sports|technology)\.json", filename)
    return f"{match[1]}-{match[2]}" if match else None


def published_date(article):
    try:
        value = article["publishedAt"]
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc)
    except (KeyError, AttributeError, TypeError, ValueError):
        return None


def identity(article):
    title = article.get("title")
    if not isinstance(title, str) or not title.strip() or title.strip().lower() == "[removed]":
        return None
    url = article.get("url")
    if isinstance(url, str) and url.strip():
        parts = urlsplit(url.strip())
        query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
                 if not k.lower().startswith("utm_") and k.lower() not in TRACKING]
        normalized = urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path.rstrip("/"), urlencode(sorted(query)), ""))
        return "url:" + normalized
    source = article.get("source") or {}
    source_name = source.get("name", "") if isinstance(source, dict) else ""
    return "title:" + " ".join(title.casefold().split()) + "|" + " ".join(str(source_name).casefold().split())


def valid_entry(article):
    if not isinstance(article, dict):
        return None
    key = identity(article)
    date = published_date(article)
    if not key or not date:
        return None
    normalized = dict(article)
    if not isinstance(normalized.get("source"), dict):
        normalized["source"] = {"name": "Unknown"}
    return key, date, normalized


def digest(key):
    return hashlib.sha256(key.encode("utf-8")).hexdigest()


def compact_write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    content = (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    if path.suffix == ".gz":
        content = gzip.compress(content, compresslevel=6, mtime=0)
        content = content[:9] + b"\xff" + content[10:]
    if path.exists() and path.read_bytes() == content:
        return
    with tempfile.NamedTemporaryFile("wb", dir=path.parent, delete=False) as output:
        output.write(content)
        temporary = output.name
    os.replace(temporary, path)


def load_json(path, default):
    if not path.exists():
        return default
    content = path.read_bytes()
    if path.suffix == ".gz":
        content = gzip.decompress(content)
    return json.loads(content)


def page_path(feed, month, page):
    return ARCHIVE / feed / month / f"{page}.json.gz"


def read_month(feed, month, pages):
    articles = []
    for page in range(1, pages + 1):
        path = page_path(feed, month, page)
        if not path.exists():
            raise FileNotFoundError(f"Archive index points to missing page: {path}")
        articles.extend(load_json(path, {})["articles"])
    return articles


def write_month(feed, month, articles, previous_pages=0):
    articles.sort(key=published_date, reverse=True)
    pages = (len(articles) + PAGE_SIZE - 1) // PAGE_SIZE
    for page in range(1, pages + 1):
        chunk = articles[(page - 1) * PAGE_SIZE:page * PAGE_SIZE]
        compact_write(page_path(feed, month, page), {"status": "ok", "totalResults": len(articles), "articles": chunk})
    for page in range(pages + 1, previous_pages + 1):
        page_path(feed, month, page).unlink(missing_ok=True)
    return {"count": len(articles), "pages": pages}


def update_archive(feed, candidates):
    """Append new identities to a feed, leaving existing archive stories intact."""
    if feed not in FEEDS:
        raise ValueError(feed)
    index_path = ARCHIVE / "index.json"
    index = load_json(index_path, {"pageSize": PAGE_SIZE, "feeds": {}})
    months = index["feeds"].setdefault(feed, {"months": {}})["months"]
    ids_path = ARCHIVE / "ids" / f"{feed}.json.gz"
    ids = load_json(ids_path, {})
    additions = {}
    for article in candidates:
        entry = valid_entry(article)
        if entry is None:
            continue
        key, date, normalized = entry
        hashed = digest(key)
        if hashed in ids:
            continue
        month = date.strftime("%Y-%m")
        ids[hashed] = month
        additions.setdefault(month, []).append(normalized)
    if not additions:
        return 0
    for month, new_articles in additions.items():
        previous = months.get(month, {}).get("pages", 0)
        by_identity = {}
        for article in read_month(feed, month, previous) + new_articles:
            key = identity(article)
            if key and (key not in by_identity or published_date(article) > published_date(by_identity[key])):
                by_identity[key] = article
        articles = list(by_identity.values())
        months[month] = write_month(feed, month, articles, previous)
    compact_write(index_path, index)
    compact_write(ids_path, ids)
    return sum(map(len, additions.values()))


def backfill_from_git():
    """Stream all distinct historical feed blobs into a temporary SQLite table."""
    listed = subprocess.check_output(
        ["git", "rev-list", "--objects", "--all", "--", "docs/data"], cwd=ROOT, text=True
    )
    objects = []
    for line in listed.splitlines():
        oid, _, path = line.partition(" ")
        feed = feed_for_filename(Path(path).name) if path.startswith("docs/data/") else None
        if feed:
            objects.append((oid, feed))
    if not objects:
        raise RuntimeError("No historical news JSON blobs found in Git")
    with tempfile.TemporaryDirectory(prefix="news-backfill-") as directory:
        database = sqlite3.connect(Path(directory) / "articles.sqlite")
        database.execute("PRAGMA journal_mode=OFF")
        database.execute("PRAGMA synchronous=OFF")
        database.execute("CREATE TABLE articles (feed TEXT, identity TEXT, published TEXT, payload TEXT, PRIMARY KEY (feed, identity))")
        process = subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        try:
            for number, (oid, feed) in enumerate(objects, 1):
                process.stdin.write((oid + "\n").encode())
                process.stdin.flush()
                header = process.stdout.readline().decode().split()
                if len(header) != 3 or header[1] != "blob":
                    raise RuntimeError(f"Cannot read Git blob {oid}")
                body = process.stdout.read(int(header[2]))
                process.stdout.read(1)
                try:
                    payload = json.loads(body)
                except (UnicodeDecodeError, json.JSONDecodeError):
                    continue
                articles = payload.get("articles", []) if isinstance(payload, dict) else []
                if not isinstance(articles, list):
                    continue
                rows = []
                for article in articles:
                    entry = valid_entry(article)
                    if entry:
                        key, date, normalized = entry
                        rows.append((feed, key, date.isoformat(), json.dumps(normalized, ensure_ascii=False, separators=(",", ":"))))
                database.executemany(
                    "INSERT INTO articles VALUES (?,?,?,?) ON CONFLICT(feed,identity) DO UPDATE SET "
                    "published=excluded.published,payload=excluded.payload WHERE excluded.published > articles.published",
                    rows,
                )
                if number % 250 == 0:
                    database.commit()
                    print(f"Processed {number}/{len(objects)} historical blobs", flush=True)
            database.commit()
        finally:
            process.stdin.close()
            process.stdout.close()
            process.wait()
        index = {"pageSize": PAGE_SIZE, "feeds": {}}
        for feed in FEEDS:
            ids = {}
            months = {}
            cursor = database.execute(
                "SELECT identity,published,payload FROM articles WHERE feed=? ORDER BY published DESC", (feed,)
            )
            for key, published, payload in cursor:
                month = published[:7]
                ids[digest(key)] = month
                months.setdefault(month, []).append(json.loads(payload))
            index["feeds"][feed] = {"months": {}}
            for month, articles in months.items():
                index["feeds"][feed]["months"][month] = write_month(feed, month, articles)
            compact_write(ARCHIVE / "ids" / f"{feed}.json.gz", ids)
            print(f"Wrote {feed}: {len(ids)} unique stories in {len(months)} months", flush=True)
        compact_write(ARCHIVE / "index.json", index)
        database.close()


def compress_existing_archive():
    """Convert a completed plain JSON backfill to compressed pages and IDs."""
    for path in ARCHIVE.rglob("*.json"):
        if path == ARCHIVE / "index.json":
            continue
        target = path.with_suffix(path.suffix + ".gz")
        compact_write(target, load_json(path, {}))
        path.unlink()


if __name__ == "__main__":
    if "--compress-existing" in sys.argv:
        compress_existing_archive()
    else:
        backfill_from_git()
