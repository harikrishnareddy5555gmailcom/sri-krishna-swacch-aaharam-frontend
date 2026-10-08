import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, tokenStore, ApiError } from '../api/client';

describe('ApiClient — Performance & Refresh Reliability (Phase 20C.2)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    tokenStore.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('injects Authorization header when token is stored', async () => {
    tokenStore.set('test-token-123');

    const mockResponse = {
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: { user: 'Alice' } }),
    };

    globalThis.fetch = vi.fn().mockImplementation(() => Promise.resolve(mockResponse));

    const res = await apiClient.get<{ user: string }>('/test');
    expect(res.data).toEqual({ user: 'Alice' });

    expect(globalThis.fetch).toHaveBeenCalledOnce();
    const calls = vi.mocked(globalThis.fetch).mock.calls;
    const firstCall = calls[0];
    const calledUrl = firstCall?.[0] as string;
    const calledInit = firstCall?.[1] as RequestInit;
    const headers = calledInit?.headers as Record<string, string>;
    expect(calledUrl).toContain('/test');
    expect(headers['Authorization']).toBe('Bearer test-token-123');
  });

  it('silently refreshes and retries the request when receiving 401', async () => {
    tokenStore.set('expired-token');

    let callCount = 0;
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/auth/refresh')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              data: { accessToken: 'fresh-new-token' },
            }),
        });
      }

      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: () =>
            Promise.resolve({
              success: false,
              error: { code: 'UNAUTHORIZED', message: 'Token expired' },
            }),
        });
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ success: true, data: { status: 'refreshed-success' } }),
      });
    });

    const result = await apiClient.get<{ status: string }>('/protected');
    expect(result.data).toEqual({ status: 'refreshed-success' });
    expect(tokenStore.get()).toBe('fresh-new-token');
    expect(callCount).toBe(2);
  });

  it('deduplicates concurrent 401 refreshes into a single refresh call', async () => {
    tokenStore.set('expired-token');

    let refreshCallCount = 0;
    globalThis.fetch = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      if (url.includes('/auth/refresh')) {
        refreshCallCount++;
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              ok: true,
              status: 200,
              json: () =>
                Promise.resolve({
                  success: true,
                  data: { accessToken: 'single-fresh-token' },
                }),
            });
          }, 20);
        });
      }

      const headers = opts?.headers as Record<string, string> | undefined;
      const isRetried = headers?.['Authorization'] === 'Bearer single-fresh-token';

      if (!isRetried) {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({ success: false, error: { code: 'UNAUTHORIZED' } }),
        });
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ success: true, data: { path: url } }),
      });
    });

    // Launch two concurrent requests simultaneously
    const [res1, res2] = await Promise.all([
      apiClient.get('/endpoint-1'),
      apiClient.get('/endpoint-2'),
    ]);

    expect(res1.success).toBe(true);
    expect(res2.success).toBe(true);
    // Crucial: Only ONE call to /auth/refresh was made
    expect(refreshCallCount).toBe(1);
    expect(tokenStore.get()).toBe('single-fresh-token');
  });

  it('normalizes connection errors when fetch throws network error', async () => {
    globalThis.fetch = vi.fn().mockImplementation(() => Promise.reject(new Error('Failed to fetch')));

    await expect(apiClient.get('/unreachable')).rejects.toThrow(ApiError);
    await expect(apiClient.get('/unreachable')).rejects.toMatchObject({
      code: 'CONNECTION_ERROR',
      statusCode: 0,
    });
  });
});
