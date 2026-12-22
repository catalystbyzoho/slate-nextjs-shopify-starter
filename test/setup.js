import React from "react";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/image", () => ({
  default: function MockImage({ src, alt, fill, priority, sizes, ...props }) {
    void fill;
    void priority;
    void sizes;
    return React.createElement("img", { src, alt: alt || "", ...props });
  },
}));

vi.mock("next/link", () => ({
  default: function MockLink({ href, children, prefetch, ...props }) {
    void prefetch;
    const resolvedHref =
      typeof href === "string" ? href : href?.pathname || "/";
    return React.createElement(
      "a",
      { href: resolvedHref, ...props },
      children
    );
  },
}));

afterEach(() => {
  cleanup();
});
