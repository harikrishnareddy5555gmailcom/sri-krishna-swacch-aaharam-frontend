import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { usePermissions } from '../permissions/PermissionContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { AdminNotificationBell } from './admin/AdminNotificationBell.js';
import { BrandLogo } from './BrandLogo.js';
import {
  ArtisanalDashboardIcon,
  ArtisanalCatalogIcon,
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
  ArtisanalSidebarLeafWatermark,
  ArtisanalTileIcon,
} from './ArtisanalIcons.js';
import { Permissions, FeatureKey } from '@vishkaraa/types';

function renderNavArtisanalIcon(id: string, active: boolean, size = 20): React.ReactElement {
  switch (id) {
    case 'admin-nav-dashboard':
      return <ArtisanalDashboardIcon size={size} />;
    case 'admin-nav-catalog':
      return <ArtisanalCatalogIcon size={size} />;
    case 'admin-nav-orders':
      return <ArtisanalBottlesIcon size={size} />;
    case 'admin-nav-invoices':
      return <ArtisanalScrollsIcon size={size} />;
    case 'admin-nav-shipments':
      return <ArtisanalTruckIcon size={size} />;
    case 'admin-nav-expenses':
      return <ArtisanalCoinPouchIcon size={size} />;
    case 'admin-nav-finance':
      return <ArtisanalFinanceIcon size={size} />;
    case 'admin-nav-users':
      return <ArtisanalFigurinesIcon size={size} />;
    case 'admin-nav-content':
      return <ArtisanalPaletteIcon size={size} />;
    case 'admin-nav-permissions':
      return <ArtisanalShieldIcon size={size} />;
    case 'admin-nav-settings':
      return <ArtisanalGearsIcon size={size} />;
    default:
      return <ArtisanalLedgerIcon size={size} />;
  }
}

export interface AdminNavItem {
  id: string;
  to: string;
  label: string;
  icon: string;
  isActive?: boolean;
}

export interface AdminShellProps {
  children?: React.ReactNode;
  /** Page title displayed in the admin header section */
  title?: string;
  /** Subtitle or breadcrumb context */
  subtitle?: string;
  /** Action buttons rendered on the right of the page title (e.g. Export, Add) */
  actions?: React.ReactNode;
  /** ID for the main element for skip-link navigation (defaults to 'admin-main-content') */
  mainId?: string;
  /** Additional custom class names */
  className?: string;
}

/**
 * AdminShell — Shared layout foundation for all administration pages.
 *
 * Enforces:
 * - Strict permission and feature-flag checks for navigation links
 * - Keyboard accessible skip-to-content links and drawer controls
 * - Responsive desktop sidebar and mobile navigation drawer
 * - Consistent design tokens and typography
 * - Zero duplication of permission logic
 */
export function AdminShell({
  children,
  title,
  subtitle,
  actions,
  mainId = 'admin-main-content',
  className = '',
}: AdminShellProps): React.ReactElement {
  const { user, logout } = useAuth();
  const { can, isFeatureEnabled } = usePermissions();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  const handleLogout = async (): Promise<void> => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      navigate('/', { replace: true });
    }
  };

  // Close mobile drawer on Escape key and return focus
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Determine allowed navigation links based on permissions & feature toggles
  const navItems: AdminNavItem[] = [
    ...(isFeatureEnabled(FeatureKey.DASHBOARD) && can(Permissions.DASHBOARD_VIEW)
      ? [
          {
            id: 'admin-nav-dashboard',
            to: '/admin',
            label: 'Dashboard',
            icon: '📊',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.PRODUCTS) && can(Permissions.PRODUCTS_VIEW)
      ? [
          {
            id: 'admin-nav-catalog',
            to: '/admin/catalog',
            label: 'Catalog',
            icon: '📦',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.ORDERS) && can(Permissions.ORDERS_VIEW)
      ? [
          {
            id: 'admin-nav-orders',
            to: '/admin/orders',
            label: 'Orders',
            icon: '🛍️',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.INVOICES) && can(Permissions.INVOICES_VIEW)
      ? [
          {
            id: 'admin-nav-invoices',
            to: '/admin/invoices',
            label: 'Invoices',
            icon: '🧾',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.SHIPPING) && can(Permissions.SHIPPING_VIEW)
      ? [
          {
            id: 'admin-nav-shipments',
            to: '/admin/shipments',
            label: 'Shipments',
            icon: '🚚',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.EXPENSES) && can(Permissions.EXPENSES_VIEW)
      ? [
          {
            id: 'admin-nav-expenses',
            to: '/admin/expenses',
            label: 'Expenses',
            icon: '💸',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.FINANCE) && can(Permissions.FINANCE_VIEW)
      ? [
          {
            id: 'admin-nav-finance',
            to: '/admin/finance',
            label: 'Finance',
            icon: '📈',
          },
        ]
      : []),
    ...(isFeatureEnabled(FeatureKey.USER_MANAGEMENT) && can(Permissions.USERS_VIEW)
      ? [
          {
            id: 'admin-nav-users',
            to: '/admin/users',
            label: 'Users',
            icon: '👥',
          },
        ]
      : []),
    {
      id: 'admin-nav-content',
      to: '/admin/content',
      label: 'Content',
      icon: '🎨',
    },
    {
      id: 'admin-nav-permissions',
      to: '/permissions',
      label: 'Permissions',
      icon: '🛡️',
    },
    ...(isFeatureEnabled(FeatureKey.SETTINGS) && can(Permissions.SETTINGS_VIEW)
      ? [
          {
            id: 'admin-nav-settings',
            to: '/admin/settings',
            label: 'Settings',
            icon: '⚙️',
          },
        ]
      : []),
  ];

  const isNavActive = (to: string): boolean => {
    if (to === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  const currentNavItem = navItems.find((item) => isNavActive(item.to));
  const currentSectionLabel = currentNavItem?.label;

  return (
    <div
      className={`admin-shell-layout ${className}`.trim()}
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'hidden',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-family-sans)',
        color: 'var(--color-text)',
        position: 'relative',
      }}
    >
      {/* Skip link for screen reader and keyboard accessibility */}
      <a
        href={`#${mainId}`}
        id="admin-skip-to-content"
        className="skip-to-content-link"
      >
        Skip to main admin content
      </a>

      {/* ── Desktop Sidebar ── */}
      <aside
        aria-label="Admin sidebar"
        className="admin-sidebar"
        style={{
          width: '260px',
          flexShrink: 0,
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #073327 0%, #0F4D3A 100%)',
          color: '#F4F8F5',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1.5px solid rgba(196, 139, 40, 0.35)',
          boxShadow: '4px 0 24px rgba(7, 51, 39, 0.12)',
          zIndex: 40,
        }}
      >
        {/* Subtle Botanical Leaf Vein Watermark Overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: '-10px',
            right: '-15px',
            width: '210px',
            height: '380px',
            pointerEvents: 'none',
            opacity: 0.28,
            zIndex: 0,
          }}
          aria-hidden="true"
        >
          <ArtisanalSidebarLeafWatermark style={{ width: '100%', height: '100%' }} />
        </div>

        {/* Brand header */}
        <div
          style={{
            padding: '1.25rem 1.15rem',
            borderBottom: '1px solid rgba(196, 139, 40, 0.25)',
            position: 'relative',
            zIndex: 1,
            background: 'rgba(7, 51, 39, 0.25)',
            flexShrink: 0,
          }}
        >
          <BrandLogo size={36} inverted={true} showText={true} subtitle="Admin Center" />
        </div>

        {/* Sidebar Nav links */}
        <nav
          aria-label="Admin Navigation"
          className="admin-sidebar-nav"
          style={{
            flex: 1,
            padding: '1rem 0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            position: 'relative',
            zIndex: 1,
            overflowY: 'auto',
          }}
        >
          {navItems.map((item) => {
            const active = isNavActive(item.to);
            return (
              <Link
                key={item.id}
                id={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '12px',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  fontWeight: active ? 700 : 500,
                  backgroundColor: active ? 'rgba(196, 139, 40, 0.2)' : 'transparent',
                  border: active ? '1px solid #C48B28' : '1px solid transparent',
                  boxShadow: active ? '0 2px 10px rgba(0, 0, 0, 0.15)' : 'none',
                  color: active ? '#FFFDF9' : '#D1E5DA',
                  transition: 'all 0.18s ease',
                }}
              >
                <ArtisanalTileIcon size={32} tilePadding={3} isActive={active}>
                  {renderNavArtisanalIcon(item.id, active, 20)}
                </ArtisanalTileIcon>
                <span style={{ letterSpacing: '0.01em' }}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User and Customer Portal footer */}
        <div
          style={{
            padding: '1rem 1.15rem',
            borderTop: '1px solid rgba(196, 139, 40, 0.25)',
            backgroundColor: 'rgba(7, 51, 39, 0.4)',
            position: 'relative',
            zIndex: 1,
            flexShrink: 0,
          }}
        >
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#F4D389',
              textDecoration: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
              padding: '0.35rem 0.65rem',
              borderRadius: '9999px',
              background: 'rgba(196, 139, 40, 0.12)',
              border: '1px solid rgba(196, 139, 40, 0.3)',
              marginBottom: '0.75rem',
              transition: 'all 0.15s ease',
            }}
          >
            <span>← Customer Dashboard</span>
          </Link>
          {user && (
            <div style={{ fontSize: '0.75rem', color: '#B3C8BF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.email}
            </div>
          )}
          <button
            type="button"
            id="admin-sidebar-logout-btn"
            data-testid="admin-sidebar-logout-btn"
            onClick={handleLogout}
            style={{
              marginTop: '0.65rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              width: '100%',
              padding: '0.45rem 0.75rem',
              borderRadius: '10px',
              backgroundColor: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#FCA5A5',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span aria-hidden="true">🚪</span>
            <span>Sign Out / లాగౌట్</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div
        className="admin-main-wrapper"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          marginLeft: '260px',
          width: 'calc(100% - 260px)',
          maxWidth: 'calc(100% - 260px)',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Header Bar */}
        <header
          className="admin-topbar glass-panel"
          style={{
            height: '64px',
            borderBottom: '1.5px solid var(--color-border, #E8DFD1)',
            background: 'var(--header-bg-glass, rgba(250, 248, 244, 0.95))',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 1.5rem',
            position: 'sticky',
            top: 0,
            zIndex: 20,
          }}
        >
          {/* Left section: Hamburger toggle + Section Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
            {/* Mobile hamburger toggle */}
            <button
              ref={toggleBtnRef}
              id="admin-mobile-toggle"
              data-testid="admin-mobile-toggle"
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close admin navigation menu' : 'Open admin navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-mobile-drawer"
              style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '40px',
                minHeight: '40px',
                width: '40px',
                height: '40px',
                borderRadius: '9999px',
                border: '1.5px solid var(--color-border, #E8DFD1)',
                backgroundColor: 'var(--color-bg, #FFFFFF)',
                color: 'var(--brand-forest, #073327)',
                fontSize: '1.15rem',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                flexShrink: 0,
              }}
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>

            {/* Current section title */}
            <span
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: theme === 'dark' ? '#FAF6ED' : '#073327',
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title || currentSectionLabel || 'Admin Center'}
            </span>
          </div>

          {/* Right Header items: Notifications, Theme Toggle & Role */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            {/* Dark/Light mode toggle */}
            <button
              type="button"
              id="admin-theme-toggle"
              data-testid="admin-theme-toggle"
              className="admin-header-theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: '1.5px solid var(--color-border, #E8DFD1)',
                backgroundColor: 'var(--color-bg, #FFFFFF)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '1rem',
                color: 'var(--brand-forest, #073327)',
                transition: 'all 0.2s ease',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
                flexShrink: 0,
              }}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <AdminNotificationBell />
            {user && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  color: '#073327',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  border: '1.5px solid #D1E5DA',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.05)',
                }}
              >
                {user.role}
              </span>
            )}
            <button
              type="button"
              id="admin-logout-btn"
              data-testid="admin-logout-btn"
              className="admin-header-logout-btn"
              onClick={handleLogout}
              aria-label="Log out of Admin Panel"
              title="Log out of Admin Panel"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                border: '1.5px solid #FCA5A5',
                backgroundColor: '#FEF2F2',
                color: '#991B1B',
                fontSize: '0.775rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: '0 2px 6px rgba(153, 27, 27, 0.08)',
              }}
            >
              <span aria-hidden="true">🚪</span>
              <span className="admin-logout-text">Logout</span>
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer (when open) */}
        {mobileMenuOpen && (
          <div
            id="admin-mobile-drawer"
            data-testid="admin-mobile-drawer"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 'var(--z-modal)',
              display: 'flex',
            }}
          >
            <div
              id="admin-mobile-backdrop"
              data-testid="admin-mobile-backdrop"
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(7, 51, 39, 0.45)',
                backdropFilter: 'blur(3px)',
              }}
              onClick={() => {
                setMobileMenuOpen(false);
                toggleBtnRef.current?.focus();
              }}
              aria-hidden="true"
            />
            <div
              style={{
                position: 'relative',
                width: '280px',
                maxWidth: '85vw',
                background: 'linear-gradient(180deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                padding: '1.25rem 1rem',
                boxSizing: 'border-box',
                zIndex: 1,
                boxShadow: '4px 0 24px rgba(7, 51, 39, 0.25)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '0.5rem' }}>
                <BrandLogo size={32} inverted={true} showText={true} subtitle="Admin Center" />
                <button
                  id="admin-mobile-drawer-close"
                  data-testid="admin-mobile-drawer-close"
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    toggleBtnRef.current?.focus();
                  }}
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#FFFDF9',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                    minWidth: '44px',
                    minHeight: '44px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-label="Close admin menu"
                >
                  ✕
                </button>
              </div>
              <nav aria-label="Mobile Admin Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, overflowY: 'auto', paddingRight: '0.25rem' }}>
                {navItems.map((item) => {
                  const active = isNavActive(item.to);
                  return (
                    <Link
                      key={item.id}
                      id={`mobile-${item.id}`}
                      data-testid={`mobile-nav-${item.id}`}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.55rem 0.75rem',
                        minHeight: '44px',
                        borderRadius: '12px',
                        textDecoration: 'none',
                        fontSize: '0.875rem',
                        fontWeight: active ? 700 : 500,
                        backgroundColor: active ? 'rgba(196, 139, 40, 0.2)' : 'transparent',
                        border: active ? '1px solid #C48B28' : '1px solid transparent',
                        color: active ? '#FFFDF9' : '#D1E5DA',
                      }}
                    >
                      <ArtisanalTileIcon size={30} tilePadding={3} isActive={active}>
                        {renderNavArtisanalIcon(item.id, active, 18)}
                      </ArtisanalTileIcon>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* User and Customer Portal options in mobile drawer */}
              <div
                style={{
                  padding: '0.85rem 0.25rem 0.25rem',
                  borderTop: '1px solid rgba(196, 139, 40, 0.25)',
                  marginTop: '0.65rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  flexShrink: 0,
                }}
              >
                <Link
                  id="mobile-admin-to-dashboard"
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: '#F4D389',
                    textDecoration: 'none',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    padding: '0.45rem 0.75rem',
                    borderRadius: '10px',
                    background: 'rgba(196, 139, 40, 0.15)',
                    border: '1px solid rgba(196, 139, 40, 0.35)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>← Customer Dashboard</span>
                </Link>

                <Link
                  id="mobile-admin-to-storefront"
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: '#D1E5DA',
                    textDecoration: 'none',
                    fontSize: '0.825rem',
                    fontWeight: 500,
                    padding: '0.4rem 0.75rem',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>🏪 Storefront Home</span>
                </Link>

                <button
                  type="button"
                  id="mobile-admin-theme-toggle"
                  onClick={toggleTheme}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    color: '#FFFDF9',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    cursor: 'pointer',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '10px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>Appearance</span>
                  <span style={{ color: '#F4D389' }}>{theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}</span>
                </button>

                {user && (
                  <div
                    style={{
                      fontSize: '0.725rem',
                      color: '#B3C8BF',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      padding: '0.2rem 0.35rem 0',
                    }}
                  >
                    {user.email}
                  </div>
                )}

                <button
                  type="button"
                  id="mobile-admin-logout-btn"
                  data-testid="mobile-admin-logout-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    width: '100%',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(239, 68, 68, 0.22)',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    color: '#FCA5A5',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    marginTop: '0.35rem',
                  }}
                >
                  <span aria-hidden="true">🚪</span>
                  <span>Log Out / సైన్ అవుట్</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Main Content Body ── */}
        <main
          id={mainId}
          tabIndex={-1}
          style={{
            flex: 1,
            padding: 'clamp(0.75rem, 2.5vw, 1.75rem) clamp(0.75rem, 3vw, 1.5rem)',
            background: 'var(--color-bg, #FAF8F4)',
            color: 'var(--color-text, #182B21)',
            outline: 'none',
            minHeight: 'calc(100vh - 64px)',
            boxSizing: 'border-box',
          }}
        >
          {title && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <h1
                  style={{
                    fontFamily: 'serif',
                    fontSize: 'clamp(1.25rem, 2vw, 1.75rem)',
                    fontWeight: 700,
                    color: 'var(--brand-forest, #073327)',
                    margin: 0,
                    lineHeight: 1.25,
                  }}
                >
                  {title}
                </h1>
                {subtitle && (
                  <p
                    style={{
                      fontSize: '0.875rem',
                      color: 'var(--color-text-subtle, #5C5549)',
                      marginTop: '0.375rem',
                      marginBottom: 0,
                    }}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && <div>{actions}</div>}
            </div>
          )}

          {children ?? <Outlet />}
        </main>
      </div>

      <style>{`
        .admin-sidebar-nav {
          scrollbar-width: thin;
          scrollbar-color: rgba(196, 139, 40, 0.35) transparent;
        }
        .admin-sidebar-nav::-webkit-scrollbar {
          width: 5px;
        }
        .admin-sidebar-nav::-webkit-scrollbar-track {
          background: transparent;
        }
        .admin-sidebar-nav::-webkit-scrollbar-thumb {
          background: rgba(196, 139, 40, 0.35);
          border-radius: 4px;
        }
        .admin-sidebar-nav::-webkit-scrollbar-thumb:hover {
          background: rgba(196, 139, 40, 0.65);
        }
        @media (max-width: 1024px) {
          .admin-sidebar {
            display: none !important;
          }
          .admin-main-wrapper {
            margin-left: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          .admin-topbar {
            padding: 0 1rem !important;
            height: 58px !important;
          }
          .admin-mobile-toggle {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  );
}
