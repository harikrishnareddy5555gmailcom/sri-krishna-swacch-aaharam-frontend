/* eslint-disable @typescript-eslint/unbound-method */
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import NotificationsPage from '../pages/NotificationsPage';
import { NotificationBell } from '../notifications/NotificationBell';
import { AuthProvider } from '../auth/AuthContext';
import { notificationApi } from '../api/notifications';
import { type CustomerNotificationItemDto, NotificationCategory } from '@vishkaraa/types';

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'user-uuid-1',
        email: 'user@vishkaraa.local',
        firstName: 'Devotee',
        lastName: 'Customer',
        role: 'USER',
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

vi.mock('../api/notifications', () => ({
  notificationApi: {
    getNotifications: vi.fn(),
    getUnreadCount: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

const mockNotif1: CustomerNotificationItemDto = {
  id: 'notif-1',
  category: NotificationCategory.TRANSACTIONAL,
  eventType: 'ORDER_CONFIRMED',
  title: 'Order Confirmed: VN-202609-001',
  body: 'Your Ayurvedic wellness order has been placed successfully.',
  actionUrl: '/orders/VN-202609-001',
  isRead: false,
  readAt: null,
  createdAt: new Date().toISOString(),
};

const mockNotif2: CustomerNotificationItemDto = {
  id: 'notif-2',
  category: NotificationCategory.OPERATIONAL,
  eventType: 'SHIPMENT_DISPATCHED',
  title: 'Shipment On The Way',
  body: 'Your parcel is dispatched via BlueDart Express.',
  actionUrl: '/orders/VN-202609-001',
  isRead: true,
  readAt: new Date().toISOString(),
  createdAt: new Date(Date.now() - 3600000).toISOString(),
};

const mockNotif3: CustomerNotificationItemDto = {
  id: 'notif-3',
  category: NotificationCategory.TRANSACTIONAL,
  eventType: 'INVOICE_ISSUED',
  title: 'Tax Invoice Available',
  body: 'Invoice INV-202609-0001 is ready for download.',
  actionUrl: '/account/invoices/inv-1',
  isRead: false,
  readAt: null,
  createdAt: new Date(Date.now() - 7200000).toISOString(),
};

const mockNotifications: CustomerNotificationItemDto[] = [mockNotif1, mockNotif2, mockNotif3];

describe('Phase 14F — Notification Center UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. NotificationBell Entry Point', () => {
    it('renders notification bell link with correct accessible label and badge when unread > 0', async () => {
      vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 3 });

      render(
        <MemoryRouter>
          <AuthProvider>
            <NotificationBell />
          </AuthProvider>
        </MemoryRouter>,
      );

      const bell = await screen.findByRole('link', { name: /Notifications \(3 unread\)/i });
      expect(bell).toBeInTheDocument();
      expect(bell).toHaveAttribute('href', '/notifications');

      const badge = screen.getByTestId('notification-bell-badge');
      expect(badge).toHaveTextContent('3');
    });

    it('hides badge when unreadCount is 0', async () => {
      vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 0 });

      render(
        <MemoryRouter>
          <AuthProvider>
            <NotificationBell />
          </AuthProvider>
        </MemoryRouter>,
      );

      const bell = await screen.findByRole('link', { name: /^Notifications$/i });
      expect(bell).toBeInTheDocument();
      expect(screen.queryByTestId('notification-bell-badge')).not.toBeInTheDocument();
    });

    it('renders "99+" badge when unreadCount exceeds 99', async () => {
      vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 150 });

      render(
        <MemoryRouter>
          <AuthProvider>
            <NotificationBell />
          </AuthProvider>
        </MemoryRouter>,
      );

      const badge = await screen.findByTestId('notification-bell-badge');
      expect(badge).toHaveTextContent('99+');
    });

    it('refreshes unread count when vishkaraa:notifications:refresh event is dispatched', async () => {
      vi.mocked(notificationApi.getUnreadCount)
        .mockResolvedValueOnce({ unreadCount: 2 })
        .mockResolvedValueOnce({ unreadCount: 1 });

      render(
        <MemoryRouter>
          <AuthProvider>
            <NotificationBell />
          </AuthProvider>
        </MemoryRouter>,
      );

      await screen.findByRole('link', { name: /Notifications \(2 unread\)/i });

      // Dispatch refresh event
      act(() => {
        window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
      });

      await waitFor(() => {
        expect(screen.getByRole('link', { name: /Notifications \(1 unread\)/i })).toBeInTheDocument();
      });
    });
  });

  describe('2. NotificationsPage List & Visual State', () => {
    it('renders notification list with unread vs read visual distinction', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: mockNotifications,
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 2,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      // Verify page heading and unread chip
      expect(await screen.findByText('Notifications')).toBeInTheDocument();
      expect(screen.getByTestId('notifications-unread-chip')).toHaveTextContent('2 unread');

      // Verify all 3 notifications rendered
      const items = screen.getAllByTestId('notification-item');
      expect(items).toHaveLength(3);

      // Verify notif-1 (unread) has unread attribute and "New" pill
      expect(items[0]).toHaveAttribute('data-unread', 'true');
      expect(items[0]).toHaveTextContent('Order Confirmed: VN-202609-001');
      expect(items[0]).toHaveTextContent('New');
      expect(items[0]).toHaveTextContent('✓ Mark read');

      // Verify notif-2 (read) does not have "New" pill
      expect(items[1]).toHaveAttribute('data-unread', 'false');
      expect(items[1]).toHaveTextContent('Shipment On The Way');
      expect(items[1]).not.toHaveTextContent('New');
    });

    it('marks a single notification as read when clicking "Mark read" button', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: mockNotifications,
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 2,
      });
      vi.mocked(notificationApi.markAsRead).mockResolvedValueOnce({
        ...mockNotif1,
        isRead: true,
        readAt: new Date().toISOString(),
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('Order Confirmed: VN-202609-001');

      const markReadBtn = screen.getByRole('button', { name: /Mark "Order Confirmed: VN-202609-001" as read/i });
      fireEvent.click(markReadBtn);

      await waitFor(() => {
        expect(notificationApi.markAsRead).toHaveBeenCalledWith('notif-1');
      });

      // Item should now be visually marked as read (data-unread="false")
      const firstItem = screen.getAllByTestId('notification-item')[0];
      await waitFor(() => {
        expect(firstItem).toHaveAttribute('data-unread', 'false');
      });
    });

    it('marks all as read when clicking "Mark all as read" button', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: mockNotifications,
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 2,
      });
      vi.mocked(notificationApi.markAllAsRead).mockResolvedValueOnce({
        updatedCount: 2,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('Notifications');

      const markAllBtn = screen.getByTestId('mark-all-read-button');
      expect(markAllBtn).toBeEnabled();

      fireEvent.click(markAllBtn);

      await waitFor(() => {
        expect(notificationApi.markAllAsRead).toHaveBeenCalled();
      });

      // All items should become read and button disabled
      await waitFor(() => {
        const items = screen.getAllByTestId('notification-item');
        items.forEach((item) => expect(item).toHaveAttribute('data-unread', 'false'));
      });
      expect(markAllBtn).toBeDisabled();
    });

    it('disables "Mark all as read" button when unread count is 0', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [mockNotif2], // only read notification
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 0,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('Shipment On The Way');
      const markAllBtn = screen.getByTestId('mark-all-read-button');
      expect(markAllBtn).toBeDisabled();
    });
  });

  describe('3. Filtering & Empty States', () => {
    it('filters by unread-only when clicking unread filter tab', async () => {
      vi.mocked(notificationApi.getNotifications)
        .mockResolvedValueOnce({
          items: mockNotifications,
          total: 3,
          page: 1,
          limit: 10,
          totalPages: 1,
          unreadCount: 2,
        })
        .mockResolvedValueOnce({
          items: [mockNotif1, mockNotif3],
          total: 2,
          page: 1,
          limit: 10,
          totalPages: 1,
          unreadCount: 2,
        });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('Notifications');

      const unreadTab = screen.getByRole('tab', { name: /Unread only/i });
      fireEvent.click(unreadTab);

      await waitFor(() => {
        expect(notificationApi.getNotifications).toHaveBeenCalledWith({
          page: 1,
          limit: 10,
          unreadOnly: true,
        });
      });
    });

    it('renders empty state when there are no notifications', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        unreadCount: 0,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      const empty = await screen.findByTestId('notifications-empty');
      expect(empty).toBeInTheDocument();
      expect(screen.getByText('No notifications yet')).toBeInTheDocument();
      expect(screen.getByText(/Explore Natural Wellness/i)).toBeInTheDocument();
    });

    it('renders "You\'re all caught up!" when unread filter returns empty', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        unreadCount: 0,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('No notifications yet');

      // Click Unread tab
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        unreadCount: 0,
      });

      const unreadTab = screen.getByRole('tab', { name: /Unread only/i });
      fireEvent.click(unreadTab);

      expect(await screen.findByText("You're all caught up!")).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /View All Notifications/i })).toBeInTheDocument();
    });
  });

  describe('4. Error & Loading States', () => {
    it('renders error state with retry button when API fails', async () => {
      vi.mocked(notificationApi.getNotifications).mockRejectedValueOnce(
        new Error('Network error loading notifications'),
      );

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      const errorBox = await screen.findByRole('alert');
      expect(errorBox).toBeInTheDocument();
      expect(screen.getByText('Network error loading notifications')).toBeInTheDocument();

      // Retry
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [mockNotif1],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 1,
      });

      const retryBtn = screen.getByRole('button', { name: /Retry/i });
      fireEvent.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText('Order Confirmed: VN-202609-001')).toBeInTheDocument();
      });
    });
  });

  describe('5. Pagination & Navigation', () => {
    it('handles pagination controls and page changes', async () => {
      vi.mocked(notificationApi.getNotifications)
        .mockResolvedValueOnce({
          items: [mockNotif1],
          total: 15,
          page: 1,
          limit: 10,
          totalPages: 2,
          unreadCount: 1,
        })
        .mockResolvedValueOnce({
          items: [mockNotif2],
          total: 15,
          page: 2,
          limit: 10,
          totalPages: 2,
          unreadCount: 1,
        });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await screen.findByText('Showing 1–10 of 15');

      const prevBtn = screen.getByRole('button', { name: /Previous/i });
      const nextBtn = screen.getByRole('button', { name: /Next/i });

      expect(prevBtn).toBeDisabled();
      expect(nextBtn).toBeEnabled();

      fireEvent.click(nextBtn);

      await waitFor(() => {
        expect(notificationApi.getNotifications).toHaveBeenCalledWith({
          page: 2,
          limit: 10,
          unreadOnly: false,
        });
      });
    });

    it('navigates to actionUrl when notification card is clicked', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: [mockNotif1],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 1,
      });
      vi.mocked(notificationApi.markAsRead).mockResolvedValueOnce({
        ...mockNotif1,
        isRead: true,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/orders/VN-202609-001" element={<div>Order Detail Destination</div>} />
          </Routes>
        </MemoryRouter>,
      );

      const card = await screen.findByTestId('notification-item');
      fireEvent.click(card);

      await waitFor(() => {
        expect(screen.getByText('Order Detail Destination')).toBeInTheDocument();
      });
    });
  });

  describe('6. Accessibility & Touch Targets', () => {
    it('ensures notification items have role="listitem" and tablist has proper aria attributes', async () => {
      vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
        items: mockNotifications,
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
        unreadCount: 2,
      });

      render(
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      const list = await screen.findByRole('list', { name: /Notification list/i });
      expect(list).toBeInTheDocument();

      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(3);

      const tablist = screen.getByRole('tablist', { name: /Filter notifications/i });
      expect(tablist).toBeInTheDocument();

      const allTab = screen.getByRole('tab', { name: /All Notifications/i });
      const unreadTab = screen.getByRole('tab', { name: /Unread only/i });

      expect(allTab).toHaveAttribute('aria-selected', 'true');
      expect(unreadTab).toHaveAttribute('aria-selected', 'false');
    });
  });
});
