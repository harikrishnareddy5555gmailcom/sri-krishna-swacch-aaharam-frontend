import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DashboardPage from '../pages/DashboardPage.js';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import { WishlistProvider } from '../wishlist/WishlistContext.js';
import { orderApi } from '../api/orders.js';
import { OrderStatus, type OrderDto } from '@vishkaraa/types';

vi.mock('../api/orders.js', () => ({
  orderApi: {
    getMyOrders: vi.fn(),
  },
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({ data: { allowed: [], denied: [] } });
      }
      if (url === '/me/features') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: {} });
    }),
  },
  tokenStore: {
    get: () => 'mock-token',
    set: vi.fn(),
    clear: vi.fn(),
  },
}));

const { mockUser } = vi.hoisted(() => ({
  mockUser: {
    id: 'user-cust-1',
    email: 'customer@vishkaraa.local',
    firstName: 'Pooja',
    lastName: 'Hegde',
    role: 'USER',
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: mockUser,
    }),
  },
}));

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthProvider>
        <PermissionProvider>
          <WishlistProvider>
            <DashboardPage />
          </WishlistProvider>
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('DashboardPage (Phase 20F.2 Corrections)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders welcome identity and does not render duplicate NotificationBell', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [],
      total: 0,
      page: 1,
      limit: 3,
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Namaste, Pooja!')).toBeInTheDocument();
      expect(screen.getByText('customer@vishkaraa.local')).toBeInTheDocument();
    });

    // NotificationBell should not be in the page body (only in global Header)
    expect(screen.queryByTestId('notification-bell-page')).not.toBeInTheDocument();
  });

  it('renders Security & Password shortcut linking to profile password section without claiming active status', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [],
      total: 0,
      page: 1,
      limit: 3,
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Security & Password')).toBeInTheDocument();
      expect(screen.getByText('Manage Credentials →')).toBeInTheDocument();
    });

    const securityLink = screen.getByRole('link', { name: /Security & Password/i });
    expect(securityLink).toHaveAttribute('href', '/profile#password');
    expect(screen.queryByText('Active ✓')).not.toBeInTheDocument();
  });

  it('renders neutral delivery wording in promotional banner without unverified claims', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [],
      total: 0,
      page: 1,
      limit: 3,
    });

    renderDashboard();

    await waitFor(() => {
      expect(
        screen.getByText(/Delivery information is provided with your order\./i),
      ).toBeInTheDocument();
    });

    expect(screen.queryByText(/Free delivery on orders over/i)).not.toBeInTheDocument();
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20F.3: Part B — Dashboard First-Time Customer Experience
   * ────────────────────────────────────────────────────────────────────────── */

  it('renders welcoming empty state with Explore Products link when customer has no orders', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [],
      total: 0,
      page: 1,
      limit: 3,
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Welcome to Sri Krishna Swacch Aaharam')).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Your order tracking, receipts, and transit updates will appear right here once you make your first purchase\./i),
    ).toBeInTheDocument();

    const exploreBtn = screen.getByRole('link', { name: /explore products/i });
    expect(exploreBtn).toBeInTheDocument();
    expect(exploreBtn).toHaveAttribute('href', '/products');

    // Recent order tracker should NOT be displayed
    expect(screen.queryByText('Latest Order Tracker')).not.toBeInTheDocument();

    // Total orders should be 0
    expect(document.getElementById('dashboard-total-orders-count')).toHaveTextContent('0');
  });

  it('preserves existing real order tracker and details when orders exist', async () => {
    const mockOrder: OrderDto = {
      id: 'ord-123',
      orderNumber: 'VN-202609-TEST0001',
      userId: 'user-cust-1',
      checkoutSessionId: 'sess-1',
      paymentAttemptId: 'pay-1',
      status: OrderStatus.CONFIRMED,
      subtotal: 149900,
      tax: 0,
      discount: 0,
      totalAmount: 149900,
      currency: 'INR',
      shipping: {
        name: 'Pooja Hegde',
        phone: '+919876543210',
        line1: '12 Green Way',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
      items: [
        {
          id: 'item-1',
          orderId: 'ord-123',
          productId: 'prod-1',
          variantId: 'var-1',
          productName: 'Cold Pressed Sesame Oil',
          variantName: '1 Litre',
          productSku: 'SESAME-1L',
          primaryImageUrl: null,
          quantity: 1,
          unitPrice: 149900,
          lineTotal: 149900,
          currency: 'INR',
          createdAt: new Date().toISOString(),
        },
      ],
      confirmedAt: new Date().toISOString(),
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [mockOrder],
      total: 1,
      page: 1,
      limit: 3,
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Latest Order Tracker')).toBeInTheDocument();
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('CONFIRMED')).toBeInTheDocument();
    });

    const trackLink = screen.getByRole('link', { name: /view & track order/i });
    expect(trackLink).toBeInTheDocument();
    expect(trackLink).toHaveAttribute('href', '/orders/VN-202609-TEST0001');

    // Welcoming empty state should NOT be rendered when orders exist
    expect(screen.queryByText('Welcome to Vishkaraa Naturals')).not.toBeInTheDocument();
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20F.3: Part C — Dashboard Error Recovery
   * ────────────────────────────────────────────────────────────────────────── */

  it('renders clear error message and retry button when order API fails, without showing zero orders', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockRejectedValueOnce(new Error('Network gateway timeout'));

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Unable to Load Orders')).toBeInTheDocument();
      expect(screen.getByText('Network gateway timeout')).toBeInTheDocument();
    });

    // A failed request must NOT be displayed as zero orders or show the first-time welcome state
    expect(screen.queryByText('Welcome to Vishkaraa Naturals')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();

    // Total orders metric should show fallback dash "—" instead of "0"
    expect(document.getElementById('dashboard-total-orders-count')).toHaveTextContent('—');
  });

  it('allows user-controlled retry that recovers into order tracker on success and prevents duplicate requests', async () => {
    const mockOrder: OrderDto = {
      id: 'ord-retry-1',
      orderNumber: 'VN-202610-RETRY001',
      userId: 'user-cust-1',
      checkoutSessionId: 'sess-2',
      paymentAttemptId: 'pay-2',
      status: OrderStatus.CONFIRMED,
      subtotal: 99900,
      tax: 0,
      discount: 0,
      totalAmount: 99900,
      currency: 'INR',
      shipping: {
        name: 'Pooja Hegde',
        phone: '+919876543210',
        line1: '12 Green Way',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
      items: [],
      confirmedAt: new Date().toISOString(),
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    type OrderListResponse = Awaited<ReturnType<typeof orderApi.getMyOrders>>;
    let resolveRetry: (value: OrderListResponse) => void = () => {};
    const retryPromise = new Promise<OrderListResponse>((resolve) => {
      resolveRetry = resolve;
    });

    const getMyOrdersSpy = vi.spyOn(orderApi, 'getMyOrders')
      .mockRejectedValueOnce(new Error('Failed to fetch orders'))
      .mockImplementationOnce(() => retryPromise);

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Failed to fetch orders')).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole('button', { name: /try again/i });
    expect(retryBtn).toBeEnabled();

    // Click retry
    fireEvent.click(retryBtn);

    // Verify retry in-flight state: button disabled and labeled "Retrying…"
    await waitFor(() => {
      expect(retryBtn).toBeDisabled();
      expect(screen.getByText(/retrying/i)).toBeInTheDocument();
    });

    // Attempt duplicate clicks during in-flight retry
    fireEvent.click(retryBtn);
    fireEvent.click(retryBtn);

    // Ensure getMyOrders was called only once for initial render + once for retry (total 2)
    expect(getMyOrdersSpy).toHaveBeenCalledTimes(2);

    // Resolve retry with order data
    resolveRetry({
      orders: [mockOrder],
      total: 1,
      page: 1,
      limit: 3,
    });

    await waitFor(() => {
      expect(screen.getByText('VN-202610-RETRY001')).toBeInTheDocument();
      expect(screen.getByText('Latest Order Tracker')).toBeInTheDocument();
    });

    // Error alert is removed
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('order tracker link navigates to the specific order detail page', async () => {
    const mockOrder: OrderDto = {
      id: 'ord-123',
      orderNumber: 'VN-202609-TEST0001',
      userId: 'user-cust-1',
      checkoutSessionId: 'sess-1',
      paymentAttemptId: 'pay-1',
      status: OrderStatus.CONFIRMED,
      subtotal: 149900,
      tax: 0,
      discount: 0,
      totalAmount: 149900,
      currency: 'INR',
      shipping: {
        name: 'Pooja Hegde',
        phone: '+919876543210',
        line1: '12 Green Way',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
      items: [
        {
          id: 'item-1',
          orderId: 'ord-123',
          productId: 'prod-1',
          variantId: 'var-1',
          productName: 'Cold Pressed Sesame Oil',
          variantName: '1 Litre',
          productSku: 'SESAME-1L',
          primaryImageUrl: null,
          quantity: 1,
          unitPrice: 149900,
          lineTotal: 149900,
          currency: 'INR',
          createdAt: new Date().toISOString(),
        },
      ],
      confirmedAt: new Date().toISOString(),
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [mockOrder],
      total: 1,
      page: 1,
      limit: 3,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <PermissionProvider>
            <WishlistProvider>
              <Routes>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route
                  path="/orders/:orderNumber"
                  element={<div data-testid="order-detail-destination">Order Detail View</div>}
                />
              </Routes>
            </WishlistProvider>
          </PermissionProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
    });

    const trackLink = screen.getByRole('link', { name: /view & track order/i });
    fireEvent.click(trackLink);

    await waitFor(() => {
      expect(screen.getByTestId('order-detail-destination')).toBeInTheDocument();
    });
  });
});

