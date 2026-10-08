/**
 * Frontend Foundation Test
 *
 * Verifies:
 * 1. The App component renders without crashing
 * 2. The HomePage renders the correct heading
 * 3. Auth context initializes correctly
 */
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

// Mock the auth API to prevent real network requests in tests
vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockRejectedValue(new Error('No session')),
    getProfile: vi.fn().mockRejectedValue(new Error('Not authenticated')),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
  },
}));

// Mock health API
vi.mock('../api/health.api', () => ({
  healthApi: {
    check: vi.fn().mockResolvedValue({
      data: {
        status: 'ok',
        version: '0.1.0',
        timestamp: new Date().toISOString(),
        services: { database: 'ok' },
      },
    }),
  },
}));

import { App } from '../app/App';
import HomePage from '../pages/HomePage';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { CartProvider } from '../cart/CartContext';
import { WishlistProvider } from '../wishlist/WishlistContext';

describe('App Foundation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders HomePage without crashing', async () => {
    render(<App />);
    // The heading may take a tick to appear due to suspense/lazy loading
    await waitFor(
      () => {
        expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
      },
      { timeout: 10000 }
    );
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it('renders login link on the HomePage', async () => {
    render(<App />);
    await waitFor(
      () => {
        expect(screen.getByRole('link', { name: /login/i })).toBeTruthy();
      },
      { timeout: 10000 }
    );
  });

  it('scrolls category showcase into view when navigating to #category-showcase anchor hash', async () => {
    const scrollSpy = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollSpy;

    render(
      <MemoryRouter initialEntries={['/#category-showcase']}>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <HomePage />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth' });
      },
      { timeout: 3000 },
    );
  });
});

