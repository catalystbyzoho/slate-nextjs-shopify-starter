import "server-only";
import { cookies } from "next/headers";
import { getCart } from "@/lib/shopify";

export const CART_COOKIE_NAME = "shopify_cart_id";

/**
 * Return a browser-safe cart projection that omits the full Storefront cart ID
 * (whose `?key=` secret Shopify treats as a password).
 */
export function toPublicCart(cart) {
  if (!cart) return null;
  const { id: _id, ...publicCart } = cart;
  return publicCart;
}

/**
 * Safely retrieve the current visitor's Shopify cart from the httpOnly cookie.
 * Returns null when no cart cookie exists or if the Shopify cart has expired.
 */
export async function getServerCart() {
  const cookieStore = await cookies();
  const cartId = cookieStore.get(CART_COOKIE_NAME)?.value;

  if (!cartId) {
    return null;
  }

  try {
    return toPublicCart(await getCart(cartId));
  } catch {
    return null;
  }
}
