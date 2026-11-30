import React, { useEffect, useRef, useState } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Alert from "react-bootstrap/Alert";
import axios from "axios";
import Article from "./Article";
import Loader from "../ui/Loader";
import PropTypes from "prop-types";
import InfiniteScroll from "react-infinite-scroll-component";
import { useLoadProgress } from "../../context/LoadProgressProvider";
import { useCountry } from "../../context/CountryProvider";
import { DATA_BASE_URL, useArchive } from "../../context/ArchiveProvider";
import { loadArchivePage } from "../../data/loadArchivePage";

const News = ({ category }) => {
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const nextPage = useRef(() => {});
  const { country } = useCountry();
  const { index, indexLoading, indexError, year, month } = useArchive();
  const { setLoadProgress } = useLoadProgress();
  const isArchive = Boolean(year && month);
  const archiveIndexLoading = isArchive && indexLoading;
  const archiveIndexError = isArchive ? indexError : "";
  const feed = category ? `${country}-${category}` : "global";
  const archiveMonth = `${year}-${month}`;
  const archiveMeta = index?.feeds?.[feed]?.months?.[archiveMonth];
  const liveFile = category ? `${country}-en-${category}.json` : "everything-en-news.json";
  const heading = category
    ? `${country.toUpperCase()} - Top ${category.charAt(0).toUpperCase() + category.slice(1)} Headlines`
    : "Top News Headlines";
  const monthLabel = isArchive
    ? new Date(Number(year), Number(month) - 1, 1).toLocaleString("en", { month: "long", year: "numeric" })
    : "";

  useEffect(() => {
    const controllers = [];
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

    const fetchPage = async (number) => {
      if (inFlight) return;
      inFlight = true;
      const controller = new AbortController();
      controllers.push(controller);
      const url = isArchive
        ? `${DATA_BASE_URL}archive/${feed}/${archiveMonth}/${number}.json.gz?v=${archiveMeta.count}`
        : `${DATA_BASE_URL}${liveFile}`;
      try {
        const data = isArchive
          ? await loadArchivePage(url, controller.signal)
          : (await axios.get(url, { signal: controller.signal })).data;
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
        if (active && requestError.code !== "ERR_CANCELED") {
          setError(requestError.message);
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
      <h1 className="text-center mt-4 mb-4">{heading}{isArchive && ` — ${monthLabel}`}</h1>
      {loading && <Loader />}
      {error && <Alert variant="danger"><Alert.Heading>{error}</Alert.Heading></Alert>}
      {!loading && !error && articles.length === 0 &&
        <Alert variant="info">No news is stored for this selection.</Alert>}
      <InfiniteScroll
        dataLength={articles.length}
        next={() => nextPage.current(page + 1)}
        hasMore={Boolean(isArchive && archiveMeta && page < archiveMeta.pages && !error)}
        loader={<Loader />}
      >
        <Container>
          <Row>
            {articles.map((article, articleIndex) =>
              <Article key={article.url || `${article.title}-${articleIndex}`} article={article} />
            )}
          </Row>
        </Container>
      </InfiniteScroll>
    </>
  );
};

News.defaultProps = { category: null };
News.propTypes = { category: PropTypes.string };

export default News;
