import React, { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { PermissionProvider } from '../permissions/PermissionContext';
import { CartProvider } from '../cart/CartContext';
import { WishlistProvider } from '../wishlist/WishlistContext';
import { CurrencyProvider } from '../context/CurrencyContext';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { AdminLayout } from '../components/AdminLayout';
import { ThemeProvider } from '../context/ThemeContext';
import { BrandLogo } from '../components/BrandLogo';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { UserRole } from '@vishkaraa/types';

// ─── Pages (lazy-loaded for code splitting) ───────────────────────────────────
const HomePage = React.lazy(() => import('../pages/HomePage'));
const LoginPage = React.lazy(() => import('../pages/LoginPage'));
const RegisterPage = React.lazy(() => import('../pages/RegisterPage'));
const WishlistPage = React.lazy(() => import('../pages/WishlistPage'));

const DashboardPage = React.lazy(() => import('../pages/DashboardPage'));
const UnauthorizedPage = React.lazy(() => import('../pages/UnauthorizedPage'));
const NotFoundPage = React.lazy(() => import('../pages/NotFoundPage'));
const HealthPage = React.lazy(() => import('../pages/HealthPage'));

// Admin & Inspection pages
const AdminDashboardPage = React.lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminCatalogPage = React.lazy(() => import('../pages/admin/AdminCatalogPage'));
const AdminProductDetailPage = React.lazy(() => import('../pages/admin/AdminProductDetailPage'));
const AdminOrdersPage = React.lazy(() => import('../pages/admin/AdminOrdersPage'));
const AdminOrderDetailPage = React.lazy(() => import('../pages/admin/AdminOrderDetailPage'));
const PermissionsInspectionPage = React.lazy(() =>
  import('../pages/admin/PermissionsInspectionPage').then((m) => ({
    default: m.PermissionsInspectionPage,
  })),
);
const AdminInvoicesPage = React.lazy(() => import('../pages/admin/AdminInvoicesPage'));
const AdminInvoiceDetailPage = React.lazy(() => import('../pages/admin/AdminInvoiceDetailPage'));
const AdminShipmentsPage = React.lazy(() => import('../pages/admin/AdminShipmentsPage'));
const AdminShipmentDetailPage = React.lazy(() => import('../pages/admin/AdminShipmentDetailPage'));
const AdminExpensesPage = React.lazy(() => import('../pages/admin/AdminExpensesPage'));
const AdminFinanceReportsPage = React.lazy(() => import('../pages/admin/AdminFinanceReportsPage'));
const AdminUsersPage = React.lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminContentPage = React.lazy(() => import('../pages/admin/AdminContentPage'));
const AdminSettingsPage = React.lazy(() => import('../pages/admin/AdminSettingsPage'));
const AdminNotificationsPage = React.lazy(() => import('../pages/admin/AdminNotificationsPage'));

// Customer Information & Help Center (Phase 20D.3)
const HelpCenterPage = React.lazy(() => import('../pages/HelpCenterPage'));

// User Orders & Profile pages
const ProfilePage = React.lazy(() => import('../pages/ProfilePage'));
const OrdersPage = React.lazy(() => import('../pages/OrdersPage'));
const OrderDetailPage = React.lazy(() => import('../pages/OrderDetailPage'));
const InvoiceDetailPage = React.lazy(() => import('../pages/InvoiceDetailPage'));
const NotificationsPage = React.lazy(() => import('../pages/NotificationsPage'));

// Public catalog & cart pages
const CatalogPage = React.lazy(() => import('../pages/CatalogPage'));
const ProductDetailPage = React.lazy(() => import('../pages/ProductDetailPage'));
const CartPage = React.lazy(() => import('../pages/CartPage'));
const CheckoutPage = React.lazy(() => import('../pages/CheckoutPage'));

/**
 * Application Router
 *
 * Defines the route structure for the entire application.
 *
 * Route Categories:
 *  - Public routes: Accessible by anyone (home, login, register, browse)
 *  - Protected routes: Require authentication (dashboard, profile, orders)
 *  - Admin routes: Require ADMIN or SUPER_ADMIN role
 *  - Super Admin routes: Require SUPER_ADMIN role only
 *
 * NOTE: Route protection here is UX-only.
 * Backend API must enforce authorization independently.
 */
function AppRouter(): React.ReactElement {
  return (
    <Suspense
      fallback={
        <div
          id="global-loading"
          aria-label="Loading page..."
          aria-busy="true"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            backgroundColor: 'var(--color-bg)',
          }}
        >
          <BrandLogo variant="clean" size={54} />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-subtle)', fontFamily: 'var(--font-family-sans)' }}>
            Loading…
          </span>
        </div>
      }
    >
      <ErrorBoundary>
        <Routes>
          {/* ── Public Routes ── */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/health" element={<HealthPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/help/:topic" element={<HelpCenterPage />} />
          <Route path="/policies/:topic" element={<HelpCenterPage />} />

          {/* ── Authenticated User Routes ── */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* ── Effective Access Inspection Route ── */}
          <Route
            element={
              <ProtectedRoute requiredRole={UserRole.ADMIN}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/permissions" element={<PermissionsInspectionPage />} />
          </Route>

          {/* ── Admin Routes ── */}
          <Route
            element={
              <ProtectedRoute requiredRole={UserRole.ADMIN}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
            <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
            <Route path="/admin/catalog/products/:id" element={<AdminProductDetailPage />} />
            <Route path="/admin/orders" element={<AdminOrdersPage />} />
            <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
            <Route path="/admin/invoices/:id" element={<AdminInvoiceDetailPage />} />
            <Route path="/admin/shipments" element={<AdminShipmentsPage />} />
            <Route path="/admin/shipments/:id" element={<AdminShipmentDetailPage />} />
            <Route path="/admin/expenses" element={<AdminExpensesPage />} />
            <Route path="/admin/finance" element={<AdminFinanceReportsPage />} />
            <Route path="/admin/finance/reports" element={<AdminFinanceReportsPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/content" element={<AdminContentPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
            <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
            <Route path="/admin/permissions" element={<PermissionsInspectionPage />} />
          </Route>

          {/* ── Public Catalog & Cart Routes ── */}
          <Route path="/products" element={<CatalogPage />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />

          {/* ── User Order & Checkout Routes (Requires Authentication) ── */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:orderNumber"
            element={
              <ProtectedRoute>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account/invoices/:invoiceId"
            element={
              <ProtectedRoute>
                <InvoiceDetailPage />
              </ProtectedRoute>
            }
          />

          {/* ── Catch All ── */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ErrorBoundary>
      <MobileBottomNav />
    </Suspense>
  );
}

/**
 * Application Root Component
 *
 * Wraps the entire app with required providers:
 * - BrowserRouter: Client-side routing
 * - AuthProvider: Authentication state
 * - PermissionProvider: Effective permissions & features
 * - CartProvider: Cart state & guest-to-user sync
 * - WishlistProvider: Favourites state & guest-to-user sync
 */
export function App(): React.ReactElement {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <PermissionProvider>
            <CurrencyProvider>
              <CartProvider>
                <WishlistProvider>
                  <AppRouter />
                </WishlistProvider>
              </CartProvider>
            </CurrencyProvider>
          </PermissionProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

