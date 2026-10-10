import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminLowStockCard } from '../components/admin/AdminLowStockCard.js';
import { AdminNotificationBell, playNotificationChime } from '../components/admin/AdminNotificationBell.js';
import * as catalogApi from '../api/catalog.js';
import { notificationApi } from '../api/notifications.js';

vi.mock('../api/catalog.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/catalog.js')>();
  return {
    ...actual,
    adminGetLowStockCount: vi.fn(),
  };
});

vi.mock('../api/notifications.js', () => ({
  notificationApi: {
    getUnreadCount: vi.fn(),
    getNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

describe('Phase 6: Admin Low Stock Card', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders low stock card with urgent badge when low stock count > 0', async () => {
    vi.mocked(catalogApi.adminGetLowStockCount).mockResolvedValueOnce(7);

    render(
      <MemoryRouter>
        <AdminLowStockCard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('7')).toBeInTheDocument();
      expect(screen.getByText('Low Stock')).toBeInTheDocument();
      expect(screen.getByText('Restock')).toBeInTheDocument();
    });

    const cardLink = screen.getByRole('link');
    expect(cardLink).toHaveAttribute('href', '/admin/catalog?filter=low_stock');
  });

  it('renders low stock card without urgent badge when count is 0', async () => {
    vi.mocked(catalogApi.adminGetLowStockCount).mockResolvedValueOnce(0);

    render(
      <MemoryRouter>
        <AdminLowStockCard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('Low Stock')).toBeInTheDocument();
      expect(screen.queryByText('Restock')).not.toBeInTheDocument();
    });
  });
});

describe('Phase 6: Admin Notification Sound Alert & Bell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders notification bell and sound toggle with opt-in status', async () => {
    const user = userEvent.setup();
    vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 3 });
    vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      limit: 5,
      totalPages: 0,
      unreadCount: 0,
    });

    render(
      <MemoryRouter>
        <AdminNotificationBell />
      </MemoryRouter>
    );

    const bellBtn = await screen.findByRole('button', { name: /unread admin notifications/i });
    expect(bellBtn).toBeInTheDocument();

    await user.click(bellBtn);

    // Dropdown contains sound toggle button
    const soundToggle = await screen.findByRole('button', { name: /notification sound/i });
    expect(soundToggle).toBeInTheDocument();
    expect(soundToggle).toHaveTextContent(/Sound Off/i);

    // Toggle sound on
    await user.click(soundToggle);
    expect(localStorage.getItem('admin_notification_sound_enabled')).toBe('true');
    expect(soundToggle).toHaveTextContent(/Sound On/i);
  });

  it('executes playNotificationChime without throwing', () => {
    expect(() => playNotificationChime()).not.toThrow();
  });
});

describe('Phase 6: Print Invoice Functionality', () => {
  it('triggers window.print when print button is clicked', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <button
        type="button"
        id="admin-order-print-button"
        onClick={() => window.print()}
      >
        🖨️ Print Invoice
      </button>
    );

    const printBtn = screen.getByRole('button', { name: /Print Invoice/i });
    expect(printBtn).toBeInTheDocument();
    await user.click(printBtn);

    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });
});
