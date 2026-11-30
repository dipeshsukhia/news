import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

export const DATA_BASE_URL =
  process.env.REACT_APP_DATA_BASE_URL || "https://dipeshsukhia.github.io/news/data/";

const ArchiveContext = createContext();
const INDEX_REFRESH_MS = 15 * 60 * 1000;

export const ArchiveProvider = ({ children }) => {
  const [index, setIndex] = useState(null);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");

  useEffect(() => {
    let active = true;
    let currentController = null;
    const refreshIndex = () => {
      if (currentController) return;
      const controller = new AbortController();
      currentController = controller;
      axios.get(`${DATA_BASE_URL}archive/index.json?t=${Date.now()}`, { signal: controller.signal })
        .then(({ data }) => {
          if (!active) return;
          setIndex((previous) => JSON.stringify(previous) === JSON.stringify(data) ? previous : data);
          setIndexError("");
        })
        .catch((error) => {
          if (active && error.code !== "ERR_CANCELED") setIndexError(error.message);
        })
        .finally(() => {
          if (currentController === controller) currentController = null;
          if (active) setIndexLoading(false);
        });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshIndex();
    };
    refreshIndex();
    const interval = window.setInterval(refreshIndex, INDEX_REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refreshIndex);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refreshIndex);
      currentController?.abort();
    };
  }, []);

  return (
    <ArchiveContext.Provider value={{ index, indexLoading, indexError, year, month, setYear, setMonth }}>
      {children}
    </ArchiveContext.Provider>
  );
};

export const useArchive = () => useContext(ArchiveContext);
