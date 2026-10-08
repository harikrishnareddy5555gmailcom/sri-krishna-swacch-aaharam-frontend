import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { getPublicProducts, getPublicCategories, getPublicProductBySlug } from '../api/catalog.js';

describe('Phase 20D.7 Step 3.1 — Catalog API Client Query Serialization', () => {
  let fetchSpy: MockInstance<typeof globalThis.fetch>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ data: [], total: 0, page: 1, limit: 12, totalPages: 0 }),
      } as Response)
    );
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('sends request to /catalog/products without query parameters when params is empty', async () => {
    await getPublicProducts();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toMatch(/\/catalog\/products$/);
  });

  it('serializes multiple category IDs as comma-separated categoryIds parameter', async () => {
    await getPublicProducts({
      categoryIds: ['cat-cooking', 'cat-sesame'],
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('categoryIds')).toBe('cat-cooking,cat-sesame');
    expect(url.searchParams.get('categoryId')).toBeNull();
  });

  it('supports single categoryId parameter for legacy/direct category navigation', async () => {
    await getPublicProducts({
      categoryId: 'cat-groundnut',
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('categoryId')).toBe('cat-groundnut');
    expect(url.searchParams.get('categoryIds')).toBeNull();
  });

  it('serializes search query with trimmed whitespace', async () => {
    await getPublicProducts({
      search: '  sesame oil  ',
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('search')).toBe('sesame oil');
  });

  it('serializes sorting option under sortBy parameter', async () => {
    await getPublicProducts({
      sortBy: 'price_asc',
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('sortBy')).toBe('price_asc');
  });

  it('serializes positive page and limit parameters accurately', async () => {
    await getPublicProducts({
      page: 3,
      limit: 24,
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('page')).toBe('3');
    expect(url.searchParams.get('limit')).toBe('24');
  });

  it('omits empty or whitespace-only values from query parameters', async () => {
    await getPublicProducts({
      search: '   ',
      categoryIds: ['   ', ''],
      page: 0,
      limit: 0,
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toMatch(/\/catalog\/products$/);
  });

  it('safely encodes unexpected and special characters in parameters', async () => {
    await getPublicProducts({
      search: 'cold & pure / extra',
      categoryIds: ['cat-oil&wellness', 'cat-special#1'],
    });

    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.searchParams.get('search')).toBe('cold & pure / extra');
    expect(url.searchParams.get('categoryIds')).toBe('cat-oil&wellness,cat-special#1');
  });

  it('handles getPublicCategories tree parameter', async () => {
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve([]),
    } as Response);

    await getPublicCategories(true);
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    const url = new URL(calledUrl, 'http://localhost');
    expect(url.pathname).toContain('/categories');
    expect(url.searchParams.get('tree')).toBe('true');
  });

  it('handles getPublicProductBySlug correctly', async () => {
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ id: 'p-1', name: 'Sesame', slug: 'sesame' }),
    } as Response);

    await getPublicProductBySlug('pure-sesame-oil');
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain('/catalog/products/pure-sesame-oil');
  });
});
