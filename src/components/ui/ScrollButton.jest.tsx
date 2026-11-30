/// <reference types="jest" />
import { fireEvent, render, screen } from "@testing-library/react";
import ScrollButton from "./ScrollButton";

afterEach(() => {
  document.documentElement.scrollTop = 0;
});

test("shows the scroll control only after the page passes 300 pixels", () => {
  render(<ScrollButton />);
  const container = screen.getByRole("button", { name: "↑" }).parentElement;

  expect(container).toHaveClass("d-none");
  document.documentElement.scrollTop = 301;
  fireEvent.scroll(window);
  expect(container).toHaveClass("d-block");

  document.documentElement.scrollTop = 200;
  fireEvent.scroll(window);
  expect(container).toHaveClass("d-none");
});

test("scrolls smoothly to the top when clicked", () => {
  window.scrollTo = jest.fn();
  document.documentElement.scrollTop = 350;
  render(<ScrollButton />);
  fireEvent.scroll(window);

  fireEvent.click(screen.getByRole("button", { name: "↑" }));
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
});
