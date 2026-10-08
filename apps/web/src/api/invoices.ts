/**
 * Invoices API Client — Phase 12D
 *
 * Customer-facing read-only access to invoice records.
 * Mirrors the fetch pattern established in orders.ts.
 *
 * Available endpoints (backend: InvoicesController):
 *   GET /invoices/:id           — by invoice UUID
 *   GET /invoices/by-order/:orderId — by order UUID
 *
 * All routes require JWT authentication. The backend enforces ownership;
 * only the invoice owner may retrieve their invoice.
 */

import { tokenStore } from './client.js';
import type {
  InvoiceDto,
  AdminInvoiceListQueryDto,
  AdminInvoiceListResultDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

interface InvoiceErrorResponse {
  message?: string | string[];
  error?: { message?: string };
}

async function invoiceFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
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
    const errorJson = (await response.json().catch(() => ({}))) as InvoiceErrorResponse;
    const message =
      errorJson?.error?.message ??
      (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
      `Invoice request failed with status ${response.status}`;
    const err = new Error(message);
    (err as unknown as { statusCode: number }).statusCode = response.status;
    (err as unknown as { status: number }).status = response.status;
    throw err;
  }

  const body = (await response.json()) as { data?: T } | T;
  if (body && typeof body === 'object' && 'data' in body && body.data !== undefined) {
    return body.data;
  }
  return body as T;
}

export const invoiceApi = {
  // ─── Customer Endpoints (Ownership Guarded) ──────────────────────────────────
  /**
   * Retrieve an invoice by its UUID.
   * Backend enforces ownership — only the authenticated user's own invoice is returned.
   */
  async getInvoiceById(invoiceId: string): Promise<InvoiceDto> {
    return invoiceFetch<InvoiceDto>(`/invoices/${encodeURIComponent(invoiceId)}`);
  },

  /**
   * Retrieve the invoice associated with a given order UUID.
   * Useful for "View Invoice" actions from Order Detail.
   */
  async getInvoiceByOrderId(orderId: string): Promise<InvoiceDto> {
    return invoiceFetch<InvoiceDto>(`/invoices/by-order/${encodeURIComponent(orderId)}`);
  },

  // ─── Admin Endpoints (Requires INVOICES.VIEW or INVOICES.MANAGE) ───────────────
  /**
   * List platform invoices with filtering and pagination (requires INVOICES.VIEW).
   */
  async adminListInvoices(query: AdminInvoiceListQueryDto = {}): Promise<AdminInvoiceListResultDto> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    if (query.status) params.set('status', query.status);
    if (query.search) params.set('search', query.search);
    if (query.orderNumber) params.set('orderNumber', query.orderNumber);
    if (query.userId) params.set('userId', query.userId);
    if (query.dateFrom) params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params.set('dateTo', query.dateTo);

    const queryString = params.toString();
    const endpoint = queryString ? `/admin/invoices?${queryString}` : '/admin/invoices';
    return invoiceFetch<AdminInvoiceListResultDto>(endpoint);
  },

  /**
   * Retrieve full administrative invoice details by UUID (requires INVOICES.VIEW).
   */
  async adminGetInvoiceById(invoiceId: string): Promise<InvoiceDto> {
    return invoiceFetch<InvoiceDto>(`/admin/invoices/${encodeURIComponent(invoiceId)}`);
  },

  /**
   * Cancel an issued invoice with audit logging (requires INVOICES.MANAGE).
   */
  async adminCancelInvoice(invoiceId: string, reason: string): Promise<InvoiceDto> {
    return invoiceFetch<InvoiceDto>(`/admin/invoices/${encodeURIComponent(invoiceId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  /**
   * Operationally issue an invoice for an eligible finalized order (requires INVOICES.MANAGE).
   */
  async adminIssueInvoiceForOrder(orderId: string): Promise<InvoiceDto> {
    return invoiceFetch<InvoiceDto>(`/admin/invoices/order/${encodeURIComponent(orderId)}/issue`, {
      method: 'POST',
    });
  },

  // ─── Document / PDF Downloads ───────────────────────────────────────────────
  /**
   * Download the authoritative PDF invoice for a customer.
   */
  async downloadInvoicePdf(invoiceId: string, invoiceNumber?: string): Promise<void> {
    const url = `${API_BASE}/invoices/${encodeURIComponent(invoiceId)}/pdf`;
    const authToken = tokenStore.get();
    const headers: Record<string, string> = {};
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(url, { headers });
    if (!response.ok) {
      const errorJson = (await response.json().catch(() => ({}))) as InvoiceErrorResponse;
      const message =
        errorJson?.error?.message ??
        (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
        `Failed to download invoice PDF (status ${response.status})`;
      throw new Error(message);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    const safeNum = (invoiceNumber || invoiceId).replace(/[^a-zA-Z0-9_-]/g, '_');
    link.download = `Vishkaraa-Invoice-${safeNum}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  },

  /**
   * Download the authoritative PDF invoice from administrative view (requires INVOICES.VIEW).
   */
  async adminDownloadInvoicePdf(invoiceId: string, invoiceNumber?: string): Promise<void> {
    const url = `${API_BASE}/admin/invoices/${encodeURIComponent(invoiceId)}/pdf`;
    const authToken = tokenStore.get();
    const headers: Record<string, string> = {};
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(url, { headers });
    if (!response.ok) {
      const errorJson = (await response.json().catch(() => ({}))) as InvoiceErrorResponse;
      const message =
        errorJson?.error?.message ??
        (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
        `Failed to download admin invoice PDF (status ${response.status})`;
      throw new Error(message);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    const safeNum = (invoiceNumber || invoiceId).replace(/[^a-zA-Z0-9_-]/g, '_');
    link.download = `Vishkaraa-Invoice-${safeNum}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  },
};

