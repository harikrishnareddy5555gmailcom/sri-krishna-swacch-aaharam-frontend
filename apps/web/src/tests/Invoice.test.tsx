/**
 * Invoice UI Tests — Phase 12D
 *
 * Covers:
 *  1. InvoiceDetailPage happy path — renders header, seller, buyer, items, totals
 *  2. InvoiceDetailPage loading state
 *  3. InvoiceDetailPage error / invoice unavailable
 *  4. InvoiceDetailPage CANCELLED invoice notice
 *  5. InvoiceDetailPage missing items / no items block
 *  6. OrderDetailPage "View Invoice" button — navigates on success
 *  7. OrderDetailPage "View Invoice" button — shows not-found notice on 404
 *  8. OrderDetailPage — CANCELLED orders do NOT render the View Invoice button
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { PermissionProvider } from '../permissions/PermissionContext';
import InvoiceDetailPage from '../pages/InvoiceDetailPage';
import OrderDetailPage from '../pages/OrderDetailPage';
import { invoiceApi } from '../api/invoices';
import { orderApi } from '../api/orders';
import { type InvoiceDto, InvoiceStatus, OrderStatus } from '@vishkaraa/types';

// ─── Global mocks ─────────────────────────────────────────────────────────────

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'user-1',
        email: 'customer@vishkaraa.local',
        firstName: 'Nandini',
        lastName: 'Patel',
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

vi.mock('../api/invoices', () => ({
  invoiceApi: {
    getInvoiceById: vi.fn(),
    getInvoiceByOrderId: vi.fn(),
    downloadInvoicePdf: vi.fn(),
    adminDownloadInvoicePdf: vi.fn(),
  },
}));

vi.mock('../api/orders', () => ({
  orderApi: {
    getMyOrders: vi.fn(),
    getOrderById: vi.fn(),
    getOrderByNumber: vi.fn(),
    adminGetOrders: vi.fn(),
    adminGetOrderById: vi.fn(),
    adminUpdateOrderStatus: vi.fn(),
  },
}));

vi.mock('../api/shipping', () => ({
  shippingApi: {
    getShipmentsForOrder: vi.fn().mockResolvedValue([]),
  },
  isSafeTrackingUrl: () => true,
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const mockInvoice: InvoiceDto = {
  id: 'inv-abc-123',
  invoiceNumber: 'VN-INV-202609-0001',
  orderId: 'ord-abc-456',
  userId: 'user-1',
  status: InvoiceStatus.ISSUED,
  currency: 'INR',
  subtotal: 149900,
  discountTotal: 0,
  shippingTotal: 0,
  taxTotal: 0,
  grandTotal: 149900,
  billingName: 'Nandini Patel',
  billingPhone: '+919876543210',
  billingLine1: '12 Marigold Lane',
  billingLine2: null,
  billingCity: 'Pune',
  billingState: 'Maharashtra',
  billingPostalCode: '411001',
  billingCountry: 'India',
  billingAddress: null,
  sellerName: 'Vishkaraa Naturals Pvt Ltd',
  sellerAddressLine1: '5th Floor, Ayurveda Tower',
  sellerAddressLine2: 'Koramangala',
  sellerCity: 'Bengaluru',
  sellerState: 'Karnataka',
  sellerPostalCode: '560034',
  sellerCountry: 'India',
  sellerEmail: 'care@vishkaraa.com',
  sellerPhone: '+918000000000',
  sellerGstin: '29AABCV1234R1Z5',
  sellerSnapshot: null,
  customerGstin: null,
  placeOfSupply: null,
  isReverseCharge: false,
  invoiceType: 'TAX_INVOICE',
  issuedAt: '2026-09-29T10:05:00.000Z',
  cancelledAt: null,
  cancelReason: null,
  createdAt: '2026-09-29T10:05:00.000Z',
  updatedAt: '2026-09-29T10:05:00.000Z',
  orderNumber: 'VN-202609-TEST0001',
  items: [
    {
      id: 'inv-item-1',
      invoiceId: 'inv-abc-123',
      orderItemId: 'ord-item-1',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Kumkumadi Radiance Oil',
      variantName: '30ml',
      productSku: 'KUM-30ML',
      quantity: 1,
      unitPrice: 149900,
      discountAmount: 0,
      taxableAmount: 149900,
      taxAmount: 0,
      lineTotal: 149900,
      currency: 'INR',
      hsnSac: null,
      taxRate: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      cessAmount: 0,
      createdAt: '2026-09-29T10:05:00.000Z',
    },
  ],
};

const mockOrder = {
  id: 'ord-abc-456',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-1',
  checkoutSessionId: 'sess-1',
  paymentAttemptId: 'pay-1',
  status: OrderStatus.CONFIRMED,
  subtotal: 149900,
  tax: 0,
  discount: 0,
  totalAmount: 149900,
  currency: 'INR',
  shipping: {
    name: 'Nandini Patel',
    phone: '+919876543210',
    line1: '12 Marigold Lane',
    line2: null,
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    country: 'India',
  },
  items: [
    {
      id: 'ord-item-1',
      orderId: 'ord-abc-456',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Kumkumadi Radiance Oil',
      variantName: '30ml',
      productSku: 'KUM-30ML',
      primaryImageUrl: null,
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function renderWithProviders(ui: React.ReactElement, initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('InvoiceDetailPage (Phase 12D)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockReturnValueOnce(
      new Promise(() => { /* never resolves */ }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    expect(screen.getByRole('status', { name: /loading invoice/i })).toBeInTheDocument();
  });

  it('renders invoice header with invoice number and seller name', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('VN-INV-202609-0001')).toBeInTheDocument();
      expect(screen.getAllByText('Vishkaraa Naturals Pvt Ltd').length).toBeGreaterThan(0);
      expect(screen.getByText('✓ ISSUED')).toBeInTheDocument();
    });
  });

  it('renders billing (Billed To) address from snapshot', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('Nandini Patel')).toBeInTheDocument();
      expect(screen.getByText('12 Marigold Lane')).toBeInTheDocument();
    });
  });

  it('renders line items table with product details', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('Kumkumadi Radiance Oil')).toBeInTheDocument();
      expect(screen.getByText('KUM-30ML')).toBeInTheDocument();
    });
  });

  it('renders grand total in financial summary', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('Grand Total:')).toBeInTheDocument();
      // ₹1,499.00 (149900 paise)
      expect(screen.getAllByText(/₹1,499/).length).toBeGreaterThan(0);
    });
  });

  it('renders link back to the associated order', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      const orderLink = screen.getByRole('link', { name: 'VN-202609-TEST0001' });
      expect(orderLink).toHaveAttribute('href', '/orders/VN-202609-TEST0001');
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20F.3: Invoice Contextual Navigation (Order & Fallback)
   * ────────────────────────────────────────────────────────────────────────── */

  it('renders contextual "← Back to Order Details" navigation pointing to specific order when orderNumber is available', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      const backLink = screen.getByRole('link', { name: /← back to order details/i });
      expect(backLink).toBeInTheDocument();
      expect(backLink).toHaveAttribute('href', '/orders/VN-202609-TEST0001');
      expect(backLink.id).toBe('invoice-back-to-orders');
    });
  });

  it('falls back to /orders when related order number cannot be safely resolved', async () => {
    const { orderNumber: _omitted, ...invoiceWithoutOrderNumber } = mockInvoice;
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(invoiceWithoutOrderNumber);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      const backLink = screen.getByRole('link', { name: /← back to order details/i });
      expect(backLink).toBeInTheDocument();
      expect(backLink).toHaveAttribute('href', '/orders');
      expect(backLink.id).toBe('invoice-back-to-orders');
    });
  });

  it('shows CANCELLED badge and cancellation notice for cancelled invoice', async () => {
    const cancelledInvoice = {
      ...mockInvoice,
      status: InvoiceStatus.CANCELLED,
      cancelledAt: '2026-09-30T09:00:00.000Z',
      cancelReason: 'Customer request',
    };
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(cancelledInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('✗ CANCELLED')).toBeInTheDocument();
      expect(screen.getByText(/Invoice Cancelled:/)).toBeInTheDocument();
      expect(screen.getByText(/Customer request/)).toBeInTheDocument();
    });
  });

  it('shows error state when backend returns an error', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockRejectedValueOnce(
      new Error('Invoice not found or access denied'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/bad-id',
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Invoice Unavailable')).toBeInTheDocument();
      expect(screen.getByText('Invoice not found or access denied')).toBeInTheDocument();
    });
  });

  it('does not render items section when items array is empty', async () => {
    const noItemsInvoice = { ...mockInvoice, items: [] };
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(noItemsInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  it('safely renders when optional variantName, SKU, or HSN/SAC are missing or null', async () => {
    const sparseInvoice: InvoiceDto = {
      ...mockInvoice,
      items: [
        {
          id: 'item-sparse',
          invoiceId: 'inv-abc-123',
          productName: 'Raw Wild Honey',
          variantName: null,
          productSku: '',
          quantity: 1,
          unitPrice: 50000,
          discountAmount: 0,
          taxableAmount: 50000,
          taxAmount: 0,
          lineTotal: 50000,
          currency: 'INR',
          hsnSac: null,
          createdAt: '2026-09-29T10:05:00.000Z',
        },
      ],
    };
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(sparseInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByText('Raw Wild Honey')).toBeInTheDocument();
      expect(screen.getByText('—')).toBeInTheDocument(); // Fallback for SKU
    });
  });

  it('renders Print and Download Invoice buttons on Customer InvoiceDetailPage', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /print invoice/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });
  });

  it('triggers window.print() when Print Invoice button is clicked', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /print invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /print invoice/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('triggers invoiceApi.downloadInvoicePdf when Download PDF button is clicked', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);
    const downloadSpy = vi.spyOn(invoiceApi, 'downloadInvoicePdf').mockResolvedValueOnce(undefined);

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));
    expect(downloadSpy).toHaveBeenCalledWith(mockInvoice.id, mockInvoice.invoiceNumber);
  });

  it('displays error banner without false success when downloadInvoicePdf API rejects', async () => {
    vi.spyOn(invoiceApi, 'getInvoiceById').mockResolvedValueOnce(mockInvoice);
    vi.spyOn(invoiceApi, 'downloadInvoicePdf').mockRejectedValueOnce(
      new Error('Failed to generate PDF on server. Please try again.'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/account/invoices/:invoiceId" element={<InvoiceDetailPage />} />
      </Routes>,
      '/account/invoices/inv-abc-123',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/Failed to generate PDF on server/i)).toBeInTheDocument();
    });
  });
});

describe('OrderDetailPage — View Invoice integration (Phase 12D)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the View Invoice button for a non-cancelled order', async () => {
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(mockOrder);

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view invoice/i })).toBeInTheDocument();
    });
  });

  it('clicking View Invoice navigates to the invoice page on success', async () => {
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(mockOrder);
    vi.spyOn(invoiceApi, 'getInvoiceByOrderId').mockResolvedValueOnce(mockInvoice);

    // We need a second route to verify navigation occurs
    const { getByRole } = render(
      <MemoryRouter initialEntries={['/orders/VN-202609-TEST0001']}>
        <AuthProvider>
          <PermissionProvider>
            <Routes>
              <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
              <Route
                path="/account/invoices/:invoiceId"
                element={<div id="invoice-page-sentinel">Invoice Page</div>}
              />
            </Routes>
          </PermissionProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(getByRole('button', { name: /view invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(getByRole('button', { name: /view invoice/i }));

    await waitFor(() => {
      expect(screen.getByText('Invoice Page')).toBeInTheDocument();
    });
  });

  it('shows "Invoice not yet available" notice when no invoice exists for order', async () => {
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(mockOrder);
    vi.spyOn(invoiceApi, 'getInvoiceByOrderId').mockRejectedValueOnce(
      new Error('Invoice not found'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /view invoice/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Invoice not yet available.')).toBeInTheDocument();
    });
  });

  it('does NOT render View Invoice button for CANCELLED orders', async () => {
    const cancelledOrder = { ...mockOrder, status: OrderStatus.CANCELLED, cancelledAt: '2026-09-30T00:00:00.000Z' };
    vi.spyOn(orderApi, 'getOrderByNumber').mockResolvedValueOnce(cancelledOrder);

    renderWithProviders(
      <Routes>
        <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
      </Routes>,
      '/orders/VN-202609-TEST0001',
    );

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /view invoice/i })).not.toBeInTheDocument();
    });
  });
});
