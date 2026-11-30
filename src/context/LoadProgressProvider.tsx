import { createContext, useState, useContext } from "react";
import type { Dispatch, PropsWithChildren, SetStateAction } from "react";
import LoadingBar from "react-top-loading-bar";

interface LoadProgressContextValue {
  setLoadProgress: Dispatch<SetStateAction<number>>;
}

export const LoadProgressContext = createContext<LoadProgressContextValue | null>(null);

export const LoadProgressProvider = ({ children }: PropsWithChildren) => {
  const [loadProgress, setLoadProgress] = useState(0);

  return (
    <LoadProgressContext.Provider value={{ setLoadProgress }}>
      <LoadingBar height={3} color="#f11946" progress={loadProgress} />
      {children}
    </LoadProgressContext.Provider>
  );
};

export const useLoadProgress = () => {
  const context = useContext(LoadProgressContext);
  if (!context) throw new Error("useLoadProgress must be used inside LoadProgressProvider");
  return context;
};
