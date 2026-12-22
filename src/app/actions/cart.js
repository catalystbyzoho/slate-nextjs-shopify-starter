"use server";

import { cookies } from "next/headers";
import {
  addToCart,
  createCart,
  removeFromCart,
  updateCartLines,
} from "@/lib/shopify";
import { CART_COOKIE_NAME, toPublicCart } from "@/lib/cart";

function setCartCookie(cookieStore, cartId) {
  cookieStore.set(CART_COOKIE_NAME, cartId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
}

export async function addItemAction({ merchandiseId, quantity = 1 }) {
  if (!merchandiseId) {
    return { ok: false, error: "Please select a product variant." };
  }

  const rawQuantity = Number(quantity);
  const safeQuantity = Number.isFinite(rawQuantity)
    ? Math.max(1, Math.min(99, Math.trunc(rawQuantity)))
    : 1;

  try {
    const cookieStore = await cookies();
    const existingCartId = cookieStore.get(CART_COOKIE_NAME)?.value;

    let cart = null;
    if (existingCartId) {
      try {
        cart = await addToCart(existingCartId, [
          { merchandiseId, quantity: safeQuantity },
        ]);
      } catch (err) {
        if (err?.isCartNotFound) {
          cookieStore.delete(CART_COOKIE_NAME);
          cart = null;
        } else {
          throw err;
        }
      }
    }

    if (!cart) {
      cart = await createCart([{ merchandiseId, quantity: safeQuantity }]);
    }

    if (cart?.id) {
      setCartCookie(cookieStore, cart.id);
    }

    return { ok: true, cart: toPublicCart(cart) };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Could not add item to cart.",
    };
  }
}

export async function updateItemQuantityAction({ lineId, quantity }) {
  if (!lineId) {
    return { ok: false, error: "Invalid cart item." };
  }

  const nextQuantity = Number(quantity);
  if (!Number.isFinite(nextQuantity)) {
    return { ok: false, error: "Invalid quantity." };
  }

  const normalizedQuantity = Math.trunc(nextQuantity);

  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!cartId) {
      return { ok: false, error: "Your cart session has expired." };
    }

    const cart =
      normalizedQuantity <= 0
        ? await removeFromCart(cartId, [lineId])
        : await updateCartLines(cartId, [
            { id: lineId, quantity: Math.min(99, normalizedQuantity) },
          ]);

    if (!cart) {
      cookieStore.delete(CART_COOKIE_NAME);
    }

    return { ok: true, cart: toPublicCart(cart) };
  } catch (error) {
    if (error?.isCartNotFound) {
      const cookieStore = await cookies();
      cookieStore.delete(CART_COOKIE_NAME);
      return { ok: true, cart: null };
    }
    return {
      ok: false,
      error: error?.message || "Could not update item quantity.",
    };
  }
}

export async function removeItemAction({ lineId }) {
  if (!lineId) {
    return { ok: false, error: "Invalid cart item." };
  }

  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!cartId) {
      return { ok: false, error: "Your cart session has expired." };
    }

    const cart = await removeFromCart(cartId, [lineId]);
    if (!cart) {
      cookieStore.delete(CART_COOKIE_NAME);
    }

    return { ok: true, cart: toPublicCart(cart) };
  } catch (error) {
    if (error?.isCartNotFound) {
      const cookieStore = await cookies();
      cookieStore.delete(CART_COOKIE_NAME);
      return { ok: true, cart: null };
    }
    return {
      ok: false,
      error: error?.message || "Could not remove item from cart.",
    };
  }
}
