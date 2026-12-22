import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductGallery } from "@/components/product/ProductGallery";

describe("ProductGallery", () => {
  it("renders empty placeholder when no images are provided", () => {
    render(<ProductGallery images={[]} title="Empty" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders main image without thumbnails when only 1 image exists", () => {
    render(
      <ProductGallery
        images={[{ url: "https://cdn.shopify.com/1.jpg", altText: "Only" }]}
        title="Item"
      />
    );
    expect(screen.getByRole("img")).toHaveAttribute("alt", "Only");
    expect(
      screen.queryByRole("region", { name: "Product image thumbnails" })
    ).not.toBeInTheDocument();
  });

  it("renders thumbnails and calls onSelectImage when clicked", () => {
    const onSelectImage = vi.fn();
    const images = [
      { url: "https://cdn.shopify.com/1.jpg", altText: "Img 1" },
      { url: "https://cdn.shopify.com/2.jpg", altText: "Img 2" },
    ];
    render(
      <ProductGallery
        images={images}
        title="Item"
        activeImageUrl="https://cdn.shopify.com/1.jpg"
        onSelectImage={onSelectImage}
      />
    );

    const thumb2 = screen.getByRole("button", { name: "View image 2 of Item" });
    fireEvent.click(thumb2);
    expect(onSelectImage).toHaveBeenCalledWith("https://cdn.shopify.com/2.jpg");
  });

  it("supports touch swipe navigation and opens zoom dialog", () => {
    const onSelectImage = vi.fn();
    const images = [
      { url: "https://cdn.shopify.com/1.jpg", altText: "Img 1" },
      { url: "https://cdn.shopify.com/2.jpg", altText: "Img 2" },
    ];
    render(
      <ProductGallery
        images={images}
        title="Item"
        activeImageUrl="https://cdn.shopify.com/1.jpg"
        onSelectImage={onSelectImage}
      />
    );

    const zoomBtn = screen.getByRole("button", { name: "Zoom image of Item" });
    const card = zoomBtn.closest("[data-slot='card']");
    fireEvent.touchStart(card, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 100 }] });
    expect(onSelectImage).toHaveBeenCalledWith("https://cdn.shopify.com/2.jpg");

    fireEvent.click(zoomBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
