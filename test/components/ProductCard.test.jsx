import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductCard } from "@/components/product/ProductCard";

const mockAddItem = vi.fn();
vi.mock("@/components/cart/CartProvider", () => ({
  useCart: () => ({ addItem: mockAddItem, isPending: false }),
}));

const baseProduct = {
  id: "prod-1",
  handle: "classic-tee",
  title: "Classic Tee",
  availableForSale: true,
  productType: "Apparel",
  vendor: "Acme",
  priceRange: {
    minVariantPrice: { amount: "25.00", currencyCode: "USD" },
    maxVariantPrice: { amount: "25.00", currencyCode: "USD" },
  },
  compareAtPriceRange: {
    minVariantPrice: { amount: "0.00", currencyCode: "USD" },
  },
  featuredImage: { url: "https://cdn.shopify.com/1.jpg", altText: "Front" },
  images: [
    { url: "https://cdn.shopify.com/1.jpg", altText: "Front" },
    { url: "https://cdn.shopify.com/2.jpg", altText: "Back" },
  ],
  variants: [
    {
      id: "v1",
      availableForSale: true,
      price: { amount: "25.00", currencyCode: "USD" },
      compareAtPrice: null,
    },
  ],
};

describe("ProductCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when product is null", () => {
    const { container } = render(<ProductCard product={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders product info, images, and link", () => {
    render(<ProductCard product={baseProduct} />);
    expect(screen.getByText("Classic Tee")).toBeInTheDocument();
    expect(screen.getByText("Apparel")).toBeInTheDocument();
    expect(screen.getByText("$25.00")).toBeInTheDocument();
    expect(screen.getAllByRole("link")[0]).toHaveAttribute(
      "href",
      "/products/classic-tee"
    );
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });

  it("shows Sold out badge when product is unavailable", () => {
    render(<ProductCard product={{ ...baseProduct, availableForSale: false }} />);
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.queryByText("Sale")).not.toBeInTheDocument();
  });

  it("shows Sale badge only when matching variant is genuinely on sale", () => {
    const saleProduct = {
      ...baseProduct,
      variants: [
        {
          id: "v1",
          price: { amount: "25.00", currencyCode: "USD" },
          compareAtPrice: { amount: "40.00", currencyCode: "USD" },
        },
      ],
    };
    render(<ProductCard product={saleProduct} />);
    expect(screen.getByText("Sale")).toBeInTheDocument();
    expect(screen.getByText("$40.00")).toBeInTheDocument();
  });

  it("does NOT show bogus Sale badge when first variant is full price", () => {
    const mixedProduct = {
      ...baseProduct,
      compareAtPriceRange: {
        minVariantPrice: { amount: "50.00", currencyCode: "USD" },
      },
    };
    render(<ProductCard product={mixedProduct} />);
    expect(screen.queryByText("Sale")).not.toBeInTheDocument();
  });

  it("shows From price for multi-price products and triggers quick add", () => {
    const rangedProduct = {
      ...baseProduct,
      priceRange: {
        minVariantPrice: { amount: "25.00", currencyCode: "USD" },
        maxVariantPrice: { amount: "45.00", currencyCode: "USD" },
      },
      variants: [
        {
          id: "v1",
          availableForSale: true,
          price: { amount: "25.00", currencyCode: "USD" },
          compareAtPrice: null,
        },
      ],
    };
    render(<ProductCard product={rangedProduct} />);
    expect(screen.getByText("From $25.00")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Quick add Classic Tee to bag" })
    );
    expect(mockAddItem).toHaveBeenCalledWith("v1", 1);
  });
});
