/**
 * Catalog API Client
 *
 * Typed fetch wrappers for the Vishkaraa catalog API.
 * Public endpoints: no authentication needed.
 * Admin endpoints: use the authenticated client.
 */
import { apiClient } from './client.js';
import type {
  PublicCategoryDto,
  PublicProductListItem,
  PublicProductDetailDto,
  CatalogSortOption,
  UpsertProductVariantDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

// ─── Public Helpers ────────────────────────────────────────────────────────────

async function publicGet<T>(path: string): Promise<T> {
  const separator = path.includes('?') ? '&' : '?';
  const noCachePath = `${path}${separator}_t=${Date.now()}`;
  const res = await fetch(`${API_BASE}${noCachePath}`, {
    cache: 'no-store',
    headers: {
      'Accept': 'application/json',
    },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(err?.error?.message ?? `API error: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const categoryClientCache = new Map<string, { data: PublicCategoryDto[]; timestamp: number }>();
const CATEGORY_CLIENT_CACHE_TTL_MS = 60_000; // 60 seconds

// ─── Public Catalog API ─────────────────────────────────────────────────────

/**
 * List active categories. Pass tree=true for hierarchical structure.
 * Uses lightweight in-memory client cache (60s TTL) to prevent redundant fetches on navigation.
 */
export async function getPublicCategories(tree = false): Promise<PublicCategoryDto[]> {
  const cacheKey = `categories:${tree}`;
  const cached = categoryClientCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CATEGORY_CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }

  const result = await publicGet<PublicCategoryDto[]>(
    `/catalog/categories${tree ? '?tree=true' : ''}`,
  );
  categoryClientCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
}

/**
 * Convenience helper to fetch hierarchical category tree.
 */
export async function getPublicCategoryTree(): Promise<PublicCategoryDto[]> {
  return getPublicCategories(true);
}

/**
 * Clears the lightweight client-side category cache.
 */
export function clearCategoryClientCache(): void {
  categoryClientCache.clear();
}

/**
 * Get a public category by slug.
 */
export async function getPublicCategoryBySlug(slug: string): Promise<PublicCategoryDto> {
  return publicGet<PublicCategoryDto>(`/catalog/categories/${slug}`);
}

export interface PublicProductsParams {
  page?: number | undefined;
  limit?: number | undefined;
  categoryId?: string | undefined;
  categoryIds?: string[] | string | undefined;
  search?: string | undefined;
  sortBy?: CatalogSortOption | undefined;
}

const productsClientCache = new Map<string, { data: any; timestamp: number }>();
const PRODUCTS_CLIENT_CACHE_TTL_MS = 60_000; // 60 seconds

const productDetailClientCache = new Map<string, { data: PublicProductDetailDto; timestamp: number }>();
const PRODUCT_DETAIL_CLIENT_CACHE_TTL_MS = 60_000; // 60 seconds

export function clearProductsClientCache(): void {
  productsClientCache.clear();
  productDetailClientCache.clear();
}

if (typeof window !== 'undefined') {
  window.addEventListener('catalog:stock-updated', clearProductsClientCache);
  window.addEventListener('storage', (e) => {
    if (e.key === 'sksa_stock_last_updated') {
      clearProductsClientCache();
    }
  });
}

/**
 * List active products with pagination, multi-category filter, search, and server-side sorting.
 */
export async function getPublicProducts(params?: PublicProductsParams): Promise<{
  data: PublicProductListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined && params.page > 0) {
    qs.set('page', String(params.page));
  }
  if (params?.limit !== undefined && params.limit > 0) {
    qs.set('limit', String(params.limit));
  }
  if (params?.categoryId) {
    const trimmed = params.categoryId.trim();
    if (trimmed) qs.set('categoryId', trimmed);
  }
  if (params?.categoryIds) {
    const raw = Array.isArray(params.categoryIds)
      ? params.categoryIds
      : params.categoryIds.split(',');
    const sanitized = raw
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    if (sanitized.length > 0) {
      qs.set('categoryIds', sanitized.join(','));
    }
  }
  if (params?.search) {
    const trimmed = params.search.trim();
    if (trimmed) qs.set('search', trimmed);
  }
  if (params?.sortBy) {
    const trimmed = params.sortBy.trim();
    if (trimmed) qs.set('sortBy', trimmed);
  }
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const cacheKey = `products:${query}`;

  const cached = productsClientCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < PRODUCTS_CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }

  const result = await publicGet<{
    data: PublicProductListItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>(`/catalog/products${query}`);

  productsClientCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
}

/**
 * Get a public product detail by slug (active variants and media).
 */
export async function getPublicProductBySlug(slug: string): Promise<PublicProductDetailDto> {
  const cacheKey = `product:${slug}`;
  const cached = productDetailClientCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < PRODUCT_DETAIL_CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }

  const result = await publicGet<PublicProductDetailDto>(`/catalog/products/${slug}`);
  productDetailClientCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
}

// ─── Admin Catalog API ──────────────────────────────────────────────────────

export async function getAdminCategories(params?: {
  includeArchived?: boolean;
  tree?: boolean;
}): Promise<unknown> {
  const qs = new URLSearchParams();
  if (params?.includeArchived) qs.set('includeArchived', 'true');
  if (params?.tree) qs.set('tree', 'true');
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiClient.get(`/admin/categories${query}`);
  return res.data;
}

export async function createCategory(data: {
  name: string;
  slug: string;
  description?: string | undefined;
  imageUrl?: string | undefined;
  parentId?: string | undefined;
  sortOrder?: number;
  status?: string;
}): Promise<unknown> {
  const res = await apiClient.post('/admin/categories', data);
  return res.data;
}

export async function updateCategory(id: string, data: Record<string, unknown>): Promise<unknown> {
  const res = await apiClient.patch(`/admin/categories/${id}`, data);
  return res.data;
}

export async function archiveCategory(id: string, hard = false): Promise<unknown> {
  const query = hard ? '?hard=true' : '';
  const res = await apiClient.delete(`/admin/categories/${id}${query}`);
  return res.data;
}

export const deleteCategory = archiveCategory;

export async function getAdminProducts(params?: {
  page?: number;
  limit?: number;
  status?: string;
  categoryId?: string;
}): Promise<unknown> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  if (params?.categoryId) qs.set('categoryId', params.categoryId);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiClient.get(`/admin/products${query}`);
  return res.data;
}

export interface InventorySummaryDto {
  count: number;
  lowStockCount: number;
  totalOnHand: number;
  totalAvailable: number;
  totalCommitted?: number;
}

/**
 * GET /api/v1/admin/products/low-stock-count
 * Returns the number of product variants with stock at or below their low-stock threshold.
 * Used by the Dashboard Low Stock Alert card.
 */
export async function adminGetLowStockCount(): Promise<number> {
  const res = await apiClient.get<{ count: number }>('/admin/products/low-stock-count');
  return res.data.count;
}

export async function adminGetInventorySummary(): Promise<InventorySummaryDto> {
  const res = await apiClient.get<InventorySummaryDto>('/admin/products/low-stock-count');
  return res.data;
}


export async function getAdminProductById(id: string): Promise<unknown> {
  const res = await apiClient.get(`/admin/products/${id}`);
  return res.data;
}

export async function createProduct(data: {
  name: string;
  slug?: string;
  shortDescription?: string;
  description?: string;
  categoryId: string;
  brand?: string;
  status?: string;
  images?: string[];
  variants?: UpsertProductVariantDto[];
  metadata?: Record<string, unknown>;
}): Promise<unknown> {
  const res = await apiClient.post('/admin/products', data);
  return res.data;
}

export interface QuickCreateProductInput {
  name: string;
  categoryId: string;
  imageUrl?: string | undefined;
  variants: Array<{
    packageSize: string;
    price: number;
    compareAtPrice?: number | undefined;
    stock?: number | undefined;
  }>;
}

export async function quickCreateProduct(
  data: QuickCreateProductInput,
): Promise<{ id: string; name: string; slug: string }> {
  const res = await apiClient.post<{ id: string; name: string; slug: string }>(
    '/admin/products/quick-create',
    data,
  );
  return res.data;
}

export async function getVariantInventory(variantId: string): Promise<{
  onHand: number;
  reserved: number;
  committed: number;
  available: number;
  lowStockThreshold: number;
}> {
  const res = await apiClient.get(`/admin/inventory/${variantId}`);
  return res.data as {
    onHand: number;
    reserved: number;
    committed: number;
    available: number;
    lowStockThreshold: number;
  };
}

export async function increaseVariantStock(
  variantId: string,
  quantity: number,
  reason = 'Stock addition',
  notes?: string,
): Promise<unknown> {
  const res = await apiClient.post(`/admin/inventory/${variantId}/increase`, {
    quantity,
    reason,
    notes,
    idempotencyKey: `inv-inc-${variantId}-${Date.now()}`,
  });
  return res.data;
}

export async function adjustVariantStock(
  variantId: string,
  delta: number,
  reason: string,
): Promise<unknown> {
  const res = await apiClient.post(`/admin/inventory/${variantId}/adjust`, {
    delta,
    reason,
    idempotencyKey: `inv-adj-${variantId}-${Date.now()}`,
  });
  return res.data;
}

export async function setVariantStock(
  variantId: string,
  quantity: number,
  reason?: string,
): Promise<{ onHand: number; available: number }> {
  const res = await apiClient.post<{ onHand: number; available: number }>(
    `/admin/inventory/${variantId}/set-stock`,
    {
      quantity,
      reason: reason || (quantity === 0 ? 'Marked out of stock' : `Stock updated to ${quantity}`),
      idempotencyKey: `inv-set-${variantId}-${Date.now()}`,
    },
  );
  broadcastStockUpdate(variantId, quantity);
  return res.data;
}

let catalogChannel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    catalogChannel = new BroadcastChannel('sksa_catalog_channel');
  }
} catch {
  // BroadcastChannel not available in isolated test environments
}

export function broadcastStockUpdate(variantId: string, quantity?: number, price?: number): void {
  try {
    const payload = { variantId, quantity, price, timestamp: Date.now() };
    localStorage.setItem('sksa_stock_last_updated', JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('catalog:stock-updated', { detail: payload }));
    if (catalogChannel) {
      catalogChannel.postMessage(payload);
    }
  } catch {
    // silent fallback for isolated environments
  }
}

export function subscribeToStockUpdates(
  callback: (payload: { variantId: string; quantity?: number; price?: number; timestamp: number }) => void,
): () => void {
  const handler = (e: Event) => {
    const customEvent = e as CustomEvent<{ variantId: string; quantity?: number; price?: number; timestamp: number }>;
    if (customEvent.detail) {
      callback(customEvent.detail);
    }
  };

  const storageHandler = (e: StorageEvent) => {
    if (e.key === 'sksa_stock_last_updated' && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        callback(parsed);
      } catch {}
    }
  };

  const bcHandler = (e: MessageEvent) => {
    if (e.data) {
      callback(e.data);
    }
  };

  window.addEventListener('catalog:stock-updated', handler);
  window.addEventListener('storage', storageHandler);
  if (catalogChannel) {
    catalogChannel.addEventListener('message', bcHandler);
  }

  return () => {
    window.removeEventListener('catalog:stock-updated', handler);
    window.removeEventListener('storage', storageHandler);
    if (catalogChannel) {
      catalogChannel.removeEventListener('message', bcHandler);
    }
  };
}

export async function updateProduct(id: string, data: Record<string, unknown>): Promise<unknown> {
  const res = await apiClient.put(`/admin/products/${id}`, data);
  return res.data;
}

export async function publishProduct(id: string): Promise<unknown> {
  const res = await apiClient.patch(`/admin/products/${id}/publish`);
  return res.data;
}

export async function archiveProduct(id: string): Promise<unknown> {
  const res = await apiClient.delete(`/admin/products/${id}`);
  return res.data;
}

export async function createVariant(
  productId: string,
  data: {
    name: string;
    sku: string;
    price: number;
    compareAtPrice?: number;
    currency?: string;
    sortOrder?: number;
    attributes?: Record<string, string>;
  },
): Promise<unknown> {
  const res = await apiClient.post(`/admin/products/${productId}/variants`, data);
  return res.data;
}

export async function updateVariant(
  productId: string,
  variantId: string,
  data: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(`/admin/products/${productId}/variants/${variantId}`, data);
  return res.data;
}

export async function deleteVariant(productId: string, variantId: string): Promise<unknown> {
  const res = await apiClient.delete(`/admin/products/${productId}/variants/${variantId}`);
  return res.data;
}

export async function addProductMedia(
  productId: string,
  data: { url: string; altText?: string; isPrimary?: boolean; sortOrder?: number },
): Promise<unknown> {
  const res = await apiClient.post(`/admin/products/${productId}/media`, data);
  return res.data;
}

export async function removeProductMedia(productId: string, mediaId: string): Promise<unknown> {
  const res = await apiClient.delete(`/admin/products/${productId}/media/${mediaId}`);
  return res.data;
}

/**
 * Requests a presigned upload URL from backend for Cloudflare R2 / S3 storage.
 */
export async function getPresignedUploadUrl(data: {
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
}): Promise<{
  uploadUrl: string;
  publicUrl: string;
  storageKey: string;
  expiresInSeconds: number;
}> {
  const res = await apiClient.post<{
    uploadUrl: string;
    publicUrl: string;
    storageKey: string;
    expiresInSeconds: number;
  }>('/admin/products/media/upload-url', data);
  return res.data;
}

/**
 * Uploads a binary file directly to storage via presigned URL.
 */
export async function uploadFileToPresignedUrl(
  uploadUrl: string,
  file: File,
): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  });

  if (!res.ok) {
    throw new Error(`Failed to upload image to storage provider (${res.status} ${res.statusText})`);
  }
}

/**
 * Uploads a file via the backend API directly to Cloudflare R2 / S3 storage.
 * Completely eliminates browser CORS restrictions on 3rd-party S3 buckets.
 */
export async function uploadProductMediaDirect(file: File): Promise<{
  publicUrl: string;
  storageKey: string;
  fileSizeBytes: number;
  contentType: string;
}> {
  const reader = new FileReader();
  const base64Promise = new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file as data URL'));
  });
  reader.readAsDataURL(file);
  const dataBase64 = await base64Promise;

  const res = await apiClient.post<{
    publicUrl: string;
    storageKey: string;
    fileSizeBytes: number;
    contentType: string;
  }>('/admin/products/media/upload-direct', {
    fileName: file.name,
    contentType: file.type,
    dataBase64,
  });

  return res.data;
}

/**
 * Permanently deletes an uploaded media file from Cloudflare R2 / S3 storage.
 */
export async function deleteProductMediaDirect(url: string): Promise<void> {
  if (!url || url.startsWith('data:')) return;
  try {
    await apiClient.post('/admin/products/media/delete-direct', { url });
  } catch (err) {
    console.warn('[Storage] Permanent delete notice:', err);
  }
}

// ─── Price Helpers ──────────────────────────────────────────────────────────

/**
 * Format a paise value to a human-readable currency string.
 * e.g. formatPrice(50000, 'INR') → '₹500.00'
 */
export function formatPrice(paise: number, currency = 'INR'): string {
  const amount = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Convert a product name to a slug.
 * e.g. 'Groundnut Oil' → 'groundnut-oil'
 */
export function nameToSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Convert rupees to paise (for price input).
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Convert paise to rupees (for display in admin forms).
 */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export { calculateDiscountAmount, calculateDiscountPercentage } from '@vishkaraa/shared';

