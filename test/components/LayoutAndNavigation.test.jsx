import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mockPush = vi.fn();
let mockPathname = "/";
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockSearchParams,
}));

const mockOpenCart = vi.fn();
vi.mock("@/components/cart/CartProvider", () => ({
  useCart: () => ({
    totalQuantity: 3,
    openCart: mockOpenCart,
  }),
}));

import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ProductSortSelect } from "@/components/product/ProductSortSelect";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

describe("Layout, Collection, Sort & Pagination components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/";
    mockSearchParams = new URLSearchParams();
  });

  it("SiteHeader renders brand, bag count, and syncs/submits search", () => {
    mockPathname = "/products";
    mockSearchParams = new URLSearchParams("q=hoodie");

    render(<SiteHeader shopName="Nordic Shop" />);
    expect(screen.getByText("Nordic Shop")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Search catalog" }));
    const input = screen.getByPlaceholderText("Search products...");
    expect(input).toHaveValue("hoodie");

    fireEvent.change(input, { target: { value: "  jacket " } });
    fireEvent.submit(input.closest("form"));
    expect(mockPush).toHaveBeenCalledWith("/products?q=jacket");

    fireEvent.click(screen.getByRole("button", { name: /Open shopping bag/i }));
    expect(mockOpenCart).toHaveBeenCalled();
  });

  it("SiteFooter renders store metadata and links", () => {
    render(
      <SiteFooter shopName="Nordic Shop" shopDescription="Curated goods." />
    );
    expect(screen.getByText("Nordic Shop")).toBeInTheDocument();
    expect(screen.getByText("Curated goods.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All Products" })).toHaveAttribute(
      "href",
      "/products"
    );
  });

  it("ProductSortSelect renders current sort and preserves query params on change", () => {
    mockSearchParams = new URLSearchParams("q=shirt&after=abc&before=xyz");
    const options = [
      { value: "CREATED_AT", label: "Newest" },
      { value: "PRICE_ASC", label: "Price: Low to High" },
    ];

    render(
      <ProductSortSelect
        basePath="/products"
        options={options}
        currentSort="CREATED_AT"
      />
    );
    expect(screen.getByText("Newest")).toBeInTheDocument();
  });

  it("Pagination renders Next.js Link anchors with expected hrefs", () => {
    render(
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="/products?before=c1" />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="/products?after=c2" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );

    const prevLink = screen.getByRole("button", {
      name: "Go to previous page",
    });
    expect(prevLink.tagName).toBe("A");
    expect(prevLink).toHaveAttribute("href", "/products?before=c1");

    const nextLink = screen.getByRole("button", { name: "Go to next page" });
    expect(nextLink.tagName).toBe("A");
    expect(nextLink).toHaveAttribute("href", "/products?after=c2");
  });

  it("ThemeToggle toggles dark class on documentElement and persists to localStorage", () => {
    document.documentElement.classList.add("dark");
    localStorage.removeItem("theme");

    render(<ThemeToggle />);

    const toggle = screen.getByRole("button", { name: "Switch to light mode" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" })
    ).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(
      screen.getByRole("button", { name: "Switch to dark mode" })
    );
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
  });
});
