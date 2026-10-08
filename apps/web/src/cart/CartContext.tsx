import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CartSummaryDto } from '@vishkaraa/types';
import {
  getCart,
  addToCart as apiAddToCart,
  updateCartItemQuantity as apiUpdateQuantity,
  removeCartItem as apiRemoveItem,
  clearCart as apiClearCart,
  mergeGuestCart,
  getGuestCartToken,
} from '../api/cart.js';
import { useAuth } from '../auth/AuthContext.js';

interface CartContextValue {
  cart: CartSummaryDto | null;
  itemCount: number;
  loading: boolean;
  error: string | null;
  addToCart: (productId: string, productVariantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [cart, setCart] = useState<CartSummaryDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCart = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      const data = await getCart();
      setCart(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, []);

  // 1. Initial cart load and guest-to-user auto-merge on authentication
  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    async function initializeCart(): Promise<void> {
      try {
        setLoading(true);
        const guestToken = getGuestCartToken();

        // If authenticated and a guest token exists in storage, merge it into user cart
        if (isAuthenticated && guestToken) {
          try {
            const mergeResult = await mergeGuestCart(guestToken);
            if (isMounted) {
              setCart(mergeResult.cart);
              setLoading(false);
              return;
            }
          } catch (mergeErr) {
            console.warn('Auto-merge failed, fetching regular cart:', mergeErr);
          }
        }

        const currentCart = await getCart();
        if (isMounted) {
          setCart(currentCart);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError((err as Error).message);
          setLoading(false);
        }
      }
    }

    void initializeCart();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, authLoading]);

  // 2. Add Item
  const handleAddToCart = useCallback(
    async (productId: string, productVariantId: string, quantity = 1): Promise<void> => {
      try {
        setError(null);
        const updatedCart = await apiAddToCart({
          productId,
          productVariantId,
          quantity,
        });
        setCart(updatedCart);
      } catch (err) {
        const msg = (err as Error).message || 'Failed to add item to cart';
        setError(msg);
        throw err;
      }
    },
    [],
  );

  // 3. Update Quantity
  const handleUpdateQuantity = useCallback(
    async (itemId: string, quantity: number): Promise<void> => {
      try {
        setError(null);
        const updatedCart = await apiUpdateQuantity(itemId, quantity);
        setCart(updatedCart);
      } catch (err) {
        const msg = (err as Error).message || 'Failed to update item quantity';
        setError(msg);
        throw err;
      }
    },
    [],
  );

  // 4. Remove Item
  const handleRemoveItem = useCallback(async (itemId: string): Promise<void> => {
    try {
      setError(null);
      const updatedCart = await apiRemoveItem(itemId);
      setCart(updatedCart);
    } catch (err) {
      const msg = (err as Error).message || 'Failed to remove item from cart';
      setError(msg);
      throw err;
    }
  }, []);

  // 5. Clear Cart
  const handleClearCart = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      const updatedCart = await apiClearCart();
      setCart(updatedCart);
    } catch (err) {
      const msg = (err as Error).message || 'Failed to clear cart';
      setError(msg);
      throw err;
    }
  }, []);

  const itemCount = cart ? cart.totalItems : 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        loading,
        error,
        addToCart: handleAddToCart,
        updateQuantity: handleUpdateQuantity,
        removeItem: handleRemoveItem,
        clearCart: handleClearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

export function useCartSafe(): CartContextValue | null {
  return useContext(CartContext);
}
