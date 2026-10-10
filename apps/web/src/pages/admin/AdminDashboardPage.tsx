import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { Card } from '../../components/index.js';
import {
  ArtisanalLedgerIcon,
  ArtisanalBottlesIcon,
  ArtisanalScrollsIcon,
  ArtisanalTruckIcon,
  ArtisanalCoinPouchIcon,
  ArtisanalFinanceIcon,
  ArtisanalFigurinesIcon,
  ArtisanalPaletteIcon,
  ArtisanalShieldIcon,
  ArtisanalGearsIcon,
  ArtisanalFoliageCorner,
} from '../../components/ArtisanalIcons.js';
import { Permissions, FeatureKey } from '@vishkaraa/types';
import { AdminOrderCountCards } from '../../components/admin/AdminOrderCountCards.js';
import { AdminLowStockCard } from '../../components/admin/AdminLowStockCard.js';
import { AdminRecentOrdersFeed } from '../../components/admin/AdminRecentOrdersFeed.js';
import { AdminNotificationBell } from '../../components/admin/AdminNotificationBell.js';

interface AdminNavCardProps {
  to: string;
  id: string;
  icon?: string;
  artisanalIcon?: React.ReactNode;
  title: string;
  description: string;
  danger?: boolean;
}

function AdminNavCard({
  to,
  id,
  artisanalIcon,
  icon,
  title,
  description,
  danger,
}: AdminNavCardProps): React.ReactElement {
  return (
    <Link to={to} id={id} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      <div
        className="admin-artisanal-card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          borderRadius: '20px',
          border: danger ? '1.5px solid #F87171' : '1.5px solid #E8DFD1',
          boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06), 0 1px 3px rgba(0, 0, 0, 0.02)',
          padding: '1.5rem 1.35rem',
          transition: 'transform 0.22s cubic-bezier(0.16,1,0.3,1), box-shadow 0.22s ease, border-color 0.22s ease',
          boxSizing: 'border-box',
        }}
      >
        {/* Watercolor Foliage Corner Decoration */}
        <div
          style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            pointerEvents: 'none',
            opacity: 0.85,
          }}
          aria-hidden="true"
        >
          <ArtisanalFoliageCorner size={60} color="#073327" goldColor="#C48B28" />
        </div>

        {/* Card Icon */}
        <div className="admin-card-icon-wrap" style={{ marginBottom: '0.85rem', display: 'flex', alignItems: 'center' }}>
          {artisanalIcon ? (
            artisanalIcon
          ) : (
            <span style={{ fontSize: '1.75rem', lineHeight: 1 }} aria-hidden="true">
              {icon}
            </span>
          )}
        </div>

        {/* Title */}
        <h2
          style={{
            fontFamily: 'serif',
            fontSize: '1.15rem',
            fontWeight: 700,
            color: '#073327',
            margin: '0 0 0.4rem 0',
            lineHeight: 1.3,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h2>

        {/* Description */}
        <p
          style={{
            fontSize: '0.85rem',
            color: '#5C5549',
            margin: 0,
            lineHeight: 1.5,
            flex: 1,
          }}
        >
          {description}
        </p>
      </div>
    </Link>
  );
}

/**
 * Admin Dashboard — Protected, requires ADMIN or SUPER_ADMIN role.
 */
export default function AdminDashboardPage(): React.ReactElement {
  const { user } = useAuth();
  const { can, isFeatureEnabled } = usePermissions();

  const canViewProducts = can(Permissions.PRODUCTS_VIEW);
  const canCreateProduct = can(Permissions.PRODUCTS_CREATE);
  const isProductsEnabled = isFeatureEnabled(FeatureKey.PRODUCTS);
  const canViewCategories = can(Permissions.CATEGORIES_VIEW);
  const isCategoriesEnabled = isFeatureEnabled(FeatureKey.CATEGORIES);
  const canViewOrders = can(Permissions.ORDERS_VIEW);
  const isOrdersEnabled = isFeatureEnabled(FeatureKey.ORDERS);
  const canViewInvoices = can(Permissions.INVOICES_VIEW);
  const isInvoicesEnabled = isFeatureEnabled(FeatureKey.INVOICES);
  const canViewShipping = can(Permissions.SHIPPING_VIEW);
  const isShippingEnabled = isFeatureEnabled(FeatureKey.SHIPPING);
  const canViewExpenses = can(Permissions.EXPENSES_VIEW);
  const isExpensesEnabled = isFeatureEnabled(FeatureKey.EXPENSES);
  const canViewFinance = can(Permissions.FINANCE_VIEW);
  const isFinanceEnabled = isFeatureEnabled(FeatureKey.FINANCE);
  const canViewUsers = can(Permissions.USERS_VIEW);
  const isUsersEnabled = isFeatureEnabled(FeatureKey.USER_MANAGEMENT);
  const canViewSettings = can(Permissions.SETTINGS_VIEW);
  const isSettingsEnabled = isFeatureEnabled(FeatureKey.SETTINGS);

  // Storefront content currently has no dedicated permission or feature key in types
  const canViewContent = true;

  const showQuickActions =
    (isProductsEnabled && (canCreateProduct || canViewProducts)) ||
    (isCategoriesEnabled && canViewCategories) ||
    (isOrdersEnabled && canViewOrders) ||
    canViewContent;

  return (
    <div
      id="admin-dashboard-page"
      style={{
        maxWidth: '1000px',
        margin: '0 auto',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      {/* ── Page Title & Controls ── */}
      <div
        style={{
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1
            id="admin-heading"
            style={{
              fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)',
              fontWeight: 700,
              color: '#073327',
              marginBottom: '0.35rem',
              fontFamily: 'serif',
              letterSpacing: '-0.02em',
            }}
          >
            Admin Dashboard
          </h1>
          {user && (
            <p
              style={{
                color: '#5C5549',
                fontSize: '0.875rem',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <span>Logged in as <strong style={{ color: '#073327' }}>{user.email}</strong></span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '0.15rem 0.65rem',
                  borderRadius: '9999px',
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  color: '#073327',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  border: '1.5px solid #D1E5DA',
                  boxShadow: '0 2px 4px rgba(7, 51, 39, 0.04)',
                }}
              >
                {user.role}
              </span>
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {canViewOrders && <AdminNotificationBell />}
        </div>
      </div>

      {/* ── Live Order Status Cards (Phase 1 Command Center) ── */}
      {isOrdersEnabled && canViewOrders && <AdminOrderCountCards />}

      {/* ── Low Stock Alert Card (Phase 6) ── */}
      {isProductsEnabled && canViewProducts && <AdminLowStockCard />}

      {/* ── Recent Orders Live Feed ── */}
      {isOrdersEnabled && canViewOrders && <AdminRecentOrdersFeed />}

      {/* ── Prominent Operational Shortcuts ── */}
      {showQuickActions && (
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '20px',
            padding: '1.5rem 1.75rem',
            marginBottom: '2rem',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06)',
          }}
        >
          {/* Decorative Corner Foliage */}
          <div
            style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              opacity: 0.85,
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          >
            <ArtisanalFoliageCorner size={64} color="#073327" goldColor="#C48B28" />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem', position: 'relative', zIndex: 1 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#C48B28' }}>
              ⚡ Operational Quick Actions
            </span>
            <span style={{ fontSize: '0.8rem', color: '#8A8275' }}>
              Common administrative workflows
            </span>
          </div>
          <div className="admin-quick-actions-container">
            {isProductsEnabled && canCreateProduct && (
              <Link
                to="/admin/catalog?quickAdd=true"
                id="shortcut-add-product"
                className="admin-quick-action-btn admin-quick-action-btn--primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  padding: '0.55rem 1.25rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  border: '1px solid rgba(196, 139, 40, 0.35)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                  color: '#FFFDF9',
                  borderRadius: '9999px',
                  transition: 'all 0.2s ease',
                }}
              >
                <span style={{ color: '#E3B34C', fontSize: '1.1rem', fontWeight: 800 }}>+</span> Add Product
              </Link>
            )}
            {isProductsEnabled && canViewProducts && (
              <Link
                to="/admin/catalog"
                id="shortcut-manage-products" className="admin-quick-action-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  padding: '0.55rem 1.15rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                  color: '#073327',
                  borderRadius: '9999px',
                  transition: 'all 0.2s ease',
                }}
              >
                <ArtisanalLedgerIcon size={18} /> Manage Products
              </Link>
            )}
            {isCategoriesEnabled && canViewCategories && (
              <Link
                to="/admin/catalog?tab=categories"
                id="shortcut-manage-categories" className="admin-quick-action-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  padding: '0.55rem 1.15rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                  color: '#073327',
                  borderRadius: '9999px',
                  transition: 'all 0.2s ease',
                }}
              >
                <span style={{ fontSize: '1rem' }}>📁</span> Manage Categories
              </Link>
            )}
            {isOrdersEnabled && canViewOrders && (
              <Link
                to="/admin/orders"
                id="shortcut-view-orders" className="admin-quick-action-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  padding: '0.55rem 1.15rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                  color: '#073327',
                  borderRadius: '9999px',
                  transition: 'all 0.2s ease',
                }}
              >
                <ArtisanalBottlesIcon size={18} /> View Orders
              </Link>
            )}
            {canViewContent && (
              <Link
                to="/admin/content"
                id="shortcut-storefront-content" className="admin-quick-action-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  padding: '0.55rem 1.15rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                  color: '#073327',
                  borderRadius: '9999px',
                  transition: 'all 0.2s ease',
                }}
              >
                <ArtisanalPaletteIcon size={18} /> Storefront Content
              </Link>
            )}
          </div>
        </div>
      )}

          {/* ── Navigation Cards ── */}
          <div className="admin-dashboard-cards-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(160px, 45%), 1fr))",
              gap: '1.25rem',
              marginBottom: '2.5rem',
            }}
          >
            {isProductsEnabled && canViewProducts && (
              <AdminNavCard
                to="/admin/catalog"
                id="admin-nav-catalog"
                artisanalIcon={<ArtisanalLedgerIcon size={44} />}
                icon="📦"
                title="Catalog"
                description="Manage products, variants, and pricing"
              />
            )}
            {isOrdersEnabled && canViewOrders && (
              <AdminNavCard
                to="/admin/orders"
                id="admin-nav-orders"
                artisanalIcon={<ArtisanalBottlesIcon size={44} />}
                icon="🛍️"
                title="Orders"
                description="Fulfill, transition, and inspect customer orders"
              />
            )}

            {isInvoicesEnabled && canViewInvoices && (
              <AdminNavCard
                to="/admin/invoices"
                id="admin-nav-invoices"
                artisanalIcon={<ArtisanalScrollsIcon size={44} />}
                icon="🧾"
                title="Invoices"
                description="View and audit immutable platform invoices"
              />
            )}

            {isShippingEnabled && canViewShipping && (
              <AdminNavCard
                to="/admin/shipments"
                id="admin-nav-shipments"
                artisanalIcon={<ArtisanalTruckIcon size={44} />}
                icon="🚚"
                title="Shipments"
                description="Manage fulfillment, tracking, courier dispatch, and reconciliation"
              />
            )}

            {isExpensesEnabled && canViewExpenses && (
              <AdminNavCard
                to="/admin/expenses"
                id="admin-nav-expenses"
                artisanalIcon={<ArtisanalCoinPouchIcon size={44} />}
                icon="💸"
                title="Expenses"
                description="Manage operational expenditures, approvals, receipts, and postings"
              />
            )}

            {isFinanceEnabled && canViewFinance && (
              <AdminNavCard
                to="/admin/finance"
                id="admin-nav-finance"
                artisanalIcon={<ArtisanalFinanceIcon size={44} />}
                icon="📊"
                title="Finance Reports"
                description="Trial balance, profit & loss, and balance sheet statements"
              />
            )}

            {isUsersEnabled && canViewUsers && (
              <AdminNavCard
                to="/admin/users"
                id="admin-nav-users"
                artisanalIcon={<ArtisanalFigurinesIcon size={44} />}
                icon="👥"
                title="User Management"
                description="Manage registered users, customers, and account status"
              />
            )}

            <AdminNavCard
              to="/admin/content"
              id="admin-nav-content"
              artisanalIcon={<ArtisanalPaletteIcon size={44} />}
              icon="🎨"
              title="Storefront Content"
              description="Edit homepage hero, chekku storytelling, FAQs, policies, and media"
            />

            <AdminNavCard
              to="/permissions"
              id="admin-nav-permissions"
              artisanalIcon={<ArtisanalShieldIcon size={44} />}
              icon="🛡️"
              title="Permissions"
              description="Inspect effective roles and capability grants"
            />

            {isSettingsEnabled && canViewSettings && (
              <AdminNavCard
                to="/admin/settings"
                id="admin-nav-settings"
                artisanalIcon={<ArtisanalGearsIcon size={44} />}
                icon="⚙️"
                title="Settings"
                description="Configure system preferences, operational thresholds, and store policies"
              />
            )}
          </div>
    
      <style>{`
        .admin-quick-actions-container {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          position: relative;
          z-index: 1;
        }
        @media (max-width: 640px) {
          .admin-quick-actions-container {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.45rem !important;
          }
          .admin-quick-action-btn {
            padding: 0.42rem 0.55rem !important;
            min-height: 38px !important;
            font-size: 0.74rem !important;
            border-radius: 12px !important;
            justify-content: flex-start !important;
            width: 100% !important;
            box-sizing: border-box !important;
            gap: 0.35rem !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .admin-quick-action-btn--primary {
            background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%) !important;
            color: #FFFDF9 !important;
            border: 1px solid rgba(196, 139, 40, 0.4) !important;
            box-shadow: 0 3px 10px rgba(7, 51, 39, 0.18) !important;
          }
          .admin-card-icon-wrap svg {
            width: 26px !important;
            height: 26px !important;
          }
          .admin-card-icon-wrap span {
            font-size: 1.35rem !important;
          }
          .admin-dashboard-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.55rem !important;
          }
          .admin-artisanal-card {
            padding: 0.85rem 0.65rem !important;
            border-radius: 14px !important;
          }
          .admin-artisanal-card h2 {
            font-size: 0.9rem !important;
            margin-bottom: 0.2rem !important;
          }
          .admin-artisanal-card p {
            font-size: 0.72rem !important;
            line-height: 1.3 !important;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
        }
        @media (max-width: 360px) {
          .admin-quick-actions-container {
            grid-template-columns: 1fr !important;
          }
          .admin-dashboard-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
