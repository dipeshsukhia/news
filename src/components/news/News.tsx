import { useEffect, useRef, useState } from "react";
import Row from "react-bootstrap/Row";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import axios from "axios";
import Article from "./Article";
import Loader from "../ui/Loader";
import InfiniteScroll from "react-infinite-scroll-component";
import { useLoadProgress } from "../../context/LoadProgressProvider";
import { useCountry } from "../../context/CountryProvider";
import { DATA_BASE_URL, useArchive } from "../../context/ArchiveProvider";
import { loadArchivePage } from "../../data/loadArchivePage";
import type { NewsArticle, NewsPayload } from "../../types/news";

const News = ({ category = null }: { category?: string | null }) => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const nextPage = useRef<(page: number) => void>(() => {});
  const { country } = useCountry();
  const { index, indexLoading, indexError, year, month, setYear, setMonth } = useArchive();
  const { setLoadProgress } = useLoadProgress();
  const isArchive = Boolean(year && month);
  const archiveIndexLoading = isArchive && indexLoading;
  const archiveIndexError = isArchive && !index ? indexError : "";
  const feed = category ? `${country}-${category}` : "global";
  const archiveMonth = `${year}-${month}`;
  const archiveMeta = index?.feeds?.[feed]?.months?.[archiveMonth];
  const liveFile = category ? `${country}-en-${category}.json` : "everything-en-news.json";
  const heading = category ? `${category.charAt(0).toUpperCase() + category.slice(1)} news` : "Top headlines";
  const edition = category ? (country === "in" ? "India" : "United States") : "Around the world";
  const monthLabel = isArchive
    ? new Date(Number(year), Number(month) - 1, 1).toLocaleString("en", { month: "long", year: "numeric" })
    : "";

  useEffect(() => {
    const controllers: AbortController[] = [];
    let active = true;
    let inFlight = false;
    setArticles([]);
    setPage(0);
    setError("");
    setLoading(true);
    setLoadProgress(10);
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (archiveIndexLoading) {
      nextPage.current = () => {};
      return () => { active = false; };
    }
    if (archiveIndexError) {
      setError(`Could not load archive: ${archiveIndexError}`);
      setLoading(false);
      return () => { active = false; };
    }
    if (isArchive && !archiveMeta) {
      setLoading(false);
      setLoadProgress(100);
      return () => { active = false; };
    }

    const fetchPage = async (number: number) => {
      if (inFlight) return;
      inFlight = true;
      const controller = new AbortController();
      controllers.push(controller);
      const url = isArchive
        ? `${DATA_BASE_URL}archive/${feed}/${archiveMonth}/${number}.json.gz?v=${archiveMeta?.count ?? 0}`
        : `${DATA_BASE_URL}${liveFile}`;
      try {
        const data: NewsPayload = isArchive
          ? await loadArchivePage(url, controller.signal)
          : (await axios.get<NewsPayload>(url, { signal: controller.signal })).data;
        if (!active) return;
        const fetched = Array.isArray(data.articles) ? data.articles : [];
        setArticles((previous) => {
          const seen = new Set(previous.map((article) => article.url || `${article.title}|${article.source?.name}`));
          return previous.concat(fetched.filter((article) => {
            const key = article.url || `${article.title}|${article.source?.name}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }));
        });
        setPage(number);
        setLoadProgress(100);
      } catch (requestError) {
        if (active && !controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unknown error");
          setLoadProgress(100);
        }
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    };
    nextPage.current = fetchPage;
    fetchPage(1);
    return () => {
      active = false;
      controllers.forEach((controller) => controller.abort());
    };
  }, [feed, archiveMonth, archiveMeta, isArchive, archiveIndexLoading, archiveIndexError, liveFile, setLoadProgress]);

  return (
    <>
      <div className="news-heading">
        <div>
          <div className="news-heading-label">{isArchive ? "From the archive" : "Latest news"}</div>
          <h1>{heading}</h1>
          <p className="news-heading-subtitle">{edition} · {isArchive ? monthLabel : "Latest available stories"}</p>
        </div>
        {isArchive && archiveMeta && <span className="news-count">{archiveMeta.count.toLocaleString()} stories</span>}
      </div>
      {loading && <Loader />}
      {error && <Alert variant="danger" className="mt-4"><Alert.Heading>News could not be loaded</Alert.Heading>{error}</Alert>}
      {!loading && !error && articles.length === 0 &&
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 15h8" />
            </svg>
          </div>
          <h2>No stories for this period</h2>
          <p>Choose another available month, or return to the latest headlines.</p>
          <Button variant="dark" onClick={() => { setYear(""); setMonth(""); }}>View latest news</Button>
        </div>}
      <InfiniteScroll
        dataLength={articles.length}
        next={() => nextPage.current(page + 1)}
        hasMore={Boolean(isArchive && archiveMeta && page < archiveMeta.pages && !error)}
        loader={<Loader />}
      >
          <Row className="g-3 mt-2">
            {articles.map((article, articleIndex) =>
              <Article key={article.url || `${article.title}-${articleIndex}`} article={article} />
            )}
          </Row>
      </InfiniteScroll>
    </>
  );
};

export default News;
