# News

[View the published site](https://dipeshsukhia.github.io/news/)

## Frontend

The site uses React, TypeScript, Bootstrap and Vite. Use Node 26 (`nvm use` reads `.nvmrc`), then run:

```sh
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173/news/`. The `/news/` base path matches GitHub Pages. Run `npm run typecheck` and `npm test` to check the frontend. `npm test` runs the Vite integration tests and the Jest React component tests; `npm run test:jest` runs only Jest. `npm run build` writes the production app to `docs/`, preserving `docs/data/` and regenerating the static category pages. GitHub Pages publishes from `docs/` on `main`.

## News archive

The site defaults to the live news files. Selecting a year and month loads 50-story archive pages for the global home feed or the selected India/US category. The scheduled fetch job runs every six hours, archives incoming stories and the current live cache before rolling retention, then commits both kinds of data. Archive pages are gzip compressed; the browser downloads and decompresses only the selected pages.

The selectors list only months with stories from October 2023 onward and refresh their availability when the tab becomes active or every 15 minutes. To rebuild the archive from Git history, use a full clone and run `python3 py-script/news_archive.py`. The backfill reads historical feed versions and writes `docs/data/archive/`; routine fetches update that archive without reading Git history. Run `python3 -m unittest py-script/test_news_archive.py` to check its deduplication and paging behavior.
