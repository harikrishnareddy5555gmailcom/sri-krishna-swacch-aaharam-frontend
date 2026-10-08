import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminShell } from '../components/AdminShell.js';
import { AdminLayout } from '../components/AdminLayout.js';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.js';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import { UserRole } from '@vishkaraa/types';

// ─── Global Mock State ────────────────────────────────────────────────────────

const { mockState } = vi.hoisted(() => ({
  mockState: {
    userRole: 'ADMIN',
    allowedPermissions: [] as string[],
    featuresEnabled: [] as Array<{ key: string; isEnabled: boolean }>,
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
          id: 'admin-perm-test-1',
          email: 'admin@vishkaraa.local',
          firstName: 'Admin',
          lastName: 'Tester',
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
    getUnreadCount: vi.fn().mockResolvedValue({ unreadCount: 0 }),
  },
}));

function renderInPermissionContext(
  ui: React.ReactElement,
  {
    initialRoute = '/admin',
    userRole = UserRole.ADMIN,
    permissions = [] as string[],
    features = [] as Array<{ key: string; isEnabled: boolean }>,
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

describe('Phase 20G.3: Permission-Aware Admin Dashboard & Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─── 1. Dashboard Shortcut Visibility by Permission ─────────────────────────

  describe('1. Dashboard Quick Actions: Permission Gating', () => {
    it('shows only permitted shortcuts for an ADMIN with partial permissions', async () => {
      // Admin has PRODUCTS.VIEW and ORDERS.VIEW, but lacks PRODUCTS.CREATE and CATEGORIES.VIEW
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'PRODUCTS.VIEW', 'ORDERS.VIEW'],
          features: [
            { key: 'PRODUCTS', isEnabled: true },
            { key: 'ORDERS', isEnabled: true },
            { key: 'CATEGORIES', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-manage-products')).toBeInTheDocument();
      });

      // Permitted shortcuts are visible
      expect(document.getElementById('shortcut-manage-products')).toBeInTheDocument();
      expect(document.getElementById('shortcut-view-orders')).toBeInTheDocument();
      expect(document.getElementById('shortcut-storefront-content')).toBeInTheDocument();

      // Unpermitted shortcuts must NOT be visible
      expect(document.getElementById('shortcut-add-product')).toBeNull();
      expect(document.getElementById('shortcut-manage-categories')).toBeNull();
    });

    it('shows shortcut-add-product when ADMIN has PRODUCTS.CREATE permission', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'PRODUCTS.CREATE'],
          features: [{ key: 'PRODUCTS', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-add-product')).toBeInTheDocument();
      });

      expect(document.getElementById('shortcut-add-product')).toBeInTheDocument();
      expect(document.getElementById('shortcut-manage-products')).toBeNull();
      expect(document.getElementById('shortcut-view-orders')).toBeNull();
    });

    it('shows shortcut-manage-categories when ADMIN has CATEGORIES.VIEW permission', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'CATEGORIES.VIEW'],
          features: [{ key: 'CATEGORIES', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-manage-categories')).toBeInTheDocument();
      });

      expect(document.getElementById('shortcut-manage-categories')).toBeInTheDocument();
      expect(document.getElementById('shortcut-add-product')).toBeNull();
    });
  });

  // ─── 2. Feature-Flag Awareness for Shortcuts ─────────────────────────────────

  describe('2. Dashboard Quick Actions: Feature Flag Gating', () => {
    it('hides shortcut when feature is disabled, even if permission is granted', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'PRODUCTS.CREATE', 'PRODUCTS.VIEW', 'ORDERS.VIEW'],
          features: [
            { key: 'PRODUCTS', isEnabled: false }, // Products feature disabled
            { key: 'ORDERS', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-view-orders')).toBeInTheDocument();
      });

      // Products shortcuts hidden because feature PRODUCTS is disabled
      expect(document.getElementById('shortcut-add-product')).toBeNull();
      expect(document.getElementById('shortcut-manage-products')).toBeNull();

      // Orders shortcut remains visible because feature ORDERS is enabled and permission granted
      expect(document.getElementById('shortcut-view-orders')).toBeInTheDocument();
    });
  });

  // ─── 3. Dashboard Navigation Cards: Permission & Feature Gating ──────────────

  describe('3. Dashboard Navigation Cards Gating', () => {
    it('shows catalog and orders cards only when permitted and features are active', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'PRODUCTS.VIEW'], // lacks ORDERS.VIEW, INVOICES.VIEW, etc.
          features: [
            { key: 'PRODUCTS', isEnabled: true },
            { key: 'ORDERS', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
      });

      // Catalog card is visible
      expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();

      // Orders card is hidden due to missing ORDERS.VIEW
      expect(document.getElementById('admin-nav-orders')).toBeNull();

      // Invoices card is hidden due to missing INVOICES.VIEW
      expect(document.getElementById('admin-nav-invoices')).toBeNull();

      // Storefront content remains visible (documented gap)
      expect(document.getElementById('admin-nav-content')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-permissions')).toBeInTheDocument();
    });

    it('hides catalog card when feature PRODUCTS is disabled', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', 'PRODUCTS.VIEW', 'ORDERS.VIEW'],
          features: [
            { key: 'PRODUCTS', isEnabled: false }, // disabled
            { key: 'ORDERS', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
      });

      expect(document.getElementById('admin-nav-catalog')).toBeNull();
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    });
  });

  // ─── 4. Sidebar Navigation: Permission & Feature Gating ──────────────────────

  describe('4. Sidebar Navigation Gating in AdminShell', () => {
    it('hides Dashboard, Catalog, Orders, and Settings when their respective permissions are absent', async () => {
      renderInPermissionContext(
        <AdminShell>
          <div>Main Content</div>
        </AdminShell>,
        {
          // Only INVOICES.VIEW granted
          permissions: ['INVOICES.VIEW'],
          features: [
            { key: 'DASHBOARD', isEnabled: true },
            { key: 'PRODUCTS', isEnabled: true },
            { key: 'ORDERS', isEnabled: true },
            { key: 'INVOICES', isEnabled: true },
            { key: 'SETTINGS', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-nav-invoices')).toBeInTheDocument();
      });

      // Invoices is visible
      expect(document.getElementById('admin-nav-invoices')).toBeInTheDocument();

      // Dashboard, Catalog, Orders, and Settings must be hidden due to missing permissions
      expect(document.getElementById('admin-nav-dashboard')).toBeNull();
      expect(document.getElementById('admin-nav-catalog')).toBeNull();
      expect(document.getElementById('admin-nav-orders')).toBeNull();
      expect(document.getElementById('admin-nav-settings')).toBeNull();

      // Content and Permissions remain accessible
      expect(document.getElementById('admin-nav-content')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-permissions')).toBeInTheDocument();
    });

    it('hides sidebar items when their feature toggle is disabled', async () => {
      renderInPermissionContext(
        <AdminShell>
          <div>Main Content</div>
        </AdminShell>,
        {
          permissions: [
            'DASHBOARD.VIEW',
            'PRODUCTS.VIEW',
            'ORDERS.VIEW',
            'INVOICES.VIEW',
            'SETTINGS.VIEW',
          ],
          features: [
            { key: 'DASHBOARD', isEnabled: false }, // disabled
            { key: 'PRODUCTS', isEnabled: false },  // disabled
            { key: 'ORDERS', isEnabled: true },
            { key: 'INVOICES', isEnabled: true },
            { key: 'SETTINGS', isEnabled: false },  // disabled
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
      });

      expect(document.getElementById('admin-nav-dashboard')).toBeNull();
      expect(document.getElementById('admin-nav-catalog')).toBeNull();
      expect(document.getElementById('admin-nav-settings')).toBeNull();

      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-invoices')).toBeInTheDocument();
    });
  });

  // ─── 5. SUPER_ADMIN Effective Permissions ────────────────────────────────────

  describe('5. SUPER_ADMIN Role Behavior', () => {
    it('SUPER_ADMIN sees all shortcuts and cards when features are enabled without explicit permission entries', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          userRole: UserRole.SUPER_ADMIN,
          permissions: [], // empty permissions array, but SUPER_ADMIN wildcard applies
          features: [
            { key: 'DASHBOARD', isEnabled: true },
            { key: 'PRODUCTS', isEnabled: true },
            { key: 'CATEGORIES', isEnabled: true },
            { key: 'ORDERS', isEnabled: true },
            { key: 'INVOICES', isEnabled: true },
            { key: 'SHIPPING', isEnabled: true },
            { key: 'EXPENSES', isEnabled: true },
            { key: 'FINANCE', isEnabled: true },
            { key: 'USER_MANAGEMENT', isEnabled: true },
            { key: 'SETTINGS', isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-add-product')).toBeInTheDocument();
      });

      // Quick actions
      expect(document.getElementById('shortcut-add-product')).toBeInTheDocument();
      expect(document.getElementById('shortcut-manage-products')).toBeInTheDocument();
      expect(document.getElementById('shortcut-manage-categories')).toBeInTheDocument();
      expect(document.getElementById('shortcut-view-orders')).toBeInTheDocument();
      expect(document.getElementById('shortcut-storefront-content')).toBeInTheDocument();

      // Cards
      expect(document.getElementById('admin-nav-catalog')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-invoices')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-shipments')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-expenses')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-finance')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-users')).toBeInTheDocument();

      // Sidebar items
      expect(document.getElementById('admin-nav-dashboard')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-settings')).toBeInTheDocument();
    });

    it('SUPER_ADMIN still respects disabled feature flags', async () => {
      renderInPermissionContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          userRole: UserRole.SUPER_ADMIN,
          permissions: [],
          features: [
            { key: 'PRODUCTS', isEnabled: false }, // feature disabled platform-wide
            { key: 'ORDERS', isEnabled: true },
          ],
        },
      );

      // 1. Wait for auth session to be restored and initial render to mount
      await waitFor(() => {
        expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
      });

      // 2. Wait for effective features to apply: PRODUCTS is disabled platform-wide, so shortcut and card disappear
      await waitFor(() => {
        expect(document.getElementById('shortcut-add-product')).toBeNull();
        expect(document.getElementById('admin-nav-catalog')).toBeNull();
      });

      // Product capability is disabled platform-wide, so even SUPER_ADMIN cannot see it
      expect(document.getElementById('shortcut-add-product')).toBeNull();
      expect(document.getElementById('shortcut-manage-products')).toBeNull();
      expect(document.getElementById('admin-nav-catalog')).toBeNull();

      // Orders capability is enabled, so SUPER_ADMIN can see it
      expect(document.getElementById('shortcut-view-orders')).toBeInTheDocument();
      expect(document.getElementById('admin-nav-orders')).toBeInTheDocument();
    });
  });
});
