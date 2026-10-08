/**
 * Shipping API Client — Phase 13B.5
 *
 * Customer-facing and Administrative access to shipping records.
 * Integrates with the backend CustomerShipmentsController and AdminShipmentsController.
 */

import { tokenStore } from './client.js';
import type {
  CustomerShipmentDto,
  AdminShipmentDto,
  AdminShipmentListDto,
  CreateShipmentInput,
  UpdateShipmentStatusInput,
  CancelShipmentInput,
  ReconcileShipmentInput,
  AdminListShipmentsQuery,
  ServiceabilityRequest,
  ServiceabilityResponse,
  CourierPartnerDto,
  RateCardDto,
  BlacklistedPincodeDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

interface ShippingErrorResponse {
  message?: string | string[];
  error?: { message?: string; code?: string };
}

/**
 * Validates that an external URL is strictly HTTP or HTTPS.
 * Never allows javascript:, data:, or malformed protocols.
 */
export function isSafeTrackingUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('data:') || trimmed.startsWith('vbscript:')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function shippingFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const authToken = tokenStore.get();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    const errorJson = (await response.json().catch(() => ({}))) as ShippingErrorResponse;
    const message =
      errorJson?.error?.message ??
      (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
      `Shipping request failed with status ${response.status}`;
    const err = new Error(message);
    (err as unknown as { statusCode: number }).statusCode = response.status;
    (err as unknown as { status: number }).status = response.status;
    if (errorJson?.error?.code) {
      (err as unknown as { code: string }).code = errorJson.error.code;
    }
    throw err;
  }

  const body = (await response.json()) as { success?: boolean; data?: T } | T;
  if (
    body &&
    typeof body === 'object' &&
    'success' in body &&
    (body as { success?: boolean }).success === true &&
    'data' in body &&
    (body as { data?: T }).data !== undefined
  ) {
    return (body as { data: T }).data;
  }
  return body as T;
}

export const shippingApi = {
  // ─── Customer Endpoints (Ownership Guarded) ──────────────────────────────────
  /**
   * Retrieve all shipments for a specific order.
   * Backend enforces order ownership server-side.
   */
  async getShipmentsForOrder(orderId: string): Promise<CustomerShipmentDto[]> {
    return shippingFetch<CustomerShipmentDto[]>(`/orders/${encodeURIComponent(orderId)}/shipments`);
  },

  /**
   * Retrieve a specific shipment for a specific order.
   * Backend enforces both order ownership and shipment relationship.
   */
  async getShipmentForOrder(orderId: string, shipmentId: string): Promise<CustomerShipmentDto> {
    return shippingFetch<CustomerShipmentDto>(
      `/orders/${encodeURIComponent(orderId)}/shipments/${encodeURIComponent(shipmentId)}`,
    );
  },

  // ─── Admin Endpoints (Permission Guarded) ────────────────────────────────────
  /**
   * List shipments with server-side pagination and bounded filters (requires SHIPPING.VIEW).
   */
  async adminListShipments(query: AdminListShipmentsQuery = {}): Promise<AdminShipmentListDto> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    if (query.status) params.set('status', query.status);
    if (query.carrierCode) params.set('carrierCode', query.carrierCode);
    if (query.provider) params.set('provider', query.provider);
    if (query.trackingNumber) params.set('trackingNumber', query.trackingNumber);
    if (query.orderId) params.set('orderId', query.orderId);
    if (query.userId) params.set('userId', query.userId);
    if (query.reconciliationRequired !== undefined) {
      params.set('reconciliationRequired', String(query.reconciliationRequired));
    }
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    if (query.search) params.set('search', query.search);

    const qs = params.toString();
    const endpoint = qs ? `/admin/shipments?${qs}` : '/admin/shipments';
    return shippingFetch<AdminShipmentListDto>(endpoint);
  },

  /**
   * Retrieve detailed operational shipment by ID (requires SHIPPING.VIEW).
   */
  async adminGetShipmentById(shipmentId: string): Promise<AdminShipmentDto> {
    return shippingFetch<AdminShipmentDto>(`/admin/shipments/${encodeURIComponent(shipmentId)}`);
  },

  /**
   * Create a shipment and allocate order line items (requires SHIPPING.CREATE).
   */
  async adminCreateShipment(input: CreateShipmentInput): Promise<AdminShipmentDto> {
    return shippingFetch<AdminShipmentDto>('/admin/shipments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  /**
   * Update shipment canonical status (requires SHIPPING.UPDATE).
   */
  async adminUpdateShipmentStatus(
    shipmentId: string,
    input: UpdateShipmentStatusInput,
  ): Promise<AdminShipmentDto> {
    return shippingFetch<AdminShipmentDto>(`/admin/shipments/${encodeURIComponent(shipmentId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  /**
   * Cancel an unshipped shipment (requires SHIPPING.CANCEL).
   */
  async adminCancelShipment(
    shipmentId: string,
    input: CancelShipmentInput,
  ): Promise<AdminShipmentDto> {
    return shippingFetch<AdminShipmentDto>(`/admin/shipments/${encodeURIComponent(shipmentId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  /**
   * Retrieve shipments currently flagged for operational reconciliation (requires SHIPPING.RECONCILE).
   */
  async adminGetReconciliationQueue(
    query: { page?: number; limit?: number } = {},
  ): Promise<{ data: AdminShipmentDto[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    const endpoint = qs ? `/admin/shipments/reconciliation/queue?${qs}` : '/admin/shipments/reconciliation/queue';
    return shippingFetch<{ data: AdminShipmentDto[]; total: number; page: number; limit: number }>(endpoint);
  },

  /**
   * Resolve an operational reconciliation flag on a shipment (requires SHIPPING.RECONCILE).
   */
  async adminReconcileShipment(
    shipmentId: string,
    input: ReconcileShipmentInput,
  ): Promise<AdminShipmentDto> {
    return shippingFetch<AdminShipmentDto>(
      `/admin/shipments/${encodeURIComponent(shipmentId)}/reconcile`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  },

  // ===========================================================================
  // LOGISTICS ESTIMATION & CARRIER ROUTING (Phase 20D.9)
  // ===========================================================================

  /**
   * Public Multi-Carrier Delivery Estimator
   * Computes optimal carrier, transit days, and confirms 100% online prepaid policy.
   */
  async estimateDelivery(request: ServiceabilityRequest): Promise<ServiceabilityResponse> {
    return shippingFetch<ServiceabilityResponse>('/shipping/estimate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Admin: Get all configured courier partners
   */
  async adminGetCouriers(): Promise<CourierPartnerDto[]> {
    return shippingFetch<CourierPartnerDto[]>('/admin/logistics/couriers');
  },

  /**
   * Admin: Register or configure a courier partner
   */
  async adminCreateCourier(data: Record<string, unknown>): Promise<CourierPartnerDto> {
    return shippingFetch<CourierPartnerDto[]>('/admin/logistics/couriers', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as unknown as Promise<CourierPartnerDto>;
  },

  /**
   * Admin: Update courier partner status or priority
   */
  async adminUpdateCourier(id: string, data: Record<string, unknown>): Promise<CourierPartnerDto> {
    return shippingFetch<CourierPartnerDto>(`/admin/logistics/couriers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  /**
   * Admin: Get all carrier rate cards
   */
  async adminGetRateCards(): Promise<RateCardDto[]> {
    return shippingFetch<RateCardDto[]>('/admin/logistics/rate-cards');
  },

  /**
   * Admin: Create a new carrier rate card
   */
  async adminCreateRateCard(data: Record<string, unknown>): Promise<RateCardDto> {
    return shippingFetch<RateCardDto>('/admin/logistics/rate-cards', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Admin: Get blacklisted non-serviceable PIN codes
   */
  async adminGetBlacklistedPincodes(): Promise<BlacklistedPincodeDto[]> {
    return shippingFetch<BlacklistedPincodeDto[]>('/admin/logistics/blacklisted-pincodes');
  },

  /**
   * Admin: Add a PIN code to the blacklist
   */
  async adminAddBlacklistedPincode(data: { pincode: string; reason: string }): Promise<BlacklistedPincodeDto> {
    return shippingFetch<BlacklistedPincodeDto>('/admin/logistics/blacklisted-pincodes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Admin: Remove a PIN code from the blacklist
   */
  async adminRemoveBlacklistedPincode(pincode: string): Promise<{ success: boolean; message: string }> {
    return shippingFetch<{ success: boolean; message: string }>(
      `/admin/logistics/blacklisted-pincodes/${encodeURIComponent(pincode)}`,
      { method: 'DELETE' },
    );
  },
};

