import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addToCart,
  createCart,
  getCart,
  getProductByHandle,
  getProductRecommendations,
  getProducts,
  getShopInfo,
  getSitemapHandles,
  removeFromCart,
  updateCartLines,
} from "@/lib/shopify";

function mockFetchOk(data) {
  return vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data }),
  });
}

describe("shopify client", () => {
  beforeEach(() => {
    process.env.SHOPIFY_STORE_DOMAIN = "https://demo-store.myshopify.com/";
    process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN = "test-token";
    process.env.SHOPIFY_API_VERSION = "2026-10";
  });

  it("throws when required environment variables are missing", async () => {
    delete process.env.SHOPIFY_STORE_DOMAIN;
    await expect(getShopInfo()).rejects.toThrow(/Missing required Shopify/);
  });

  it("throws on HTTP non-OK and GraphQL errors", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    await expect(getShopInfo()).rejects.toThrow(/503/);

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ errors: [{ message: "Bad query" }] }),
    });
    await expect(getShopInfo()).rejects.toThrow(/Bad query/);
  });

  it("normalizes domain and fetches shop info with fallback", async () => {
    global.fetch = mockFetchOk({
      shop: { name: "Acme", description: "Quality goods" },
    });
    const shop = await getShopInfo();
    expect(shop).toEqual({ name: "Catalyst Store", description: "Quality goods" });
    expect(global.fetch).toHaveBeenCalledWith(
      "https://demo-store.myshopify.com/api/2026-10/graphql.json",
      expect.objectContaining({
        method: "POST",
        signal: expect.any(AbortSignal),
        headers: expect.objectContaining({
          "X-Shopify-Storefront-Access-Token": "test-token",
        }),
      })
    );

    global.fetch = mockFetchOk({ shop: null });
    expect(await getShopInfo()).toEqual({
      name: "Catalyst Store",
      description: "",
    });

    process.env.SHOPIFY_STORE_NAME = "Custom Shop";
    global.fetch = mockFetchOk({
      shop: { name: "Upstream Name", description: "Test" },
    });
    expect(await getShopInfo()).toEqual({
      name: "Custom Shop",
      description: "Test",
    });
    delete process.env.SHOPIFY_STORE_NAME;
  });

  it("defaults to supported Storefront API version 2026-10 when SHOPIFY_API_VERSION is unset", async () => {
    delete process.env.SHOPIFY_API_VERSION;
    global.fetch = mockFetchOk({ shop: { name: "Acme", description: "" } });
    await getShopInfo();
    expect(global.fetch).toHaveBeenCalledWith(
      "https://demo-store.myshopify.com/api/2026-10/graphql.json",
      expect.any(Object)
    );
  });

  it("fetches and normalizes products for forward and backward pagination", async () => {
    global.fetch = mockFetchOk({
      products: {
        pageInfo: {
          hasNextPage: true,
          hasPreviousPage: false,
          startCursor: "c1",
          endCursor: "c2",
        },
        edges: [
          {
            cursor: "c1",
            node: {
              id: "p1",
              handle: "tee",
              title: "Tee",
              images: { edges: [{ node: { url: "https://cdn.shopify.com/1.jpg" } }] },
              variants: { edges: [{ node: { id: "v1" } }] },
            },
          },
        ],
      },
    });

    const forward = await getProducts({ first: 12, after: "prev", query: "tee" });
    expect(forward.products).toHaveLength(1);
    expect(forward.products[0].images).toHaveLength(1);
    expect(forward.products[0].variants).toHaveLength(1);
    expect(forward.pageInfo.hasNextPage).toBe(true);

    await getProducts({ first: 12, before: "c1", last: 12 });
    const secondCallBody = JSON.parse(global.fetch.mock.calls[1][1].body);
    expect(secondCallBody.variables).toMatchObject({
      first: null,
      after: null,
      last: 12,
      before: "c1",
    });
  });

  it("handles getProductByHandle and getProductRecommendations", async () => {
    expect(await getProductByHandle("")).toBeNull();
    expect(await getProductRecommendations("")).toEqual([]);

    global.fetch = mockFetchOk({
      product: {
        id: "p1",
        handle: "hoodie",
        title: "Hoodie",
        images: { edges: [] },
        variants: { edges: [] },
      },
    });
    const product = await getProductByHandle("hoodie");
    expect(product.title).toBe("Hoodie");

    global.fetch = mockFetchOk({
      productRecommendations: [
        { id: "p2", handle: "cap", title: "Cap", images: { edges: [] }, variants: { edges: [] } },
      ],
    });
    const recs = await getProductRecommendations("p1");
    expect(recs).toHaveLength(1);
    expect(recs[0].handle).toBe("cap");
  });

  it("fetches sitemap handles", async () => {
    global.fetch = mockFetchOk({
      products: { edges: [{ node: { handle: "tee" } }] },
    });
    expect(await getSitemapHandles()).toEqual({
      productHandles: ["tee"],
    });
  });

  it("creates, fetches, updates, and removes cart lines and tags cart-not-found errors", async () => {
    expect(await getCart("")).toBeNull();

    const sampleCart = {
      id: "cart-1",
      checkoutUrl: "https://shop.myshopify.com/checkouts/1",
      totalQuantity: 1,
      cost: { subtotalAmount: { amount: "20.00", currencyCode: "USD" } },
      lines: {
        edges: [
          {
            node: {
              id: "line-1",
              quantity: 1,
              cost: { totalAmount: { amount: "20.00", currencyCode: "USD" } },
              merchandise: {
                id: "v1",
                title: "Small",
                image: null,
                product: {
                  id: "p1",
                  handle: "tee",
                  title: "Tee",
                  featuredImage: { url: "https://cdn.shopify.com/feat.jpg" },
                },
              },
            },
          },
        ],
      },
    };

    global.fetch = mockFetchOk({ cartCreate: { cart: sampleCart, userErrors: [] } });
    const created = await createCart([{ merchandiseId: "v1", quantity: 1 }]);
    expect(created.id).toBe("cart-1");
    expect(created.lines[0].merchandise.image.url).toBe(
      "https://cdn.shopify.com/feat.jpg"
    );

    global.fetch = mockFetchOk({ cart: sampleCart });
    expect((await getCart("cart-1")).totalQuantity).toBe(1);

    global.fetch = mockFetchOk({
      cartLinesUpdate: { cart: sampleCart, userErrors: [] },
    });
    expect((await updateCartLines("cart-1", [{ id: "line-1", quantity: 2 }])).id).toBe("cart-1");

    global.fetch = mockFetchOk({
      cartLinesRemove: { cart: { ...sampleCart, totalQuantity: 0, lines: { edges: [] } }, userErrors: [] },
    });
    expect((await removeFromCart("cart-1", ["line-1"])).totalQuantity).toBe(0);

    // Cart not found userError
    global.fetch = mockFetchOk({
      cartLinesAdd: {
        cart: null,
        userErrors: [{ field: ["cartId"], message: "The specified cart does not exist." }],
      },
    });
    await expect(addToCart("expired", [{ merchandiseId: "v1", quantity: 1 }])).rejects.toMatchObject({
      isCartNotFound: true,
    });

    // Inventory userError should NOT be tagged as cart not found
    global.fetch = mockFetchOk({
      cartLinesAdd: {
        cart: null,
        userErrors: [{ field: ["lines", "0", "quantity"], message: "Only 1 left in stock." }],
      },
    });
    await expect(addToCart("cart-1", [{ merchandiseId: "v1", quantity: 5 }])).rejects.toMatchObject({
      isCartNotFound: false,
      message: "Only 1 left in stock.",
    });
  });
});
