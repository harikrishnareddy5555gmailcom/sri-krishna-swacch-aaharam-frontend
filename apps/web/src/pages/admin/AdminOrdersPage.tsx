import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { Permissions, type OrderStatus, type AdminOrderListItemDto } from '@vishkaraa/types';
import {
  triggerNewOrderAlert,
  playTwoSecondChime,
  speakOrderAnnouncement,
  stopOrderSpeech,
  getAudioNotifierSettings,
  saveAudioNotifierSettings,
  unlockAudioContext,
  subscribeToNewOrderEvents,
  type NewOrderAlertItem,
} from '../../utils/orderAudioNotifier.js';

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
      padding: '0.18rem 0.55rem',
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
      <span style={{ fontSize: '0.72rem', color: '#DC2626', fontWeight: 600 }} title={err}>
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
        padding: '0.38rem 0.85rem',
        minHeight: '34px',
        borderRadius: '9999px',
        border: `1.5px solid ${color}`,
        background: done ? '#D1FAE5' : bg,
        color: done ? '#065F46' : color,
        fontWeight: 700,
        fontSize: '0.78rem',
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
        border: isNew ? '1.5px solid #FCA5A5' : '1.5px solid #E8DFD1',
        borderRadius: '14px',
        padding: '0.75rem 0.95rem',
        marginBottom: '0.65rem',
        boxShadow: isNew
          ? '0 3px 12px rgba(220, 38, 38, 0.07)'
          : '0 2px 6px rgba(7, 51, 39, 0.03)',
        transition: 'box-shadow 0.2s ease',
      }}
    >
      {/* TOP ROW: Order #, Status & Time */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span style={{
            fontFamily: 'monospace',
            fontWeight: 800,
            color: '#073327',
            fontSize: '0.85rem',
            background: '#FAF7F0',
            border: '1px solid #E8DFD1',
            padding: '0.1rem 0.45rem',
            borderRadius: '6px',
          }}>
            <span>#</span><span>{order.orderNumber}</span>
          </span>
          <StatusBadge status={order.status} />
        </div>
        <span style={{ fontSize: '0.72rem', color: '#8A8275', fontWeight: 500 }}>{timeAgo(order.createdAt)}</span>
      </div>

      {/* CUSTOMER INFO ROW */}
      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.45rem', flexWrap: 'wrap', fontSize: '0.82rem' }}>
        <span style={{ fontWeight: 700, color: '#1C1917' }}>
          <span>👤 </span><span>{customerName}</span>
        </span>
        {order.customer?.email && (
          <span style={{ color: '#6A665E', fontSize: '0.76rem' }}>
            (<span>{order.customer.email}</span>)
          </span>
        )}
        <span style={{ color: '#8A8275', fontSize: '0.76rem' }}>
          📍 {[order.shippingCity, order.shippingState].filter(Boolean).join(', ') || '—'}
        </span>
      </div>

      {/* DETAILED ITEMS ORDERED LIST */}
      {order.items && order.items.length > 0 ? (
        <div
          style={{
            background: '#FAF7F0',
            border: '1px solid #EFE8DA',
            borderRadius: '10px',
            padding: '0.4rem 0.65rem',
            marginBottom: '0.55rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
          }}
        >
          {order.items.map((it, idx) => (
            <div
              key={it.id || idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.8rem',
                lineHeight: 1.25,
              }}
            >
              <span style={{ color: '#073327', fontWeight: 600 }}>
                🌿 {it.productName}{it.variantName ? <span style={{ color: '#6A665E', fontWeight: 400 }}> ({it.variantName})</span> : null}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  color: '#073327',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E8DFD1',
                  padding: '0.05rem 0.4rem',
                  borderRadius: '9999px',
                  fontSize: '0.72rem',
                  whiteSpace: 'nowrap',
                  marginLeft: '0.5rem',
                }}
              >
                Qty: {it.quantity}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: '0.78rem', color: '#6A665E', marginBottom: '0.45rem' }}>
          🛒 {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        </div>
      )}

      {/* FOOTER ROW: Total Amount + Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', paddingTop: '0.2rem' }}>
        <div>
          <span style={{ fontSize: '0.7rem', color: '#8A8275', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', lineHeight: 1 }}>Total</span>
          <span style={{ fontWeight: 800, color: '#073327', fontSize: '1rem' }}>
            {formatCurrency(order.totalAmount)}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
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
              padding: '0.38rem 0.85rem',
              minHeight: '34px',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              background: '#FAF7F0',
              color: '#073327',
              fontSize: '0.78rem',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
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
                padding: '0.38rem 0.8rem',
                minHeight: '34px',
                borderRadius: '9999px',
                border: '1px solid #FCA5A5',
                background: '#FEE2E2',
                color: '#991B1B',
                fontSize: '0.78rem',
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
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom'>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [audioSettings, setAudioSettings] = useState(() => getAudioNotifierSettings());
  const [newOrderBanner, setNewOrderBanner] = useState<string | null>(null);
  const [showInsights, setShowInsights] = useState(false);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef(true);

  const limit = 20;

  // Handle Quick Date Presets
  const applyDatePreset = (preset: 'all' | 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom') => {
    setDatePreset(preset);
    setPage(1);
    const now = new Date();
    const formatYMD = (d: Date) => d.toISOString().split('T')[0] ?? '';

    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'today') {
      const todayStr = formatYMD(now);
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === 'yesterday') {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      const yestStr = formatYMD(yest);
      setFromDate(yestStr);
      setToDate(yestStr);
    } else if (preset === '7days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(now));
    } else if (preset === '30days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 30);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(now));
    } else if (preset === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setFromDate(formatYMD(start));
      setToDate(formatYMD(now));
    }
  };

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
          fromDate: fromDate || undefined,
          toDate: toDate ? `${toDate}T23:59:59.999Z` : undefined,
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

          // Populate known order IDs
          if (isInitialLoadRef.current) {
            res.orders.forEach((o) => knownOrderIdsRef.current.add(o.id));
            isInitialLoadRef.current = false;
          }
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
  }, [hasViewPermission, page, statusFilter, debouncedSearch, fromDate, toDate]);

  // Derive Top-Selling Products from loaded orders
  const topSellingProducts = React.useMemo(() => {
    const itemMap = new Map<string, { name: string; quantity: number; revenue: number; ordersCount: number }>();
    orders.forEach((ord) => {
      if (ord.items && Array.isArray(ord.items)) {
        ord.items.forEach((it) => {
          const key = it.productName + (it.variantName ? ` (${it.variantName})` : '');
          const existing = itemMap.get(key) || { name: key, quantity: 0, revenue: 0, ordersCount: 0 };
          existing.quantity += it.quantity || 1;
          existing.revenue += (it.unitPrice || 0) * (it.quantity || 1);
          existing.ordersCount += 1;
          itemMap.set(key, existing);
        });
      }
    });
    return Array.from(itemMap.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 5);
  }, [orders]);

  // Real-Time Instant Broadcast Listener (0ms latency across tabs/windows)
  useEffect(() => {
    if (!hasViewPermission) return;

    const unsubscribe = subscribeToNewOrderEvents((newOrder: NewOrderAlertItem) => {
      if (newOrder?.orderNumber && !knownOrderIdsRef.current.has(newOrder.orderNumber)) {
        knownOrderIdsRef.current.add(newOrder.orderNumber);

        // Instant voice & audio announcement
        triggerNewOrderAlert([newOrder]);

        const itemPreview = newOrder.items && newOrder.items.length > 0
          ? newOrder.items.map((it) => `${it.productName}${it.variantName ? ` ${it.variantName}` : ''} × ${it.quantity}`).join(', ')
          : 'Items';
        setNewOrderBanner(`⚡ Just Placed! #${newOrder.orderNumber}: ${itemPreview}`);
        setTimeout(() => setNewOrderBanner(null), 12000);

        // Immediately refresh the orders list and summary counts
        void loadOrders();
      }
    });

    return () => unsubscribe();
  }, [hasViewPermission, loadOrders]);

  // Background Auto-Poller for Real-time New Orders (5-second ultra-responsive interval)
  useEffect(() => {
    if (!hasViewPermission) return;

    const interval = setInterval(async () => {
      try {
        const res = await orderApi.adminGetOrders({ page: 1, limit: 10, status: 'CONFIRMED' as OrderStatus });
        if (res && Array.isArray(res.orders)) {
          const freshOrders = res.orders.filter(
            (o) => !knownOrderIdsRef.current.has(o.id) && !knownOrderIdsRef.current.has(o.orderNumber)
          );
          if (!isInitialLoadRef.current && freshOrders.length > 0) {
            // Register IDs so alert doesn't re-trigger
            freshOrders.forEach((o) => {
              knownOrderIdsRef.current.add(o.id);
              knownOrderIdsRef.current.add(o.orderNumber);
            });

            // Map to rich voice format with variant details
            const alertPayload: NewOrderAlertItem[] = freshOrders.map((ord) => ({
              id: ord.id,
              orderNumber: ord.orderNumber,
              customerName: ord.customer ? `${ord.customer.firstName} ${ord.customer.lastName}`.trim() : 'Customer',
              totalAmount: ord.totalAmount,
              items: ord.items?.map((it) => ({
                productName: it.productName,
                variantName: it.variantName,
                quantity: it.quantity,
              })),
            }));

            // Trigger audio chime + natural sequential voice announcement!
            triggerNewOrderAlert(alertPayload);

            const firstOrd = freshOrders[0];
            if (firstOrd) {
              const itemPreview = firstOrd.items && firstOrd.items.length > 0
                ? firstOrd.items.map((it) => `${it.productName}${it.variantName ? ` ${it.variantName}` : ''} × ${it.quantity}`).join(', ')
                : 'New items';
              setNewOrderBanner(`🔔 New Order #${firstOrd.orderNumber} placed: ${itemPreview}`);
              setTimeout(() => setNewOrderBanner(null), 10000);
            }

            // Silently reload current view to show the new card immediately
            void loadOrders();
          } else {
            freshOrders.forEach((o) => {
              knownOrderIdsRef.current.add(o.id);
              knownOrderIdsRef.current.add(o.orderNumber);
            });
          }
        }
      } catch {
        // Silent polling catch
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [hasViewPermission, loadOrders]);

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.85rem)', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif', letterSpacing: '-0.02em' }}>
              Order Management
            </h1>
            <p style={{ color: '#5C5549', fontSize: '0.825rem', marginTop: '0.2rem', marginBottom: 0 }}>
              Review, fulfill, and track customer orders
            </p>
          </div>
          <Link
            to="/admin"
            id="orders-back-to-dashboard"
            aria-label="Return to Admin Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              color: '#073327',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.825rem',
              padding: '0.4rem 0.9rem',
              borderRadius: '9999px',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              whiteSpace: 'nowrap',
            }}
          >
            ← Dashboard
          </Link>
        </div>

        {/* ── Real-Time Audio & Voice Notification Bar ──────────────────────── */}
        <div
          id="admin-order-audio-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FDFCF9 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '12px',
            padding: '0.45rem 0.85rem',
            marginBottom: '0.85rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
            boxShadow: '0 2px 6px rgba(7, 51, 39, 0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.95rem' }}>🔔</span>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#073327' }}>
              Instant Order Sound:
            </span>
            <button
              type="button"
              id="btn-toggle-order-sound"
              onClick={() => {
                unlockAudioContext();
                const next = !audioSettings.soundEnabled;
                setAudioSettings(prev => ({ ...prev, soundEnabled: next }));
                saveAudioNotifierSettings({ soundEnabled: next });
              }}
              style={{
                padding: '0.18rem 0.55rem',
                borderRadius: '9999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                border: audioSettings.soundEnabled ? '1px solid #10B981' : '1px solid #D1D5DB',
                background: audioSettings.soundEnabled ? '#ECFDF5' : '#F3F4F6',
                color: audioSettings.soundEnabled ? '#065F46' : '#6B7280',
                cursor: 'pointer',
              }}
            >
              {audioSettings.soundEnabled ? '✓ 2s Chime: ON' : '✕ Chime: OFF'}
            </button>
            <button
              type="button"
              id="btn-toggle-order-voice"
              onClick={() => {
                unlockAudioContext();
                const next = !audioSettings.voiceEnabled;
                setAudioSettings(prev => ({ ...prev, voiceEnabled: next }));
                saveAudioNotifierSettings({ voiceEnabled: next });
              }}
              style={{
                padding: '0.18rem 0.55rem',
                borderRadius: '9999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                border: audioSettings.voiceEnabled ? '1px solid #8B5CF6' : '1px solid #D1D5DB',
                background: audioSettings.voiceEnabled ? '#F5F3FF' : '#F3F4F6',
                color: audioSettings.voiceEnabled ? '#6D28D9' : '#6B7280',
                cursor: 'pointer',
              }}
            >
              {audioSettings.voiceEnabled ? '✓ Voice Announcement: ON' : '✕ Voice: OFF'}
            </button>
          </div>

          <button
            type="button"
            id="btn-test-order-audio"
            onClick={() => {
              unlockAudioContext();
              playTwoSecondChime();
              if (audioSettings.voiceEnabled) {
                setTimeout(() => {
                  speakOrderAnnouncement(
                    'Hi, Pavan! You received an order of 2 liters of Sesame oil, and 2 liters of Groundnut oil. Start packaging!'
                  );
                }, 450);
              }
            }}
            style={{
              padding: '0.25rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.2)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <span>🔊</span> Test Sound
          </button>
        </div>

        {/* ── Real-Time Order Toast Alert ──────────────────────────────────── */}
        {newOrderBanner && (
          <div
            id="realtime-order-toast"
            style={{
              background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
              border: '1.5px solid #10B981',
              borderRadius: '12px',
              padding: '0.65rem 1rem',
              marginBottom: '0.85rem',
              color: '#065F46',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.15)',
              animation: 'pulse 1.5s infinite',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span>{newOrderBanner}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => {
                  stopOrderSpeech();
                }}
                style={{
                  background: '#FEE2E2',
                  border: '1px solid #FECACA',
                  color: '#991B1B',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.74rem',
                  padding: '0.18rem 0.55rem',
                  borderRadius: '9999px',
                }}
              >
                🔇 Mute
              </button>
              <button
                type="button"
                onClick={() => {
                  stopOrderSpeech();
                  setNewOrderBanner(null);
                }}
                aria-label="Dismiss order alert"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#065F46',
                  cursor: 'pointer',
                  fontWeight: 800,
                  fontSize: '1rem',
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ── Search Bar & Date Filter Controls ─────────────────────────── */}
        <div style={{ marginBottom: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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

          {/* Quick Date Presets & Custom Range */}
          <div
            id="orders-date-filter-bar"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1.5px solid #E8DFD1',
              borderRadius: '14px',
              padding: '0.55rem 0.85rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.02)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#073327' }}>📅 Date:</span>
              {[
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7 Days' },
                { id: '30days', label: '30 Days' },
                { id: 'this_month', label: 'This Month' },
                { id: 'custom', label: 'Custom' },
              ].map((p) => {
                const isSelected = datePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    id={`date-preset-${p.id}`}
                    onClick={() => applyDatePreset(p.id as any)}
                    style={{
                      padding: '0.22rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      border: isSelected ? '1.5px solid #073327' : '1px solid #E8DFD1',
                      background: isSelected ? '#073327' : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : '#5C5549',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Top-Selling Analytics Toggle Button */}
            <button
              type="button"
              id="btn-toggle-orders-insights"
              onClick={() => setShowInsights((prev) => !prev)}
              style={{
                padding: '0.24rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                border: '1px solid #C48B28',
                background: showInsights ? '#FEF9C3' : '#FFFDF5',
                color: '#854D0E',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{showInsights ? '📊 Hide Analytics' : '🔥 Top Selling & Insights'}</span>
            </button>
          </div>

          {/* Custom Date Pickers when 'custom' is active */}
          {datePreset === 'custom' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
                background: '#FFFFFF',
                padding: '0.5rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #E8DFD1',
              }}
            >
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C5549' }}>From:</label>
              <input
                type="date"
                id="orders-from-date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                style={{
                  padding: '0.3rem 0.55rem',
                  borderRadius: '6px',
                  border: '1px solid #D8CFC4',
                  fontSize: '0.78rem',
                  outline: 'none',
                }}
              />
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C5549' }}>To:</label>
              <input
                type="date"
                id="orders-to-date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                style={{
                  padding: '0.3rem 0.55rem',
                  borderRadius: '6px',
                  border: '1px solid #D8CFC4',
                  fontSize: '0.78rem',
                  outline: 'none',
                }}
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setDatePreset('all');
                  }}
                  style={{
                    padding: '0.25rem 0.6rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#FEE2E2',
                    color: '#991B1B',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✕ Clear
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Top-Selling Products & Store Intelligence Drawer ────────────── */}
        {showInsights && (
          <div
            id="orders-insights-drawer"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FDFBF7 100%)',
              border: '1.5px solid #E2D7C3',
              borderRadius: '16px',
              padding: '0.85rem 1rem',
              marginBottom: '1rem',
              boxShadow: '0 4px 14px rgba(7, 51, 39, 0.05)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '1.1rem' }}>🏆</span>
                <strong style={{ fontSize: '0.9rem', color: '#073327' }}>Top-Selling Products in View</strong>
                <span style={{ fontSize: '0.72rem', color: '#8A8275', fontWeight: 500 }}>
                  (Computed from {orders.length} orders)
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', background: '#ECFDF5', color: '#065F46', padding: '0.15rem 0.55rem', borderRadius: '9999px', fontWeight: 700 }}>
                Live Demand Tracker
              </span>
            </div>

            {topSellingProducts.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.55rem' }}>
                {topSellingProducts.map((p, idx) => (
                  <div
                    key={p.name}
                    style={{
                      background: '#FAF7F0',
                      border: '1px solid #EBE4D5',
                      borderRadius: '10px',
                      padding: '0.55rem 0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#073327', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        #{idx + 1} {p.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#6A665E' }}>
                        {p.ordersCount} orders • {p.revenue > 0 ? formatCurrency(p.revenue) : '—'}
                      </div>
                    </div>
                    <span
                      style={{
                        background: '#073327',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '6px',
                        flexShrink: 0,
                      }}
                    >
                      {p.quantity} units
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: '#8A8275', textAlign: 'center', padding: '0.75rem' }}>
                No product items in the currently loaded orders.
              </div>
            )}
          </div>
        )}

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
            padding: 0.65rem 0.75rem !important;
            border-radius: 12px !important;
            margin-bottom: 0.5rem !important;
          }
          #admin-order-audio-bar {
            padding: 0.4rem 0.65rem !important;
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
