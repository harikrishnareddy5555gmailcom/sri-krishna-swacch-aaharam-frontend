/**
 * Customer Notifications API Client — Phase 14F
 *
 * Typed client for customer in-app notifications.
 * Connects to Phase 14E endpoints:
 *   - GET   /notifications              — List paginated notifications for authenticated user
 *   - GET   /notifications/unread-count — Get unread count for authenticated user
 *   - PATCH /notifications/read-all     — Mark all unread notifications as read
 *   - PATCH /notifications/:id/read     — Mark a single notification as read
 *
 * All requests use JWT authentication (via tokenStore).
 * Server strictly enforces ownership. No userId is ever transmitted from client.
 */

import { tokenStore } from './client.js';
import type {
  CustomerNotificationItemDto,
  CustomerNotificationListDto,
  UnreadNotificationCountDto,
  ReadAllNotificationsDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

interface NotificationErrorResponse {
  message?: string | string[];
  error?: { message?: string };
}

async function notificationFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const authToken = tokenStore.get();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorJson = (await response.json().catch(() => ({}))) as NotificationErrorResponse;
    const message =
      errorJson?.error?.message ??
      (Array.isArray(errorJson?.message) ? errorJson.message.join(', ') : errorJson?.message) ??
      `Notification request failed with status ${response.status}`;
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

export interface GetNotificationsParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

export const notificationApi = {
  /**
   * List paginated notifications for current authenticated user (newest first).
   */
  async getNotifications(params?: GetNotificationsParams): Promise<CustomerNotificationListDto> {
    const query = new URLSearchParams();
    if (params?.page !== undefined) query.set('page', String(params.page));
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.unreadOnly !== undefined) query.set('unreadOnly', String(params.unreadOnly));

    const qs = query.toString();
    const endpoint = `/notifications${qs ? `?${qs}` : ''}`;
    return notificationFetch<CustomerNotificationListDto>(endpoint, { method: 'GET' });
  },

  /**
   * Get unread notification count for current user.
   */
  async getUnreadCount(): Promise<UnreadNotificationCountDto> {
    return notificationFetch<UnreadNotificationCountDto>('/notifications/unread-count', {
      method: 'GET',
    });
  },

  /**
   * Mark all unread notifications as read for current user.
   */
  async markAllAsRead(): Promise<ReadAllNotificationsDto> {
    return notificationFetch<ReadAllNotificationsDto>('/notifications/read-all', {
      method: 'PATCH',
    });
  },

  /**
   * Mark a single notification as read by notification ID.
   */
  async markAsRead(id: string): Promise<CustomerNotificationItemDto> {
    return notificationFetch<CustomerNotificationItemDto>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },
};
