import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  parseBuyNowParams,
  buildBuyNowQuery,
  checkoutApi,
} from '../api/checkout';
import { tokenStore } from '../api/client';

describe('Checkout API Client & Buy Now URL Helpers', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    tokenStore.set('mock-auth-token');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  });

  describe('parseBuyNowParams', () => {
    it('returns isBuyNow: false for empty or non-buyNow search query', () => {
      expect(parseBuyNowParams('')).toEqual({ isBuyNow: false, isValid: false });
      expect(parseBuyNowParams('?sort=price')).toEqual({ isBuyNow: false, isValid: false });
      expect(parseBuyNowParams('?category=oils')).toEqual({ isBuyNow: false, isValid: false });
    });

    it('parses valid complete Buy Now parameters with variantId', () => {
      const res = parseBuyNowParams('?buyNow=1&productId=p-123&variantId=v-456&quantity=3');
      expect(res.isBuyNow).toBe(true);
      expect(res.isValid).toBe(true);
      expect(res.productId).toBe('p-123');
      expect(res.productVariantId).toBe('v-456');
      expect(res.quantity).toBe(3);
      expect(res.item).toEqual({
        productId: 'p-123',
        productVariantId: 'v-456',
        quantity: 3,
      });
    });

    it('supports productVariantId as alias for variantId', () => {
      const res = parseBuyNowParams('?buyNow=true&productId=p-123&productVariantId=v-789');
      expect(res.isBuyNow).toBe(true);
      expect(res.isValid).toBe(true);
      expect(res.productVariantId).toBe('v-789');
      expect(res.quantity).toBe(1); // default quantity
    });

    it('rejects incomplete Buy Now intent missing variantId', () => {
      const res = parseBuyNowParams('?buyNow=1&productId=p-123');
      expect(res.isBuyNow).toBe(true);
      expect(res.isValid).toBe(false);
      expect(res.error).toContain('Incomplete Buy Now parameters');
    });

    it('rejects incomplete Buy Now intent missing productId', () => {
      const res = parseBuyNowParams('?buyNow=1&variantId=v-456');
      expect(res.isBuyNow).toBe(true);
      expect(res.isValid).toBe(false);
      expect(res.error).toContain('Incomplete Buy Now parameters');
    });

    it('rejects invalid or malformed quantities', () => {
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=0').isValid).toBe(false);
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=-5').isValid).toBe(false);
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=abc').isValid).toBe(false);
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=25').isValid).toBe(false);
      // Strict integer checks: decimals, empty string, and trailing characters must be rejected
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=1.5').isValid).toBe(false);
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=2abc').isValid).toBe(false);
      expect(parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1&quantity=').isValid).toBe(false);
    });

    it('safely defaults to quantity 1 when quantity is omitted from URL', () => {
      const res = parseBuyNowParams('?buyNow=1&productId=p-1&variantId=v-1');
      expect(res.isBuyNow).toBe(true);
      expect(res.isValid).toBe(true);
      expect(res.quantity).toBe(1);
    });
  });

  describe('buildBuyNowQuery', () => {
    it('constructs correct query string and clamps quantity', () => {
      expect(buildBuyNowQuery('prod-1', 'var-1', 2)).toBe(
        '?buyNow=1&productId=prod-1&variantId=var-1&quantity=2',
      );
      expect(buildBuyNowQuery('prod-1', 'var-1', 0)).toBe(
        '?buyNow=1&productId=prod-1&variantId=var-1&quantity=1',
      );
      expect(buildBuyNowQuery('prod-1', 'var-1', 99)).toBe(
        '?buyNow=1&productId=prod-1&variantId=var-1&quantity=20',
      );
    });
  });

  describe('checkoutApi.initializeCheckout', () => {
    it('sends buyNowItem payload when initializing Buy Now checkout', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              id: 'chk-bn-1',
              cartId: null,
              totalItems: 1,
              items: [],
            },
          }),
      });
      globalThis.fetch = mockFetch;

      const result = await checkoutApi.initializeCheckout({
        buyNowItem: {
          productId: 'prod-sesame-1',
          productVariantId: 'var-1000ml',
          quantity: 2,
        },
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toContain('/checkout');
      expect(init.method).toBe('POST');
      const body = JSON.parse(init.body as string) as Record<string, unknown>;
      expect(body).toEqual({
        buyNowItem: {
          productId: 'prod-sesame-1',
          productVariantId: 'var-1000ml',
          quantity: 2,
        },
      });
      expect(result.id).toBe('chk-bn-1');
      expect(result.cartId).toBeNull();
    });

    it('sends empty body when initializing standard cart checkout without arguments', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              id: 'chk-cart-1',
              cartId: 'cart-1',
              totalItems: 3,
              items: [],
            },
          }),
      });
      globalThis.fetch = mockFetch;

      const result = await checkoutApi.initializeCheckout();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
      const body = JSON.parse(init.body as string) as Record<string, unknown>;
      expect(body).toEqual({});
      expect(result.cartId).toBe('cart-1');
    });
  });
});
