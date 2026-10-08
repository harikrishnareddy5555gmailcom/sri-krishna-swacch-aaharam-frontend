/**
 * Cart API Client
 *
 * Typed client for all Cart operations (Guest & Authenticated).
 * Manages guest cart tokens in localStorage and headers.
 */

import { tokenStore } from './client.js';
import type {
  CartSummaryDto,
  AddToCartDto,
  UpdateCartItemDto,
  MergeCartResultDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';
const GUEST_CART_STORAGE_KEY = 'vishkaraa_guest_cart_token';

// ─── Guest Token Management ──────────────────────────────────────────────────

export function getGuestCartToken(): string | null {
  try {
    return localStorage.getItem(GUEST_CART_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setGuestCartToken(token: string): void {
  try {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, token);
  } catch {
    // LocalStorage unavailable
  }
}

export function clearGuestCartToken(): void {
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // LocalStorage unavailable
  }
}

// ─── HTTP Wrapper with Token Synchronization ─────────────────────────────────

async function cartFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const authToken = tokenStore.get();
  const guestToken = getGuestCartToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  if (guestToken) {
    headers['x-guest-cart-token'] = guestToken;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  // Intercept returned guest token from header if newly minted or refreshed
  const returnedGuestToken = response.headers.get('x-guest-cart-token');
  if (returnedGuestToken) {
    setGuestCartToken(returnedGuestToken);
  }

  if (!response.ok) {
    const errorJson = (await response.json().catch(() => ({}))) as {
      message?: string | string[];
      error?: { message?: string };
    };
    const message =
      errorJson?.error?.message ??
      (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
      `Cart request failed with status ${response.status}`;
    throw new Error(message);
  }

  const rawData: unknown = await response.json();
  const result: T =
    rawData && typeof rawData === 'object' && 'data' in rawData
      ? (rawData as { data: T }).data
      : (rawData as T);

  // Also check if payload contains guestToken
  if (result && typeof result === 'object' && 'guestToken' in result) {
    const payloadToken = (result as { guestToken?: string }).guestToken;
    if (payloadToken) {
      setGuestCartToken(payloadToken);
    }
  }

  return result;
}

// ─── Exported Cart API Methods ───────────────────────────────────────────────

/**
 * Fetch or initialize active cart.
 */
export async function getCart(): Promise<CartSummaryDto> {
  return cartFetch<CartSummaryDto>('/cart', { method: 'GET' });
}

/**
 * Add an item to the cart.
 */
export async function addToCart(dto: AddToCartDto): Promise<CartSummaryDto> {
  return cartFetch<CartSummaryDto>('/cart/items', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

/**
 * Update the quantity of a cart item.
 */
export async function updateCartItemQuantity(
  itemId: string,
  quantity: number,
): Promise<CartSummaryDto> {
  const dto: UpdateCartItemDto = { quantity };
  return cartFetch<CartSummaryDto>(`/cart/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

/**
 * Remove an item from the cart.
 */
export async function removeCartItem(itemId: string): Promise<CartSummaryDto> {
  return cartFetch<CartSummaryDto>(`/cart/items/${itemId}`, {
    method: 'DELETE',
  });
}

/**
 * Clear all items from the cart.
 */
export async function clearCart(): Promise<CartSummaryDto> {
  return cartFetch<CartSummaryDto>('/cart', {
    method: 'DELETE',
  });
}

/**
 * Merge an anonymous guest cart into the authenticated user's cart.
 */
export async function mergeGuestCart(guestToken: string): Promise<MergeCartResultDto> {
  const result = await cartFetch<MergeCartResultDto>('/cart/merge', {
    method: 'POST',
    body: JSON.stringify({ guestToken }),
  });
  // Clear the guest token locally after successful merge
  clearGuestCartToken();
  return result;
}
