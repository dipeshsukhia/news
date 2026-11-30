/// <reference types="jest" />
import { render, screen } from "@testing-library/react";
import Article from "./Article";
import type { NewsArticle } from "../../types/news";

const story: NewsArticle = {
  title: "A new science discovery",
  description: "Researchers share their findings.",
  url: "https://example.com/discovery",
  urlToImage: "https://example.com/image.jpg",
  author: "Jane Reporter",
  publishedAt: "2026-11-28T10:00:00Z",
  source: { name: "Science Daily" },
};

describe("Article", () => {
  test("renders the headline, description, source, author, and UTC date", () => {
    render(<Article article={story} />);

    expect(screen.getByText(story.title)).toBeInTheDocument();
    expect(screen.getByText(story.description!)).toBeInTheDocument();
    expect(screen.getByText("Science Daily")).toBeInTheDocument();
    expect(screen.getByText(/Jane Reporter/)).toBeInTheDocument();
    expect(screen.getByText(/Sat, 28 Nov 2026 10:00:00 GMT/)).toBeInTheDocument();
  });

  test("opens the original article in a new tab and uses its image", () => {
    render(<Article article={story} />);

    expect(screen.getByRole("button", { name: /Read More/ })).toHaveAttribute("href", story.url);
    expect(screen.getByRole("button", { name: /Read More/ })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("img", { name: "Science Daily" })).toHaveAttribute("src", story.urlToImage);
  });

  test("shows safe fallbacks when optional news fields are missing", () => {
    render(<Article article={{ title: "Brief update", publishedAt: story.publishedAt }} />);

    expect(screen.getByText("Brief update")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
    expect(screen.getByText(/Anonymous/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "News image" })).toHaveAttribute("src", "test-image-file");
    expect(screen.getByRole("button", { name: /Read More/ })).not.toHaveAttribute("href");
  });
});
