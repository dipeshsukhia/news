import { createContext, useState, useEffect, useContext } from "react";
import type { Dispatch, PropsWithChildren, SetStateAction } from "react";
import countries from "../data/countries.json";

interface CountryContextValue {
  country: string;
  setcountry: Dispatch<SetStateAction<string>>;
  countries: string[];
}

export const CountryContext = createContext<CountryContextValue | null>(null);

export const CountryProvider = ({ children }: PropsWithChildren) => {
  const [country, setcountry] = useState(() => {
    const storedCountry = localStorage.getItem("country");
    return storedCountry ? storedCountry : "in";
  });

  useEffect(() => {
    localStorage.setItem("country", country);
  }, [country]);

  return (
    <CountryContext.Provider value={{ country, setcountry, countries }}>
      {children}
    </CountryContext.Provider>
  );
};

export const useCountry = () => {
  const context = useContext(CountryContext);
  if (!context) throw new Error("useCountry must be used inside CountryProvider");
  return context;
};
