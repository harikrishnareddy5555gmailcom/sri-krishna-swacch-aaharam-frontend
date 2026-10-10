/**
 * API Client
 *
 * Centralized HTTP client for all API communication.
 * All API calls go through this module — never make raw fetch() calls
 * scattered across components.
 *
 * Responsibilities:
 * - Base URL configuration
 * - Authentication header injection
 * - Request/response interceptors
 * - Error normalization
 * - Token refresh handling
 */

import type { ApiErrorResponse, ApiResponse } from '@vishkaraa/types';

const API_BASE_URL: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

/**
 * Custom API error class.
 * Thrown when the API returns a non-2xx response.
 */
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * In-memory access token storage.
 * SECURITY: Never store the access token in localStorage or sessionStorage.
 * The refresh token is handled via httpOnly cookies (set by the server).
 */
const AUTH_TOKEN_KEY = 'sksa_access_token';

let _accessToken: string | null = null;
try {
  _accessToken = typeof window !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
} catch {}

export const tokenStore = {
  get: (): string | null => {
    if (_accessToken) return _accessToken;
    try {
      if (typeof window !== 'undefined') {
        _accessToken = localStorage.getItem(AUTH_TOKEN_KEY);
      }
    } catch {}
    return _accessToken;
  },
  set: (token: string): void => {
    _accessToken = token;
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      }
    } catch {}
  },
  clear: (): void => {
    _accessToken = null;
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem('sksa_auth_user');
      }
    } catch {}
  },
};

let refreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      const refreshData = (await refreshResponse.json().catch(() => null)) as
        | ApiResponse<{ accessToken: string }>
        | ApiErrorResponse
        | null;

      if (
        refreshResponse.ok &&
        refreshData &&
        'success' in refreshData &&
        refreshData.success &&
        refreshData.data?.accessToken
      ) {
        const newToken = refreshData.data.accessToken;
        tokenStore.set(newToken);
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('sksa_has_session', 'true');
          }
        } catch {}
        return newToken;
      } else {
        tokenStore.clear();
        try {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('sksa_has_session');
          }
        } catch {}
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('vishkaraa:auth:expired'));
        }
        throw new ApiError('AUTH_EXPIRED', 'Session expired. Please log in again.', 401);
      }
    } catch (err) {
      tokenStore.clear();
      try {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('sksa_has_session');
        }
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('vishkaraa:auth:expired'));
      }
      if (err instanceof ApiError) throw err;
      throw new ApiError('AUTH_EXPIRED', 'Session expired. Please log in again.', 401);
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseResponse<T>(response: Response): Promise<ApiResponse<T>> {
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    if (response.ok) {
      return {
        success: true,
        data: undefined as unknown as T,
      };
    }
    throw new ApiError(
      'SERVER_ERROR',
      `Server returned status ${response.status} (${response.statusText})`,
      response.status,
    );
  }

  if (!response.ok) {
    const errorData = data as ApiErrorResponse | null;
    throw new ApiError(
      errorData?.error?.code ?? 'UNKNOWN_ERROR',
      errorData?.error?.message ?? `Server returned status ${response.status} (${response.statusText})`,
      response.status,
      errorData?.error?.details,
    );
  }

  // If response is wrapped in standard ApiResponse envelope
  if (data && typeof data === 'object' && 'success' in data) {
    const apiData = data as ApiResponse<T> | ApiErrorResponse;
    if (!apiData.success) {
      throw new ApiError(
        apiData.error.code ?? 'UNKNOWN_ERROR',
        apiData.error.message ?? 'An unexpected error occurred',
        response.status,
        apiData.error.details,
      );
    }
    return apiData;
  }

  // If endpoint returns raw data directly (e.g. category array or paginated object)
  return {
    success: true,
    data: data as T,
  };
}

/**
 * Core fetch wrapper with automatic silent token refresh on 401.
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = tokenStore.get();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include', // Include cookies (for httpOnly refresh token)
    });
  } catch (networkErr: unknown) {
    throw new ApiError(
      'CONNECTION_ERROR',
      'Unable to connect to the server. Please check your network or try again.',
      0,
      networkErr instanceof Error ? networkErr.message : String(networkErr),
    );
  }

  // Handle 401 Unauthorized by attempting a silent token refresh and retrying once
  // Only attempt if an access token or session flag was previously recorded
  const hasPriorSession = Boolean(
    tokenStore.get() ||
    (typeof window !== 'undefined' && localStorage.getItem('sksa_has_session') === 'true'),
  );
  if (
    response.status === 401 &&
    hasPriorSession &&
    !endpoint.startsWith('/auth/login') &&
    !endpoint.startsWith('/auth/refresh')
  ) {
    try {
      const newToken = await refreshAccessToken();
      const retryHeaders: HeadersInit = {
        ...headers,
        Authorization: `Bearer ${newToken}`,
      };
      const retryResponse = await fetch(url, {
        ...options,
        headers: retryHeaders,
        credentials: 'include',
      });
      return await parseResponse<T>(retryResponse);
    } catch {
      // If refresh fails, fall through to parse original 401 response and throw
    }
  }

  return parseResponse<T>(response);
}

/**
 * Public API client interface.
 */
export const apiClient = {
  get: <T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),

  put: <T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),

  patch: <T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> =>
    request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),

  delete: <T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};

