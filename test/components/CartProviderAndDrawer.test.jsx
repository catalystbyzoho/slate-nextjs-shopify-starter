import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CartProvider, useCart } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";

const mockActions = {
  addItemAction: vi.fn(),
  updateItemQuantityAction: vi.fn(),
  removeItemAction: vi.fn(),
};

vi.mock("@/app/actions/cart", () => ({
  addItemAction: (...args) => mockActions.addItemAction(...args),
  updateItemQuantityAction: (...args) =>
    mockActions.updateItemQuantityAction(...args),
  removeItemAction: (...args) => mockActions.removeItemAction(...args),
}));

function CartTriggerHelper() {
  const { openCart, addItem, totalQuantity } = useCart();
  return (
    <div>
      <span data-testid="total-qty">{totalQuantity}</span>
      <button type="button" onClick={openCart}>
        Open Drawer
      </button>
      <button type="button" onClick={() => addItem("v1", 1)}>
        Trigger Add
      </button>
    </div>
  );
}

const sampleCart = {
  id: "cart-1",
  checkoutUrl: "https://shop.myshopify.com/checkouts/1",
  totalQuantity: 2,
  cost: { subtotalAmount: { amount: "50.00", currencyCode: "USD" } },
  lines: [
    {
      id: "line-1",
      quantity: 1,
      cost: { totalAmount: { amount: "20.00", currencyCode: "USD" } },
      merchandise: {
        id: "v1",
        title: "Small",
        image: { url: "https://cdn.shopify.com/1.jpg", altText: "Tee" },
        product: { handle: "tee", title: "Classic Tee" },
      },
    },
    {
      id: "line-2",
      quantity: 1,
      cost: { totalAmount: { amount: "30.00", currencyCode: "USD" } },
      merchandise: {
        id: "v2",
        title: "Default Title",
        image: null,
        product: { handle: "cap", title: "Cap" },
      },
    },
  ],
};

describe("CartProvider & CartDrawer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ cart: null }),
    });
  });

  it("hydrates cart from /api/cart on mount and renders empty drawer", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ cart: sampleCart }),
    });

    render(
      <CartProvider>
        <CartTriggerHelper />
        <CartDrawer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("total-qty")).toHaveTextContent("2");
    });

    fireEvent.click(screen.getByRole("button", { name: "Open Drawer" }));
    expect(screen.getByText("Classic Tee")).toBeInTheDocument();
    expect(screen.getByText("Small")).toBeInTheDocument();
    expect(screen.getByText("Cap")).toBeInTheDocument();
    expect(screen.queryByText("Default Title")).not.toBeInTheDocument();
    expect(screen.getByText("$50.00")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Proceed to Checkout/i })
    ).toHaveAttribute("href", "https://shop.myshopify.com/checkouts/1");
  });

  it("disables only the updating line while a quantity update is in flight", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ cart: sampleCart }),
    });
    let resolveUpdate;
    mockActions.updateItemQuantityAction.mockReturnValue(
      new Promise((resolve) => {
        resolveUpdate = resolve;
      })
    );

    render(
      <CartProvider initialCart={sampleCart}>
        <CartTriggerHelper />
        <CartDrawer />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open Drawer" }));

    const increaseButtons = screen.getAllByRole("button", {
      name: "Increase quantity",
    });
    fireEvent.click(increaseButtons[0]);

    expect(increaseButtons[0]).toBeDisabled();
    expect(increaseButtons[1]).not.toBeDisabled();

    resolveUpdate({ ok: true, cart: sampleCart });
    await waitFor(() => {
      expect(increaseButtons[0]).not.toBeDisabled();
    });
  });

  it("shows and dismisses error alerts when addItem fails", async () => {
    mockActions.addItemAction.mockResolvedValue({
      ok: false,
      error: "Out of stock",
    });

    render(
      <CartProvider>
        <CartTriggerHelper />
        <CartDrawer />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Trigger Add" }));

    await waitFor(() => {
      expect(screen.getByText("Out of stock")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Out of stock")).not.toBeInTheDocument();
  });

  it("disables checkout when checkoutUrl is not https", () => {
    render(
      <CartProvider
        initialCart={{ ...sampleCart, checkoutUrl: "http://insecure.example" }}
      >
        <CartTriggerHelper />
        <CartDrawer />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open Drawer" }));
    expect(
      screen.getByRole("button", { name: "Checkout Unavailable" })
    ).toBeDisabled();
  });
});
