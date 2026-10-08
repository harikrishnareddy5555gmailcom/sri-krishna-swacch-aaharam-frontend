import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { Permissions, type OrderStatus, type AdminOrderListItemDto } from '@vishkaraa/types';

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
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

function getStatusBadgeStyle(status: string): { bg: string; color: string } {
  switch (status) {
    case 'CONFIRMED':
      return { bg: '#e0f2fe', color: '#0369a1' };
    case 'PROCESSING':
      return { bg: '#f3e8ff', color: '#7e22ce' };
    case 'SHIPPED':
      return { bg: '#fef3c7', color: '#b45309' };
    case 'DELIVERED':
      return { bg: '#dcfce7', color: '#15803d' };
    case 'CANCELLED':
      return { bg: '#fee2e2', color: '#b91c1c' };
    default:
      return { bg: '#f3f4f6', color: '#4b5563' };
  }
}

export default function AdminOrdersPage(): React.ReactElement {
  const { can } = usePermissions();
  const hasViewPermission = can(Permissions.ORDERS_VIEW);

  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const limit = 20;

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadOrders = useCallback(async () => {
    if (!hasViewPermission) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await orderApi.adminGetOrders({
        page,
        limit,
        status: statusFilter || undefined,
        search: debouncedSearch.trim() || undefined,
      });
      setOrders(res.orders);
      setTotal(res.total);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch admin orders';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [hasViewPermission, page, statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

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
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 clamp(0.75rem, 3vw, 1.5rem)' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif', letterSpacing: '-0.02em' }}>
              Order Management
            </h1>
            <p style={{ color: '#5C5549', fontSize: '0.875rem', marginTop: '0.35rem', marginBottom: 0 }}>
              Inspect, search, and fulfill platform orders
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
            }}
          >
            ← Admin Dashboard
          </Link>
        </div>

        {/* Filter and Search Bar */}
        <div
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            padding: '1.25rem 1.5rem',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            marginBottom: '1.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: '0.75rem', flex: 1, minWidth: 'min(280px, 100%)' }}>
            <input
              type="text"
              placeholder="Search by order #, customer email, phone, or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 1.15rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                fontSize: '0.875rem',
                outline: 'none',
                background: '#FFFFFF',
                color: '#1C1917',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <label style={{ fontSize: '0.875rem', color: '#5C5549', fontWeight: 600 }}>Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as OrderStatus | '');
                setPage(1);
              }}
              style={{
                padding: '0.65rem 1.15rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                fontSize: '0.875rem',
                backgroundColor: '#ffffff',
                color: '#1C1917',
                cursor: 'pointer',
                fontWeight: 500,
                outline: 'none',
              }}
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="SHIPPED">SHIPPED</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
              borderRadius: '16px',
              marginBottom: '1.5rem',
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

        {/* Data Table */}
        <div
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06)',
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1.5px solid #E8DFD1', color: '#5C5549' }}>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Order Number</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Date</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Customer</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Destination</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Items</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Total</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: '0.85rem 1.15rem', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem', textAlign: 'center', color: '#8A8275' }}>
                    Loading orders...
                  </td>
                </tr>
              )}

              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem', textAlign: 'center', color: '#8A8275' }}>
                    No orders found matching the filter criteria.
                  </td>
                </tr>
              )}

              {!loading &&
                orders.map((order) => {
                  const badge = getStatusBadgeStyle(order.status);
                  return (
                    <tr
                      key={order.id}
                      style={{
                        borderBottom: '1px solid #E8DFD1',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '0.85rem 1.15rem', fontFamily: 'monospace', fontWeight: 700, color: '#073327' }}>
                        {order.orderNumber}
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem', color: '#5C5549', fontSize: '0.82rem' }}>
                        {formatDate(order.createdAt)}
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem' }}>
                        <div style={{ fontWeight: 600, color: '#1C1917' }}>
                          {order.customer ? `${order.customer.firstName} ${order.customer.lastName}` : 'Guest'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#8A8275' }}>
                          {order.customer?.email || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem', color: '#5C5549' }}>
                        {[order.shippingCity, order.shippingState].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem', color: '#5C5549', fontWeight: 500 }}>
                        {order.itemCount}
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem', fontWeight: 700, color: '#073327' }}>
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.65rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.bg}`,
                          }}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1.15rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                          {order.status === 'CANCELLED' && (
                            <Link
                              to={`/admin/orders/${order.id}#admin-refund-section`}
                              className="btn-order-refund"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                padding: '0.4rem 0.75rem',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: '#991B1B',
                                backgroundColor: '#FEE2E2',
                                border: '1px solid #FCA5A5',
                                borderRadius: '9999px',
                                textDecoration: 'none',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              💸 Refund
                            </Link>
                          )}
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="btn-order-manage"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '0.4rem 0.85rem',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: '#073327',
                              backgroundColor: '#F4F8F5',
                              border: '1px solid #D1E5DA',
                              borderRadius: '9999px',
                              textDecoration: 'none',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            Manage →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1.5rem',
              fontSize: '0.875rem',
              color: '#5C5549',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <span>
              Showing {orders.length} of {total} orders
            </span>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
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
                Previous
              </button>
              <span style={{ padding: '0.4rem 0.8rem', fontWeight: 700, color: '#073327' }}>
                {page} / {totalPages}
              </span>
              <button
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
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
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

        [data-theme='dark'] .btn-order-manage {
          background-color: rgba(196, 139, 40, 0.18) !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4) !important;
        }

        [data-theme='dark'] .btn-order-manage:hover {
          background-color: #C48B28 !important;
          color: #07150E !important;
        }

        [data-theme='dark'] .admin-orders-page-root table {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .admin-orders-page-root th {
          background-color: #132D21 !important;
          color: #F3C55C !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .admin-orders-page-root td {
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .admin-orders-page-root div[style*="linear-gradient"] {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] .admin-orders-page-root button:not([class*="primary"]) {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
      `}</style>
    </div>
  );
}
