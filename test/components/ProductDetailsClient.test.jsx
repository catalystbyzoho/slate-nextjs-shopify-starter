import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductDetailsClient } from "@/components/product/ProductDetailsClient";

const mockAddItem = vi.fn();
let mockIsPending = false;

vi.mock("@/components/cart/CartProvider", () => ({
  useCart: () => ({
    addItem: mockAddItem,
    isPending: mockIsPending,
  }),
}));

const multiVariantProduct = {
  id: "prod-1",
  handle: "sneaker",
  title: "Canvas Sneaker",
  vendor: "Acme",
  productType: "Footwear",
  description: "Comfortable everyday sneaker.",
  priceRange: {
    minVariantPrice: { amount: "80.00", currencyCode: "USD" },
  },
  compareAtPriceRange: {
    minVariantPrice: { amount: "100.00", currencyCode: "USD" },
  },
  featuredImage: { url: "https://cdn.shopify.com/red.jpg", altText: "Red" },
  images: [
    { url: "https://cdn.shopify.com/red.jpg", altText: "Red" },
    { url: "https://cdn.shopify.com/blue.jpg", altText: "Blue" },
  ],
  options: [
    { id: "opt-1", name: "Color", values: ["Red", "Blue"] },
    { id: "opt-2", name: "Size", values: ["8", "9"] },
  ],
  variants: [
    {
      id: "v-red-8",
      title: "Red / 8",
      availableForSale: true,
      selectedOptions: [
        { name: "Color", value: "Red" },
        { name: "Size", value: "8" },
      ],
      price: { amount: "80.00", currencyCode: "USD" },
      compareAtPrice: { amount: "100.00", currencyCode: "USD" },
      image: { url: "https://cdn.shopify.com/red.jpg", altText: "Red" },
    },
    {
      id: "v-blue-9",
      title: "Blue / 9",
      availableForSale: true,
      selectedOptions: [
        { name: "Color", value: "Blue" },
        { name: "Size", value: "9" },
      ],
      price: { amount: "95.00", currencyCode: "USD" },
      compareAtPrice: null,
      image: { url: "https://cdn.shopify.com/blue.jpg", altText: "Blue" },
    },
  ],
};

describe("ProductDetailsClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsPending = false;
  });

  it("renders product details, clamps quantity, and adds selected variant to bag", () => {
    render(<ProductDetailsClient product={multiVariantProduct} />);

    expect(screen.getByText("Canvas Sneaker")).toBeInTheDocument();
    expect(screen.getByText("$80.00")).toBeInTheDocument();
    expect(screen.getByText("$100.00")).toBeInTheDocument();
    expect(screen.getByText("Sale")).toBeInTheDocument();

    const incBtn = screen.getByRole("button", { name: "Increase quantity" });
    const decBtn = screen.getByRole("button", { name: "Decrease quantity" });
    expect(decBtn).toBeDisabled();

    fireEvent.click(incBtn);
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Add to Bag/i }));
    expect(mockAddItem).toHaveBeenCalledWith("v-red-8", 2);
  });

  it("falls back to valid variant and clears bogus Sale badge when switching to full-price variant", () => {
    render(<ProductDetailsClient product={multiVariantProduct} />);

    // Blue only exists in Size 9 (no Blue / 8 variant) -> should fall back to Blue / 9
    fireEvent.click(screen.getByRole("button", { name: "Blue" }));

    expect(screen.getByText("$95.00")).toBeInTheDocument();
    expect(screen.queryByText("Sale")).not.toBeInTheDocument();
    expect(screen.queryByText("$100.00")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Add to Bag/i }));
    expect(mockAddItem).toHaveBeenCalledWith("v-blue-9", 1);
  });

  it("hides Default Title option and disables Add to Bag when sold out", () => {
    const soldOutProduct = {
      ...multiVariantProduct,
      options: [{ id: "o1", name: "Title", values: ["Default Title"] }],
      variants: [
        {
          id: "v-default",
          title: "Default Title",
          availableForSale: false,
          selectedOptions: [{ name: "Title", value: "Default Title" }],
          price: { amount: "50.00", currencyCode: "USD" },
          compareAtPrice: null,
        },
      ],
    };

    render(<ProductDetailsClient product={soldOutProduct} />);
    expect(screen.queryByText("Default Title")).not.toBeInTheDocument();
    expect(screen.getByText("Out of Stock")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sold Out" })).toBeDisabled();
  });

  it("renders the Storefront plain-text description and ignores HTML", () => {
    const richProduct = {
      ...multiVariantProduct,
      description: "Rich <strong>cotton</strong>\nBreathable",
      descriptionHtml: "<p>Not the plain-text description</p>",
    };
    render(<ProductDetailsClient product={richProduct} />);
    expect(screen.getByText("Rich <strong>cotton</strong> Breathable").tagName).toBe("P");
    expect(screen.queryByText("Not the plain-text description")).not.toBeInTheDocument();
  });
});
