import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { invoiceApi } from '../../api/invoices.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import {
  Permissions,
  FeatureKey,
  InvoiceStatus,
  type InvoiceDto,
  type AdminInvoiceListQueryDto,
} from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

function formatCurrency(paise: number, currency: string = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 2,
    }).format(paise / 100);
  } catch {
    return `${currency} ${(paise / 100).toFixed(2)}`;
  }
}

function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return '—';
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

function getStatusBadgeStyle(status: InvoiceStatus): { bg: string; color: string; border: string } {
  switch (status) {
    case InvoiceStatus.ISSUED:
      return { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0' };
    case InvoiceStatus.CANCELLED:
      return { bg: '#fff1f2', color: '#9f1239', border: '#fecdd3' };
    default:
      return { bg: '#f3f4f6', color: '#374151', border: '#e5e7eb' };
  }
}

export default function AdminInvoicesPage(): React.ReactElement {
  const { can, isFeatureEnabled } = usePermissions();
  const hasViewPermission = can(Permissions.INVOICES_VIEW);
  const isInvoiceFeatureActive = isFeatureEnabled(FeatureKey.INVOICES);

  const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const limit = 20;

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadInvoices = useCallback(async () => {
    if (!hasViewPermission || !isInvoiceFeatureActive) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const query: AdminInvoiceListQueryDto = {
        page,
        limit,
      };
      if (statusFilter) {
        query.status = statusFilter;
      }
      const trimmedSearch = debouncedSearch.trim();
      if (trimmedSearch) {
        query.search = trimmedSearch;
      }
      const res = await invoiceApi.adminListInvoices(query);
      setInvoices(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch admin invoices';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [hasViewPermission, isInvoiceFeatureActive, page, statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  // Feature Disabled Notice
  if (!isInvoiceFeatureActive) {
    return (
      <div
        id="admin-invoices-feature-disabled"
        style={{ padding: '3rem', textAlign: 'center', color: '#4b5563', fontFamily: 'system-ui, sans-serif' }}
      >
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#111827', marginBottom: '0.75rem' }}>
          Invoicing Unavailable
        </h2>
        <p style={{ marginBottom: '1.5rem' }}>
          The Invoicing feature is currently disabled on this platform.
        </p>
        <Link to="/admin" style={{ color: '#059669', textDecoration: 'none', fontWeight: 600 }}>
          ← Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  // Permission Denied Notice
  if (!hasViewPermission) {
    return (
      <div
        id="admin-invoices-access-denied"
        style={{ padding: '3rem', textAlign: 'center', color: '#dc2626', fontFamily: 'system-ui, sans-serif' }}
      >
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>Access Denied</h2>
        <p style={{ color: '#4b5563', marginBottom: '1.5rem' }}>
          You do not have the required <code>INVOICES.VIEW</code> permission to view platform invoices.
        </p>
        <Link to="/admin" style={{ color: '#059669', textDecoration: 'none', fontWeight: 600 }}>
          ← Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div
      id="admin-invoices-page"
      style={{
        padding: 'clamp(1rem, 3vw, 2.5rem) 0',
        backgroundColor: '#FAF8F4',
        minHeight: '85vh',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 clamp(0.75rem, 3vw, 1.5rem)' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: 'rgba(7, 51, 39, 0.08)',
                color: '#073327',
                padding: '0.3rem 0.85rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '0.5rem',
              }}
            >
              📜 Financial Records
            </div>
            <h1
              style={{
                fontSize: '1.875rem',
                fontWeight: 800,
                color: '#073327',
                margin: 0,
                fontFamily: "'Playfair Display', Georgia, serif",
                letterSpacing: '-0.02em',
              }}
            >
              Invoice Management
            </h1>
            <p style={{ color: '#667085', fontSize: '0.875rem', marginTop: '0.35rem' }}>
              Search, inspect, and audit immutable financial documents and tax records
            </p>
          </div>
          <Link
            to="/admin"
            id="invoices-back-to-dashboard"
            aria-label="Return to Admin Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.625rem 1.25rem',
              backgroundColor: '#FFFFFF',
              color: '#073327',
              border: '1px solid #E8DFD1',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
              transition: 'all 0.2s ease',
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
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.03)',
            marginBottom: '1.75rem',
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
              id="invoice-search-input"
              aria-label="Search invoices"
              placeholder="Search by invoice #, customer name, or order #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem 1.25rem',
                borderRadius: '9999px',
                border: '1px solid #E8DFD1',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: '#FFFFFF',
                color: '#1F2937',
                minHeight: '44px',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <label
              htmlFor="invoice-status-filter"
              style={{ fontSize: '0.875rem', color: '#073327', fontWeight: 600 }}
            >
              Status:
            </label>
            <select
              id="invoice-status-filter"
              aria-label="Filter by invoice status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as InvoiceStatus | '');
                setPage(1);
              }}
              style={{
                padding: '0.625rem 1.25rem',
                borderRadius: '9999px',
                border: '1px solid #E8DFD1',
                fontSize: '0.875rem',
                backgroundColor: '#FFFFFF',
                color: '#1F2937',
                cursor: 'pointer',
                minHeight: '44px',
                outline: 'none',
              }}
            >
              <option value="">All Statuses</option>
              <option value={InvoiceStatus.ISSUED}>ISSUED</option>
              <option value={InvoiceStatus.CANCELLED}>CANCELLED</option>
            </select>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div
            role="alert"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
              borderRadius: '16px',
              marginBottom: '1.5rem',
              border: '1px solid #FECACA',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{error}</span>
            <button
              onClick={() => {
                void loadInvoices();
              }}
              style={{
                backgroundColor: '#991B1B',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.8125rem',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Invoices Table */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 24px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={32} opacity={0.3} />

          {loading ? (
            <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#667085' }}>
              <div
                aria-label="Loading invoices..."
                style={{
                  display: 'inline-block',
                  width: '2.25rem',
                  height: '2.25rem',
                  border: '3px solid #E8DFD1',
                  borderTopColor: '#073327',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }}
              />
              <p style={{ marginTop: '0.85rem', fontSize: '0.875rem', fontWeight: 500, color: '#073327' }}>Loading platform invoices...</p>
            </div>
          ) : invoices.length === 0 ? (
            <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#667085' }}>
              <div style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>🧾</div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#073327', margin: 0, fontFamily: "'Playfair Display', Georgia, serif" }}>
                No invoices found
              </h3>
              <p style={{ fontSize: '0.875rem', marginTop: '0.35rem', color: '#667085' }}>
                {debouncedSearch || statusFilter
                  ? 'No invoices match the selected filter criteria.'
                  : 'No invoices have been issued yet.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table
                id="admin-invoices-table"
                style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1px solid #E8DFD1', color: '#073327' }}>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, letterSpacing: '0.02em' }}>Invoice #</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, letterSpacing: '0.02em' }}>Order #</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, letterSpacing: '0.02em' }}>Customer</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, letterSpacing: '0.02em' }}>Status</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, textAlign: 'right', letterSpacing: '0.02em' }}>Grand Total</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, letterSpacing: '0.02em' }}>Issue Date</th>
                    <th scope="col" style={{ padding: '0.875rem 1.25rem', fontWeight: 700, textAlign: 'right', letterSpacing: '0.02em' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => {
                    const badgeStyle = getStatusBadgeStyle(inv.status);
                    return (
                      <tr
                        key={inv.id}
                        style={{ borderBottom: '1px solid #E8DFD1', transition: 'background-color 0.15s ease' }}
                      >
                        <td style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327', wordBreak: 'break-all' }}>
                          <Link
                            to={`/admin/invoices/${inv.id}`}
                            style={{ color: '#073327', textDecoration: 'none' }}
                          >
                            {inv.invoiceNumber}
                          </Link>
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#4B5563', wordBreak: 'break-all' }}>
                          {inv.orderId ? (
                            <Link
                              to={`/admin/orders/${inv.orderId}`}
                              style={{ color: '#C48B28', textDecoration: 'none', fontWeight: 600 }}
                            >
                              {inv.orderNumber || inv.orderId.slice(0, 8)}
                            </Link>
                          ) : (
                            inv.orderNumber || '—'
                          )}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#1F2937', fontWeight: 500 }}>
                          {inv.billingName || '—'}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '0.25rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: badgeStyle.bg,
                              color: badgeStyle.color,
                              border: `1px solid ${badgeStyle.border}`,
                            }}
                          >
                            {inv.status === InvoiceStatus.ISSUED ? '✓ ' : '✗ '}
                            {inv.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', textAlign: 'right', fontWeight: 700, color: '#073327' }}>
                          {formatCurrency(inv.grandTotal, inv.currency)}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#667085', whiteSpace: 'nowrap' }}>
                          {formatDate(inv.issuedAt)}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', textAlign: 'right' }}>
                          <Link
                            to={`/admin/invoices/${inv.id}`}
                            aria-label={`View details for invoice ${inv.invoiceNumber}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '0.4rem 0.95rem',
                              backgroundColor: '#FAF8F4',
                              color: '#073327',
                              borderRadius: '9999px',
                              textDecoration: 'none',
                              fontSize: '0.8125rem',
                              fontWeight: 600,
                              border: '1px solid #E8DFD1',
                              minHeight: '36px',
                              boxShadow: '0 1px 3px rgba(7, 51, 39, 0.04)',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination Bar */}
        {!loading && total > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1.5rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ color: '#667085', fontSize: '0.875rem' }}>
              Showing {Math.min(total, (page - 1) * limit + 1)} to{' '}
              {Math.min(total, page * limit)} of {total} invoices
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                id="pagination-prev"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  border: '1px solid #E8DFD1',
                  backgroundColor: page <= 1 ? '#FAF8F4' : '#FFFFFF',
                  color: page <= 1 ? '#A0AEC0' : '#073327',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  minHeight: '40px',
                }}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.875rem', color: '#073327', fontWeight: 600, padding: '0 0.5rem' }}>
                Page {page} of {totalPages}
              </span>
              <button
                id="pagination-next"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  border: '1px solid #E8DFD1',
                  backgroundColor: page >= totalPages ? '#FAF8F4' : '#FFFFFF',
                  color: page >= totalPages ? '#A0AEC0' : '#073327',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  minHeight: '40px',
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
