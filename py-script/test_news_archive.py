import contextlib
import io
import json
import os
import runpy
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import news_archive


def article(number, date="2026-11-28T10:00:00Z", url=None):
    return {
        "title": f"Story {number}",
        "url": url or f"https://example.com/story/{number}",
        "publishedAt": date,
        "source": {"name": "Example"},
    }


class ArchiveTests(unittest.TestCase):
    def test_normalizes_tracking_urls(self):
        first = article(1, url="https://EXAMPLE.com/story/1/?utm_source=x&keep=1#top")
        second = article(1, url="https://example.com/story/1?keep=1&utm_medium=y")
        self.assertEqual(news_archive.identity(first), news_archive.identity(second))

    def test_updates_pages_once_and_keeps_months(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news_archive, "ARCHIVE", Path(directory)):
            batch = [article(number) for number in range(52)]
            batch += [article(0, url="https://example.com/story/0?utm_source=repeat")]
            self.assertEqual(news_archive.update_archive("us-general", batch), 52)
            self.assertEqual(news_archive.update_archive("us-general", batch), 0)
            self.assertEqual(news_archive.update_archive("us-general", [article(0, "2026-10-31T23:00:00Z")]), 0)
            self.assertEqual(news_archive.update_archive("us-general", [article(90, "2026-10-31T23:00:00Z")]), 1)
            index = json.loads((Path(directory) / "index.json").read_text())
            self.assertEqual(index["feeds"]["us-general"]["months"]["2026-11"], {"count": 52, "pages": 2})
            self.assertEqual(index["feeds"]["us-general"]["months"]["2026-10"], {"count": 1, "pages": 1})
            all_articles = news_archive.read_month("us-general", "2026-11", 2)
            self.assertEqual(len(all_articles), 52)
            self.assertEqual(len({news_archive.identity(item) for item in all_articles}), 52)
            self.assertEqual((Path(directory) / "us-general" / "2026-11" / "1.json.gz").read_bytes()[:2], b"\x1f\x8b")

    def test_scheduled_fetch_uses_same_archive_format_on_future_runs(self):
        script = Path(__file__).with_name("fetch_news.py")
        with tempfile.TemporaryDirectory() as directory, patch.object(news_archive, "ARCHIVE", Path(directory) / "docs/data/archive"):
            root = Path(directory)
            data = root / "docs/data"
            data.mkdir(parents=True)
            old = article(1, "2026-11-30T23:50:00Z")
            (data / "everything-en-news.json").write_text(json.dumps({"status": "ok", "articles": [old]}))

            class FakeResponse:
                status_code = 200

                def __init__(self, stories):
                    self.stories = stories

                def json(self):
                    return {"status": "ok", "articles": self.stories}

            extra = []
            calls = []

            def fake_get(url, params, timeout):
                calls.append((url, params))
                if url.endswith("/everything"):
                    return FakeResponse([article(2, "2026-12-01T00:10:00Z")] + extra)
                if params["country"] == "in" and params["category"] == "general":
                    return FakeResponse([article(3, "2026-12-01T00:20:00Z")])
                if params["country"] == "us" and params["category"] == "general":
                    return FakeResponse([article(4, "2026-12-01T00:30:00Z")])
                return FakeResponse([])

            previous_cwd = os.getcwd()
            try:
                os.chdir(root)
                with patch.object(sys, "argv", [str(script), "test-key"]), patch("requests.get", side_effect=fake_get), contextlib.redirect_stdout(io.StringIO()):
                    runpy.run_path(str(script), run_name="__main__")
                    index = news_archive.load_json(news_archive.ARCHIVE / "index.json", {})
                    self.assertEqual(index["feeds"]["global"]["months"]["2026-11"]["count"], 1)
                    self.assertEqual(index["feeds"]["global"]["months"]["2026-12"]["count"], 1)
                    self.assertEqual(index["feeds"]["in-general"]["months"]["2026-12"]["count"], 1)
                    self.assertEqual(index["feeds"]["us-general"]["months"]["2026-12"]["count"], 1)
                    first_page = news_archive.page_path("global", "2026-12", 1).read_bytes()
                    runpy.run_path(str(script), run_name="__main__")
                    self.assertEqual(news_archive.page_path("global", "2026-12", 1).read_bytes(), first_page)
                    extra.append(article(5, "2026-12-01T01:00:00Z"))
                    runpy.run_path(str(script), run_name="__main__")
            finally:
                os.chdir(previous_cwd)

            self.assertEqual(len(calls), 45)  # 15 requests on each of three runs.
            index = news_archive.load_json(news_archive.ARCHIVE / "index.json", {})
            self.assertEqual(index["feeds"]["global"]["months"]["2026-12"]["count"], 2)
            stories = news_archive.read_month("global", "2026-12", 1)
            self.assertEqual(len({news_archive.identity(story) for story in stories}), 2)


if __name__ == "__main__":
    unittest.main()
