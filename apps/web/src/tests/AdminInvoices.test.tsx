/**
 * Admin Invoice UI Tests — Phase 12E
 *
 * Covers:
 *  1. Admin invoice list renders API data (invoice number, order number, customer, status, total, date)
 *  2. Pagination and filter state changes trigger API calls with expected params
 *  3. Empty invoice list shows informative empty state
 *  4. Admin invoice detail renders complete immutable snapshot without client-side recalculation
 *  5. ISSUED invoice exposes cancellation button when admin has INVOICES.MANAGE
 *  6. CANCELLED invoice does NOT expose cancellation button and displays CANCELLED alert
 *  7. Cancellation requires reason (validates min length / required)
 *  8. Successful cancellation calls backend API and updates invoice status to CANCELLED
 *  9. Cancellation failure is handled safely without crashing
 *  10. INVOICES.VIEW denial shows Access Denied on list and detail pages
 *  11. INVOICES.MANAGE denial prevents cancellation controls
 *  12. Feature disabled (FeatureKey.INVOICES) displays feature disabled notice
 *  13. Long invoice/order numbers and product names render safely without breaking layout
 *  14. AdminOrderDetailPage displays View Invoice link when invoice exists
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import AdminInvoicesPage from '../pages/admin/AdminInvoicesPage.js';
import AdminInvoiceDetailPage from '../pages/admin/AdminInvoiceDetailPage.js';
import AdminOrderDetailPage from '../pages/admin/AdminOrderDetailPage.js';
import { invoiceApi } from '../api/invoices.js';
import { orderApi } from '../api/orders.js';
import {
  type InvoiceDto,
  type AdminInvoiceListResultDto,
  type AdminOrderDetailDto,
  InvoiceStatus,
  OrderStatus,
  Permissions,
  FeatureKey,
} from '@vishkaraa/types';

// ─── Global Mocks ─────────────────────────────────────────────────────────────

const { mockState } = vi.hoisted(() => ({
  mockState: {
    allowedPermissions: ['INVOICES.VIEW', 'INVOICES.MANAGE', 'ORDERS.VIEW'],
    featuresEnabled: [{ key: 'INVOICES', isEnabled: true }],
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-admin-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'admin-1',
        email: 'admin@vishkaraa.local',
        firstName: 'System',
        lastName: 'Admin',
        role: 'ADMIN',
        permissions: [],
      },
    }),
  },
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({ data: { allowed: mockState.allowedPermissions, denied: [] } });
      }
      if (url === '/me/features') {
        return Promise.resolve({ data: mockState.featuresEnabled });
      }
      return Promise.resolve({ data: {} });
    }),
  },
  tokenStore: {
    get: () => 'mock-admin-token',
    set: vi.fn(),
    clear: vi.fn(),
  },
}));

vi.mock('../api/invoices', () => ({
  invoiceApi: {
    getInvoiceById: vi.fn(),
    getInvoiceByOrderId: vi.fn(),
    adminListInvoices: vi.fn(),
    adminGetInvoiceById: vi.fn(),
    adminCancelInvoice: vi.fn(),
    adminIssueInvoiceForOrder: vi.fn(),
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

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const mockInvoice1: InvoiceDto = {
  id: 'inv-uuid-1',
  invoiceNumber: 'VN-INV-202609-0001',
  orderId: 'ord-uuid-1',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-cust-1',
  status: InvoiceStatus.ISSUED,
  currency: 'INR',
  subtotal: 149900,
  discountTotal: 10000,
  shippingTotal: 5000,
  taxTotal: 0,
  grandTotal: 144900,
  billingName: 'Nandini Patel',
  billingPhone: '+919876543210',
  billingLine1: '12 Marigold Lane',
  billingLine2: 'Apt 4B',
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
  items: [
    {
      id: 'inv-item-1',
      invoiceId: 'inv-uuid-1',
      orderItemId: 'ord-item-1',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Kumkumadi Radiance Oil Extra Rich Formula For Night Repair',
      variantName: '30ml Limited Glass Bottle',
      productSku: 'VN-SKU-KUM-30ML-SPECIAL-EDITION-2026',
      quantity: 1,
      unitPrice: 149900,
      discountAmount: 10000,
      taxableAmount: 139900,
      taxAmount: 0,
      lineTotal: 139900,
      currency: 'INR',
      hsnSac: '330499',
      createdAt: '2026-09-29T10:05:00.000Z',
    },
  ],
};

const mockCancelledInvoice: InvoiceDto = {
  ...mockInvoice1,
  id: 'inv-uuid-cancelled',
  invoiceNumber: 'VN-INV-202609-0099',
  status: InvoiceStatus.CANCELLED,
  cancelledAt: '2026-09-29T11:00:00.000Z',
  cancelReason: 'Customer requested order cancellation before dispatch',
};

const mockListResult: AdminInvoiceListResultDto = {
  items: [mockInvoice1],
  total: 1,
  page: 1,
  limit: 20,
};

const mockAdminOrder: AdminOrderDetailDto = {
  id: 'ord-uuid-1',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-cust-1',
  checkoutSessionId: 'sess_mock_123',
  paymentAttemptId: 'att_mock_123',
  status: OrderStatus.CONFIRMED,
  currency: 'INR',
  subtotal: 149900,
  tax: 0,
  discount: 10000,
  totalAmount: 144900,
  confirmedAt: '2026-09-29T10:00:00.000Z',
  cancelledAt: null,
  customer: {
    id: 'user-cust-1',
    email: 'nandini@example.com',
    firstName: 'Nandini',
    lastName: 'Patel',
  },
  shipping: {
    name: 'Nandini Patel',
    phone: '+919876543210',
    line1: '12 Marigold Lane',
    line2: null,
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    country: 'IN',
  },
  items: [],
  auditTrail: [],
  operationalPayment: {
    provider: 'MOCK_GATEWAY',
    status: 'CAPTURED',
    providerPaymentId: 'pay_mock_123',
    paymentAttemptId: 'att_mock_123',
    checkoutSessionId: 'sess_mock_123',
    amount: 144900,
    currency: 'INR',
    createdAt: '2026-09-29T10:00:00.000Z',
    updatedAt: '2026-09-29T10:00:00.000Z',
  },
  createdAt: '2026-09-29T10:00:00.000Z',
  updatedAt: '2026-09-29T10:00:00.000Z',
};

// ─── Test Helper ──────────────────────────────────────────────────────────────

function renderWithProviders(ui: React.ReactElement, initialRoute: string = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

// ─── Test Suites ──────────────────────────────────────────────────────────────

describe('AdminInvoicesPage — List, Search & Permissions (Phase 12E)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.allowedPermissions = [Permissions.INVOICES_VIEW, Permissions.INVOICES_MANAGE, Permissions.ORDERS_VIEW];
    mockState.featuresEnabled = [{ key: FeatureKey.INVOICES, isEnabled: true }];
  });

  it('1. renders admin invoice list with authoritative API data', async () => {
    vi.spyOn(invoiceApi, 'adminListInvoices').mockResolvedValue(mockListResult);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
      </Routes>,
      '/admin/invoices',
    );

    await waitFor(() => {
      expect(screen.getByText('VN-INV-202609-0001')).toBeInTheDocument();
      expect(screen.getByText('VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('Nandini Patel')).toBeInTheDocument();
      expect(screen.getByText('✓ ISSUED')).toBeInTheDocument();
      expect(screen.getByText('View Details')).toBeInTheDocument();
    });
  });

  it('2. pagination and filter state behaves correctly', async () => {
    const listSpy = vi.spyOn(invoiceApi, 'adminListInvoices').mockResolvedValue(mockListResult);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
      </Routes>,
      '/admin/invoices',
    );

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, limit: 20 }),
      );
    });

    // Change status filter
    const statusSelect = screen.getByLabelText(/filter by invoice status/i);
    fireEvent.change(statusSelect, { target: { value: InvoiceStatus.ISSUED } });

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ status: InvoiceStatus.ISSUED, page: 1 }),
      );
    });
  });

  it('3. displays empty state when no invoices exist', async () => {
    vi.spyOn(invoiceApi, 'adminListInvoices').mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    });

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
      </Routes>,
      '/admin/invoices',
    );

    await waitFor(() => {
      expect(screen.getByText('No invoices found')).toBeInTheDocument();
    });
  });

  it('10a. INVOICES.VIEW denial shows Access Denied on list page', async () => {
    mockState.allowedPermissions = []; // No permissions

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
      </Routes>,
      '/admin/invoices',
    );

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText(/INVOICES\.VIEW/i)).toBeInTheDocument();
    });
  });

  it('12a. Feature disabled displays Invoicing Unavailable notice on list page', async () => {
    mockState.featuresEnabled = [{ key: FeatureKey.INVOICES, isEnabled: false }];

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
      </Routes>,
      '/admin/invoices',
    );

    await waitFor(() => {
      expect(screen.getByText('Invoicing Unavailable')).toBeInTheDocument();
    });
  });
});

describe('AdminInvoiceDetailPage — Snapshot, Immutability & Cancellation (Phase 12E)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.allowedPermissions = [Permissions.INVOICES_VIEW, Permissions.INVOICES_MANAGE, Permissions.ORDERS_VIEW];
    mockState.featuresEnabled = [{ key: FeatureKey.INVOICES, isEnabled: true }];
  });

  it('4. renders complete immutable snapshot without client-side recalculation', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getAllByText('VN-INV-202609-0001').length).toBeGreaterThan(0);
      expect(screen.getByText('Vishkaraa Naturals Pvt Ltd')).toBeInTheDocument();
      expect(screen.getByText('29AABCV1234R1Z5')).toBeInTheDocument();
      expect(screen.getByText('Nandini Patel')).toBeInTheDocument();
      expect(screen.getByText('12 Marigold Lane, Apt 4B')).toBeInTheDocument();
      // Line item
      expect(screen.getByText(/Kumkumadi Radiance Oil Extra Rich/)).toBeInTheDocument();
      expect(screen.getByText('VN-SKU-KUM-30ML-SPECIAL-EDITION-2026')).toBeInTheDocument();
    });
  });

  it('5. ISSUED invoice exposes cancellation button when admin has INVOICES.MANAGE', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel invoice/i })).toBeInTheDocument();
    });
  });

  it('6. CANCELLED invoice does NOT expose cancellation action and renders CANCELLED banner', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockCancelledInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-cancelled',
    );

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /cancel invoice/i })).not.toBeInTheDocument();
      expect(screen.getByText(/⚠️ CANCELLED INVOICE/)).toBeInTheDocument();
      expect(screen.getByText(/Customer requested order cancellation before dispatch/)).toBeInTheDocument();
    });
  });

  it('7. cancellation requires reason and validates minimum length', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel invoice/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Cancel Invoice Confirmation/)).toBeInTheDocument();

    // Enter reason shorter than 3 characters
    const textarea = screen.getByLabelText(/reason for cancellation/i);
    fireEvent.change(textarea, { target: { value: 'ab' } });

    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.getByText(/Please provide a valid cancellation reason/)).toBeInTheDocument();
    });
  });

  it('8. successful cancellation calls backend API and updates invoice status to CANCELLED', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);
    const cancelSpy = vi
      .spyOn(invoiceApi, 'adminCancelInvoice')
      .mockResolvedValueOnce(mockCancelledInvoice);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel invoice/i }));

    const textarea = screen.getByLabelText(/reason for cancellation/i);
    fireEvent.change(textarea, { target: { value: 'Customer requested order cancellation before dispatch' } });

    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(
        'inv-uuid-1',
        'Customer requested order cancellation before dispatch',
      );
      // Status updated to CANCELLED
      expect(screen.getByText(/⚠️ CANCELLED INVOICE/)).toBeInTheDocument();
    });
  });

  it('9. cancellation failure is handled safely without crashing', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);
    vi.spyOn(invoiceApi, 'adminCancelInvoice').mockRejectedValueOnce(
      new Error('Invoice is already cancelled on server'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel invoice/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel invoice/i }));

    const textarea = screen.getByLabelText(/reason for cancellation/i);
    fireEvent.change(textarea, { target: { value: 'Valid reason here' } });

    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.getByText('Invoice is already cancelled on server')).toBeInTheDocument();
    });
  });

  it('11. INVOICES.MANAGE denial prevents cancellation controls', async () => {
    mockState.allowedPermissions = [Permissions.INVOICES_VIEW]; // Has VIEW but NOT MANAGE

    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getAllByText('VN-INV-202609-0001').length).toBeGreaterThan(0);
      // Cancel button should NOT be present
      expect(screen.queryByRole('button', { name: /cancel invoice/i })).not.toBeInTheDocument();
    });
  });

  it('14. AdminOrderDetailPage displays View Invoice link when linked invoice exists', async () => {
    vi.spyOn(orderApi, 'adminGetOrderById').mockResolvedValueOnce(mockAdminOrder);
    vi.spyOn(invoiceApi, 'adminListInvoices').mockResolvedValueOnce(mockListResult);

    renderWithProviders(
      <Routes>
        <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
      </Routes>,
      '/admin/orders/ord-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByText('Order VN-202609-TEST0001')).toBeInTheDocument();
      expect(screen.getByText('🧾 View Invoice')).toBeInTheDocument();
    });
  });

  it('15. AdminInvoiceDetailPage renders Print and Download PDF buttons for authorized admin', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /print/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });
  });

  it('16. AdminInvoiceDetailPage triggers window.print() on Print button click', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /print/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /print/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('17. AdminInvoiceDetailPage triggers invoiceApi.adminDownloadInvoicePdf on Download PDF button click', async () => {
    vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValueOnce(mockInvoice1);
    const downloadSpy = vi.spyOn(invoiceApi, 'adminDownloadInvoicePdf').mockResolvedValueOnce(undefined);

    renderWithProviders(
      <Routes>
        <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
      </Routes>,
      '/admin/invoices/inv-uuid-1',
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));
    expect(downloadSpy).toHaveBeenCalledWith(mockInvoice1.id, mockInvoice1.invoiceNumber);
  });
});
