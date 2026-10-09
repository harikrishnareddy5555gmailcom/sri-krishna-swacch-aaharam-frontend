/* eslint-disable @typescript-eslint/unbound-method */
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrdersPage from '../pages/OrdersPage';
import OrderDetailPage from '../pages/OrderDetailPage';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from '../pages/admin/AdminOrderDetailPage';
import { AuthProvider } from '../auth/AuthContext';
import { PermissionProvider } from '../permissions/PermissionContext';
import { orderApi } from '../api/orders';
import { OrderStatus } from '@vishkaraa/types';

vi.mock('../api/auth.api', () => ({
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

vi.mock('../api/client', () => ({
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

vi.mock('../api/orders', () => ({
  orderApi: {
    getMyOrders: vi.fn(),
    getOrderById: vi.fn(),
    getOrderByNumber: vi.fn(),
    requestCancellation: vi.fn(),
    adminGetOrders: vi.fn(),
    adminGetOrderById: vi.fn(),
    adminUpdateOrderStatus: vi.fn(),
    adminGetOrderSummary: vi.fn().mockResolvedValue({
      confirmed: 1,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      todayRevenuePaise: 0,
      totalOrders: 1,
    }),
  },
}));

vi.mock('../api/shipping', () => ({
  shippingApi: {
    getShipmentsForOrder: vi.fn().mockResolvedValue([]),
  },
  isSafeTrackingUrl: () => true,
}));

vi.mock('../api/invoices', () => ({
  invoiceApi: {
    getInvoiceByOrderId: vi.fn().mockResolvedValue({ id: 'inv-1', invoiceNumber: 'INV-1' }),
  },
}));

const mockOrder = {
  id: 'ord-123',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-1',
  checkoutSessionId: 'sess-1',
  paymentAttemptId: 'pay-att-1',
  status: OrderStatus.CONFIRMED,
  subtotal: 149900,
  tax: 0,
  discount: 0,
  totalAmount: 149900,
  currency: 'INR',
  shipping: {
    name: 'Pooja Hegde',
    phone: '+919876543210',
    line1: '45 Lotus Boulevard',
    line2: 'Apt 302',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400001',
    country: 'IN',
  },
  items: [
    {
      id: 'item-1',
      orderId: 'ord-123',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Kumkumadi Radiance Oil',
      variantName: '30ml',
      productSku: 'KUM-30ML',
      primaryImageUrl: 'https://images.vishkaraa.com/kum.jpg',
      quantity: 1,
      unitPrice: 149900,
      lineTotal: 149900,
      currency: 'INR',
      createdAt: '2026-09-29T10:00:00.000Z',
    },
  ],
  payment: {
    status: 'CAPTURED',
    amount: 149900,
    currency: 'INR',
    paidAt: '2026-09-29T10:00:00.000Z',
  },
  confirmedAt: '2026-09-29T10:00:00.000Z',
  cancelledAt: null,
  createdAt: '2026-09-29T10:00:00.000Z',
  updatedAt: '2026-09-29T10:00:00.000Z',
};

const mockAdminDetail = {
  ...mockOrder,
  customer: {
    id: 'user-1',
    email: 'pooja@example.com',
    firstName: 'Pooja',
    lastName: 'Hegde',
  },
  operationalPayment: {
    paymentAttemptId: 'pay-att-1',
    checkoutSessionId: 'sess-1',
    provider: 'RAZORPAY',
    providerOrderId: 'order_rzp_9999',
    providerPaymentId: 'pay_rzp_8888',
    status: 'CAPTURED',
    amount: 149900,
    currency: 'INR',
    createdAt: '2026-09-29T09:59:00.000Z',
    updatedAt: '2026-09-29T10:00:00.000Z',
  },
  auditTrail: [
    {
      id: 'aud-1',
      action: 'ORDER_FINALIZED',
      actorRole: 'SYSTEM',
      reason: 'Payment captured',
      previousValue: null,
      newValue: '{"status":"CONFIRMED"}',
      createdAt: '2026-09-29T10:00:00.000Z',
    },
  ],
};

function renderWithProviders(ui: React.ReactElement, initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('User Order UI Pages (Phase 08B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user orders list with formatted details and items', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [mockOrder],
      total: 1,
      page: 1,
      limit: 10,
    });

    renderWithProviders(<OrdersPage />);

    expect(screen.getAllByText('Loading order details...').length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('Kumkumadi Radiance Oil')).toBeInTheDocument();
      expect(screen.getAllByText('Confirmed').length).toBeGreaterThan(0);
    });
  });

  it('renders empty state when customer has no orders', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockResolvedValueOnce({
      orders: [],
      total: 0,
      page: 1,
      limit: 10,
    });

    renderWithProviders(<OrdersPage />);

    await waitFor(() => {
      expect(screen.getByText('No orders found')).toBeInTheDocument();
      expect(screen.getByText('Browse Catalog')).toBeInTheDocument();
    });
  });

  it('renders error alert when user order fetch fails', async () => {
    vi.spyOn(orderApi, 'getMyOrders').mockRejectedValueOnce(new Error('Network connectivity lost'));

    renderWithProviders(<OrdersPage />);

    await waitFor(() => {
      expect(screen.getByText('Error loading orders')).toBeInTheDocument();
      expect(screen.getByText('Network connectivity lost')).toBeInTheDocument();
    });
  });

  it('renders order detail page with progression tracker and shipping snapshot', async () => {
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(mockOrder);

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('Order Status')).toBeInTheDocument();
      expect(screen.getByText('Shipping Address')).toBeInTheDocument();
      expect(screen.getByText('45 Lotus Boulevard')).toBeInTheDocument();
      expect(screen.getByText('Payment & Totals')).toBeInTheDocument();
      expect(screen.getByText('Delivery information is provided with your order')).toBeInTheDocument();
    });
  });

  it('filters orders by status when clicking status filter buttons without corrupting results', async () => {
    vi.spyOn(orderApi, 'getMyOrders')
      .mockResolvedValueOnce({
        orders: [mockOrder],
        total: 1,
        page: 1,
        limit: 10,
      })
      .mockResolvedValueOnce({
        orders: [],
        total: 0,
        page: 1,
        limit: 10,
      });

    renderWithProviders(<OrdersPage />);

    await waitFor(() => {
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
    });

    const shippedFilterBtn = screen.getByRole('tab', { name: /^shipped$/i });
    fireEvent.click(shippedFilterBtn);

    await waitFor(() => {
      expect(orderApi.getMyOrders).toHaveBeenCalledWith(1, 10, 'SHIPPED');
      expect(screen.getByText('No orders found')).toBeInTheDocument();
    });
  });

  it('displays cancellation controls for eligible confirmed order and submits cancellation request', async () => {
    vi.spyOn(orderApi, 'getOrderByNumber')
      .mockResolvedValueOnce(mockOrder)
      .mockResolvedValueOnce({
        ...mockOrder,
        cancellationRequestedAt: new Date().toISOString(),
        cancellationReason: 'Need to change delivery address: Changed location',
      });
    vi.spyOn(orderApi, 'requestCancellation').mockResolvedValueOnce({
      id: 'ord-123',
      cancellationRequestedAt: new Date().toISOString(),
    } as unknown as Awaited<ReturnType<typeof orderApi.requestCancellation>>);

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel order/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel order/i }));

    expect(screen.getByText('Cancel Order VN-202609-TEST0001?')).toBeInTheDocument();

    const reasonSelect = screen.getByLabelText(/reason for cancellation/i);
    fireEvent.change(reasonSelect, { target: { value: 'Need to change delivery address' } });

    const notesInput = screen.getByPlaceholderText(/tell us more about your request/i);
    fireEvent.change(notesInput, { target: { value: 'Changed location' } });

    const submitBtn = screen.getByRole('button', { name: /submit cancellation request/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(orderApi.requestCancellation).toHaveBeenCalledWith('ord-123', {
        reason: 'Need to change delivery address: Changed location',
      });
      expect(
        screen.getByText(/cancellation request submitted successfully/i),
      ).toBeInTheDocument();
    });
  });

  it('does NOT render cancellation button when order is already cancelled', async () => {
    const cancelledOrder = {
      ...mockOrder,
      status: OrderStatus.CANCELLED,
      cancelledAt: new Date().toISOString(),
    };
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(cancelledOrder);

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.getByText('Order Cancelled')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /cancel order/i })).not.toBeInTheDocument();
    });
  });
});

describe('Admin Order UI Pages (Phase 08B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders admin orders table with search and customer info', async () => {
    vi.spyOn(orderApi, 'adminGetOrders').mockResolvedValueOnce({
      orders: [
        {
          id: 'ord-123',
          orderNumber: 'VN-202609-TEST0001',
          userId: 'user-1',
          customer: {
            id: 'user-1',
            email: 'pooja@example.com',
            firstName: 'Pooja',
            lastName: 'Hegde',
          },
          status: OrderStatus.CONFIRMED,
          totalAmount: 149900,
          currency: 'INR',
          itemCount: 1,
          shippingCity: 'Mumbai',
          shippingState: 'Maharashtra',
          createdAt: '2026-09-29T10:00:00.000Z',
          confirmedAt: '2026-09-29T10:00:00.000Z',
          cancelledAt: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });

    renderWithProviders(<AdminOrdersPage />);

    await waitFor(() => {
      expect(screen.getByText('Order Management')).toBeInTheDocument();
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('Pooja Hegde')).toBeInTheDocument();
      expect(screen.getByText('pooja@example.com')).toBeInTheDocument();
    });
  });

  it('renders admin detail page with operational payment references and transition controls', async () => {
    vi.spyOn(orderApi, 'adminGetOrderById').mockResolvedValueOnce(mockAdminDetail);

    renderWithProviders(
      <Routes>
        <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
      </Routes>,
      '/admin/orders/ord-123',
    );

    await waitFor(() => {
      expect(screen.getByText('Authorized Operational Payment References')).toBeInTheDocument();
      expect(screen.getByText('RAZORPAY')).toBeInTheDocument();
      expect(screen.getByText('order_rzp_9999')).toBeInTheDocument();
      expect(screen.getByText('pay_rzp_8888')).toBeInTheDocument();
      expect(screen.getByText('Fulfillment & Lifecycle Operations')).toBeInTheDocument();
    });
  });
});
