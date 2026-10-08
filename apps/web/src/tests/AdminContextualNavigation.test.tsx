import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminShell } from '../components/AdminShell.js';
import { AdminLayout } from '../components/AdminLayout.js';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.js';
import { AdminCatalogPage } from '../pages/admin/AdminCatalogPage.js';
import AdminProductDetailPage from '../pages/admin/AdminProductDetailPage.js';
import AdminExpensesPage from '../pages/admin/AdminExpensesPage.js';
import AdminOrderDetailPage from '../pages/admin/AdminOrderDetailPage.js';
import AdminInvoiceDetailPage from '../pages/admin/AdminInvoiceDetailPage.js';
import AdminShipmentDetailPage from '../pages/admin/AdminShipmentDetailPage.js';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import * as catalogApi from '../api/catalog.js';
import { expensesApi } from '../api/expenses.js';
import { orderApi } from '../api/orders.js';
import { invoiceApi } from '../api/invoices.js';
import { shippingApi } from '../api/shipping.js';
import {
  UserRole,
  Permissions,
  FeatureKey,
  OrderStatus,
  InvoiceStatus,
  ShipmentStatus,
  type AdminOrderDetailDto,
  type InvoiceDto,
  type AdminShipmentDto,
} from '@vishkaraa/types';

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
          id: 'admin-nav-test-1',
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

const mockOrderFixture: AdminOrderDetailDto = {
  id: 'ord-uuid-1',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-cust-1',
  checkoutSessionId: 'sess_mock_123',
  paymentAttemptId: 'att_mock_123',
  status: OrderStatus.CONFIRMED,
  currency: 'INR',
  subtotal: 149900,
  tax: 0,
  discount: 10000,
  totalAmount: 144900,
  confirmedAt: '2026-09-29T10:00:00.000Z',
  cancelledAt: null,
  customer: {
    id: 'user-cust-1',
    email: 'nandini@example.com',
    firstName: 'Nandini',
    lastName: 'Patel',
  },
  shipping: {
    name: 'Nandini Patel',
    phone: '+919876543210',
    line1: '12 Marigold Lane',
    line2: null,
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    country: 'IN',
  },
  items: [],
  auditTrail: [],
  createdAt: '2026-09-29T10:00:00.000Z',
  updatedAt: '2026-09-29T10:00:00.000Z',
};

const mockInvoiceFixture: InvoiceDto = {
  id: 'inv-uuid-1',
  invoiceNumber: 'VN-INV-202609-0001',
  orderId: 'ord-uuid-1',
  orderNumber: 'VN-202609-TEST0001',
  userId: 'user-cust-1',
  status: InvoiceStatus.ISSUED,
  currency: 'INR',
  subtotal: 149900,
  discountTotal: 10000,
  shippingTotal: 5000,
  taxTotal: 0,
  grandTotal: 144900,
  billingName: 'Nandini Patel',
  billingPhone: '+919876543210',
  billingLine1: '12 Marigold Lane',
  billingLine2: 'Apt 4B',
  billingCity: 'Pune',
  billingState: 'Maharashtra',
  billingPostalCode: '411001',
  billingCountry: 'India',
  billingAddress: null,
  sellerName: 'Vishkaraa Naturals Pvt Ltd',
  sellerAddressLine1: '5th Floor, Ayurveda Tower',
  sellerAddressLine2: 'Koramangala',
  sellerCity: 'Bengaluru',
  sellerState: 'Karnataka',
  sellerPostalCode: '560034',
  sellerCountry: 'India',
  sellerEmail: 'care@vishkaraa.com',
  sellerPhone: '+918000000000',
  sellerGstin: '29AABCV1234R1Z5',
  sellerSnapshot: null,
  customerGstin: null,
  placeOfSupply: null,
  isReverseCharge: false,
  invoiceType: 'TAX_INVOICE',
  issuedAt: '2026-09-29T10:05:00.000Z',
  cancelledAt: null,
  cancelReason: null,
  createdAt: '2026-09-29T10:05:00.000Z',
  updatedAt: '2026-09-29T10:05:00.000Z',
  items: [],
};

const mockShipmentFixture: AdminShipmentDto = {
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
  items: [],
  events: [],
  createdAt: '2026-09-29T10:00:00.000Z',
  updatedAt: '2026-09-29T10:00:00.000Z',
};

function renderInNavContext(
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

describe('Phase 20G.4: Admin Dashboard Settings & Contextual Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─── 1. Settings Card Discoverability & Gating ──────────────────────────────

  describe('Settings Card Discoverability on Dashboard', () => {
    it('1. renders Settings card when SETTINGS_VIEW permission and SETTINGS feature are enabled', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', Permissions.SETTINGS_VIEW],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        const dashboard = document.getElementById('admin-dashboard-page');
        expect(dashboard?.querySelector('a[href="/admin/settings"]')).toBeInTheDocument();
      }, { timeout: 3000 });

      const dashboard = document.getElementById('admin-dashboard-page');
      const settingsLink = dashboard?.querySelector('a[href="/admin/settings"]');
      expect(settingsLink).toBeInTheDocument();
      expect(settingsLink).toHaveAttribute('id', 'admin-nav-settings');
      expect(dashboard).toHaveTextContent('Configure system preferences');
    });

    it('2. hides Settings card when SETTINGS_VIEW permission is missing', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW'],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-dashboard-page')).toBeInTheDocument();
      });

      await waitFor(() => {
        const dashboard = document.getElementById('admin-dashboard-page');
        expect(dashboard?.querySelector('a[href="/admin/settings"]')).toBeNull();
      });
    });

    it('3. hides Settings card when SETTINGS feature is disabled', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', Permissions.SETTINGS_VIEW],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: false },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-dashboard-page')).toBeInTheDocument();
      });

      await waitFor(() => {
        const dashboard = document.getElementById('admin-dashboard-page');
        expect(dashboard?.querySelector('a[href="/admin/settings"]')).toBeNull();
      });
    });

    it('4. SUPER_ADMIN sees Settings card when feature is enabled without explicit permission entries', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          userRole: UserRole.SUPER_ADMIN,
          permissions: [],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        const dashboard = document.getElementById('admin-dashboard-page');
        expect(dashboard?.querySelector('a[href="/admin/settings"]')).toBeInTheDocument();
      });

      const dashboard = document.getElementById('admin-dashboard-page');
      const settingsLink = dashboard?.querySelector('a[href="/admin/settings"]');
      expect(settingsLink).toBeInTheDocument();
      expect(settingsLink).toHaveAttribute('id', 'admin-nav-settings');
    });

    it('4b. SUPER_ADMIN respects disabled SETTINGS feature toggle', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          userRole: UserRole.SUPER_ADMIN,
          permissions: [],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: false },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-dashboard-page')).toBeInTheDocument();
      });

      await waitFor(() => {
        const dashboard = document.getElementById('admin-dashboard-page');
        expect(dashboard?.querySelector('a[href="/admin/settings"]')).toBeNull();
      });
    });
  });

  // ─── 2. Contextual Navigation Across Operational Pages ─────────────────────

  describe('Contextual Navigation Between Operational Pages', () => {
    it('5. Catalog page has a working return path to Admin Dashboard', async () => {
      vi.spyOn(catalogApi, 'getAdminCategories').mockResolvedValue([]);
      vi.spyOn(catalogApi, 'getAdminProducts').mockResolvedValue({ data: [], total: 0 });

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
          </Route>
        </Routes>,
        { initialRoute: '/admin/catalog' },
      );

      await waitFor(() => {
        expect(document.getElementById('catalog-back-to-dashboard')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('catalog-back-to-dashboard');
      expect(returnLink).toHaveAttribute('href', '/admin');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Admin Dashboard');
      expect(returnLink).toHaveTextContent('Back to Admin Dashboard');
    });

    it('6. Product detail page provides clear navigation back to the catalog', async () => {
      vi.spyOn(catalogApi, 'getAdminCategories').mockResolvedValue([]);
      vi.spyOn(catalogApi, 'getAdminProductById').mockResolvedValue({
        id: 'prod-123',
        name: 'Organic Sesame Oil',
        slug: 'organic-sesame-oil',
        status: 'ACTIVE',
        categoryId: 'cat-1',
        createdAt: '2026-01-01T00:00:00Z',
        variants: [],
      });
      vi.spyOn(catalogApi, 'getVariantInventory').mockResolvedValue({
        onHand: 10,
        reserved: 0,
        committed: 0,
        available: 10,
        lowStockThreshold: 5,
      });

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/catalog/products/:id" element={<AdminProductDetailPage />} />
          </Route>
        </Routes>,
        { initialRoute: '/admin/catalog/products/prod-123' },
      );

      await waitFor(() => {
        expect(document.getElementById('product-back-to-catalog')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('product-back-to-catalog');
      expect(returnLink).toHaveAttribute('href', '/admin/catalog');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Catalog');
      expect(returnLink).toHaveTextContent('Back to Products List');
    });

    it('7. Expenses page has a working return path to Admin Dashboard', async () => {
      vi.spyOn(expensesApi, 'listExpenses').mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        limit: 15,
        totalPages: 1,
      });
      vi.spyOn(expensesApi, 'getExpenseAccounts').mockResolvedValue([]);

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/expenses" element={<AdminExpensesPage />} />
          </Route>
        </Routes>,
        {
          initialRoute: '/admin/expenses',
          permissions: ['EXPENSES.VIEW'],
          features: [{ key: 'EXPENSES', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('expenses-back-to-dashboard')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('expenses-back-to-dashboard');
      expect(returnLink).toHaveAttribute('href', '/admin');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Admin Dashboard');
      expect(returnLink).toHaveTextContent('Back to Admin Dashboard');
    });

    it('8. Order detail page returns to the orders list', async () => {
      vi.spyOn(orderApi, 'adminGetOrderById').mockResolvedValue(mockOrderFixture);

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
          </Route>
        </Routes>,
        {
          initialRoute: '/admin/orders/ord-uuid-1',
          permissions: ['ORDERS.VIEW'],
          features: [{ key: 'ORDERS', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('order-detail-back-to-orders')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('order-detail-back-to-orders');
      expect(returnLink).toHaveAttribute('href', '/admin/orders');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Orders list');
      expect(returnLink).toHaveTextContent('Back to Order List');
    });

    it('9. Invoice detail page returns to the invoice list', async () => {
      vi.spyOn(invoiceApi, 'adminGetInvoiceById').mockResolvedValue(mockInvoiceFixture);

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
          </Route>
        </Routes>,
        {
          initialRoute: '/admin/invoices/inv-uuid-1',
          permissions: ['INVOICES.VIEW'],
          features: [{ key: 'INVOICES', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('invoice-detail-back-to-invoices')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('invoice-detail-back-to-invoices');
      expect(returnLink).toHaveAttribute('href', '/admin/invoices');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Invoices list');
      expect(returnLink).toHaveTextContent('Back to Invoice List');
    });

    it('10. Shipment detail page returns to the shipment list', async () => {
      vi.spyOn(shippingApi, 'adminGetShipmentById').mockResolvedValue(mockShipmentFixture);

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/shipments/:id" element={<AdminShipmentDetailPage />} />
          </Route>
        </Routes>,
        {
          initialRoute: '/admin/shipments/shp-adm-001',
          permissions: ['SHIPPING.VIEW'],
          features: [{ key: 'SHIPPING', isEnabled: true }],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shipment-detail-back-to-shipments')).toBeInTheDocument();
      });

      const returnLink = document.getElementById('shipment-detail-back-to-shipments');
      expect(returnLink).toHaveAttribute('href', '/admin/shipments');
      expect(returnLink).toHaveAttribute('aria-label', 'Return to Shipments list');
      expect(returnLink).toHaveTextContent('Back to All Shipments');
    });
  });

  // ─── 3. Category Navigation Context Preservation ───────────────────────────

  describe('Category Navigation Context Preservation', () => {
    it('11a. Dashboard shortcut points to /admin/catalog?tab=categories', async () => {
      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>,
        {
          permissions: ['DASHBOARD.VIEW', Permissions.CATEGORIES_VIEW],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.CATEGORIES, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('shortcut-manage-categories')).toBeInTheDocument();
      });

      const categoryShortcut = document.getElementById('shortcut-manage-categories');
      expect(categoryShortcut).toHaveAttribute('href', '/admin/catalog?tab=categories');
    });

    it('11b. Catalog page mounts with Categories tab active when tab=categories query param is present', async () => {
      vi.spyOn(catalogApi, 'getAdminCategories').mockResolvedValue([]);
      vi.spyOn(catalogApi, 'getAdminProducts').mockResolvedValue({ data: [], total: 0 });

      renderInNavContext(
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
          </Route>
        </Routes>,
        {
          initialRoute: '/admin/catalog?tab=categories',
          permissions: ['PRODUCTS.VIEW', 'CATEGORIES.VIEW'],
          features: [
            { key: FeatureKey.PRODUCTS, isEnabled: true },
            { key: FeatureKey.CATEGORIES, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('tab-categories')).toBeInTheDocument();
      });

      const categoriesTab = document.getElementById('tab-categories');
      const productsTab = document.getElementById('tab-products');

      expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
      expect(productsTab).toHaveAttribute('aria-selected', 'false');
    });
  });

  // ─── 4. AdminShell and Layout Preservation ─────────────────────────────────

  describe('AdminShell and Mobile Navigation Integration', () => {
    it('12. AdminShell renders topbar brand mark and mobile hamburger toggle', async () => {
      renderInNavContext(
        <AdminShell>
          <div id="test-content">Operational Content</div>
        </AdminShell>,
        {
          permissions: ['DASHBOARD.VIEW', Permissions.SETTINGS_VIEW],
          features: [
            { key: FeatureKey.DASHBOARD, isEnabled: true },
            { key: FeatureKey.SETTINGS, isEnabled: true },
          ],
        },
      );

      await waitFor(() => {
        expect(document.getElementById('admin-mobile-toggle')).toBeInTheDocument();
      });

      // Mobile toggle button
      const mobileToggle = document.getElementById('admin-mobile-toggle');
      expect(mobileToggle).toBeInTheDocument();
      expect(mobileToggle).toHaveAttribute('aria-label', 'Open admin navigation menu');

      // Click to toggle mobile drawer
      fireEvent.click(mobileToggle!);
      expect(mobileToggle).toHaveAttribute('aria-expanded', 'true');
      expect(mobileToggle).toHaveAttribute('aria-label', 'Close admin navigation menu');

      // Main content is preserved
      expect(document.getElementById('test-content')).toBeInTheDocument();
    });
  });
});
