"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  addItemAction,
  removeItemAction,
  updateItemQuantityAction,
} from "@/app/actions/cart";

const CartContext = createContext(null);

export function CartProvider({ initialCart = null, children }) {
  const [cart, setCart] = useState(initialCart);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [pendingLineIds, setPendingLineIds] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/cart", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && "cart" in data) {
          setCart(data.cart);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const clearError = useCallback(() => setError(null), []);

  const addItem = useCallback(async (merchandiseId, quantity = 1) => {
    setError(null);
    setIsAdding(true);
    try {
      const result = await addItemAction({ merchandiseId, quantity });
      if (result.ok) {
        setCart(result.cart);
        setIsOpen(true);
      } else {
        setError(result.error || "Failed to add item to cart.");
        setIsOpen(true);
      }
    } catch {
      setError("Failed to add item to cart.");
      setIsOpen(true);
    } finally {
      setIsAdding(false);
    }
  }, []);

  const updateQuantity = useCallback(async (lineId, quantity) => {
    setError(null);
    setPendingLineIds((prev) =>
      prev.includes(lineId) ? prev : [...prev, lineId]
    );
    try {
      const result = await updateItemQuantityAction({ lineId, quantity });
      if (result.ok) {
        setCart(result.cart);
      } else {
        setError(result.error || "Failed to update quantity.");
      }
    } catch {
      setError("Failed to update quantity.");
    } finally {
      setPendingLineIds((prev) => prev.filter((id) => id !== lineId));
    }
  }, []);

  const removeItem = useCallback(async (lineId) => {
    setError(null);
    setPendingLineIds((prev) =>
      prev.includes(lineId) ? prev : [...prev, lineId]
    );
    try {
      const result = await removeItemAction({ lineId });
      if (result.ok) {
        setCart(result.cart);
      } else {
        setError(result.error || "Failed to remove item.");
      }
    } catch {
      setError("Failed to remove item.");
    } finally {
      setPendingLineIds((prev) => prev.filter((id) => id !== lineId));
    }
  }, []);

  const totalQuantity = cart?.totalQuantity ?? 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        totalQuantity,
        isOpen,
        setIsOpen,
        openCart,
        closeCart,
        isPending: isAdding,
        pendingLineIds,
        error,
        clearError,
        addItem,
        updateQuantity,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
