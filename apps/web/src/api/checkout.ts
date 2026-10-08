/**
 * Checkout API Client
 *
 * Typed client for Authoritative Checkout operations.
 * Requires authenticated user.
 */

import { tokenStore } from './client.js';
import type {
  CheckoutSessionDto,
  RevalidateCheckoutResultDto,
  ShippingAddressInput,
  BuyNowItemInput,
  InitializeCheckoutInput,
} from '@vishkaraa/types';

export type { BuyNowItemInput, InitializeCheckoutInput };

export type InitializeCheckoutArgs =
  | string
  | InitializeCheckoutInput
  | undefined;

export interface ParsedBuyNowIntent {
  isBuyNow: boolean;
  productId?: string | undefined;
  productVariantId?: string | undefined;
  quantity?: number | undefined;
  item?: BuyNowItemInput | undefined;
  isValid: boolean;
  error?: string | undefined;
}

/**
 * Parses and strictly validates Buy Now search parameters from a URL query string.
 * Supports buyNow flag with productId, variantId (or productVariantId), and quantity.
 */
export function parseBuyNowParams(search: string): ParsedBuyNowIntent {
  if (!search) {
    return { isBuyNow: false, isValid: false };
  }

  const params = new URLSearchParams(search);
  const buyNowParam = params.get('buyNow');
  const productId = params.get('productId')?.trim();
  const variantId = (params.get('productVariantId') || params.get('variantId'))?.trim();
  const hasQtyParam = params.has('quantity');
  const qtyParam = params.get('quantity')?.trim();

  // If no buyNow indicators exist, this is normal cart checkout
  const hasBuyNowFlag = buyNowParam === '1' || buyNowParam === 'true';
  const hasItemParams = Boolean(productId || variantId);

  if (!hasBuyNowFlag && !hasItemParams && !hasQtyParam) {
    return { isBuyNow: false, isValid: false };
  }

  // If buyNow flag or item params are present, it is an explicit Buy Now intent
  const isBuyNow = true;

  if (!productId || !variantId) {
    return {
      isBuyNow,
      productId: productId || undefined,
      productVariantId: variantId || undefined,
      isValid: false,
      error: 'Incomplete Buy Now parameters. Missing product or package option.',
    };
  }

  let quantity = 1;
  if (hasQtyParam) {
    if (!qtyParam || !/^\d+$/.test(qtyParam)) {
      return {
        isBuyNow,
        productId,
        productVariantId: variantId,
        isValid: false,
        error: 'Invalid quantity specified for Buy Now (must be an integer between 1 and 20).',
      };
    }
    quantity = Number(qtyParam);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
      return {
        isBuyNow,
        productId,
        productVariantId: variantId,
        quantity,
        isValid: false,
        error: 'Invalid quantity specified for Buy Now (must be between 1 and 20).',
      };
    }
  }

  const item: BuyNowItemInput = {
    productId,
    productVariantId: variantId,
    quantity,
  };

  return {
    isBuyNow: true,
    productId,
    productVariantId: variantId,
    quantity,
    item,
    isValid: true,
  };
}

/**
 * Builds a clean Buy Now query string for navigation without exposing commercial secrets.
 */
export function buildBuyNowQuery(
  productId: string,
  productVariantId: string,
  quantity = 1,
): string {
  const params = new URLSearchParams({
    buyNow: '1',
    productId: productId.trim(),
    variantId: productVariantId.trim(),
    quantity: String(Math.max(1, Math.min(quantity, 20))),
  });
  return `?${params.toString()}`;
}

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

async function checkoutFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const authToken = tokenStore.get();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => ({}));
    const message =
      typeof errorBody === 'object' && errorBody !== null && 'message' in errorBody
        ? (errorBody as { message?: string | string[] }).message
        : `Checkout request failed (${response.status})`;
    const formatted = Array.isArray(message) ? message.join(', ') : message;
    throw new Error(formatted ?? 'Checkout request failed');
  }

  const body: unknown = await response.json();
  if (body && typeof body === 'object' && 'data' in body && body.data !== undefined) {
    return (body as { data: T }).data;
  }
  return body as T;
}

export const checkoutApi = {
  /**
   * Initializes or idempotently retrieves an authoritative checkout session.
   * Supports normal cart checkout or dedicated single-item Buy Now checkout.
   */
  async initializeCheckout(args?: InitializeCheckoutArgs): Promise<CheckoutSessionDto> {
    const payload = typeof args === 'string' ? { idempotencyKey: args } : (args ?? {});
    return checkoutFetch<CheckoutSessionDto>('/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Retrieves an existing checkout session by ID.
   */
  async getCheckoutSession(sessionId: string): Promise<CheckoutSessionDto> {
    return checkoutFetch<CheckoutSessionDto>(`/checkout/${sessionId}`, {
      method: 'GET',
    });
  },

  /**
   * Revalidates an active checkout session against live catalog data.
   */
  async revalidateCheckout(sessionId: string): Promise<RevalidateCheckoutResultDto> {
    return checkoutFetch<RevalidateCheckoutResultDto>(
      `/checkout/${sessionId}/revalidate`,
      {
        method: 'POST',
      },
    );
  },

  /**
   * Cancels an active checkout session.
   */
  async cancelCheckout(sessionId: string): Promise<CheckoutSessionDto> {
    return checkoutFetch<CheckoutSessionDto>(`/checkout/${sessionId}/cancel`, {
      method: 'POST',
    });
  },

  /**
   * Updates the shipping address on an active checkout session.
   */
  async updateShippingAddress(
    sessionId: string,
    shippingAddress: ShippingAddressInput,
  ): Promise<CheckoutSessionDto> {
    return checkoutFetch<CheckoutSessionDto>(
      `/checkout/${sessionId}/shipping-address`,
      {
        method: 'PUT',
        body: JSON.stringify(shippingAddress),
      },
    );
  },
};
