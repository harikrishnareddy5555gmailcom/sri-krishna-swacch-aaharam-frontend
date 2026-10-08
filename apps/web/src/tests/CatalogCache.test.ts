import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getPublicCategories, clearCategoryClientCache } from '../api/catalog.js';

describe('Phase 19 — Frontend Catalog Client Cache', () => {
  beforeEach(() => {
    clearCategoryClientCache();
    vi.restoreAllMocks();
  });

  it('fetches categories from network on first call and caches them in memory', async () => {
    const mockCategories = [
      { id: 'cat-1', name: 'Ayurvedic Skincare', slug: 'ayurvedic-skincare', status: 'ACTIVE' },
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockCategories),
    } as Response);

    // Call 1: Network call
    const res1 = await getPublicCategories(false);
    expect(res1).toEqual(mockCategories);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Call 2: In-memory cache hit
    const res2 = await getPublicCategories(false);
    expect(res2).toEqual(mockCategories);
    expect(fetchSpy).toHaveBeenCalledTimes(1); // Network not called again!
  });

  it('refetches from network after clearCategoryClientCache() is called', async () => {
    const mockCategories = [{ id: 'cat-1', name: 'Hair Care', slug: 'hair-care', status: 'ACTIVE' }];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCategories),
    } as Response);

    await getPublicCategories(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Clear client cache
    clearCategoryClientCache();

    // Call again: should trigger new network request
    await getPublicCategories(false);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
