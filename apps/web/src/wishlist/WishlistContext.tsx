import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { WishlistItemDto, AddWishlistItemInput } from '@vishkaraa/types';
import { wishlistApi } from '../api/wishlist.js';
import { useAuth } from '../auth/AuthContext.js';

const GUEST_WISHLIST_KEY = 'sksa_guest_wishlist';
const LEGACY_WISHLIST_KEY = 'vishkaraa_guest_wishlist';

interface GuestWishlistItem extends AddWishlistItemInput {
  id: string;
  createdAt: string;
  product?: {
    id: string;
    title: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    primaryImage?: string | null;
  };
  variant?: {
    id: string;
    name: string;
    packageQuantity: number;
    packageUnit: string;
    sellingPrice: number;
    mrp: number;
    sku: string;
  } | null;
}

interface WishlistContextValue {
  items: (WishlistItemDto | GuestWishlistItem)[];
  count: number;
  loading: boolean;
  error: string | null;
  addToWishlist: (item: AddWishlistItemInput, productPreview?: any) => Promise<void>;
  removeFromWishlist: (id: string, productId?: string) => Promise<void>;
  isWishlisted: (productId: string, variantId?: string) => boolean;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<(WishlistItemDto | GuestWishlistItem)[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const getGuestWishlist = (): GuestWishlistItem[] => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY) || localStorage.getItem(LEGACY_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const saveGuestWishlist = (guestItems: GuestWishlistItem[]): void => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(guestItems));
    } catch {
      // ignore localStorage quota errors
    }
  };

  const refreshWishlist = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setItems(getGuestWishlist());
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const data = await wishlistApi.getWishlist();
      setItems(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    async function init(): Promise<void> {
      setLoading(true);
      if (isAuthenticated) {
        // Sync guest items if any
        const guestItems = getGuestWishlist();
        if (guestItems.length > 0) {
          try {
            const syncPayload: AddWishlistItemInput[] = guestItems.map((g) => ({
              productId: g.productId,
              variantId: g.variantId,
            }));
            const synced = await wishlistApi.syncWishlist(syncPayload);
            localStorage.removeItem(GUEST_WISHLIST_KEY);
            if (isMounted) {
              setItems(synced);
              setLoading(false);
              return;
            }
          } catch (syncErr) {
            console.warn('Guest wishlist sync error:', syncErr);
          }
        }
        try {
          const serverItems = await wishlistApi.getWishlist();
          if (isMounted) setItems(serverItems);
        } catch (fetchErr) {
          if (isMounted) setError((fetchErr as Error).message);
        }
      } else {
        if (isMounted) setItems(getGuestWishlist());
      }
      if (isMounted) setLoading(false);
    }

    void init();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, authLoading]);

  const addToWishlist = useCallback(
    async (input: AddWishlistItemInput, productPreview?: any): Promise<void> => {
      setError(null);
      if (isAuthenticated) {
        try {
          const newItem = await wishlistApi.addToWishlist(input);
          setItems((prev) => {
            const exists = prev.some(
              (i) => i.productId === input.productId && (input.variantId ? i.variantId === input.variantId : true),
            );
            return exists ? prev : [newItem, ...prev];
          });
        } catch (err) {
          setError((err as Error).message || 'Failed to add to wishlist');
          throw err;
        }
      } else {
        const guestItems = getGuestWishlist();
        const exists = guestItems.some(
          (g) => g.productId === input.productId && (input.variantId ? g.variantId === input.variantId : true),
        );
        if (!exists) {
          const newGuestItem: GuestWishlistItem = {
            id: `guest_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            productId: input.productId,
            variantId: input.variantId,
            createdAt: new Date().toISOString(),
            product: productPreview,
          };
          const updated = [newGuestItem, ...guestItems];
          saveGuestWishlist(updated);
          setItems(updated);
        }
      }
    },
    [isAuthenticated],
  );

  const removeFromWishlist = useCallback(
    async (id: string, productId?: string): Promise<void> => {
      setError(null);
      if (isAuthenticated) {
        try {
          await wishlistApi.removeFromWishlist(id);
          setItems((prev) => prev.filter((i) => i.id !== id));
        } catch (err) {
          setError((err as Error).message || 'Failed to remove from wishlist');
          throw err;
        }
      } else {
        const guestItems = getGuestWishlist();
        const updated = guestItems.filter((g) => g.id !== id && (productId ? g.productId !== productId : true));
        saveGuestWishlist(updated);
        setItems(updated);
      }
    },
    [isAuthenticated],
  );

  const isWishlisted = useCallback(
    (productId: string, variantId?: string): boolean => {
      return items.some((i) => {
        if (i.productId !== productId) return false;
        if (variantId && i.variantId) return i.variantId === variantId;
        return true;
      });
    },
    [items],
  );

  return (
    <WishlistContext.Provider
      value={{
        items,
        count: items.length,
        loading,
        error,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

const defaultWishlistValue: WishlistContextValue = {
  items: [],
  count: 0,
  loading: false,
  error: null,
  addToWishlist: async () => {},
  removeFromWishlist: async () => {},
  isWishlisted: () => false,
  refreshWishlist: async () => {},
};

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  return context || defaultWishlistValue;
}
