/**
 * AdminOrdersPage.test.tsx
 *
 * Tests for Phase 2: Orders List Engine Redesign
 * - Tab-based status filtering with live summary badge counts
 * - Single-column card layout displaying order #, customer, destination, total
 * - QuickStatusButton inline transitions (e.g., CONFIRMED -> PROCESSING)
 * - Search and pagination
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage.js';
import { orderApi } from '../api/orders.js';
import { OrderStatus } from '@vishkaraa/types';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import { AuthProvider } from '../auth/AuthContext.js';

vi.mock('../api/auth.api.js', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'admin-1',
        email: 'admin@vishkaraa.local',
        firstName: 'Store',
        lastName: 'Admin',
        role: 'ADMIN',
        permissions: ['ORDERS.VIEW', 'ORDERS.UPDATE', 'ORDERS.CANCEL'],
      },
    }),
  },
}));

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({
          data: {
            allowed: ['ORDERS.VIEW', 'ORDERS.UPDATE', 'ORDERS.CANCEL'],
            denied: [],
          },
        });
      }
      if (url === '/me/features') {
        return Promise.resolve({
          data: [{ key: 'ORDERS', status: 'ACTIVE', isEnabled: true }],
        });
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

vi.mock('../api/orders.js', () => ({
  orderApi: {
    adminGetOrders: vi.fn(),
    adminGetOrderSummary: vi.fn(),
    adminUpdateOrderStatus: vi.fn(),
  },
}));

const mockOrder = {
  id: 'ord-101',
  orderNumber: 'VN-202610-001',
  userId: 'usr-1',
  customer: {
    id: 'usr-1',
    email: 'kavitha@example.com',
    firstName: 'Kavitha',
    lastName: 'Rao',
  },
  status: OrderStatus.CONFIRMED,
  totalAmount: 250000,
  currency: 'INR',
  itemCount: 2,
  shippingCity: 'Bengaluru',
  shippingState: 'Karnataka',
  createdAt: new Date().toISOString(),
  confirmedAt: new Date().toISOString(),
  cancelledAt: null,
};

function renderPage(initialPath = '/admin/orders') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <PermissionProvider>
          <AdminOrdersPage />
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Phase 2: AdminOrdersPage (Orders List Engine)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(orderApi.adminGetOrderSummary).mockResolvedValue({
      confirmed: 4,
      processing: 2,
      shipped: 1,
      delivered: 10,
      cancelled: 0,
      todayRevenuePaise: 500000,
      totalOrders: 17,
    });
    vi.mocked(orderApi.adminGetOrders).mockResolvedValue({
      orders: [mockOrder],
      total: 1,
      page: 1,
      limit: 20,
    });
  });

  it('renders status filter tabs with badge counts from summary API', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Order Management')).toBeInTheDocument();
      expect(document.getElementById('status-tab-CONFIRMED')).toBeInTheDocument();
      expect(document.getElementById('status-tab-PROCESSING')).toBeInTheDocument();
      expect(document.getElementById('status-tab-SHIPPED')).toBeInTheDocument();
      expect(document.getElementById('status-tab-DELIVERED')).toBeInTheDocument();
    });

    // Verify tab badges
    await waitFor(() => {
      const confirmedTab = document.getElementById('status-tab-CONFIRMED');
      expect(confirmedTab).toHaveTextContent('4');
    });
  });

  it('renders order card with customer details, order #, and destination', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('VN-202610-001')).toBeInTheDocument();
      expect(screen.getByText('Kavitha Rao')).toBeInTheDocument();
      expect(screen.getByText('kavitha@example.com')).toBeInTheDocument();
      expect(screen.getByText(/Bengaluru, Karnataka/)).toBeInTheDocument();
      expect(screen.getByText(/2 items/)).toBeInTheDocument();
      expect(screen.getByText(/₹2,500.00/)).toBeInTheDocument();
    });
  });

  it('displays QuickStatusButton for CONFIRMED status and triggers transition to PROCESSING', async () => {
    vi.mocked(orderApi.adminUpdateOrderStatus).mockResolvedValue({} as any);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('📦 Start Packing')).toBeInTheDocument();
    });

    const actionBtn = screen.getByText('📦 Start Packing');
    fireEvent.click(actionBtn);

    await waitFor(() => {
      expect(orderApi.adminUpdateOrderStatus).toHaveBeenCalledWith('ord-101', {
        status: OrderStatus.PROCESSING,
        notes: '',
      });
    });
  });

  it('switches filter tab and calls adminGetOrders with selected status', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Order Management')).toBeInTheDocument();
    });

    const packingTab = document.getElementById('status-tab-PROCESSING');
    expect(packingTab).toBeInTheDocument();
    if (packingTab) {
      fireEvent.click(packingTab);
    }

    await waitFor(() => {
      expect(orderApi.adminGetOrders).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'PROCESSING',
        })
      );
    });
  });

  it('renders empty state with clear filter button when no orders match', async () => {
    vi.mocked(orderApi.adminGetOrders).mockResolvedValue({
      orders: [],
      total: 0,
      page: 1,
      limit: 20,
    });

    renderPage('/admin/orders?status=CANCELLED');

    await waitFor(() => {
      expect(screen.getByText(/No orders found matching the current filter/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Clear filter/i })).toBeInTheDocument();
    });
  });
});
