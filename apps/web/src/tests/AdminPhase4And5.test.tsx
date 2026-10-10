import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminNotificationBell } from '../components/admin/AdminNotificationBell.js';
import { QuickAddProductDrawer } from '../components/admin/QuickAddProductDrawer.js';
import { notificationApi } from '../api/notifications.js';
import * as catalogApi from '../api/catalog.js';
import { NotificationCategory } from '@vishkaraa/types';

vi.mock('../api/notifications.js', () => ({
  notificationApi: {
    getUnreadCount: vi.fn(),
    getNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

vi.mock('../api/catalog.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/catalog.js')>();
  return {
    ...actual,
    quickCreateProduct: vi.fn(),
    uploadProductMediaDirect: vi.fn(),
  };
});

describe('Phase 4: Admin Notification Bell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders bell icon and displays unread count badge when unread notifications exist', async () => {
    vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 5 });

    render(
      <MemoryRouter>
        <AdminNotificationBell />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    const bellBtn = screen.getByRole('button', { name: /5 unread admin notifications/i });
    expect(bellBtn).toBeInTheDocument();
  });

  it('opens dropdown with recent 5 notifications when clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(notificationApi.getUnreadCount).mockResolvedValueOnce({ unreadCount: 2 });
    vi.mocked(notificationApi.getNotifications).mockResolvedValueOnce({
      items: [
        {
          id: 'n-1',
          eventType: 'ADMIN_NEW_ORDER',
          category: NotificationCategory.OPERATIONAL,
          title: 'New Order Received',
          body: 'Order #VN-2026-1001 placed for ₹1,200',
          isRead: false,
          readAt: null,
          createdAt: new Date().toISOString(),
          actionUrl: '/admin/orders/ord-1',
        },
      ],
      total: 1,
      page: 1,
      limit: 5,
      totalPages: 1,
      unreadCount: 1,
    });

    render(
      <MemoryRouter>
        <AdminNotificationBell />
      </MemoryRouter>
    );

    const bellBtn = await screen.findByRole('button', { name: /unread admin notifications/i });
    await user.click(bellBtn);

    await waitFor(() => {
      expect(screen.getByText('New Order Received')).toBeInTheDocument();
      expect(screen.getByText('Order #VN-2026-1001 placed for ₹1,200')).toBeInTheDocument();
      expect(screen.getByText(/View All Notifications/i)).toBeInTheDocument();
    });
  });
});

describe('Phase 5: Quick Add Product Drawer', () => {
  const mockCategories = [
    { id: 'cat-1', name: 'Cold-Pressed Oils' },
    { id: 'cat-2', name: 'Natural Foods' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render when open is false', () => {
    const { container } = render(
      <QuickAddProductDrawer
        open={false}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        categories={mockCategories}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders step 1 and validates required fields before moving to step 2', async () => {
    const user = userEvent.setup();
    render(
      <QuickAddProductDrawer
        open={true}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        categories={mockCategories}
      />
    );

    expect(screen.getByText(/Quick Add Product/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Product Name/i)).toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /Next Step/i });
    expect(nextBtn).toBeDisabled();

    // Type product name
    await user.type(screen.getByLabelText(/Product Name/i), 'Cold Pressed Mustard Oil');
    expect(nextBtn).toBeEnabled();

    // Click next step to go to Step 2: Sizes & Pricing
    await user.click(nextBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Sizes & Pricing/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Package Size \*/i)).toBeInTheDocument();
    });
  });

  it('completes all 3 steps and calls quickCreateProduct API on publish', async () => {
    const user = userEvent.setup();
    const handleSuccess = vi.fn();
    const handleClose = vi.fn();

    vi.mocked(catalogApi.quickCreateProduct).mockResolvedValueOnce({
      id: 'prod-new-1',
      name: 'Cold Pressed Mustard Oil',
      slug: 'cold-pressed-mustard-oil',
    });

    render(
      <QuickAddProductDrawer
        open={true}
        onClose={handleClose}
        onSuccess={handleSuccess}
        categories={mockCategories}
      />
    );

    // Step 1: Basics
    await user.type(screen.getByLabelText(/Product Name/i), 'Cold Pressed Mustard Oil');
    await user.click(screen.getByRole('button', { name: /Next Step/i }));

    // Step 2: Pricing
    const priceInput = await screen.findByPlaceholderText('190');
    await user.type(priceInput, '250');
    await user.click(screen.getByRole('button', { name: /Next Step/i }));

    // Step 3: Review & Publish
    await waitFor(() => {
      expect(screen.getByText(/Review Before Publishing/i)).toBeInTheDocument();
      expect(screen.getByText(/₹250/i)).toBeInTheDocument();
    });

    const publishBtn = screen.getByRole('button', { name: /Publish Product/i });
    await user.click(publishBtn);

    await waitFor(() => {
      expect(catalogApi.quickCreateProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Cold Pressed Mustard Oil',
          categoryId: 'cat-1',
          variants: [
            expect.objectContaining({
              packageSize: '500ml',
              price: 25000, // ₹250 in paise
            }),
          ],
        })
      );
      expect(handleSuccess).toHaveBeenCalledWith('prod-new-1');
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
