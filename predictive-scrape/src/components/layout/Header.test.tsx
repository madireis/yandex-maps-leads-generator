import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Header } from "./Header";

describe("Header", () => {
  it("renders primary navigation and auth actions", () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /mapextract/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Product" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pricing" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Started" })).toBeInTheDocument();
  });

  it("marks the active route in desktop navigation", () => {
    render(
      <MemoryRouter initialEntries={["/pricing"]}>
        <Header />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Pricing" })).toHaveClass("text-foreground");
  });
});
