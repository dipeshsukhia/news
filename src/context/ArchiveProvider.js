import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

export const DATA_BASE_URL =
  process.env.REACT_APP_DATA_BASE_URL || "https://dipeshsukhia.github.io/news/data/";

const ArchiveContext = createContext();

export const ArchiveProvider = ({ children }) => {
  const [index, setIndex] = useState(null);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${DATA_BASE_URL}archive/index.json?t=${Date.now()}`, { signal: controller.signal })
      .then(({ data }) => setIndex(data))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED") setIndexError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIndexLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <ArchiveContext.Provider value={{ index, indexLoading, indexError, year, month, setYear, setMonth }}>
      {children}
    </ArchiveContext.Provider>
  );
};

export const useArchive = () => useContext(ArchiveContext);
