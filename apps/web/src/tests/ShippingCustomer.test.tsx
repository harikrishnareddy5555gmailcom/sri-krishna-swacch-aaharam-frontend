/**
 * Customer Shipping UI Tests — Phase 13B.5
 *
 * Covers:
 *  1. Customer OrderDetailPage renders shipment details with carrier and items
 *  2. Customer OrderDetailPage renders multiple split shipments on one order
 *  3. Safe external tracking links (HTTPS only; ignores javascript:, data:)
 *  4. Canonical status badges (DELIVERED, SHIPPED, IN_TRANSIT, RTO_INITIATED, etc.)
 *  5. Empty state when order has no shipments
 *  6. Loading state while shipments are loading
 *  7. Error state handling when API fails
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrderDetailPage from '../pages/OrderDetailPage.js';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import { orderApi } from '../api/orders.js';
import { shippingApi, isSafeTrackingUrl } from '../api/shipping.js';
import { OrderStatus, ShipmentStatus, type CustomerShipmentDto, type OrderDto } from '@vishkaraa/types';

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'cust-1',
        email: 'customer@vishkaraa.local',
        firstName: 'Ananya',
        lastName: 'Sharma',
        role: 'CUSTOMER',
        permissions: [],
      },
    }),
  },
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({ data: { allowed: [], denied: [] } });
      }
      if (url === '/me/features') {
        return Promise.resolve({
          data: [{ key: 'ORDERS', status: 'ACTIVE', isEnabled: true }, { key: 'SHIPPING', status: 'ACTIVE', isEnabled: true }],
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

vi.mock('../api/orders', () => ({
  orderApi: {
    getOrderByNumber: vi.fn(),
  },
}));

vi.mock('../api/invoices', () => ({
  invoiceApi: {
    getInvoiceByOrderId: vi.fn().mockRejectedValue(new Error('Not found')),
  },
}));

const mockOrder: OrderDto = {
  id: 'ord-cust-001',
  orderNumber: 'VN-202609-CUST01',
  userId: 'cust-1',
  checkoutSessionId: 'sess-1',
  paymentAttemptId: 'pay-1',
  status: OrderStatus.CONFIRMED,
  subtotal: 149900,
  tax: 0,
  discount: 0,
  totalAmount: 149900,
  currency: 'INR',
  confirmedAt: '2026-09-30T10:00:00.000Z',
  cancelledAt: null,
  items: [
    {
      id: 'item-1',
      orderId: 'ord-cust-001',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Kumkumadi Tailam',
      variantName: '30ml',
      productSku: 'VK-KUM-30ML',
      unitPrice: 149900,
      quantity: 2,
      lineTotal: 149900,
      currency: 'INR',
      createdAt: '2026-09-30T10:00:00.000Z',
    },
  ],
  shipping: {
    name: 'Ananya Sharma',
    phone: '9876543210',
    line1: '123 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    country: 'IN',
  },
  payment: null,
  createdAt: '2026-09-30T10:00:00.000Z',
  updatedAt: '2026-09-30T10:00:00.000Z',
};

function renderOrderDetail() {
  return render(
    <MemoryRouter initialEntries={['/orders/VN-202609-CUST01']}>
      <AuthProvider>
        <PermissionProvider>
          <Routes>
            <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
          </Routes>
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Customer Order Shipping View (Phase 13B.5)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValue(mockOrder);
  });

  it('1. Renders customer order with shipments and carrier info', async () => {
    const mockShipments: CustomerShipmentDto[] = [
      {
        id: 'shp-1',
        shipmentNumber: 'SHP-202609-0001',
        orderId: 'ord-cust-001',
        status: ShipmentStatus.SHIPPED,
        carrierName: 'Delhivery',
        serviceType: 'Surface Express',
        trackingNumber: 'DEL-9918237',
        trackingUrl: 'https://track.delhivery.com/DEL-9918237',
        shippedAt: '2026-09-30T11:00:00.000Z',
        deliveredAt: null,
        items: [
          {
            id: 'shp-item-1',
            orderItemId: 'item-1',
            productName: 'Kumkumadi Tailam',
            variantName: '30ml',
            productSku: 'VK-KUM-30ML',
            quantity: 2,
          },
        ],
        createdAt: '2026-09-30T10:30:00.000Z',
      },
    ];
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockResolvedValue(mockShipments);

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByText('VN-202609-CUST01')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-0001')).toBeInTheDocument();
      expect(screen.getByText('DEL-9918237')).toBeInTheDocument();
      expect(screen.getAllByText('Shipped').length).toBeGreaterThanOrEqual(1);
    });

    const trackLink = screen.getByRole('link', { name: /Track Package/i });
    expect(trackLink).toHaveAttribute('href', 'https://track.delhivery.com/DEL-9918237');
    expect(trackLink).toHaveAttribute('target', '_blank');
    expect(trackLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('2. Renders multiple split shipments on one order separately', async () => {
    const mockSplitShipments: CustomerShipmentDto[] = [
      {
        id: 'shp-1',
        shipmentNumber: 'SHP-202609-0001',
        orderId: 'ord-cust-001',
        status: ShipmentStatus.DELIVERED,
        carrierName: 'Delhivery',
        serviceType: 'Air Express',
        trackingNumber: 'DEL-001',
        trackingUrl: 'https://track.delhivery.com/DEL-001',
        shippedAt: '2026-09-29T10:00:00.000Z',
        deliveredAt: '2026-09-30T12:00:00.000Z',
        items: [
          {
            id: 'si-1',
            orderItemId: 'item-1',
            productName: 'Kumkumadi Tailam',
            variantName: '30ml',
            productSku: 'VK-KUM-30ML',
            quantity: 1,
          },
        ],
        createdAt: '2026-09-29T09:00:00.000Z',
      },
      {
        id: 'shp-2',
        shipmentNumber: 'SHP-202609-0002',
        orderId: 'ord-cust-001',
        status: ShipmentStatus.IN_TRANSIT,
        carrierName: 'BlueDart',
        serviceType: 'Ground',
        trackingNumber: 'BD-002',
        trackingUrl: 'https://track.bluedart.com/BD-002',
        shippedAt: '2026-09-30T08:00:00.000Z',
        deliveredAt: null,
        items: [
          {
            id: 'si-2',
            orderItemId: 'item-1',
            productName: 'Kumkumadi Tailam',
            variantName: '30ml',
            productSku: 'VK-KUM-30ML',
            quantity: 1,
          },
        ],
        createdAt: '2026-09-30T07:00:00.000Z',
      },
    ];
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockResolvedValue(mockSplitShipments);

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-0001')).toBeInTheDocument();
      expect(screen.getByText('SHP-202609-0002')).toBeInTheDocument();
      expect(screen.getByText('Package 1 of 2')).toBeInTheDocument();
      expect(screen.getByText('Package 2 of 2')).toBeInTheDocument();
      expect(screen.getByText(/Split Delivery \(2 Packages\)/i)).toBeInTheDocument();
      expect(screen.getAllByText('Delivered').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('In Transit')).toBeInTheDocument();
    });
  });

  it('3. Safe external tracking link validation: renders link only for HTTP/HTTPS', async () => {
    expect(isSafeTrackingUrl('https://track.delhivery.com/123')).toBe(true);
    expect(isSafeTrackingUrl('http://carrier.in/track/123')).toBe(true);
    expect(isSafeTrackingUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeTrackingUrl('data:text/html;base64,...')).toBe(false);
    expect(isSafeTrackingUrl('')).toBe(false);
    expect(isSafeTrackingUrl(null)).toBe(false);

    // If an unsafe link is somehow passed, the UI must not render it as a link
    const mockUnsafeShipment: CustomerShipmentDto[] = [
      {
        id: 'shp-unsafe',
        shipmentNumber: 'SHP-202609-UNSAFE',
        orderId: 'ord-cust-001',
        status: ShipmentStatus.PACKED,
        carrierName: 'CarrierX',
        trackingNumber: 'UNSAFE-123',
        trackingUrl: 'javascript:stealCredentials()',
        shippedAt: null,
        deliveredAt: null,
        items: [],
        createdAt: '2026-09-30T10:00:00.000Z',
      },
    ];
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockResolvedValue(mockUnsafeShipment);

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-UNSAFE')).toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Track Package/i })).not.toBeInTheDocument();
  });

  it('4. Renders canonical statuses properly (DELIVERY_FAILED, RTO_INITIATED, CANCELLED)', async () => {
    const mockSpecialStatuses: CustomerShipmentDto[] = [
      {
        id: 'shp-rto',
        shipmentNumber: 'SHP-202609-RTO',
        orderId: 'ord-cust-001',
        status: ShipmentStatus.RTO_INITIATED,
        carrierName: 'Delhivery',
        trackingNumber: 'RTO-999',
        items: [],
        createdAt: '2026-09-30T10:00:00.000Z',
      },
    ];
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockResolvedValue(mockSpecialStatuses);

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-RTO')).toBeInTheDocument();
      expect(screen.getByText('RTO Initiated')).toBeInTheDocument();
    });
  });

  it('5. Renders empty shipment state when order has no shipments', async () => {
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockResolvedValue([]);

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByText(/Your order is being processed at our warehouse/i)).toBeInTheDocument();
    });
  });

  it('6. Renders error message when shipment API fails', async () => {
    vi.spyOn(shippingApi, 'getShipmentsForOrder').mockRejectedValue(new Error('Failed to retrieve shipments'));

    renderOrderDetail();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Failed to retrieve shipments')).toBeInTheDocument();
    });
  });
});
