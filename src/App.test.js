import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { loadArchivePage } from "./data/loadArchivePage";
import App from "./App";

jest.mock("axios", () => ({ get: jest.fn() }));
jest.mock("./data/loadArchivePage", () => ({ loadArchivePage: jest.fn() }));

const news = (title) => ({
  title, url: `https://example.com/${title}`, publishedAt: "2026-11-28T10:00:00Z",
  source: { name: "Example" },
});

beforeEach(() => {
  window.scrollTo = jest.fn();
  localStorage.clear();
  loadArchivePage.mockImplementation((url) => {
    if (url.includes("archive/global/")) return Promise.resolve({ articles: [news("Archived global")] });
    if (url.includes("archive/us-general/")) return Promise.resolve({ articles: [news("Archived US")] });
    return Promise.resolve({ articles: [news("Archived India")] });
  });
  axios.get.mockImplementation((url) => {
    if (url.includes("archive/index.json")) {
      return Promise.resolve({ data: { pageSize: 50, feeds: {
        global: { months: { "2026-11": { count: 1, pages: 1 } } },
        "in-general": { months: { "2026-11": { count: 1, pages: 1 } } },
        "us-general": { months: { "2026-11": { count: 1, pages: 1 } } },
      } } });
    }
    return Promise.resolve({ data: { articles: [news("Latest news")] } });
  });
});

test("switches global home from latest to a selected archive month", async () => {
  render(<MemoryRouter initialEntries={["/"]}><App /></MemoryRouter>);
  expect(await screen.findByText("Latest news")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText("News year")).not.toBeDisabled());
  expect(axios.get.mock.calls.filter(([url]) => url.includes("everything-en-news.json"))).toHaveLength(1);
  act(() => userEvent.selectOptions(screen.getByLabelText("News year"), "2026"));
  expect(await screen.findByText("Archived global")).toBeInTheDocument();
  expect(screen.queryByLabelText("News country")).not.toBeInTheDocument();
});

test("loads the selected country archive on a category page", async () => {
  render(<MemoryRouter initialEntries={["/general"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.getByLabelText("News year")).not.toBeDisabled());
  act(() => userEvent.selectOptions(screen.getByLabelText("News year"), "2026"));
  expect(await screen.findByText("Archived India")).toBeInTheDocument();
  act(() => userEvent.selectOptions(screen.getByLabelText("News country"), "us"));
  expect(await screen.findByText("Archived US")).toBeInTheDocument();
});
