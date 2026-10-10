import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { useWishlist } from '../wishlist/WishlistContext.js';
import { orderApi } from '../api/orders.js';
import { PageShell } from '../components/index.js';
import { VishkaraaBrandMark } from '../components/BotanicalIcons.js';
import {
  ArtisanalBottlesIcon,
  ArtisanalTruckIcon,
  ArtisanalShieldIcon,
  ArtisanalScrollsIcon,
  ArtisanalLedgerIcon,
  ArtisanalFoliageCorner,
} from '../components/ArtisanalIcons.js';
import { UserRole, OrderStatus, type OrderDto } from '@vishkaraa/types';

function formatCurrency(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

/**
 * Customer Dashboard — Clean, luxury, and effortlessly simple to operate.
 */
export default function DashboardPage(): React.ReactElement {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { count: wishlistCount } = useWishlist();

  const [recentOrder, setRecentOrder] = useState<OrderDto | null>(null);
  const [totalOrders, setTotalOrders] = useState<number | null>(null);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(true);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;

  const isRetryingRef = useRef(false);

  const fetchOrders = async (isManualRetry = false): Promise<void> => {
    if (isManualRetry) {
      if (isRetryingRef.current) return;
      isRetryingRef.current = true;
      setIsRetrying(true);
    } else {
      setOrderError(null);
    }
    setLoadingOrders(true);

    try {
      const res = await orderApi.getMyOrders(1, 3);
      if (res) {
        setTotalOrders(res.total ?? (res.orders ? res.orders.length : 0));
        if (res.orders && res.orders.length > 0 && res.orders[0]) {
          setRecentOrder(res.orders[0]);
        } else {
          setRecentOrder(null);
        }
        setOrderError(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load your orders right now. Please try again.';
      setOrderError(msg);
      setTotalOrders(null);
      setRecentOrder(null);
    } finally {
      setLoadingOrders(false);
      setIsRetrying(false);
      isRetryingRef.current = false;
    }
  };

  useEffect(() => {
    void fetchOrders();
  }, []);

  const handleLogout = async (): Promise<void> => {
    try {
      await logout();
    } finally {
      navigate('/', { replace: true });
    }
  };

  return (
    <PageShell mainId="dashboard-page" mainPadding="0">
      <div
        style={{
          backgroundColor: '#FAF8F4',
          minHeight: 'calc(100vh - 68px)',
          padding: 'clamp(0.75rem, 3vw, 2rem) clamp(0.75rem, 3vw, 1rem) 4rem',
          fontFamily: 'var(--font-family-sans)',
          width: '100%',
          maxWidth: '100vw',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div className="container" style={{ maxWidth: '960px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
          {/* ── User Welcome & Profile Header ── */}
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '20px',
              border: '1.5px solid #E8DFD1',
              padding: '1.75rem',
              boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
              marginBottom: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.25rem',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={36} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
              <div
                style={{
                  width: '58px',
                  height: '58px',
                  borderRadius: '9999px',
                  backgroundColor: '#073327',
                  color: '#FAF8F4',
                  border: '2px solid #C48B28',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(7, 51, 39, 0.2)',
                  flexShrink: 0,
                }}
              >
                {user?.firstName ? user.firstName[0]?.toUpperCase() : '🌿'}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <h1
                    id="dashboard-heading"
                    style={{
                      fontSize: '1.4rem',
                      fontWeight: 800,
                      color: '#073327',
                      margin: 0,
                      fontFamily: 'var(--font-family-display)',
                    }}
                  >
                    Namaste, {user?.firstName || 'Valued Customer'}!
                  </h1>
                  {isAdmin && (
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: '#FAF7F0',
                        color: '#C48B28',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '9999px',
                        border: '1.5px solid #C48B28',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {user?.role}
                    </span>
                  )}
                </div>
                <p style={{ margin: '0.25rem 0 0 0', color: '#6A665E', fontSize: '0.85rem' }}>
                  {user?.email}
                </p>
              </div>
            </div>

            {/* Quick Action Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                id="logout-button"
                onClick={handleLogout}
                type="button"
                style={{
                  padding: '0.5rem 1.1rem',
                  backgroundColor: '#FFFFFF',
                  color: '#b91c1c',
                  border: '1.5px solid #fca5a5',
                  borderRadius: '9999px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Logout
              </button>
            </div>
          </div>

          {/* ── Key Numbers Bar (Flipkart / Amazon Customer Highlights) ── */}
          <div
            className="dashboard-stats-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '0.875rem',
              marginBottom: '1.75rem',
            }}
          >
            <Link
              to="/orders"
              id="dashboard-stat-orders"
              className="dashboard-stat-card"
              style={{
                textDecoration: 'none',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                minWidth: 0,
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ArtisanalBottlesIcon size={26} color="#073327" />
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6A665E', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', whiteSpace: 'nowrap' }}>
                  Total Orders
                </span>
                <div id="dashboard-total-orders-count" style={{ fontSize: '1.4rem', fontWeight: 800, color: '#073327', lineHeight: 1.2 }}>
                  {loadingOrders || totalOrders === null ? '—' : totalOrders}
                </div>
              </div>
            </Link>

            <Link
              to="/wishlist"
              id="dashboard-stat-wishlist"
              className="dashboard-stat-card"
              style={{
                textDecoration: 'none',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                minWidth: 0,
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#FDF2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>
                ❤️
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6A665E', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', whiteSpace: 'nowrap' }}>
                  Wishlist Items
                </span>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#073327', lineHeight: 1.2 }}>
                  {wishlistCount}
                </div>
              </div>
            </Link>

            <Link
              to="/profile#password"
              id="dashboard-nav-security"
              className="dashboard-action-card"
              style={{
                textDecoration: 'none',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                minWidth: 0,
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ArtisanalShieldIcon size={26} color="#073327" />
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6A665E', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                  Security &amp; Password
                </span>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#073327', marginTop: '0.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Manage Credentials →
                </div>
              </div>
            </Link>

            {isAdmin && (
              <Link
                to="/admin/finance"
                id="dashboard-nav-admin"
                className="dashboard-action-card"
                style={{
                  textDecoration: 'none',
                  background: 'linear-gradient(135deg, #FAF7F0 0%, #F5EFEB 100%)',
                  border: '1.5px solid #C48B28',
                  borderRadius: '18px',
                  padding: '1.1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  boxShadow: '0 4px 16px rgba(196, 139, 40, 0.15)',
                  color: '#073327',
                  minWidth: 0,
                }}
              >
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#FFFFFF', border: '1px solid #C48B28', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>
                  ⚙️
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#C48B28', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                    Management Desk
                  </span>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#073327', marginTop: '0.15rem', whiteSpace: 'nowrap' }}>
                    Admin Portal →
                  </div>
                </div>
              </Link>
            )}
          </div>

          {/* ── Order Fetch Error Alert & Retry ── */}
          {orderError && (
            <div
              id="dashboard-orders-error"
              role="alert"
              style={{
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 'var(--radius-xl)',
                padding: '1.25rem 1.5rem',
                marginBottom: '1.75rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '1.5rem', lineHeight: 1 }} aria-hidden="true">⚠️</span>
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#991b1b', margin: 0 }}>
                    Unable to Load Orders
                  </h3>
                  <p style={{ margin: '0.2rem 0 0 0', color: '#b91c1c', fontSize: '0.85rem' }}>
                    {orderError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                id="btn-retry-dashboard-orders"
                onClick={() => { void fetchOrders(true); }}
                disabled={isRetrying || loadingOrders}
                style={{
                  backgroundColor: '#b91c1c',
                  color: '#ffffff',
                  padding: '0.45rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: isRetrying || loadingOrders ? 'not-allowed' : 'pointer',
                  opacity: isRetrying || loadingOrders ? 0.7 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                {isRetrying ? 'Retrying…' : 'Try Again'}
              </button>
            </div>
          )}

          {/* ── Loading Skeleton during Order Fetch ── */}
          {loadingOrders && !recentOrder && !orderError && (
            <div
              id="dashboard-orders-loading"
              aria-label="Loading your order details…"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-2xl)',
                padding: '1.5rem',
                marginBottom: '1.75rem',
                boxShadow: 'var(--shadow-sm)',
                color: 'var(--color-text-subtle)',
                fontSize: '0.875rem',
                textAlign: 'center',
              }}
            >
              Loading your recent order status…
            </div>
          )}

          {/* ── Active Order & Live Status Tracker ── */}
          {!loadingOrders && recentOrder && (
            <div
              id="dashboard-recent-order"
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '20px',
                padding: '1.5rem',
                marginBottom: '1.75rem',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={28} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ArtisanalTruckIcon size={22} color="#073327" />
                  </div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'var(--font-family-display)' }}>
                    Latest Order Tracker
                  </h2>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    backgroundColor: recentOrder.status === OrderStatus.CANCELLED ? '#FDF2F2' : '#F2F8F4',
                    color: recentOrder.status === OrderStatus.CANCELLED ? '#b91c1c' : '#073327',
                    border: recentOrder.status === OrderStatus.CANCELLED ? '1px solid #fecaca' : '1px solid #C48B28',
                  }}
                >
                  {recentOrder.status}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#FAF7F0',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  border: '1.5px solid #E8DFD1',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.95rem', color: '#073327', fontFamily: 'monospace', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>
                    {recentOrder.orderNumber}
                  </strong>
                  <div style={{ fontSize: '0.825rem', color: '#6A665E', marginTop: '0.25rem' }}>
                    Ordered on {formatDate(recentOrder.createdAt)} • {recentOrder.items?.length || 1} item(s) •{' '}
                    <span style={{ fontWeight: 800, color: '#073327' }}>{formatCurrency(recentOrder.totalAmount)}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Link
                    to={`/orders/${encodeURIComponent(recentOrder.orderNumber)}`}
                    style={{
                      textDecoration: 'none',
                      background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                      color: '#FFFDF9',
                      padding: '0.55rem 1.25rem',
                      borderRadius: '9999px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      border: '1.5px solid rgba(196, 139, 40, 0.4)',
                      boxShadow: '0 4px 12px rgba(7, 51, 39, 0.2)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    View &amp; Track Order →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* ── Welcoming Empty State for First-Time Customers ── */}
          {!loadingOrders && !orderError && totalOrders === 0 && (
            <div
              id="dashboard-new-customer-state"
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '20px',
                padding: '2.5rem 2rem',
                marginBottom: '1.75rem',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={36} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '9999px',
                  backgroundColor: '#FAF7F0',
                  border: '1.5px solid #C48B28',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <VishkaraaBrandMark size={44} />
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#073327', margin: '0 0 0.5rem 0', fontFamily: 'var(--font-family-display)' }}>
                Welcome to Sri Krishna Swacch Aaharam
              </h2>
              <p style={{ margin: '0 0 1.5rem 0', color: '#6A665E', fontSize: '0.9rem', maxWidth: '480px', lineHeight: 1.5 }}>
                Your order tracking, receipts, and transit updates will appear right here once you make your first purchase.
              </p>
              <Link
                to="/products"
                id="btn-dashboard-explore"
                style={{
                  textDecoration: 'none',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  padding: '0.7rem 1.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  border: '1.5px solid rgba(196, 139, 40, 0.4)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.25)',
                  transition: 'all 0.15s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                Explore Products →
              </Link>
            </div>
          )}

          {/* ── Main Operations Segment (Clean 4-Card Hub) ── */}
          <h2
            style={{
              fontSize: '1.2rem',
              fontWeight: 800,
              color: '#073327',
              margin: '0 0 1rem 0',
              fontFamily: 'var(--font-family-display)',
            }}
          >
            My Account &amp; Operations
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
              gap: '1rem',
              marginBottom: '2.5rem',
            }}
          >
            <Link
              to="/orders"
              id="dashboard-nav-orders"
              style={{
                textDecoration: 'none',
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={24} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                <ArtisanalBottlesIcon size={26} color="#073327" />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.25rem 0', fontFamily: 'var(--font-family-display)' }}>
                All Orders &amp; Receipts
              </h3>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#6A665E', lineHeight: 1.4 }}>
                Track active dispatches, view order history, and download GST tax invoices.
              </p>
            </Link>

            <Link
              to="/wishlist"
              id="dashboard-nav-wishlist"
              style={{
                textDecoration: 'none',
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={24} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#FDF2F4', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem', fontSize: '1.3rem' }}>
                ❤️
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.25rem 0', fontFamily: 'var(--font-family-display)' }}>
                Saved Wishlist
              </h3>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#6A665E', lineHeight: 1.4 }}>
                Access your favourite cold-pressed oils, sesame blends, and botanical essentials.
              </p>
            </Link>

            <Link
              to="/profile"
              id="dashboard-nav-profile"
              style={{
                textDecoration: 'none',
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={24} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                <ArtisanalScrollsIcon size={26} color="#073327" />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.25rem 0', fontFamily: 'var(--font-family-display)' }}>
                Profile &amp; Delivery Address
              </h3>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#6A665E', lineHeight: 1.4 }}>
                Update full name, contact phone, delivery pincode, and security credentials.
              </p>
            </Link>

            <Link
              to="/notifications"
              id="dashboard-nav-notifications"
              style={{
                textDecoration: 'none',
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '18px',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.15s ease',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={24} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#F5EFEB', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                <ArtisanalLedgerIcon size={26} color="#073327" />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.25rem 0', fontFamily: 'var(--font-family-display)' }}>
                Notifications &amp; Alerts
              </h3>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#6A665E', lineHeight: 1.4 }}>
                Read delivery transit updates, dispatch messages, and account notices.
              </p>
            </Link>
          </div>

          {/* ── Quick Re-Order Banner / Explore Storefront ── */}
          <div
            style={{
              position: 'relative',
              background: 'linear-gradient(135deg, #FAF7F0 0%, #F5EFEB 100%)',
              border: '1.5px solid #C48B28',
              borderRadius: '20px',
              padding: '2rem',
              color: '#073327',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.5rem',
              boxShadow: '0 8px 24px rgba(196, 139, 40, 0.12)',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={36} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <VishkaraaBrandMark size={28} />
                <span style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.05em', color: '#C48B28', textTransform: 'uppercase' }}>
                  Traditional Wooden-Ghani Heritage
                </span>
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: '#073327', fontFamily: 'var(--font-family-display)' }}>
                Stock Up on 100% Cold-Pressed Pure Oils
              </h3>
              <p style={{ margin: 0, color: '#4A453E', fontSize: '0.875rem', maxWidth: '520px', lineHeight: 1.5 }}>
                Groundnut, Sesame, Coconut and Mustard oils extracted under 38°C in small batches. Delivery information is provided with your order.
              </p>
            </div>

            <Link
              to="/products"
              id="dashboard-nav-products"
              style={{
                textDecoration: 'none',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                border: '1.5px solid #C48B28',
                padding: '0.8rem 1.85rem',
                borderRadius: '9999px',
                fontWeight: 800,
                fontSize: '0.95rem',
                boxShadow: '0 4px 14px rgba(7, 51, 39, 0.25)',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
            >
              Shop Collection →
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        [data-theme='dark'] #dashboard-page,
        [data-theme='dark'] #dashboard-page > div {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #dashboard-heading {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #dashboard-page > div > div > div {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] #dashboard-page h1,
        [data-theme='dark'] #dashboard-page h2,
        [data-theme='dark'] #dashboard-page h3 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #dashboard-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #dashboard-page a:not(#dashboard-nav-products):not([style*="linear-gradient(135deg"]) {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #dashboard-page button:not([style*="linear-gradient"]) {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        @media (max-width: 600px) {
          .dashboard-stats-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 0.65rem !important;
          }
          .dashboard-action-card {
            grid-column: 1 / -1 !important;
            padding: 0.85rem 1rem !important;
          }
          .dashboard-stat-card {
            padding: 0.85rem 0.75rem !important;
            gap: 0.6rem !important;
          }
          .dashboard-stat-card > div:first-child {
            width: 36px !important;
            height: 36px !important;
          }
        }
      `}</style>
    </PageShell>
  );
}
