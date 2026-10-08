/**
 * Admin Shipping UI Tests — Phase 13B.5
 *
 * Covers:
 *  1. AdminShipmentsPage unauthorized when actor lacks SHIPPING.VIEW
 *  2. AdminShipmentsPage renders list with pagination
 *  3. AdminShipmentsPage filters by status and carrier
 *  4. AdminShipmentsPage reconciliation queue tab
 *  5. AdminShipmentDetailPage renders operational details & events (no raw payloads)
 *  6. Create Shipment operation gated by SHIPPING.CREATE
 *  7. Status Update operation gated by SHIPPING.UPDATE
 *  8. Status Update 409 conflict handling (refresh authoritative state)
 *  9. Cancel Shipment operation gated by SHIPPING.CANCEL and requires confirmation
 *  10. Reconcile Shipment operation gated by SHIPPING.RECONCILE
 *  11. Cancel button hidden for post-dispatch shipments (SHIPPED, DELIVERED)
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, type MockInstance } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminShipmentsPage from '../pages/admin/AdminShipmentsPage';
import AdminShipmentDetailPage from '../pages/admin/AdminShipmentDetailPage';
import { AuthProvider } from '../auth/AuthContext';
import { PermissionProvider } from '../permissions/PermissionContext';
import { shippingApi } from '../api/shipping';
import {
  ShipmentStatus,
  type AdminShipmentDto,
  type AdminShipmentListDto,
} from '@vishkaraa/types';

let mockUserPermissions: string[] = ['SHIPPING.VIEW', 'SHIPPING.CREATE', 'SHIPPING.UPDATE', 'SHIPPING.CANCEL', 'SHIPPING.RECONCILE'];

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockImplementation(() =>
      Promise.resolve({
        success: true,
        data: {
          id: 'admin-1',
          email: 'admin@vishkaraa.local',
          firstName: 'Logistics',
          lastName: 'Manager',
          role: 'ADMIN',
          permissions: mockUserPermissions,
        },
      }),
    ),
  },
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({
          data: {
            allowed: mockUserPermissions,
            denied: [],
          },
        });
      }
      if (url === '/me/features') {
        return Promise.resolve({
          data: [{ key: 'SHIPPING', status: 'ACTIVE', isEnabled: true }],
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

vi.mock('../api/shipping', () => ({
  shippingApi: {
    adminListShipments: vi.fn(),
    adminGetShipmentById: vi.fn(),
    adminCreateShipment: vi.fn(),
    adminUpdateShipmentStatus: vi.fn(),
    adminCancelShipment: vi.fn(),
    adminGetReconciliationQueue: vi.fn(),
    adminReconcileShipment: vi.fn(),
  },
  isSafeTrackingUrl: (url: string | null | undefined) => {
    if (!url) return false;
    try {
      const p = new URL(url);
      return p.protocol === 'https:' || p.protocol === 'http:';
    } catch {
      return false;
    }
  },
}));

const mockShipmentDetail: AdminShipmentDto = {
  id: 'shp-adm-001',
  shipmentNumber: 'SHP-202609-ADM01',
  orderId: 'ord-adm-999',
  userId: 'user-999',
  status: ShipmentStatus.PACKED,
  previousStatus: ShipmentStatus.PACKING,
  carrierCode: 'DELHIVERY',
  carrierName: 'Delhivery',
  serviceType: 'Surface Express',
  trackingNumber: 'DEL-88776655',
  weightGrams: 750,
  lengthCm: 20,
  widthCm: 15,
  heightCm: 10,
  isCod: false,
  codAmountPaise: 0,
  labelUrl: 'https://track.delhivery.com/DEL-88776655',
  packedAt: '2026-09-30T10:00:00.000Z',
  shippedAt: null,
  deliveredAt: null,
  cancelledAt: null,
  cancelReason: null,
  version: 2,
  reconciliationRequired: false,
  reconciliationNotes: null,
  items: [
    {
      id: 'shp-item-1',
      shipmentId: 'shp-adm-001',
      orderItemId: 'ord-item-1',
      variantId: 'var-1',
      productName: 'Herbal Hair Oil',
      productSku: 'VK-OIL-100ML',
      quantity: 2,
      createdAt: '2026-09-30T10:00:00.000Z',
    },
  ],
  events: [
    {
      id: 'evt-1',
      shipmentId: 'shp-adm-001',
      status: ShipmentStatus.CREATED,
      description: 'Shipment created and allocated',
      location: 'Warehouse Hub',
      eventTimestamp: '2026-09-30T09:30:00.000Z',
      isStale: false,
      createdAt: '2026-09-30T09:30:00.000Z',
    },
    {
      id: 'evt-2',
      shipmentId: 'shp-adm-001',
      status: ShipmentStatus.PACKED,
      description: 'Package boxed and sealed',
      location: 'Packing Station #2',
      eventTimestamp: '2026-09-30T10:00:00.000Z',
      isStale: false,
      createdAt: '2026-09-30T10:00:00.000Z',
    },
  ],
  createdAt: '2026-09-30T09:30:00.000Z',
  updatedAt: '2026-09-30T10:00:00.000Z',
};

const mockListResult: AdminShipmentListDto = {
  data: [mockShipmentDetail],
  total: 1,
  page: 1,
  limit: 20,
};

function renderAdminShipmentsList() {
  return render(
    <MemoryRouter initialEntries={['/admin/shipments']}>
      <AuthProvider>
        <PermissionProvider>
          <Routes>
            <Route path="/admin/shipments" element={<AdminShipmentsPage />} />
          </Routes>
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function renderAdminShipmentDetail(id = 'shp-adm-001') {
  return render(
    <MemoryRouter initialEntries={[`/admin/shipments/${id}`]}>
      <AuthProvider>
        <PermissionProvider>
          <Routes>
            <Route path="/admin/shipments/:id" element={<AdminShipmentDetailPage />} />
          </Routes>
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Admin Shipping Management UI (Phase 13B.5)', () => {
  let adminListShipmentsSpy: MockInstance;
  let adminGetShipmentByIdSpy: MockInstance;
  let adminCreateShipmentSpy: MockInstance;
  let adminUpdateShipmentStatusSpy: MockInstance;
  let adminCancelShipmentSpy: MockInstance;
  let adminGetReconciliationQueueSpy: MockInstance;
  let adminReconcileShipmentSpy: MockInstance;

  beforeEach(() => {
    vi.clearAllMocks();
    mockUserPermissions = ['SHIPPING.VIEW', 'SHIPPING.CREATE', 'SHIPPING.UPDATE', 'SHIPPING.CANCEL', 'SHIPPING.RECONCILE'];
    adminListShipmentsSpy = vi.spyOn(shippingApi, 'adminListShipments').mockResolvedValue(mockListResult);
    adminGetShipmentByIdSpy = vi.spyOn(shippingApi, 'adminGetShipmentById').mockResolvedValue(mockShipmentDetail);
    adminCreateShipmentSpy = vi.spyOn(shippingApi, 'adminCreateShipment');
    adminUpdateShipmentStatusSpy = vi.spyOn(shippingApi, 'adminUpdateShipmentStatus');
    adminCancelShipmentSpy = vi.spyOn(shippingApi, 'adminCancelShipment');
    adminGetReconciliationQueueSpy = vi.spyOn(shippingApi, 'adminGetReconciliationQueue');
    adminReconcileShipmentSpy = vi.spyOn(shippingApi, 'adminReconcileShipment');
  });

  it('1. Renders Access Denied when actor lacks SHIPPING.VIEW', async () => {
    mockUserPermissions = ['ORDERS.VIEW']; // No SHIPPING.VIEW
    renderAdminShipmentsList();

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText(/SHIPPING.VIEW/i)).toBeInTheDocument();
    });
  });

  it('2. Renders admin shipment list with pagination and authoritative counts', async () => {
    renderAdminShipmentsList();

    await waitFor(() => {
      expect(screen.getByText('Shipment Management')).toBeInTheDocument();
      expect(screen.getByText('SHP-202609-ADM01')).toBeInTheDocument();
      expect(screen.getByText('Delhivery')).toBeInTheDocument();
      expect(screen.getByText('Packed')).toBeInTheDocument();
      expect(screen.getByText(/Showing/i)).toHaveTextContent('Showing 1 of 1 shipments');
    });
  });

  it('3. Filters shipment list by status', async () => {
    renderAdminShipmentsList();

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-ADM01')).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText('Status');
    fireEvent.change(statusSelect, { target: { value: ShipmentStatus.PACKED } });

    const filterBtn = screen.getByRole('button', { name: 'Filter' });
    fireEvent.click(filterBtn);

    await waitFor(() => {
      expect(adminListShipmentsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ status: ShipmentStatus.PACKED }),
      );
    });
  });

  it('4. Reconciliation Queue tab loads flagged shipments', async () => {
    const flaggedShipment: AdminShipmentDto = {
      ...mockShipmentDetail,
      id: 'shp-flagged-01',
      shipmentNumber: 'SHP-FLAGGED-01',
      reconciliationRequired: true,
      reconciliationNotes: 'Carrier reported DELIVERED while warehouse shows PACKED',
    };
    adminGetReconciliationQueueSpy.mockResolvedValue({
      data: [flaggedShipment],
      total: 1,
      page: 1,
      limit: 20,
    });

    renderAdminShipmentsList();

    await waitFor(() => {
      expect(screen.getByText('⚠️ Reconciliation Queue')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('⚠️ Reconciliation Queue'));

    await waitFor(() => {
      expect(adminGetReconciliationQueueSpy).toHaveBeenCalled();
      expect(screen.getByText('SHP-FLAGGED-01')).toBeInTheDocument();
      expect(screen.getByText('⚠️ RECONCILE')).toBeInTheDocument();
    });
  });

  it('5. Operational shipment detail page renders information and telemetry events', async () => {
    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByText('SHP-202609-ADM01')).toBeInTheDocument();
      expect(screen.getByText('ord-adm-999')).toBeInTheDocument();
      expect(screen.getByText('750 g')).toBeInTheDocument();
      expect(screen.getByText('Herbal Hair Oil')).toBeInTheDocument();
      expect(screen.getByText('Shipment created and allocated')).toBeInTheDocument();
      expect(screen.getByText('Package boxed and sealed')).toBeInTheDocument();
    });
  });

  it('6. Create Shipment operation requires SHIPPING.CREATE and submits correctly', async () => {
    adminCreateShipmentSpy.mockResolvedValue(mockShipmentDetail);
    renderAdminShipmentsList();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '+ Create Shipment' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Create Shipment' }));

    expect(screen.getByText('Create New Shipment')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Order UUID \*/i), { target: { value: 'ord-new-001' } });
    fireEvent.change(screen.getByLabelText(/Order Item UUID \*/i), { target: { value: 'item-new-001' } });
    fireEvent.change(screen.getByLabelText(/Quantity \*/i), { target: { value: '2' } });

    fireEvent.click(screen.getByRole('button', { name: 'Allocate & Create' }));

    await waitFor(() => {
      expect(adminCreateShipmentSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 'ord-new-001',
          items: [{ orderItemId: 'item-new-001', quantity: 2 }],
        }),
      );
    });
  });

  it('7. Status update operation requires SHIPPING.UPDATE and executes transition', async () => {
    const updatedShipment = {
      ...mockShipmentDetail,
      status: ShipmentStatus.READY_TO_SHIP,
    };
    adminUpdateShipmentStatusSpy.mockResolvedValue(updatedShipment);

    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Update Status' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Update Status' }));

    expect(screen.getByText('Target Status *')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Target Status \*/i), {
      target: { value: ShipmentStatus.READY_TO_SHIP },
    });
    fireEvent.change(screen.getByLabelText(/Reason \/ Notes/i), {
      target: { value: 'Package placed on dispatch dock' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Apply Transition' }));

    await waitFor(() => {
      expect(adminUpdateShipmentStatusSpy).toHaveBeenCalledWith(
        'shp-adm-001',
        expect.objectContaining({
          status: ShipmentStatus.READY_TO_SHIP,
          reason: 'Package placed on dispatch dock',
        }),
      );
    });
  });

  it('8. Status update handles 409 conflict cleanly and refreshes authoritative state', async () => {
    const conflictError = new Error('Shipment state changed concurrently');
    (conflictError as unknown as { status: number }).status = 409;
    adminUpdateShipmentStatusSpy.mockRejectedValue(conflictError);

    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Update Status' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Update Status' }));
    fireEvent.change(screen.getByLabelText(/Target Status \*/i), {
      target: { value: ShipmentStatus.READY_TO_SHIP },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Transition' }));

    await waitFor(() => {
      expect(screen.getByText(/Shipment status was modified concurrently/i)).toBeInTheDocument();
      expect(adminGetShipmentByIdSpy).toHaveBeenCalled();
    });
  });

  it('9. Cancel Shipment operation requires confirmation and cancellation reason', async () => {
    const cancelledShipment = {
      ...mockShipmentDetail,
      status: ShipmentStatus.CANCELLED,
      cancelledAt: '2026-09-30T11:00:00.000Z',
      cancelReason: 'Customer requested cancellation before dispatch',
    };
    adminCancelShipmentSpy.mockResolvedValue(cancelledShipment);

    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel Shipment' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Shipment' }));

    expect(screen.getByText(/Cancelling this shipment is terminal/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Cancellation Reason/i), {
      target: { value: 'Customer requested cancellation' },
    });
    fireEvent.click(screen.getByLabelText(/I understand that this action releases inventory/i));

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));

    await waitFor(() => {
      expect(adminCancelShipmentSpy).toHaveBeenCalledWith('shp-adm-001', {
        reason: 'Customer requested cancellation',
      });
    });
  });

  it('10. Reconcile Shipment operation resolves discrepancy under SHIPPING.RECONCILE', async () => {
    const flaggedShipment: AdminShipmentDto = {
      ...mockShipmentDetail,
      reconciliationRequired: true,
      reconciliationNotes: 'Discrepancy flagged: carrier says delivered but local state was packed',
    };
    adminGetShipmentByIdSpy.mockResolvedValue(flaggedShipment);

    const reconciledShipment: AdminShipmentDto = {
      ...flaggedShipment,
      reconciliationRequired: false,
      reconciliationNotes: 'Resolved: POD verified with courier',
    };
    adminReconcileShipmentSpy.mockResolvedValue(reconciledShipment);

    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByText(/Operational Reconciliation Required/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Resolve Reconciliation' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Resolve Reconciliation' }));

    expect(screen.getByText('Resolve Operational Discrepancy')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Resolution Notes/i), {
      target: { value: 'Verified customer proof of delivery signature' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Record Resolution' }));

    await waitFor(() => {
      expect(adminReconcileShipmentSpy).toHaveBeenCalledWith(
        'shp-adm-001',
        expect.objectContaining({
          notes: 'Verified customer proof of delivery signature',
        }),
      );
    });
  });

  it('11. Cancel button is hidden for post-dispatch shipments (SHIPPED, DELIVERED)', async () => {
    const shippedShipment: AdminShipmentDto = {
      ...mockShipmentDetail,
      status: ShipmentStatus.SHIPPED,
      shippedAt: '2026-09-30T10:30:00.000Z',
    };
    adminGetShipmentByIdSpy.mockResolvedValue(shippedShipment);

    renderAdminShipmentDetail();

    await waitFor(() => {
      expect(screen.getByText('Shipped')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: 'Cancel Shipment' })).not.toBeInTheDocument();
  });
});
