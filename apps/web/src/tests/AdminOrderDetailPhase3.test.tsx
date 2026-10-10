import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AdminOrderDetailPage from '../pages/admin/AdminOrderDetailPage.js';
import { orderApi } from '../api/orders.js';
import { OrderStatus, type AdminOrderDetailDto } from '@vishkaraa/types';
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
    adminGetOrderById: vi.fn(),
    adminUpdateOrderStatus: vi.fn(),
    adminUpdateTracking: vi.fn(),
    adminSaveNotes: vi.fn(),
    adminGetRefunds: vi.fn().mockResolvedValue({ refunds: [] }),
    adminCreateRefund: vi.fn(),
    adminReviewCancellation: vi.fn(),
  },
}));

vi.mock('../api/invoices.js', () => ({
  invoiceApi: {
    adminListInvoices: vi.fn().mockResolvedValue({ items: [] }),
  },
}));

vi.mock('../api/shipping.js', () => ({
  shippingApi: {
    adminListShipments: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

const mockOrderDetail: AdminOrderDetailDto = {
  id: 'ord-p3-1',
  orderNumber: 'VN-202610-P3001',
  userId: 'user-p3-1',
  checkoutSessionId: 'cs-p3-1',
  paymentAttemptId: 'pa-p3-1',
  status: OrderStatus.CONFIRMED,
  subtotal: 150000,
  tax: 0,
  discount: 0,
  totalAmount: 150000,
  currency: 'INR',
  shipping: {
    name: 'Priya Sharma',
    phone: '9876543210',
    line1: '123 MG Road',
    line2: 'Apt 4B',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    country: 'IN',
  },
  items: [
    {
      id: 'item-1',
      orderId: 'ord-p3-1',
      productId: 'prod-1',
      variantId: 'var-1',
      productName: 'Wood Pressed Groundnut Oil',
      variantName: '1 Litre',
      productSku: 'WPO-GND-1L',
      primaryImageUrl: null,
      quantity: 2,
      unitPrice: 75000,
      lineTotal: 150000,
      currency: 'INR',
      createdAt: new Date().toISOString(),
    },
  ],
  customer: {
    id: 'user-p3-1',
    email: 'priya@example.com',
    firstName: 'Priya',
    lastName: 'Sharma',
  },
  confirmedAt: new Date().toISOString(),
  cancelledAt: null,
  deliveredAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  notes: 'Customer requested sturdy carton packaging',
  auditTrail: [
    {
      id: 'audit-1',
      action: 'ORDER_CONFIRMED',
      actorRole: 'SYSTEM',
      previousValue: null,
      newValue: JSON.stringify({ status: 'CONFIRMED' }),
      reason: 'Payment captured successfully',
      createdAt: new Date().toISOString(),
    },
  ],
};

function renderPage(orderId = 'ord-p3-1') {
  return render(
    <MemoryRouter initialEntries={[`/admin/orders/${orderId}`]}>
      <AuthProvider>
        <PermissionProvider>
          <Routes>
            <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
          </Routes>
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 3: Order Detail Power Tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. Renders "What to do next" action bar for CONFIRMED status and allows one-click advance', async () => {
    vi.mocked(orderApi.adminGetOrderById).mockResolvedValue(mockOrderDetail);
    vi.mocked(orderApi.adminUpdateOrderStatus).mockResolvedValue({
      ...mockOrderDetail,
      status: OrderStatus.PROCESSING,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Step: Pack This Order')).toBeInTheDocument();
      expect(screen.getByText('Mark as Packing →')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Mark as Packing →'));

    await waitFor(() => {
      expect(orderApi.adminUpdateOrderStatus).toHaveBeenCalledWith(
        'ord-p3-1',
        expect.objectContaining({
          status: OrderStatus.PROCESSING,
        }),
      );
    });
  });

  it('2. Renders "What to do next" action bar for PROCESSING order with Ship action', async () => {
    const processingOrder: AdminOrderDetailDto = {
      ...mockOrderDetail,
      status: OrderStatus.PROCESSING,
    };
    vi.mocked(orderApi.adminGetOrderById).mockResolvedValue(processingOrder);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Step: Ship This Order')).toBeInTheDocument();
      expect(screen.getByText('Mark as Shipped →')).toBeInTheDocument();
    });
  });

  it('3. Renders Courier & Tracking section and saves tracking information', async () => {
    vi.mocked(orderApi.adminGetOrderById).mockResolvedValue(mockOrderDetail);
    vi.mocked(orderApi.adminUpdateTracking).mockResolvedValue({ success: true });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Shipping & Courier Tracking Details')).toBeInTheDocument();
    });

    const courierSelect = screen.getByLabelText(/Courier Company/i);
    const trackingInput = screen.getByPlaceholderText(/Enter tracking number/i);

    fireEvent.change(courierSelect, { target: { value: 'Delhivery' } });
    fireEvent.change(trackingInput, { target: { value: 'DELH-882910' } });

    const saveTrackingBtn = screen.getByText('💾 Save Tracking Info');
    fireEvent.click(saveTrackingBtn);

    await waitFor(() => {
      expect(orderApi.adminUpdateTracking).toHaveBeenCalledWith('ord-p3-1', {
        courierName: 'Delhivery',
        trackingNumber: 'DELH-882910',
      });
      expect(screen.getByText('✓ Tracking details saved successfully!')).toBeInTheDocument();
    });
  });

  it('4. Allows viewing and saving Admin Internal Notes', async () => {
    vi.mocked(orderApi.adminGetOrderById).mockResolvedValue(mockOrderDetail);
    vi.mocked(orderApi.adminSaveNotes).mockResolvedValue({ success: true });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('📝 Admin Notes (Internal)')).toBeInTheDocument();
    });

    await waitFor(() => {
      const notesTextarea = screen.getByPlaceholderText(/Add internal notes here/i);
      expect(notesTextarea).toHaveValue('Customer requested sturdy carton packaging');
    });

    const notesTextarea = screen.getByPlaceholderText(/Add internal notes here/i);
    fireEvent.change(notesTextarea, {
      target: { value: 'Verified phone call with customer. Priority shipment.' },
    });

    const saveNoteBtn = screen.getByText('💾 Save Note');
    fireEvent.click(saveNoteBtn);

    await waitFor(() => {
      expect(orderApi.adminSaveNotes).toHaveBeenCalledWith(
        'ord-p3-1',
        'Verified phone call with customer. Priority shipment.',
      );
      expect(screen.getByText('✓ Admin internal note saved!')).toBeInTheDocument();
    });
  });

  it('5. Renders Order History Timeline and prints packing slip on button click', async () => {
    vi.mocked(orderApi.adminGetOrderById).mockResolvedValue(mockOrderDetail);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('📋 Order History & Audit Trail')).toBeInTheDocument();
      expect(screen.getByText(/Payment captured successfully/i)).toBeInTheDocument();
    });

    const printBtn = screen.getByText(/🖨️ Print (Slip|Invoice)/i);
    fireEvent.click(printBtn);

    expect(printSpy).toHaveBeenCalled();
    printSpy.mockRestore();
  });
});
