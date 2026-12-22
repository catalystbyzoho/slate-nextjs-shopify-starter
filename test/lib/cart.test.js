import { describe, expect, it, vi } from "vitest";

const mockCookies = vi.fn();
const mockGetCart = vi.fn();

vi.mock("next/headers", () => ({
  cookies: () => mockCookies(),
}));

vi.mock("@/lib/shopify", () => ({
  getCart: (...args) => mockGetCart(...args),
}));

import { CART_COOKIE_NAME, getServerCart } from "@/lib/cart";
import { GET } from "@/app/api/cart/route";

describe("getServerCart & /api/cart", () => {
  it("returns null when no cart cookie exists", async () => {
    mockCookies.mockResolvedValue({ get: () => undefined });
    expect(await getServerCart()).toBeNull();
    expect(mockGetCart).not.toHaveBeenCalled();
  });

  it("returns a public cart projection without the full ID when cookie exists and getCart resolves", async () => {
    const fullCartId = "gid://shopify/Cart/cart-123?key=secret-key-token";
    const fakeCart = {
      id: fullCartId,
      checkoutUrl: "https://shop.myshopify.com/cart/c/cart-123?key=checkout-key",
      totalQuantity: 2,
      cost: { subtotalAmount: { amount: "40.00", currencyCode: "USD" } },
      lines: [],
    };
    const expectedPublicCart = {
      checkoutUrl: "https://shop.myshopify.com/cart/c/cart-123?key=checkout-key",
      totalQuantity: 2,
      cost: { subtotalAmount: { amount: "40.00", currencyCode: "USD" } },
      lines: [],
    };
    mockCookies.mockResolvedValue({
      get: (name) => (name === CART_COOKIE_NAME ? { value: fullCartId } : undefined),
    });
    mockGetCart.mockResolvedValue(fakeCart);

    const serverCart = await getServerCart();
    expect(mockGetCart).toHaveBeenCalledWith(fullCartId);
    expect(serverCart).toEqual(expectedPublicCart);
    expect("id" in serverCart).toBe(false);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    const body = await response.json();
    expect(body).toEqual({ cart: expectedPublicCart });
    expect("id" in body.cart).toBe(false);
    expect(JSON.stringify(body)).not.toContain(fullCartId);
    expect(JSON.stringify(body)).not.toContain("secret-key-token");
  });

  it("returns null when getCart throws", async () => {
    mockCookies.mockResolvedValue({
      get: () => ({ value: "broken-cart" }),
    });
    mockGetCart.mockRejectedValue(new Error("Network error"));
    expect(await getServerCart()).toBeNull();
  });
});
