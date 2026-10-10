import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { Permissions, type OrderStatus, type AdminOrderListItemDto } from '@vishkaraa/types';

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatCurrency(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60)    return `${seconds}s ago`;
  if (seconds < 3600)  return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    CONFIRMED:  { bg: '#FEF2F2', color: '#DC2626', label: '🔴 New' },
    PROCESSING: { bg: '#FFFBEB', color: '#D97706', label: '🟡 Packing' },
    SHIPPED:    { bg: '#EFF6FF', color: '#2563EB', label: '🔵 Shipped' },
    DELIVERED:  { bg: '#F0FDF4', color: '#16A34A', label: '✅ Delivered' },
    CANCELLED:  { bg: '#F3F4F6', color: '#6B7280', label: '❌ Cancelled' },
  };
  const s = map[status] ?? { bg: '#F3F4F6', color: '#6B7280', label: status };
  return (
    <span style={{
      background: s.bg,
      color: s.color,
      padding: '0.2rem 0.65rem',
      borderRadius: '9999px',
      fontSize: '0.72rem',
      fontWeight: 700,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}

interface QuickStatusButtonProps {
  orderId: string;
  nextStatus: OrderStatus;
  label: string;
  color: string;
  bg: string;
  onDone: () => void;
}

function QuickStatusButton({ orderId, nextStatus, label, color, bg, onDone }: QuickStatusButtonProps) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    setLoading(true);
    setErr(null);
    try {
      await orderApi.adminUpdateOrderStatus(orderId, { status: nextStatus, notes: '' });
      setDone(true);
      timerRef.current = setTimeout(() => {
        onDone();
      }, 300);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  if (err) {
    return (
      <span style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }} title={err}>
        ⚠ Error
      </span>
    );
  }

  return (
    <button
      id={`quick-status-btn-${orderId}`}
      onClick={() => { void handleClick(); }}
      disabled={loading || done}
      style={{
        padding: '0.5rem 1.05rem',
        minHeight: '40px',
        borderRadius: '9999px',
        border: `1.5px solid ${color}`,
        background: done ? '#D1FAE5' : bg,
        color: done ? '#065F46' : color,
        fontWeight: 700,
        fontSize: '0.82rem',
        cursor: loading ? 'wait' : done ? 'default' : 'pointer',
        transition: 'all 0.2s ease',
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      {done ? '✅ Done!' : loading ? '…' : label}
    </button>
  );
}

interface OrderCardProps {
  order: AdminOrderListItemDto;
  onStatusChanged: () => void;
}

function OrderCard({ order, onStatusChanged }: OrderCardProps) {
  const customerName = order.customer
    ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
    : 'Guest';

  const getNextAction = () => {
    switch (order.status) {
      case 'CONFIRMED':  return { label: '📦 Start Packing', color: '#D97706', bg: '#FFFBEB', nextStatus: 'PROCESSING' as OrderStatus };
      case 'PROCESSING': return { label: '🚚 Mark Shipped',  color: '#2563EB', bg: '#EFF6FF', nextStatus: 'SHIPPED'    as OrderStatus };
      case 'SHIPPED':    return { label: '✅ Mark Delivered', color: '#16A34A', bg: '#F0FDF4', nextStatus: 'DELIVERED'  as OrderStatus };
      default: return null;
    }
  };
  const nextAction = getNextAction();
  const isNew = order.status === 'CONFIRMED';

  return (
    <div
      className="order-card"
      style={{
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        border: isNew ? '2px solid #FECACA' : '1.5px solid #E8DFD1',
        borderRadius: '16px',
        padding: '1rem 1.15rem',
        marginBottom: '0.75rem',
        boxShadow: isNew
          ? '0 4px 16px rgba(220, 38, 38, 0.08)'
          : '0 2px 8px rgba(7, 51, 39, 0.04)',
        transition: 'box-shadow 0.2s ease',
      }}
    >
      {/* TOP ROW */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#073327', fontSize: '0.95rem' }}>
            <span aria-hidden="true">#</span><span>{order.orderNumber}</span>
          </span>
          <StatusBadge status={order.status} />
        </div>
        <span style={{ fontSize: '0.75rem', color: '#8A8275' }}>{timeAgo(order.createdAt)}</span>
      </div>

      {/* CUSTOMER INFO ROW */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700, color: '#1C1917', fontSize: '0.9rem' }}>
          <span aria-hidden="true">👤 </span><span>{customerName}</span>
        </span>
        {order.customer?.email && (
          <span style={{ color: '#5C5549', fontSize: '0.8rem' }}>
            {order.customer.email}
          </span>
        )}
        <span style={{ color: '#8A8275', fontSize: '0.8rem' }}>
          📍 {[order.shippingCity, order.shippingState].filter(Boolean).join(', ') || '—'}
        </span>
      </div>

      {/* ITEMS + AMOUNT ROW */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.4rem' }}>
        <span style={{ fontSize: '0.82rem', color: '#5C5549' }}>
          🛒 {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        </span>
        <span style={{ fontWeight: 800, color: '#073327', fontSize: '1.05rem' }}>
          {formatCurrency(order.totalAmount)}
        </span>
      </div>

      {/* ACTION ROW */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        {nextAction && (
          <QuickStatusButton
            orderId={order.id}
            nextStatus={nextAction.nextStatus}
            label={nextAction.label}
            color={nextAction.color}
            bg={nextAction.bg}
            onDone={onStatusChanged}
          />
        )}
        <Link
          to={`/admin/orders/${order.id}`}
          className="btn-order-manage"
          style={{
            padding: '0.45rem 0.9rem',
            minHeight: '38px',
            borderRadius: '9999px',
            border: '1.5px solid #E8DFD1',
            background: '#FAF7F0',
            color: '#073327',
            fontSize: '0.8rem',
            fontWeight: 600,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            whiteSpace: 'nowrap',
          }}
        >
          Full Details →
        </Link>
        {order.status === 'CANCELLED' && (
          <Link
            to={`/admin/orders/${order.id}#admin-refund-section`}
            className="btn-order-refund"
            style={{
              padding: '0.45rem 0.9rem',
              minHeight: '38px',
              borderRadius: '9999px',
              border: '1px solid #FCA5A5',
              background: '#FEE2E2',
              color: '#991B1B',
              fontSize: '0.8rem',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            💸 Refund
          </Link>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { value: '' as OrderStatus | '',            label: 'All',       emoji: '📋', color: '#073327' },
  { value: 'CONFIRMED'  as OrderStatus | '',  label: 'New',       emoji: '🔴', color: '#DC2626' },
  { value: 'PROCESSING' as OrderStatus | '',  label: 'Packing',   emoji: '🟡', color: '#D97706' },
  { value: 'SHIPPED'    as OrderStatus | '',  label: 'Shipped',   emoji: '🔵', color: '#2563EB' },
  { value: 'DELIVERED'  as OrderStatus | '',  label: 'Delivered', emoji: '✅', color: '#16A34A' },
  { value: 'CANCELLED'  as OrderStatus | '',  label: 'Cancelled', emoji: '❌', color: '#6B7280' },
];

type SummaryData = {
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  todayRevenuePaise: number;
  totalOrders: number;
};

function getTabCount(
  summary: SummaryData | null,
  tabValue: OrderStatus | '',
  totalOrders: number,
  loadedOrders: AdminOrderListItemDto[],
): number | null {
  if (tabValue === '') {
    if (summary?.totalOrders !== undefined && summary.totalOrders !== null) {
      return summary.totalOrders;
    }
    return totalOrders > 0 ? totalOrders : loadedOrders.length > 0 ? loadedOrders.length : null;
  }

  const map: Partial<Record<OrderStatus, number>> = summary
    ? {
        CONFIRMED:  summary.confirmed,
        PROCESSING: summary.processing,
        SHIPPED:    summary.shipped,
        DELIVERED:  summary.delivered,
        CANCELLED:  summary.cancelled,
      }
    : {};

  if (map[tabValue as OrderStatus] !== undefined && map[tabValue as OrderStatus] !== null) {
    return map[tabValue as OrderStatus]!;
  }

  // Fallback count from loaded orders if summary API hasn't loaded yet
  if (loadedOrders.length > 0) {
    return loadedOrders.filter((o) => o.status === tabValue).length;
  }

  return null;
}

export default function AdminOrdersPage(): React.ReactElement {
  const { can } = usePermissions();
  const hasViewPermission = can(Permissions.ORDERS_VIEW);

  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = (searchParams.get('status') as OrderStatus | '') || '';

  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>(urlStatus);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);

  const limit = 20;

  // Sync filter state when URL params change (e.g. clicking dashboard stat cards)
  useEffect(() => {
    if (urlStatus !== statusFilter) {
      setStatusFilter(urlStatus);
      setPage(1);
    }
  }, [urlStatus, statusFilter]);

  // Debounce search input
  useEffect(() => {
    if (searchQuery === debouncedSearch) return;
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery, debouncedSearch]);

  const handleStatusFilter = (status: OrderStatus | '') => {
    setStatusFilter(status);
    setPage(1);
    if (status) {
      setSearchParams({ status });
    } else {
      setSearchParams({});
    }
  };

  // High-performance parallelized data loader
  const loadOrders = useCallback(async () => {
    if (!hasViewPermission) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ordersRes, summaryRes] = await Promise.allSettled([
        orderApi.adminGetOrders({
          page,
          limit,
          status: statusFilter || undefined,
          search: debouncedSearch.trim() || undefined,
        }),
        typeof orderApi.adminGetOrderSummary === 'function'
          ? orderApi.adminGetOrderSummary()
          : Promise.resolve(null),
      ]);

      if (ordersRes.status === 'fulfilled' && ordersRes.value) {
        const res = ordersRes.value;
        if (Array.isArray(res.orders)) {
          setOrders(res.orders);
          setTotal(res.total ?? res.orders.length);
        }
      } else if (ordersRes.status === 'rejected') {
        throw ordersRes.reason;
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setSummary(summaryRes.value);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch admin orders';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [hasViewPermission, page, statusFilter, debouncedSearch]);

  // Refresh orders and summary after quick status change
  const handleOrderStatusChanged = useCallback(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  // ── Access denied ──────────────────────────────────────────────────────────
  if (!hasViewPermission) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
        <h2>Access Denied</h2>
        <p>You do not have the required ORDERS.VIEW permission to view platform orders.</p>
        <Link to="/admin" style={{ color: '#059669', textDecoration: 'none' }}>
          ← Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div
      id="admin-orders-page"
      className="admin-orders-page-root"
      style={{
        padding: '1rem 0',
        backgroundColor: 'var(--color-bg, #FAF8F4)',
        minHeight: '85vh',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 clamp(0.75rem, 3vw, 1.5rem)' }}>

        {/* ── Page Header ─────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2rem)', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif', letterSpacing: '-0.02em' }}>
              Order Management
            </h1>
            <p style={{ color: '#5C5549', fontSize: '0.875rem', marginTop: '0.3rem', marginBottom: 0 }}>
              Review, fulfill, and track every platform order
            </p>
          </div>
          <Link
            to="/admin"
            id="orders-back-to-dashboard"
            aria-label="Return to Admin Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: '#073327',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.85rem',
              padding: '0.45rem 1rem',
              borderRadius: '9999px',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              whiteSpace: 'nowrap',
            }}
          >
            ← Admin Dashboard
          </Link>
        </div>

        {/* ── Search Bar ──────────────────────────────────────────────────── */}
        <div style={{ marginBottom: '1rem' }}>
          <input
            id="orders-search-input"
            type="text"
            placeholder="🔍  Search by order #, customer name, email or phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1.25rem',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              fontSize: '0.875rem',
              outline: 'none',
              background: '#FFFFFF',
              color: '#1C1917',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* ── Status Filter Tabs ──────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem', scrollbarWidth: 'none', marginBottom: '1.25rem' }}>
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const count = getTabCount(summary, tab.value, total, orders);
            return (
              <button
                key={tab.value || 'all'}
                id={`status-tab-${tab.value || 'all'}`}
                onClick={() => handleStatusFilter(tab.value)}
                style={{
                  padding: '0.5rem 1rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  border: isActive ? `2px solid ${tab.color}` : '1.5px solid #E8DFD1',
                  background: isActive ? tab.color : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#5C5549',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  transition: 'all 0.18s ease',
                }}
              >
                {tab.emoji} {tab.label}
                {count !== null && (
                  <span style={{
                    background: isActive ? 'rgba(255,255,255,0.3)' : '#F3F4F6',
                    color: isActive ? '#fff' : tab.color,
                    borderRadius: '9999px',
                    padding: '0.05rem 0.42rem',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    minWidth: '1.4em',
                    textAlign: 'center',
                  }}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Summary Row ─────────────────────────────────────────────────── */}
        {!loading && (
          <div style={{ fontSize: '0.85rem', color: '#5C5549', marginBottom: '0.75rem', fontWeight: 500 }}>
            Showing <strong style={{ color: '#073327' }}>{orders.length}</strong> of{' '}
            <strong style={{ color: '#073327' }}>{total}</strong> orders
            {statusFilter && (
              <span> — filtered by <strong style={{ color: '#073327' }}>{statusFilter}</strong></span>
            )}
          </div>
        )}

        {/* ── Error Banner ─────────────────────────────────────────────────── */}
        {error && (
          <div
            role="alert"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
              borderRadius: '16px',
              marginBottom: '1rem',
              border: '1.5px solid #FECACA',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{error}</span>
            <button
              onClick={() => { void loadOrders(); }}
              style={{
                backgroundColor: '#991B1B',
                color: '#fff',
                border: 'none',
                padding: '0.4rem 0.9rem',
                borderRadius: '9999px',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Loading State ────────────────────────────────────────────────── */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#8A8275', fontSize: '0.9rem' }}>
            Loading orders…
          </div>
        )}

        {/* ── Empty State ──────────────────────────────────────────────────── */}
        {!loading && !error && orders.length === 0 && (
          <div style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            color: '#8A8275',
            fontSize: '0.9rem',
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📭</div>
            <div>No orders found matching the current filter.</div>
            {statusFilter && (
              <button
                onClick={() => handleStatusFilter('')}
                style={{ marginTop: '1rem', padding: '0.45rem 1.1rem', borderRadius: '9999px', border: '1.5px solid #E8DFD1', background: '#FAF7F0', color: '#073327', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
              >
                Clear filter
              </button>
            )}
          </div>
        )}

        {/* ── Order Cards ──────────────────────────────────────────────────── */}
        {!loading && !error && orders.length > 0 && (
          <div id="orders-card-list">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onStatusChanged={handleOrderStatusChanged}
              />
            ))}
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────────────────── */}
        {!loading && totalPages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '1.5rem',
            fontSize: '0.875rem',
            color: '#5C5549',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <span>Page {page} of {totalPages}</span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                id="orders-prev-page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '0.45rem 1rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page <= 1 ? '#FAF8F4' : '#fff',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  color: page <= 1 ? '#8A8275' : '#073327',
                  fontWeight: 600,
                }}
              >
                ← Previous
              </button>
              <span style={{ padding: '0.4rem 0.8rem', fontWeight: 700, color: '#073327' }}>
                {page} / {totalPages}
              </span>
              <button
                id="orders-next-page"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  padding: '0.45rem 1rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page >= totalPages ? '#FAF8F4' : '#fff',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  color: page >= totalPages ? '#8A8275' : '#073327',
                  fontWeight: 600,
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Scoped dark-mode & hover CSS ───────────────────────────────────── */}
      <style>{`
        #admin-orders-page .order-card:hover {
          box-shadow: 0 6px 24px rgba(7, 51, 39, 0.1) !important;
        }

        [data-theme='dark'] .admin-orders-page-root {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] .admin-orders-page-root h1 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .admin-orders-page-root p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #orders-back-to-dashboard {
          background-color: #0D2218 !important;
          border: 1px solid #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #orders-search-input {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .btn-order-manage {
          background-color: rgba(196, 139, 40, 0.18) !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }

        [data-theme='dark'] .btn-order-refund {
          background-color: rgba(153, 27, 27, 0.25) !important;
          border-color: #FCA5A5 !important;
          color: #FCA5A5 !important;
        }

        [data-theme='dark'] .order-card {
          background: linear-gradient(180deg, #0D2218 0%, #091A10 100%) !important;
          border-color: #1B3C2D !important;
        }

        /* ── Mobile Polish (Phase 6) ── */
        @media (max-width: 640px) {
          #admin-orders-page {
            padding: 0.5rem 0 !important;
          }
          #admin-orders-page .order-card {
            padding: 1rem 0.85rem !important;
            border-radius: 16px !important;
          }
          #admin-orders-page .order-card-header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 0.5rem !important;
          }
          #admin-orders-page .order-card-actions {
            flex-direction: column !important;
            width: 100% !important;
            gap: 0.5rem !important;
          }
          #admin-orders-page .order-card-actions a,
          #admin-orders-page .order-card-actions button {
            width: 100% !important;
            min-height: 48px !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            box-sizing: border-box !important;
          }
          #admin-orders-page button[id^="quick-advance-"] {
            width: 100% !important;
            min-height: 48px !important;
          }
          #admin-orders-page button[id^="status-tab-"] {
            min-height: 44px !important;
            padding: 0.5rem 0.85rem !important;
          }
          #orders-search-input {
            min-height: 48px !important;
            font-size: 0.85rem !important;
          }
          #orders-back-to-dashboard {
            min-height: 44px !important;
          }
        }
      `}</style>
    </div>
  );
}
