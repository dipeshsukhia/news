import { createContext, useContext, useEffect, useState } from "react";
import type { Dispatch, PropsWithChildren, SetStateAction } from "react";
import axios from "axios";
import type { ArchiveIndex } from "../types/news";

export const DATA_BASE_URL =
  import.meta.env.VITE_DATA_BASE_URL || "https://dipeshsukhia.github.io/news/data/";

interface ArchiveContextValue {
  index: ArchiveIndex | null;
  indexLoading: boolean;
  indexError: string;
  year: string;
  month: string;
  setYear: Dispatch<SetStateAction<string>>;
  setMonth: Dispatch<SetStateAction<string>>;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);
const INDEX_REFRESH_MS = 15 * 60 * 1000;

export const ArchiveProvider = ({ children }: PropsWithChildren) => {
  const [index, setIndex] = useState<ArchiveIndex | null>(null);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState("");
  const [year, setYear] = useState(() => localStorage.getItem("newsYear") || "");
  const [month, setMonth] = useState(() => localStorage.getItem("newsMonth") || "");

  useEffect(() => {
    if (year) localStorage.setItem("newsYear", year);
    else localStorage.removeItem("newsYear");
  }, [year]);

  useEffect(() => {
    if (month) localStorage.setItem("newsMonth", month);
    else localStorage.removeItem("newsMonth");
  }, [month]);

  useEffect(() => {
    let active = true;
    let currentController: AbortController | null = null;
    const refreshIndex = () => {
      if (currentController) return;
      const controller = new AbortController();
      currentController = controller;
      axios.get<ArchiveIndex>(`${DATA_BASE_URL}archive/index.json?t=${Date.now()}`, { signal: controller.signal })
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

export const useArchive = () => {
  const context = useContext(ArchiveContext);
  if (!context) throw new Error("useArchive must be used inside ArchiveProvider");
  return context;
};
