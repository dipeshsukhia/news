import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/news.css";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const oldCategoryRoute = window.location.hash.match(
  /^#\/(business|entertainment|general|health|science|sports|technology)\/?$/,
);

if (oldCategoryRoute) {
  window.history.replaceState(null, "", `${basename}/${oldCategoryRoute[1]}/`);
}

const container = document.getElementById("root");
if (!container) throw new Error("Missing root element");

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
