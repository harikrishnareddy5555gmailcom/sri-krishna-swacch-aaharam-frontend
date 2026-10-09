/**
 * Orders API Client — Phase 08B
 *
 * Typed client for User (Read-Only) and Admin Order operations.
 */

import { apiClient } from './client.js';
import type {
  OrderDto,
  OrderListDto,
  AdminOrderListDto,
  AdminOrderDetailDto,
  UpdateOrderStatusInput,
  OrderStatus,
} from '@vishkaraa/types';

async function orderFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body as string) : undefined;

  let res;
  if (method === 'POST') {
    res = await apiClient.post<T>(path, body);
  } else if (method === 'PATCH') {
    res = await apiClient.patch<T>(path, body);
  } else if (method === 'DELETE') {
    res = await apiClient.delete<T>(path);
  } else {
    res = await apiClient.get<T>(path);
  }

  return res.data;
}

export interface AdminOrderFilterParams {
  page?: number | undefined;
  limit?: number | undefined;
  status?: OrderStatus | undefined;
  search?: string | undefined;
  userId?: string | undefined;
  fromDate?: string | undefined;
  toDate?: string | undefined;
}

export const orderApi = {
  // ─── User Order Operations (Read-Only) ─────────────────────────────────────

  /**
   * List orders for the authenticated user, newest first.
   */
  async getMyOrders(page = 1, limit = 20, status?: OrderStatus): Promise<OrderListDto> {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (status) {
      params.set('status', status);
    }
    return orderFetch<OrderListDto>(`/orders?${params.toString()}`);
  },

  /**
   * Get single order by UUID (ownership-guarded).
   */
  async getOrderById(orderId: string): Promise<OrderDto> {
    return orderFetch<OrderDto>(`/orders/${encodeURIComponent(orderId)}`);
  },

  /**
   * Get single order by human-readable order number (ownership-guarded).
   */
  async getOrderByNumber(orderNumber: string): Promise<OrderDto> {
    return orderFetch<OrderDto>(`/orders/number/${encodeURIComponent(orderNumber)}`);
  },

  // ─── Admin Order Operations ────────────────────────────────────────────────

  /**
   * List all platform orders with search and filtering (requires ORDERS.VIEW).
   */
  async adminGetOrders(filters: AdminOrderFilterParams = {}): Promise<AdminOrderListDto> {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.limit) params.set('limit', String(filters.limit));
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.userId) params.set('userId', filters.userId);
    if (filters.fromDate) params.set('fromDate', filters.fromDate);
    if (filters.toDate) params.set('toDate', filters.toDate);

    const queryString = params.toString();
    const endpoint = queryString ? `/admin/orders?${queryString}` : '/admin/orders';
    return orderFetch<AdminOrderListDto>(endpoint);
  },

  /**
   * Get detailed order for administrators including operational payment and audit history.
   */
  async adminGetOrderById(orderId: string): Promise<AdminOrderDetailDto> {
    return orderFetch<AdminOrderDetailDto>(`/admin/orders/${encodeURIComponent(orderId)}`);
  },

  /**
   * Customer submits an order cancellation request.
   */
  async requestCancellation(orderId: string, input: { reason: string } | string): Promise<OrderDto> {
    const reason = typeof input === 'string' ? input : input.reason;
    return orderFetch<OrderDto>(`/orders/${encodeURIComponent(orderId)}/cancel-request`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  /**
   * Transition order status (requires ORDERS.UPDATE or ORDERS.CANCEL).
   */
  async adminUpdateOrderStatus(
    orderId: string,
    input: UpdateOrderStatusInput,
  ): Promise<OrderDto> {
    return orderFetch<OrderDto>(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  /**
   * Admin approves or rejects customer's cancellation request.
   */
  async adminReviewCancellation(
    orderId: string,
    input: { approved: boolean; notes?: string | undefined } | boolean,
    notes?: string,
  ): Promise<OrderDto> {
    const approved = typeof input === 'boolean' ? input : input.approved;
    const finalNotes = typeof input === 'object' && input.notes !== undefined ? input.notes : notes;
    return orderFetch<OrderDto>(`/admin/orders/${encodeURIComponent(orderId)}/cancellation-review`, {
      method: 'POST',
      body: JSON.stringify({ approved, notes: finalNotes }),
    });
  },

  /**
   * Admin retrieves refund summary and list of refunds for an order.
   */
  async adminGetRefunds(orderId: string): Promise<any> {
    return orderFetch<any>(`/admin/orders/${encodeURIComponent(orderId)}/refunds`);
  },

  /**
   * Admin creates and records a refund (full or partial) for an order.
   */
  async adminCreateRefund(
    orderId: string,
    input: { amount: number; reason: string; source?: string; notes?: string },
  ): Promise<any> {
    return orderFetch<any>(`/admin/orders/${encodeURIComponent(orderId)}/refunds`, {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amount,
        reason: input.reason,
        source: input.source || 'MANUAL',
        notes: input.notes,
      }),
    });
  },

  /**
   * Get order count summary for Admin Dashboard stat cards.
   */
  async adminGetOrderSummary(): Promise<{
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    todayRevenuePaise: number;
    totalOrders: number;
  }> {
    return orderFetch('/admin/orders/summary');
  },

  /**
   * Save courier name + tracking number for an order (requires ORDERS.UPDATE).
   * Stores the values in order metadata until a DB column migration is done.
   */
  async adminUpdateTracking(
    orderId: string,
    input: { courierName?: string | undefined; trackingNumber?: string | undefined },
  ): Promise<{ success: boolean }> {
    return orderFetch<{ success: boolean }>(
      `/admin/orders/${encodeURIComponent(orderId)}/tracking`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    );
  },

  /**
   * Save internal admin notes for an order (not visible to customer).
   * Requires ORDERS.UPDATE permission.
   */
  async adminSaveNotes(
    orderId: string,
    notes: string,
  ): Promise<{ success: boolean }> {
    return orderFetch<{ success: boolean }>(
      `/admin/orders/${encodeURIComponent(orderId)}/notes`,
      {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      },
    );
  },
};
