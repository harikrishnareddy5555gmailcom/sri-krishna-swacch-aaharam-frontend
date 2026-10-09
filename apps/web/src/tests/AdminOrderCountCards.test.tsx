/**
 * AdminOrderCountCards.test.tsx
 *
 * Tests for Phase 1 Dashboard Command Center:
 * - AdminOrderCountCards live order stat cards
 * - AdminRecentOrdersFeed recent orders feed
 * - Status filter navigation links
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminOrderCountCards } from '../components/admin/AdminOrderCountCards.js';
import { AdminRecentOrdersFeed } from '../components/admin/AdminRecentOrdersFeed.js';
import { orderApi } from '../api/orders.js';
import { OrderStatus } from '@vishkaraa/types';

vi.mock('../api/orders.js', () => ({
  orderApi: {
    adminGetOrderSummary: vi.fn(),
    adminGetOrders: vi.fn(),
  },
}));

describe('Phase 1: Admin Dashboard Command Center', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AdminOrderCountCards', () => {
    it('renders skeleton cards while loading', () => {
      vi.mocked(orderApi.adminGetOrderSummary).mockReturnValue(new Promise(() => {}));

      render(
        <MemoryRouter>
          <AdminOrderCountCards />
        </MemoryRouter>
      );

      expect(document.getElementById('admin-order-count-cards-skeleton')).toBeInTheDocument();
    });

    it('renders order summary cards with accurate counts and revenue', async () => {
      vi.mocked(orderApi.adminGetOrderSummary).mockResolvedValue({
        confirmed: 5,
        processing: 12,
        shipped: 8,
        delivered: 20,
        cancelled: 1,
        todayRevenuePaise: 1250000, // ₹12,500 -> ₹12.5K
        totalOrders: 46,
      });

      render(
        <MemoryRouter>
          <AdminOrderCountCards />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('New Orders')).toBeInTheDocument();
      });

      expect(screen.getByText('5')).toBeInTheDocument();
      expect(screen.getByText('Packing')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Shipped')).toBeInTheDocument();
      expect(screen.getByText('8')).toBeInTheDocument();
      expect(screen.getByText("Today's Revenue")).toBeInTheDocument();
      expect(screen.getByText('₹12.5K')).toBeInTheDocument();
    });

    it('displays action indicator on New Orders when confirmed > 0', async () => {
      vi.mocked(orderApi.adminGetOrderSummary).mockResolvedValue({
        confirmed: 3,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        todayRevenuePaise: 0,
        totalOrders: 3,
      });

      render(
        <MemoryRouter>
          <AdminOrderCountCards />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Action')).toBeInTheDocument();
      });

      const newOrdersLink = screen.getByRole('link', { name: /New Orders/i });
      expect(newOrdersLink).toHaveAttribute('href', '/admin/orders?status=CONFIRMED');
    });

    it('links each card to its corresponding status filter', async () => {
      vi.mocked(orderApi.adminGetOrderSummary).mockResolvedValue({
        confirmed: 0,
        processing: 4,
        shipped: 2,
        delivered: 10,
        cancelled: 0,
        todayRevenuePaise: 50000,
        totalOrders: 16,
      });

      render(
        <MemoryRouter>
          <AdminOrderCountCards />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Packing')).toBeInTheDocument();
      });

      const packingLink = screen.getByRole('link', { name: /Packing/i });
      expect(packingLink).toHaveAttribute('href', '/admin/orders?status=PROCESSING');

      const shippedLink = screen.getByRole('link', { name: /Shipped/i });
      expect(shippedLink).toHaveAttribute('href', '/admin/orders?status=SHIPPED');
    });
  });

  describe('AdminRecentOrdersFeed', () => {
    it('renders recent orders with status badges and customer details', async () => {
      vi.mocked(orderApi.adminGetOrders).mockResolvedValue({
        orders: [
          {
            id: 'ord-101',
            orderNumber: 'VN-202610-A1B2C3',
            userId: 'usr-1',
            customer: {
              id: 'usr-1',
              email: 'rajesh@example.com',
              firstName: 'Rajesh',
              lastName: 'Sharma',
            },
            status: OrderStatus.CONFIRMED,
            totalAmount: 185000,
            currency: 'INR',
            itemCount: 2,
            shippingCity: 'Hyderabad',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'ord-102',
            orderNumber: 'VN-202610-D4E5F6',
            userId: 'usr-2',
            customer: {
              id: 'usr-2',
              email: 'priya@example.com',
              firstName: 'Priya',
              lastName: 'Reddy',
            },
            status: OrderStatus.PROCESSING,
            totalAmount: 95000,
            currency: 'INR',
            itemCount: 1,
            shippingCity: 'Guntur',
            createdAt: new Date().toISOString(),
          },
        ],
        total: 2,
        page: 1,
        limit: 5,
      });

      render(
        <MemoryRouter>
          <AdminRecentOrdersFeed />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('VN-202610-A1B2C3')).toBeInTheDocument();
      });

      expect(screen.getByText(/Rajesh Sharma/i)).toBeInTheDocument();
      expect(screen.getByText('New Order')).toBeInTheDocument();
      expect(screen.getByText('VN-202610-D4E5F6')).toBeInTheDocument();
      expect(screen.getByText(/Priya Reddy/i)).toBeInTheDocument();
      expect(screen.getByText('Packing')).toBeInTheDocument();

      const manageBtn = document.getElementById('btn-view-order-ord-101');
      expect(manageBtn).toHaveAttribute('href', '/admin/orders/ord-101');
    });

    it('renders empty message when no orders exist', async () => {
      vi.mocked(orderApi.adminGetOrders).mockResolvedValue({
        orders: [],
        total: 0,
        page: 1,
        limit: 5,
      });

      render(
        <MemoryRouter>
          <AdminRecentOrdersFeed />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/No orders received yet/i)).toBeInTheDocument();
      });
    });
  });
});
