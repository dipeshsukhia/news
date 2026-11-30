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

let archiveIndexPayload;

beforeEach(() => {
  window.scrollTo = jest.fn();
  localStorage.clear();
  axios.get.mockClear();
  loadArchivePage.mockClear();
  archiveIndexPayload = { pageSize: 50, feeds: {
    global: { months: {
      "2023-07": { count: 1, pages: 1 },
      "2023-10": { count: 1, pages: 1 },
      "2024-05": { count: 0, pages: 0 },
      "2026-11": { count: 1, pages: 1 },
    } },
    "in-general": { months: { "2026-11": { count: 1, pages: 1 } } },
    "us-general": { months: { "2026-11": { count: 1, pages: 1 } } },
    "in-sports": { months: { "2024-08": { count: 1, pages: 1 }, "2024-07": { count: 1, pages: 1 } } },
    "us-sports": { months: { "2025-12": { count: 1, pages: 1 } } },
  } };
  loadArchivePage.mockImplementation((url) => {
    if (url.includes("archive/global/")) return Promise.resolve({ articles: [news("Archived global")] });
    if (url.includes("archive/us-sports/")) return Promise.resolve({ articles: [news("Archived US sports")] });
    if (url.includes("archive/in-sports/")) return Promise.resolve({ articles: [news("Archived India sports")] });
    if (url.includes("archive/us-general/")) return Promise.resolve({ articles: [news("Archived US")] });
    return Promise.resolve({ articles: [news("Archived India")] });
  });
  axios.get.mockImplementation((url) => {
    if (url.includes("archive/index.json")) {
      return Promise.resolve({ data: archiveIndexPayload });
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

test("offers only available dates and adjusts the period when country changes", async () => {
  render(<MemoryRouter initialEntries={["/sports"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.getByLabelText("News year")).not.toBeDisabled());
  const yearSelect = screen.getByLabelText("News year");
  expect(Array.from(yearSelect.options).map((option) => option.value)).toEqual(["", "2024"]);
  act(() => userEvent.selectOptions(screen.getByLabelText("News country"), "us"));
  act(() => userEvent.selectOptions(yearSelect, "2025"));
  expect(await screen.findByText("Archived US sports")).toBeInTheDocument();
  act(() => userEvent.selectOptions(screen.getByLabelText("News country"), "in"));
  expect(await screen.findByText("Archived India sports")).toBeInTheDocument();
  expect(yearSelect).toHaveValue("2024");
  expect(screen.getByLabelText("News month")).toHaveValue("08");
  expect(screen.queryByText(/no news/i)).not.toBeInTheDocument();
});

test("starts at October 2023 and picks up newly published months", async () => {
  render(<MemoryRouter initialEntries={["/"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.getByLabelText("News year")).not.toBeDisabled());
  const yearSelect = screen.getByLabelText("News year");
  expect(Array.from(yearSelect.options).map((option) => option.value)).toEqual(["", "2026", "2023"]);
  act(() => userEvent.selectOptions(yearSelect, "2023"));
  expect(Array.from(screen.getByLabelText("News month").options).map((option) => option.value)).toEqual(["10"]);
  archiveIndexPayload = {
    ...archiveIndexPayload,
    feeds: {
      ...archiveIndexPayload.feeds,
      global: { months: { ...archiveIndexPayload.feeds.global.months, "2027-01": { count: 1, pages: 1 } } },
    },
  };
  act(() => window.dispatchEvent(new Event("focus")));
  await waitFor(() => expect(Array.from(yearSelect.options).map((option) => option.value)).toContain("2027"));
  act(() => userEvent.selectOptions(yearSelect, "2027"));
  expect(screen.getByLabelText("News month")).toHaveValue("01");
  await waitFor(() => expect(loadArchivePage.mock.calls.some(([url]) => url.includes("archive/global/2027-01/1.json.gz"))).toBe(true));
});

test("keeps the compact filter panel closed until opened", async () => {
  render(<MemoryRouter initialEntries={["/sports"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.getByLabelText("News year")).not.toBeDisabled());
  const toggle = screen.getByRole("button", { name: /India · Latest/ });
  const controls = screen.getByRole("form", { name: "Filter news archive" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(controls).not.toHaveClass("is-open");
  act(() => userEvent.click(toggle));
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(controls).toHaveClass("is-open");
  act(() => userEvent.selectOptions(screen.getByLabelText("News year"), "2024"));
  act(() => userEvent.selectOptions(screen.getByLabelText("News month"), "07"));
  expect(await screen.findByText("Archived India sports")).toBeInTheDocument();
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(controls).not.toHaveClass("is-open");
});
