import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { invoiceApi } from '../../api/invoices.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import {
  Permissions,
  FeatureKey,
  InvoiceStatus,
  type InvoiceDto,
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

export default function AdminInvoiceDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { can, isFeatureEnabled } = usePermissions();

  const hasViewPermission = can(Permissions.INVOICES_VIEW);
  const canManage = can(Permissions.INVOICES_MANAGE);
  const isInvoiceFeatureActive = isFeatureEnabled(FeatureKey.INVOICES);

  const [invoice, setInvoice] = useState<InvoiceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cancellation modal state
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccessMessage, setCancelSuccessMessage] = useState<string | null>(null);

  // PDF download state
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    setDownloadingPdf(true);
    setDownloadError(null);
    try {
      await invoiceApi.adminDownloadInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to download invoice PDF';
      setDownloadError(msg);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const loadInvoice = useCallback(async () => {
    if (!id || !hasViewPermission || !isInvoiceFeatureActive) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await invoiceApi.adminGetInvoiceById(id);
      setInvoice(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load invoice details';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id, hasViewPermission, isInvoiceFeatureActive]);

  useEffect(() => {
    void loadInvoice();
  }, [loadInvoice]);

  const handleOpenCancelDialog = () => {
    setCancelReason('');
    setCancelError(null);
    setShowCancelDialog(true);
  };

  const handleCloseCancelDialog = () => {
    if (!cancelSubmitting) {
      setShowCancelDialog(false);
      setCancelReason('');
      setCancelError(null);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || !id) return;

    const trimmed = cancelReason.trim();
    if (!trimmed || trimmed.length < 3) {
      setCancelError('Please provide a valid cancellation reason (minimum 3 characters).');
      return;
    }

    setCancelSubmitting(true);
    setCancelError(null);

    try {
      const updated = await invoiceApi.adminCancelInvoice(id, trimmed);
      setInvoice(updated);
      setShowCancelDialog(false);
      setCancelSuccessMessage(`Invoice ${updated.invoiceNumber} has been successfully cancelled.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel invoice';
      setCancelError(msg);
    } finally {
      setCancelSubmitting(false);
    }
  };

  // Feature Disabled Notice
  if (!isInvoiceFeatureActive) {
    return (
      <div
        id="admin-invoice-detail-feature-disabled"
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
        id="admin-invoice-detail-access-denied"
        style={{ padding: '3rem', textAlign: 'center', color: '#dc2626', fontFamily: 'system-ui, sans-serif' }}
      >
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>Access Denied</h2>
        <p style={{ color: '#4b5563', marginBottom: '1.5rem' }}>
          You do not have the required <code>INVOICES.VIEW</code> permission to view invoice details.
        </p>
        <Link to="/admin/invoices" style={{ color: '#059669', textDecoration: 'none', fontWeight: 600 }}>
          ← Back to Invoices
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        id="admin-invoice-loading"
        style={{ padding: '4rem 1.5rem', textAlign: 'center', color: '#6b7280', fontFamily: 'system-ui, sans-serif' }}
      >
        <div
          aria-label="Loading invoice details..."
          style={{
            display: 'inline-block',
            width: '2.5rem',
            height: '2.5rem',
            border: '3px solid #e5e7eb',
            borderTopColor: '#059669',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>Loading administrative invoice...</p>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div
        id="admin-invoice-error"
        style={{
          maxWidth: '800px',
          margin: '2rem auto',
          padding: '2rem',
          backgroundColor: '#ffffff',
          borderRadius: '0.75rem',
          border: '1px solid #fee2e2',
          textAlign: 'center',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚠️</div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#991b1b', margin: '0 0 0.5rem 0' }}>
          Invoice Unavailable
        </h2>
        <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
          {error || 'The requested invoice could not be located.'}
        </p>
        <Link
          to="/admin/invoices"
          style={{
            padding: '0.5rem 1.25rem',
            backgroundColor: '#059669',
            color: '#ffffff',
            borderRadius: '0.375rem',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
          }}
        >
          ← Back to Invoice List
        </Link>
      </div>
    );
  }

  const badgeStyle = getStatusBadgeStyle(invoice.status);
  const isIssued = invoice.status === InvoiceStatus.ISSUED;
  const isCancelled = invoice.status === InvoiceStatus.CANCELLED;

  return (
    <div
      id="admin-invoice-detail-page"
      style={{
        padding: '2.5rem 1.5rem',
        backgroundColor: '#FAF8F4',
        minHeight: '85vh',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print,
          nav,
          header,
          aside,
          footer {
            display: none !important;
          }
          #admin-invoice-detail-page {
            padding: 0 !important;
            background: #ffffff !important;
            min-height: auto !important;
          }
          #admin-invoice-detail-page > div {
            max-width: 100% !important;
            margin: 0 !important;
          }
          @page {
            size: A4;
            margin: 12mm;
          }
        }
      `}</style>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {/* Navigation Breadcrumb & Back Link */}
        <div className="no-print" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link
            to="/admin/invoices"
            id="invoice-detail-back-to-invoices"
            aria-label="Return to Invoices list"
            style={{
              color: '#073327',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 1rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8DFD1',
              borderRadius: '9999px',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
            }}
          >
            ← Back to Invoice List
          </Link>
          <span style={{ color: '#E8DFD1' }}>|</span>
          <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.875rem', color: '#667085', alignItems: 'center' }}>
            <Link to="/admin" style={{ color: '#073327', textDecoration: 'none', fontWeight: 500 }}>
              Admin Dashboard
            </Link>
            <span style={{ color: '#A0AEC0' }}>/</span>
            <Link to="/admin/invoices" style={{ color: '#073327', textDecoration: 'none', fontWeight: 500 }}>
              Invoices
            </Link>
            <span style={{ color: '#A0AEC0' }}>/</span>
            <span style={{ color: '#C48B28', fontWeight: 700 }}>{invoice.invoiceNumber}</span>
          </div>
        </div>

        {/* Cancellation Success Feedback */}
        {cancelSuccessMessage && (
          <div
            role="status"
            className="no-print"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#F4F8F5',
              border: '1px solid #A7F3D0',
              borderRadius: '16px',
              color: '#073327',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 600 }}>✓ {cancelSuccessMessage}</span>
            <button
              onClick={() => setCancelSuccessMessage(null)}
              aria-label="Dismiss message"
              style={{
                background: 'none',
                border: 'none',
                color: '#073327',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 'bold',
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Download Error Feedback */}
        {downloadError && (
          <div
            role="alert"
            className="no-print"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '16px',
              color: '#991B1B',
              marginBottom: '1.5rem',
            }}
          >
            <strong>Download Error:</strong> {downloadError}
          </div>
        )}

        {/* Cancelled Banner */}
        {isCancelled && (
          <div
            id="cancelled-invoice-banner"
            role="alert"
            style={{
              padding: '1.25rem',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '16px',
              color: '#9F1239',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem' }}>
              <span>⚠️ CANCELLED INVOICE</span>
            </div>
            <p style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.875rem' }}>
              <strong>Cancellation Date:</strong> {formatDate(invoice.cancelledAt)}
            </p>
            {invoice.cancelReason && (
              <p style={{ margin: 0, fontSize: '0.875rem' }}>
                <strong>Reason:</strong> {invoice.cancelReason}
              </p>
            )}
          </div>
        )}

        {/* Invoice Container */}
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
          <ArtisanalFoliageCorner size={36} opacity={0.35} />

          {/* Header Bar */}
          <div
            style={{
              padding: '1.75rem 2rem',
              borderBottom: '1px solid #E8DFD1',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <h1
                  style={{
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    color: '#073327',
                    margin: 0,
                    fontFamily: "'Playfair Display', Georgia, serif",
                    letterSpacing: '-0.02em',
                  }}
                >
                  {invoice.invoiceNumber}
                </h1>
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
                  {isIssued ? '✓ ' : '✗ '}
                  {invoice.status}
                </span>
              </div>
              <p style={{ color: '#667085', fontSize: '0.875rem', marginTop: '0.35rem' }}>
                Issued on {formatDate(invoice.issuedAt)} • {invoice.invoiceType || 'TAX INVOICE'}
              </p>
            </div>

            {/* Actions: Print, Download, Cancel */}
            <div className="no-print" style={{ display: 'flex', gap: '0.625rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                id="admin-invoice-print-btn"
                onClick={() => window.print()}
                type="button"
                style={{
                  padding: '0.55rem 1.15rem',
                  backgroundColor: '#FFFFFF',
                  color: '#073327',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  minHeight: '40px',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                }}
              >
                🖨️ Print
              </button>
              <button
                id="admin-invoice-download-btn"
                onClick={() => {
                  void handleDownloadPdf();
                }}
                disabled={downloadingPdf}
                type="button"
                style={{
                  padding: '0.55rem 1.25rem',
                  backgroundColor: '#073327',
                  color: '#FFFFFF',
                  border: '1px solid #073327',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: downloadingPdf ? 'not-allowed' : 'pointer',
                  opacity: downloadingPdf ? 0.7 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  minHeight: '40px',
                  boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                }}
              >
                {downloadingPdf ? 'Downloading…' : '⬇️ Download PDF'}
              </button>
              {isIssued && canManage && (
                <button
                  id="cancel-invoice-btn"
                  onClick={handleOpenCancelDialog}
                  style={{
                    padding: '0.55rem 1.15rem',
                    backgroundColor: '#FEF2F2',
                    color: '#991B1B',
                    border: '1px solid #FECACA',
                    borderRadius: '9999px',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    minHeight: '40px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Cancel Invoice
                </button>
              )}
            </div>
          </div>

          {/* Snapshots Grid */}
          <div
            style={{
              padding: '1.75rem 2rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.75rem',
              borderBottom: '1px solid #E8DFD1',
              backgroundColor: '#FAF8F4',
            }}
          >
            {/* Seller Snapshot */}
            <div style={{ fontSize: '0.875rem' }}>
              <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.5rem 0' }}>
                Sold By (Seller Snapshot)
              </h2>
              <p style={{ fontWeight: 700, color: '#073327', margin: '0 0 0.25rem 0' }}>
                {invoice.sellerName}
              </p>
              {invoice.sellerAddressLine1 && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>
                  {invoice.sellerAddressLine1}
                  {invoice.sellerAddressLine2 ? `, ${invoice.sellerAddressLine2}` : ''}
                </p>
              )}
              {(invoice.sellerCity || invoice.sellerState || invoice.sellerPostalCode) && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>
                  {[invoice.sellerCity, invoice.sellerState, invoice.sellerPostalCode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
              {invoice.sellerCountry && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>{invoice.sellerCountry}</p>
              )}
              {invoice.sellerGstin && (
                <p style={{ color: '#4B5563', margin: '0.35rem 0 0 0' }}>
                  <strong>GSTIN:</strong> {invoice.sellerGstin}
                </p>
              )}
              {invoice.sellerEmail && (
                <p style={{ color: '#4B5563', margin: '0.15rem 0 0 0' }}>
                  <strong>Email:</strong> {invoice.sellerEmail}
                </p>
              )}
            </div>

            {/* Customer Billing Snapshot */}
            <div style={{ fontSize: '0.875rem' }}>
              <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.5rem 0' }}>
                Billed To (Customer Snapshot)
              </h2>
              <p style={{ fontWeight: 700, color: '#073327', margin: '0 0 0.25rem 0' }}>
                {invoice.billingName || '—'}
              </p>
              {invoice.billingPhone && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>
                  <strong>Phone:</strong> {invoice.billingPhone}
                </p>
              )}
              {invoice.billingLine1 && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>
                  {invoice.billingLine1}
                  {invoice.billingLine2 ? `, ${invoice.billingLine2}` : ''}
                </p>
              )}
              {(invoice.billingCity || invoice.billingState || invoice.billingPostalCode) && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>
                  {[invoice.billingCity, invoice.billingState, invoice.billingPostalCode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
              {invoice.billingCountry && (
                <p style={{ color: '#4B5563', margin: '0 0 0.15rem 0' }}>{invoice.billingCountry}</p>
              )}
              {invoice.customerGstin && (
                <p style={{ color: '#4B5563', margin: '0.35rem 0 0 0' }}>
                  <strong>Customer GSTIN:</strong> {invoice.customerGstin}
                </p>
              )}
            </div>

            {/* Order Reference */}
            <div style={{ fontSize: '0.875rem' }}>
              <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.5rem 0' }}>
                Order Reference
              </h2>
              <p style={{ margin: '0 0 0.35rem 0' }}>
                <strong>Order #:</strong>{' '}
                {invoice.orderId ? (
                  <Link
                    to={`/admin/orders/${invoice.orderId}`}
                    style={{ color: '#C48B28', textDecoration: 'none', fontWeight: 700 }}
                  >
                    {invoice.orderNumber || invoice.orderId}
                  </Link>
                ) : (
                  invoice.orderNumber || '—'
                )}
              </p>
              <p style={{ color: '#667085', margin: '0 0 0.25rem 0', wordBreak: 'break-all', fontSize: '0.8125rem' }}>
                <strong>Invoice UUID:</strong> {invoice.id}
              </p>
              <p style={{ color: '#667085', margin: '0 0 0.25rem 0', wordBreak: 'break-all', fontSize: '0.8125rem' }}>
                <strong>Order UUID:</strong> {invoice.orderId}
              </p>
              <p style={{ color: '#667085', margin: '0', fontSize: '0.8125rem' }}>
                <strong>Currency:</strong> {invoice.currency}
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div style={{ padding: '1.75rem 2rem' }}>
            <h2
              style={{
                fontSize: '1.125rem',
                fontWeight: 700,
                color: '#073327',
                margin: '0 0 1.25rem 0',
                fontFamily: "'Playfair Display', Georgia, serif",
              }}
            >
              Invoice Line Items
            </h2>
            <div style={{ overflowX: 'auto', border: '1px solid #E8DFD1', borderRadius: '16px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1px solid #E8DFD1', color: '#073327' }}>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700 }}>Item & Description</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700 }}>SKU</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'center' }}>Qty</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'right' }}>Unit Price</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'right' }}>Discount</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'right' }}>Taxable Amt</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'right' }}>Tax</th>
                    <th scope="col" style={{ padding: '0.875rem 1rem', fontWeight: 700, textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {!invoice.items || invoice.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: '#667085' }}>
                        No items recorded in this invoice.
                      </td>
                    </tr>
                  ) : (
                    invoice.items.map((item) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #E8DFD1' }}>
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <div style={{ fontWeight: 700, color: '#073327' }}>{item.productName}</div>
                          {item.variantName && (
                            <div style={{ fontSize: '0.75rem', color: '#667085', marginTop: '0.15rem' }}>
                              Variant: {item.variantName}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', color: '#667085', fontSize: '0.8125rem' }}>
                          {item.productSku || '—'}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: 600, color: '#073327' }}>
                          {item.quantity}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right', color: '#1F2937' }}>
                          {formatCurrency(item.unitPrice, item.currency || invoice.currency)}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right', color: '#073327', fontWeight: 600 }}>
                          {item.discountAmount > 0
                            ? `-${formatCurrency(item.discountAmount, item.currency || invoice.currency)}`
                            : '—'}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right', color: '#1F2937' }}>
                          {formatCurrency(item.taxableAmount, item.currency || invoice.currency)}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right', color: '#1F2937' }}>
                          {formatCurrency(item.taxAmount, item.currency || invoice.currency)}
                        </td>
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right', fontWeight: 700, color: '#073327' }}>
                          {formatCurrency(item.lineTotal, item.currency || invoice.currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Financial Totals Breakdown */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '1.75rem',
              }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: '360px',
                  fontSize: '0.875rem',
                  backgroundColor: '#FAF8F4',
                  border: '1px solid #E8DFD1',
                  borderRadius: '16px',
                  padding: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', color: '#4B5563' }}>
                  <span>Subtotal:</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(invoice.subtotal, invoice.currency)}</span>
                </div>
                {invoice.discountTotal > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', color: '#073327', fontWeight: 600 }}>
                    <span>Discount:</span>
                    <span>-{formatCurrency(invoice.discountTotal, invoice.currency)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', color: '#4B5563' }}>
                  <span>Shipping:</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(invoice.shippingTotal, invoice.currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', color: '#4B5563' }}>
                  <span>Tax:</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(invoice.taxTotal, invoice.currency)}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.85rem 0 0 0',
                    marginTop: '0.5rem',
                    borderTop: '2px solid #E8DFD1',
                    fontSize: '1.125rem',
                    fontWeight: 800,
                    color: '#073327',
                  }}
                >
                  <span>Grand Total:</span>
                  <span>{formatCurrency(invoice.grandTotal, invoice.currency)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cancellation Confirmation Dialog */}
      {showCancelDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '24px',
              border: '1px solid #E8DFD1',
              maxWidth: '480px',
              width: '100%',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.35} />

            <h3
              id="cancel-dialog-title"
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#991B1B',
                margin: '0 0 0.5rem 0',
                fontFamily: "'Playfair Display', Georgia, serif",
              }}
            >
              Cancel Invoice Confirmation
            </h3>
            <p style={{ color: '#4B5563', fontSize: '0.875rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
              Cancelling invoice <strong>{invoice.invoiceNumber}</strong> is an immutable accounting action.
              The financial totals and line items will be preserved for historical audit, but the status will permanently become <strong>CANCELLED</strong>.
            </p>

            <form
              onSubmit={(e) => {
                void handleConfirmCancel(e);
              }}
            >
              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  htmlFor="cancellation-reason-input"
                  style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#073327', marginBottom: '0.35rem' }}
                >
                  Reason for Cancellation *
                </label>
                <textarea
                  id="cancellation-reason-input"
                  rows={3}
                  required
                  placeholder="e.g. Order cancelled prior to dispatch, billing adjustment..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  disabled={cancelSubmitting}
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.85rem',
                    borderRadius: '12px',
                    border: '1px solid #E8DFD1',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                    backgroundColor: '#FFFFFF',
                    color: '#1F2937',
                  }}
                />
              </div>

              {cancelError && (
                <div
                  role="alert"
                  style={{
                    padding: '0.75rem 1rem',
                    backgroundColor: '#FEF2F2',
                    color: '#991B1B',
                    borderRadius: '12px',
                    fontSize: '0.8125rem',
                    marginBottom: '1.25rem',
                    border: '1px solid #FECACA',
                  }}
                >
                  {cancelError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={handleCloseCancelDialog}
                  disabled={cancelSubmitting}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    color: '#073327',
                    fontSize: '0.875rem',
                    cursor: cancelSubmitting ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    minHeight: '40px',
                  }}
                >
                  Keep Invoice
                </button>
                <button
                  type="submit"
                  id="confirm-cancel-submit-btn"
                  disabled={cancelSubmitting}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#991B1B',
                    border: 'none',
                    borderRadius: '9999px',
                    color: '#FFFFFF',
                    fontSize: '0.875rem',
                    cursor: cancelSubmitting ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    minHeight: '40px',
                    boxShadow: '0 2px 8px rgba(153, 27, 27, 0.25)',
                  }}
                >
                  {cancelSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
