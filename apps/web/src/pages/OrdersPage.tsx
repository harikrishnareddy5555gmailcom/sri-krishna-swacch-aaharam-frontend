import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../api/orders.js';
import { PageShell, Alert, StatusBadge, Skeleton, EmptyState, Button } from '../components/index.js';
import { VishkaraaBrandMark } from '../components/BotanicalIcons.js';
import { SmartProductImage } from '../components/SmartProductImage.js';
import {
  ArtisanalBottlesIcon,
  ArtisanalTruckIcon,
  ArtisanalFoliageCorner,
} from '../components/ArtisanalIcons.js';
import type { OrderDto, OrderStatus } from '@vishkaraa/types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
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

const STATUS_FILTERS: Array<{ key: OrderStatus | 'ALL'; label: string }> = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'CONFIRMED' as OrderStatus, label: 'Confirmed' },
  { key: 'PROCESSING' as OrderStatus, label: 'Processing' },
  { key: 'SHIPPED' as OrderStatus, label: 'Shipped' },
  { key: 'DELIVERED' as OrderStatus, label: 'Delivered' },
  { key: 'CANCELLED' as OrderStatus, label: 'Cancelled' },
];

// ─── Order Card ───────────────────────────────────────────────────────────────

function OrderCard({ order }: { order: OrderDto }): React.ReactElement {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '18px',
        padding: '1.35rem',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
        border: '1.5px solid #E8DFD1',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        transition: 'box-shadow var(--transition-fast)',
        overflow: 'hidden',
      }}
    >
      <ArtisanalFoliageCorner size={24} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
      {/* Top Row: Order number + status */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '0.5rem',
          borderBottom: '1px solid var(--color-border-subtle)',
          paddingBottom: '0.75rem',
        }}
      >
        <div>
          <span
            style={{
              fontSize: 'var(--font-size-xs)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--color-text-muted)',
              display: 'block',
              marginBottom: '0.2rem',
            }}
          >
            Order Number
          </span>
          <strong
            style={{
              fontSize: 'var(--font-size-base)',
              color: 'var(--color-text)',
              fontFamily: 'monospace',
              wordBreak: 'break-all',
              overflowWrap: 'anywhere',
            }}
          >
            {order.orderNumber}
          </strong>
        </div>

        <div style={{ textAlign: 'right' }}>
          <StatusBadge status={order.status} />
          <div
            style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-muted)',
              marginTop: '0.3rem',
            }}
          >
            Placed on {formatDate(order.createdAt)}
          </div>
        </div>
      </div>

      {/* Items summary */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {order.items.slice(0, 3).map((item) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              fontSize: 'var(--font-size-sm)',
            }}
          >
            <div style={{ width: '42px', height: '42px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
              <SmartProductImage
                src={item.primaryImageUrl}
                alt={item.productName}
                category="Cold-Pressed"
                objectFit="contain"
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text)',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {item.productName}
              </span>
              {item.variantName && (
                <span style={{ color: 'var(--color-text-subtle)', fontSize: 'var(--font-size-xs)' }}>
                  {item.variantName}
                </span>
              )}
            </div>
            <span style={{ color: 'var(--color-text-subtle)', whiteSpace: 'nowrap' }}>
              Qty: {item.quantity}
            </span>
            <strong style={{ color: 'var(--color-text)', whiteSpace: 'nowrap' }}>
              {formatCurrency(item.lineTotal)}
            </strong>
          </div>
        ))}
        {order.items.length > 3 && (
          <p
            style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-muted)',
              margin: '0.25rem 0 0',
            }}
          >
            +{order.items.length - 3} more items in this order
          </p>
        )}
      </div>

      {/* Bottom Row: Total + View link */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid var(--color-border-subtle)',
          paddingTop: '0.75rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-subtle)' }}>
            Total ({itemCount} items):
          </span>
          <strong
            style={{
              fontSize: 'var(--font-size-lg)',
              color: 'var(--color-primary-600)',
              marginLeft: '0.375rem',
            }}
          >
            {formatCurrency(order.totalAmount)}
          </strong>
        </div>

        <Link
          to={`/orders/${encodeURIComponent(order.orderNumber)}`}
          style={{
            padding: '0.5rem 1.2rem',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 700,
            color: '#FFFDF9',
            background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
            border: '1.5px solid rgba(196, 139, 40, 0.4)',
            borderRadius: '9999px',
            textDecoration: 'none',
            boxShadow: '0 3px 10px rgba(7, 51, 39, 0.15)',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
          }}
        >
          View Details →
        </Link>
      </div>
    </div>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function OrdersSkeleton(): React.ReactElement {
  return (
    <div id="orders-loading" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} aria-busy="true" aria-label="Loading orders">
      <span className="sr-only">Loading order details...</span>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          style={{
            backgroundColor: 'var(--color-bg)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.25rem',
            border: '1px solid var(--color-border)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid var(--color-border-subtle)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <Skeleton width="80px" height="12px" />
              <Skeleton width="140px" height="20px" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end' }}>
              <Skeleton width="80px" height="24px" borderRadius="999px" />
              <Skeleton width="100px" height="12px" />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
            {[1, 2].map((i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Skeleton width="40px" height="40px" borderRadius="var(--radius-md)" style={{ flexShrink: 0 }} />
                <Skeleton width="60%" height="16px" />
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--color-border-subtle)',
            }}
          >
            <Skeleton width="120px" height="22px" />
            <Skeleton width="110px" height="34px" borderRadius="var(--radius-md)" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OrdersPage(): React.ReactElement {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const limit = 10;

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusParam = selectedStatus === 'ALL' ? undefined : selectedStatus;
      const res = await orderApi.getMyOrders(page, limit, statusParam);
      setOrders(res.orders);
      setTotal(res.total);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load your orders. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, selectedStatus]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <PageShell mainId="user-orders-page" mainPadding="0">
      <div
        style={{
          backgroundColor: '#FAF8F4',
          minHeight: 'calc(100vh - 68px)',
          padding: '2.5rem 1rem',
          fontFamily: 'var(--font-family-sans)',
        }}
      >
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>

          {/* ── Page Header ── */}
          <div
            style={{
              marginBottom: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  color: '#073327',
                  margin: 0,
                  fontFamily: 'var(--font-family-display)',
                }}
              >
                My Orders
              </h1>
              <p
                style={{
                  color: '#6A665E',
                  fontSize: '0.9rem',
                  marginTop: '0.25rem',
                  marginBottom: 0,
                }}
              >
                Track and view your pure wood-pressed natural food orders
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/dashboard')}
                className="orders-back-btn"
                style={{
                  fontSize: '0.85rem',
                  color: '#073327',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '9999px',
                  padding: '0.45rem 1.1rem',
                  cursor: 'pointer',
                  fontWeight: 700,
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  transition: 'all 0.15s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                ← Back
              </button>
              <Link
                to="/dashboard"
                style={{
                  fontSize: '0.85rem',
                  color: '#073327',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '9999px',
                  padding: '0.45rem 1.1rem',
                  textDecoration: 'none',
                  fontWeight: 600,
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  transition: 'all 0.15s ease',
                }}
              >
                Dashboard
              </Link>
            </div>
          </div>

          {/* ── Status Filter Tabs ── */}
          <div
            role="tablist"
            style={{
              display: 'flex',
              gap: '0.5rem',
              overflowX: 'auto',
              paddingBottom: '0.75rem',
              marginBottom: '1.5rem',
              borderBottom: '1.5px solid #E8DFD1',
            }}
          >
            {STATUS_FILTERS.map((tab) => {
              const active = selectedStatus === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedStatus(tab.key);
                    setPage(1);
                  }}
                  style={{
                    padding: '0.5rem 1.15rem',
                    fontSize: '0.875rem',
                    fontWeight: active ? 700 : 600,
                    borderRadius: '9999px',
                    border: active ? '1.5px solid #C48B28' : '1.5px solid #E8DFD1',
                    cursor: 'pointer',
                    backgroundColor: active ? 'transparent' : '#FFFFFF',
                    backgroundImage: active ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : 'none',
                    color: active ? '#FFFDF9' : '#073327',
                    boxShadow: active ? '0 3px 10px rgba(7, 51, 39, 0.2)' : 'none',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ── Loading State ── */}
          {loading && <OrdersSkeleton />}

          {/* ── Error State ── */}
          {!loading && error && (
            <Alert
              id="orders-error"
              variant="error"
              title="Error loading orders"
              onDismiss={() => setError(null)}
              style={{ marginBottom: '1.5rem' }}
            >
              {error}
              <button
                onClick={() => { void fetchOrders(); }}
                style={{
                  marginLeft: '0.75rem',
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  fontWeight: 'var(--font-weight-semibold)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontSize: 'inherit',
                }}
              >
                Retry
              </button>
            </Alert>
          )}

          {/* ── Empty State ── */}
          {!loading && !error && orders.length === 0 && (
            <div
              id="orders-empty"
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                borderRadius: '20px',
                padding: '3rem 2rem',
                textAlign: 'center',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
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
                }}
              >
                <VishkaraaBrandMark size={36} color="#073327" accentColor="#C48B28" />
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'var(--font-family-display)' }}>
                No orders found
              </h2>
              <p style={{ margin: 0, color: '#6A665E', fontSize: '0.9rem', maxWidth: '420px', lineHeight: 1.5 }}>
                {selectedStatus === 'ALL'
                  ? "You haven't placed any orders yet. Discover our fresh natural wellness collection."
                  : `No orders currently in ${selectedStatus} status.`}
              </p>
              <Link to="/products" style={{ textDecoration: 'none', marginTop: '0.5rem' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                    color: '#FFFDF9',
                    border: '1.5px solid rgba(196, 139, 40, 0.4)',
                    padding: '0.7rem 1.75rem',
                    borderRadius: '9999px',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    boxShadow: '0 4px 14px rgba(7, 51, 39, 0.25)',
                  }}
                >
                  Browse Catalog
                </span>
              </Link>
            </div>
          )}

          {/* ── Orders List ── */}
          {!loading && !error && orders.length > 0 && (
            <div id="orders-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}

          {/* ── Pagination ── */}
          {!loading && totalPages > 1 && (
            <div
              id="orders-pagination"
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '1rem',
                marginTop: '2rem',
              }}
            >
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page <= 1 ? '#FAF7F0' : '#FFFFFF',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  color: page <= 1 ? '#9CA3AF' : '#073327',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                }}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.875rem', color: '#6A665E', fontWeight: 600 }}>
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page >= totalPages ? '#FAF7F0' : '#FFFFFF',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  color: page >= totalPages ? '#9CA3AF' : '#073327',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                }}
              >
                Next
              </button>
            </div>
          )}

        </div>
      </div>

      <style>{`
        [data-theme='dark'] #orders-page,
        [data-theme='dark'] #orders-page > div {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #orders-page h1 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #orders-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #orders-page a[href="/dashboard"] {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] [role="tablist"] {
          border-bottom-color: #1B3C2D !important;
        }

        [data-theme='dark'] [role="tab"]:not([aria-selected="true"]) {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] [role="tab"]:not([aria-selected="true"]):hover {
          background-color: #143525 !important;
          border-color: #C48B28 !important;
        }

        [data-theme='dark'] [role="tab"][aria-selected="true"] {
          border-color: #C48B28 !important;
        }

        [data-theme='dark'] #orders-page > div > div > div > div[style*="linear-gradient"] {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] #orders-page button:not([role="tab"]) {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
      `}</style>
    </PageShell>
  );
}
