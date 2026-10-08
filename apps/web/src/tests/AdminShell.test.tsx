import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminShell } from '../components/AdminShell.js';
import { AdminLayout } from '../components/AdminLayout.js';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.js';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage.js';
import AdminContentPage from '../pages/admin/AdminContentPage.js';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import { UserRole } from '@vishkaraa/types';

// ─── Global Mock State ────────────────────────────────────────────────────────

const { mockState } = vi.hoisted(() => ({
  mockState: {
    userRole: 'ADMIN',
    allowedPermissions: [
      'DASHBOARD.VIEW',
      'PRODUCTS.VIEW',
      'ORDERS.VIEW',
      'INVOICES.VIEW',
      'SHIPPING.VIEW',
      'EXPENSES.VIEW',
      'FINANCE.VIEW',
      'USERS.VIEW',
      'SETTINGS.VIEW',
    ],
    featuresEnabled: [
      { key: 'INVOICES', isEnabled: true },
      { key: 'SHIPPING', isEnabled: true },
      { key: 'EXPENSES', isEnabled: true },
      { key: 'FINANCE', isEnabled: true },
      { key: 'USER_MANAGEMENT', isEnabled: true },
    ],
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-admin-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockImplementation(() =>
      Promise.resolve({
        success: true,
        data: {
          id: 'admin-test-1',
          email: 'admin@vishkaraa.local',
          firstName: 'Admin',
          lastName: 'User',
          role: mockState.userRole,
          permissions: mockState.allowedPermissions,
        },
      }),
    ),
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
    post: vi.fn().mockResolvedValue({ data: {} }),
  },
  tokenStore: {
    get: () => 'mock-admin-token',
    set: vi.fn(),
    clear: vi.fn(),
  },
}));

vi.mock('../api/notifications.js', () => ({
  notificationApi: {
    getUnreadCount: vi.fn().mockResolvedValue({ unreadCount: 3 }),
  },
}));

vi.mock('../api/settings.js', () => ({
  settingsApi: {
    getAllSettings: vi.fn().mockResolvedValue([
      { key: 'order.cancellation_window_hours', value: 24, description: 'Cancellation Window', isReadOnly: false, updatedAt: '2026-10-01' },
    ]),
    updateSetting: vi.fn().mockResolvedValue({ success: true }),
  },
}));

vi.mock('../api/content.js', () => ({
  getAdminContent: vi.fn().mockResolvedValue({
    published: { version: 1 },
    draft: {
      hero: { heading: 'Pure & Natural', highlightText: 'Cold Pressed', description: 'Real oils', ctaText: 'Shop Now', ctaLink: '/products', backgroundMediaId: null },
      announcement: { enabled: true, text: 'Free shipping on orders above ₹499', link: '/products' },
      story: { title: 'Traditional Chekku', body: 'Made with love', videoUrl: null, images: [] },
      faqs: [],
      policies: { privacy: '', terms: '', shipping: '', refund: '', cancellation: '' },
    },
    hasUnpublishedChanges: false,
    auditLog: [],
  }),
  saveAdminDraft: vi.fn().mockResolvedValue({}),
  publishAdminDraft: vi.fn().mockResolvedValue({ published: { version: 2 }, draft: {} }),
  revertAdminDraft: vi.fn().mockResolvedValue({}),
}));

function renderInAdminShell(
  ui: React.ReactElement,
  {
    initialRoute = '/admin',
    userRole = UserRole.ADMIN,
    permissions = mockState.allowedPermissions,
    features = mockState.featuresEnabled,
  }: {
    initialRoute?: string;
    userRole?: UserRole;
    permissions?: string[];
    features?: Array<{ key: string; isEnabled: boolean }>;
  } = {},
) {
  mockState.userRole = userRole;
  mockState.allowedPermissions = permissions;
  mockState.featuresEnabled = features;

  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('AdminShell & Unified Admin Layout (Phase 20G.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.userRole = UserRole.ADMIN;
    mockState.allowedPermissions = [
      'DASHBOARD.VIEW',
      'PRODUCTS.VIEW',
      'ORDERS.VIEW',
      'INVOICES.VIEW',
      'SHIPPING.VIEW',
      'EXPENSES.VIEW',
      'FINANCE.VIEW',
      'USERS.VIEW',
      'SETTINGS.VIEW',
    ];
    mockState.featuresEnabled = [
      { key: 'INVOICES', isEnabled: true },
      { key: 'SHIPPING', isEnabled: true },
      { key: 'EXPENSES', isEnabled: true },
      { key: 'FINANCE', isEnabled: true },
      { key: 'USER_MANAGEMENT', isEnabled: true },
    ];
  });

  // 1. AdminShell renders the administrative layout
  it('1. AdminShell renders the administrative layout with desktop sidebar, topbar, and brand mark', async () => {
    renderInAdminShell(
      <AdminShell title="Test Section" subtitle="Test Subtitle">
        <div data-testid="test-child">Child Content</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('test-child')).toBeInTheDocument();
    });

    expect(screen.getByRole('complementary', { name: 'Admin sidebar' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'admin-main-content');
    expect(screen.getByText('Sri Krishna Swacch Aaharam')).toBeInTheDocument();
    expect(screen.getByText('Admin Center')).toBeInTheDocument();
  });

  // 2. Sidebar navigation renders correctly
  it('2. Sidebar navigation renders correct links and icons', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Content</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(document.getElementById('admin-nav-users')).toBeInTheDocument();
    });

    expect(document.getElementById('admin-nav-dashboard')).toHaveAttribute('href', '/admin');
    expect(document.getElementById('admin-nav-catalog')).toHaveAttribute('href', '/admin/catalog');
    expect(document.getElementById('admin-nav-orders')).toHaveAttribute('href', '/admin/orders');
    expect(document.getElementById('admin-nav-invoices')).toHaveAttribute('href', '/admin/invoices');
    expect(document.getElementById('admin-nav-shipments')).toHaveAttribute('href', '/admin/shipments');
    expect(document.getElementById('admin-nav-expenses')).toHaveAttribute('href', '/admin/expenses');
    expect(document.getElementById('admin-nav-finance')).toHaveAttribute('href', '/admin/finance');
    expect(document.getElementById('admin-nav-users')).toHaveAttribute('href', '/admin/users');
    expect(document.getElementById('admin-nav-content')).toHaveAttribute('href', '/admin/content');
    expect(document.getElementById('admin-nav-permissions')).toHaveAttribute('href', '/permissions');
    expect(document.getElementById('admin-nav-settings')).toHaveAttribute('href', '/admin/settings');
  });

  // 3. Existing permission filtering remains effective
  it('3. Permission and feature filtering hides restricted modules', async () => {
    // Disable Invoices and Shipping
    const restrictedPermissions = ['DASHBOARD.VIEW', 'PRODUCTS.VIEW', 'ORDERS.VIEW', 'SETTINGS.VIEW'];
    const restrictedFeatures = [
      { key: 'INVOICES', isEnabled: false },
      { key: 'SHIPPING', isEnabled: false },
      { key: 'EXPENSES', isEnabled: false },
      { key: 'FINANCE', isEnabled: false },
      { key: 'USER_MANAGEMENT', isEnabled: false },
    ];

    renderInAdminShell(
      <AdminShell>
        <div>Content</div>
      </AdminShell>,
      { permissions: restrictedPermissions, features: restrictedFeatures },
    );

    await waitFor(() => {
      expect(document.getElementById('admin-nav-dashboard')).toBeInTheDocument();
    });

    expect(document.getElementById('admin-nav-invoices')).toBeNull();
    expect(document.getElementById('admin-nav-shipments')).toBeNull();
    expect(document.getElementById('admin-nav-expenses')).toBeNull();
    expect(document.getElementById('admin-nav-finance')).toBeNull();
    expect(document.getElementById('admin-nav-users')).toBeNull();

    // Standard modules with permission granted remain accessible
    expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
    expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    expect(document.getElementById('admin-nav-content')).toBeInTheDocument();
    expect(document.getElementById('admin-nav-settings')).toBeInTheDocument();
  });

  // 4. Active route highlighting works
  it('4. Active route highlighting sets aria-current="page" on exact matching navigation link', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Orders Content</div>
      </AdminShell>,
      { initialRoute: '/admin/orders' },
    );

    await waitFor(() => {
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    });

    expect(document.getElementById('admin-nav-orders')).toHaveAttribute('aria-current', 'page');
    expect(document.getElementById('admin-nav-dashboard')).not.toHaveAttribute('aria-current');
    expect(document.getElementById('admin-nav-catalog')).not.toHaveAttribute('aria-current');
  });

  // 5. Subroutes highlight the correct parent item
  it('5. Subroutes highlight the correct parent navigation item', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Catalog Detail Content</div>
      </AdminShell>,
      { initialRoute: '/admin/catalog/products/new' },
    );

    await waitFor(() => {
      expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
    });

    expect(document.getElementById('admin-nav-catalog')).toHaveAttribute('aria-current', 'page');
    expect(document.getElementById('admin-nav-dashboard')).not.toHaveAttribute('aria-current');
  });

  it('5b. Order detail subroute highlights parent Orders item', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Order Detail Content</div>
      </AdminShell>,
      { initialRoute: '/admin/orders/ord-9988' },
    );

    await waitFor(() => {
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    });

    expect(document.getElementById('admin-nav-orders')).toHaveAttribute('aria-current', 'page');
  });

  // 6. Mobile navigation opens and closes
  it('6. Mobile navigation opens and closes via toggle and close buttons', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Body</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-mobile-toggle')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('admin-mobile-drawer')).toBeNull();

    // Open mobile drawer
    fireEvent.click(screen.getByTestId('admin-mobile-toggle'));
    expect(screen.getByTestId('admin-mobile-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('admin-mobile-toggle')).toHaveAttribute('aria-expanded', 'true');

    // Close mobile drawer using close button
    fireEvent.click(screen.getByTestId('admin-mobile-drawer-close'));
    expect(screen.queryByTestId('admin-mobile-drawer')).toBeNull();
    expect(screen.getByTestId('admin-mobile-toggle')).toHaveAttribute('aria-expanded', 'false');
  });

  // 7. Escape closes the mobile drawer and restores focus
  it('7. Escape key closes the mobile drawer and restores focus to toggle button', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Body</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-mobile-toggle')).toBeInTheDocument();
    });

    // Open drawer
    fireEvent.click(screen.getByTestId('admin-mobile-toggle'));
    expect(screen.getByTestId('admin-mobile-drawer')).toBeInTheDocument();

    // Press Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('admin-mobile-drawer')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('admin-mobile-toggle'));
  });

  // 8. Selecting a mobile navigation link closes the drawer
  it('8. Selecting a mobile navigation link closes the drawer', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Body</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-mobile-toggle')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
    });

    // Open drawer
    fireEvent.click(screen.getByTestId('admin-mobile-toggle'));
    expect(screen.getByTestId('admin-mobile-drawer')).toBeInTheDocument();

    // Click mobile catalog link
    const mobileCatalogLink = screen.getByTestId('mobile-nav-admin-nav-catalog');
    fireEvent.click(mobileCatalogLink);

    expect(screen.queryByTestId('admin-mobile-drawer')).toBeNull();
  });

  // 9. Skip-to-content link works
  it('9. Skip-to-content link exists, targets main content container, and has accessible class', () => {
    renderInAdminShell(
      <AdminShell mainId="admin-main-test">
        <div>Content</div>
      </AdminShell>,
    );

    const skipLink = document.getElementById('admin-skip-to-content');
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute('href', '#admin-main-test');
    expect(skipLink?.classList.contains('skip-to-content-link')).toBe(true);

    const mainEl = document.getElementById('admin-main-test');
    expect(mainEl).toBeInTheDocument();
    expect(mainEl).toHaveAttribute('tabIndex', '-1');
  });

  // 10. Keyboard navigation and focus behavior remain functional
  it('10. Drawer backdrop click closes drawer and restores focus', async () => {
    renderInAdminShell(
      <AdminShell>
        <div>Body</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-mobile-toggle')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('admin-mobile-toggle'));
    expect(screen.getByTestId('admin-mobile-drawer')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-mobile-backdrop'));
    expect(screen.queryByTestId('admin-mobile-drawer')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('admin-mobile-toggle'));
  });

  // 11. Admin Dashboard rendering inside the shared shell
  it('11. Admin Dashboard renders inside AdminLayout without customer Header/Footer', async () => {
    renderInAdminShell(
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
      </Routes>,
      { initialRoute: '/admin' },
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Admin Dashboard/i })).toBeInTheDocument();
      expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
    });

    // Shell sidebar and topbar must be present
    expect(screen.getByRole('complementary', { name: 'Admin sidebar' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();

    // Customer storefront header and footer must NOT be present
    expect(screen.queryByTestId('storefront-header')).toBeNull();
    expect(screen.queryByTestId('storefront-footer')).toBeNull();
    expect(screen.queryByText('← Back to Home')).toBeNull();

    // All dashboard cards remain present
    expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
    expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    expect(document.getElementById('admin-nav-content')).toBeInTheDocument();
  });

  // 12. Admin Settings without a nested shell
  it('12. Admin Settings renders inside AdminLayout without duplicate or nested AdminShell', async () => {
    renderInAdminShell(
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
      </Routes>,
      { initialRoute: '/admin/settings', userRole: UserRole.SUPER_ADMIN },
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /System & Store Settings/i })).toBeInTheDocument();
    });

    // Exactly one Admin sidebar must exist in the document (no nested shells!)
    const sidebars = screen.getAllByRole('complementary', { name: 'Admin sidebar' });
    expect(sidebars).toHaveLength(1);

    // Exactly one Admin topbar banner must exist
    const banners = screen.getAllByRole('banner');
    expect(banners).toHaveLength(1);

    // Settings page container renders
    expect(document.getElementById('admin-settings-page')).toBeInTheDocument();
  });

  // 13. Admin Content without customer Header/Footer
  it('13. Admin Content renders inside AdminLayout without customer Header or Footer', async () => {
    renderInAdminShell(
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin/content" element={<AdminContentPage />} />
        </Route>
      </Routes>,
      { initialRoute: '/admin/content' },
    );

    await waitFor(() => {
      expect(screen.getByText('Storefront Content Management')).toBeInTheDocument();
    });

    // Administrative shell is present
    expect(screen.getByRole('complementary', { name: 'Admin sidebar' })).toBeInTheDocument();

    // No customer storefront elements
    expect(screen.queryByTestId('storefront-header')).toBeNull();
    expect(screen.queryByTestId('storefront-footer')).toBeNull();
    expect(document.getElementById('admin-content-page')).toBeInTheDocument();
  });

  // 14. Representative operational page retaining functionality
  it('14. Persistent navigation remains visible while switching between admin modules', async () => {
    renderInAdminShell(
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<div>Dashboard View</div>} />
          <Route path="/admin/orders" element={<div>Orders View</div>} />
        </Route>
      </Routes>,
      { initialRoute: '/admin' },
    );

    await waitFor(() => {
      expect(screen.getByText('Dashboard View')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    });

    const ordersNavLink = document.getElementById('admin-nav-orders')!;
    expect(ordersNavLink).toBeInTheDocument();
    expect(ordersNavLink).toHaveAttribute('href', '/admin/orders');

    // Click to navigate to orders
    fireEvent.click(ordersNavLink);

    await waitFor(() => {
      expect(screen.getByText('Orders View')).toBeInTheDocument();
    });

    // Sidebar remains persistently rendered
    expect(screen.getByRole('complementary', { name: 'Admin sidebar' })).toBeInTheDocument();
    expect(document.getElementById('admin-nav-orders')).toHaveAttribute('aria-current', 'page');
  });
});
