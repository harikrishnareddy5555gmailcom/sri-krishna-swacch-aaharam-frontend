import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { invoiceApi } from '../api/invoices.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import { InvoiceStatus, type InvoiceDto } from '@vishkaraa/types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(paise / 100);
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

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryRow({
  label,
  value,
  valueStyle,
  separator = false,
}: {
  label: string;
  value: string;
  valueStyle?: React.CSSProperties;
  separator?: boolean;
}): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        paddingTop: separator ? '0.75rem' : undefined,
        marginTop: separator ? '0.25rem' : undefined,
        borderTop: separator ? '1px solid #e5e7eb' : undefined,
        fontSize: separator ? '1.05rem' : '0.875rem',
        fontWeight: separator ? 700 : 400,
        color: separator ? '#111827' : '#4b5563',
      }}
    >
      <span>{label}</span>
      <span style={valueStyle}>{value}</span>
    </div>
  );
}

function AddressBlock({
  name,
  phone,
  line1,
  line2,
  city,
  state,
  postalCode,
  country,
}: {
  name?: string | null | undefined;
  phone?: string | null | undefined;
  line1?: string | null | undefined;
  line2?: string | null | undefined;
  city?: string | null | undefined;
  state?: string | null | undefined;
  postalCode?: string | null | undefined;
  country?: string | null | undefined;
}): React.ReactElement {
  return (
    <div style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.6 }}>
      {name && (
        <p style={{ fontWeight: 600, margin: '0 0 0.2rem 0', color: '#111827' }}>{name}</p>
      )}
      {phone && (
        <p style={{ margin: '0 0 0.4rem 0', color: '#6b7280' }}>📞 {phone}</p>
      )}
      {line1 && <p style={{ margin: 0 }}>{line1}</p>}
      {line2 && <p style={{ margin: 0 }}>{line2}</p>}
      {(city || state || postalCode) && (
        <p style={{ margin: 0 }}>
          {[city, state, postalCode].filter(Boolean).join(', ')}
        </p>
      )}
      {country && <p style={{ margin: 0 }}>{country}</p>}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

/**
 * InvoiceDetailPage — Phase 12D
 *
 * Customer-facing invoice view. Routed at /account/invoices/:invoiceId
 *
 * Security: The backend (InvoicesController + InvoiceService) enforces
 * ownership; the UI relies on the backend to reject cross-user access.
 *
 * Totals are displayed from backend snapshots — never recalculated client-side.
 */
export default function InvoiceDetailPage(): React.ReactElement {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const [invoice, setInvoice] = useState<InvoiceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    setDownloadingPdf(true);
    setDownloadError(null);
    try {
      await invoiceApi.downloadInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to download invoice PDF';
      setDownloadError(msg);
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    if (!invoiceId) return;

    let mounted = true;
    setLoading(true);
    setError(null);

    invoiceApi
      .getInvoiceById(invoiceId)
      .then((res) => {
        if (mounted) setInvoice(res);
      })
      .catch((err: unknown) => {
        if (mounted) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Failed to retrieve invoice. Please try again or contact support.';
          setError(msg);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [invoiceId]);

  const isCancelled = invoice?.status === InvoiceStatus.CANCELLED;

  return (
    <div
      id="invoice-detail-page"
      style={{
        minHeight: '80vh',
        backgroundColor: '#FAF8F4',
        padding: '2.5rem 1rem 4rem',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @media (max-width: 640px) {
          #invoice-detail-page {
            padding: 1.25rem 0.75rem 2.5rem !important;
          }
        }
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          #invoice-back-to-orders,
          .no-print,
          nav,
          header,
          footer {
            display: none !important;
          }
          #invoice-detail-page {
            padding: 0 !important;
            background: #ffffff !important;
            min-height: auto !important;
          }
          #invoice-detail-page > div {
            max-width: 100% !important;
            margin: 0 !important;
          }
          @page {
            size: A4;
            margin: 12mm;
          }
        }
      `}</style>
      <div style={{ maxWidth: '900px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Breadcrumb nav */}
        <nav style={{ marginBottom: '1.5rem' }}>
          <Link
            to={invoice?.orderNumber ? `/orders/${encodeURIComponent(invoice.orderNumber)}` : '/orders'}
            id="invoice-back-to-orders"
            style={{
              color: '#073327',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E8DFD1',
              borderRadius: '9999px',
              padding: '0.45rem 1.15rem',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            ← Back to Order Details
          </Link>
        </nav>

        {/* Loading skeleton */}
        {loading && (
          <div
            id="invoice-loading"
            role="status"
            aria-label="Loading invoice…"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '20px',
              padding: '3rem',
              textAlign: 'center',
              color: '#6A665E',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
            }}
          >
            Loading invoice…
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div
            id="invoice-error"
            role="alert"
            style={{
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              padding: '1.5rem',
              borderRadius: '16px',
              border: '1px solid #fca5a5',
            }}
          >
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>
              Invoice Unavailable
            </h2>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>{error}</p>
          </div>
        )}

        {/* Invoice content */}
        {!loading && !error && invoice && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* ── Header card ── */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '20px',
                padding: '1.75rem',
                border: '1.5px solid #E8DFD1',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={32} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: '#FAF7F0',
                      color: '#073327',
                      padding: '0.3rem 0.85rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      marginBottom: '0.75rem',
                      border: '1px solid #C48B28',
                    }}
                  >
                    🧾 TAX INVOICE
                  </div>
                  <h1
                    id="invoice-number-heading"
                    style={{
                      fontSize: 'clamp(1.2rem, 4vw, 1.6rem)',
                      fontWeight: 800,
                      color: '#073327',
                      margin: '0 0 0.25rem 0',
                      fontFamily: 'monospace',
                      wordBreak: 'break-all',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {invoice.invoiceNumber}
                  </h1>
                  <p style={{ color: '#6A665E', fontSize: '0.875rem', margin: 0 }}>
                    Issued on {formatDate(invoice.issuedAt)}
                  </p>
                  {invoice.orderNumber && (
                    <p style={{ color: '#6A665E', fontSize: '0.825rem', margin: '0.25rem 0 0 0', wordBreak: 'break-all' }}>
                      For Order:{' '}
                      <Link
                        to={`/orders/${encodeURIComponent(invoice.orderNumber)}`}
                        id="invoice-order-link"
                        style={{ color: '#073327', fontWeight: 700, textDecoration: 'underline', wordBreak: 'break-all' }}
                      >
                        {invoice.orderNumber}
                      </Link>
                    </p>
                  )}
                </div>

                <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.75rem' }}>
                  {/* Status badge */}
                  <span
                    id="invoice-status-badge"
                    style={{
                      display: 'inline-block',
                      padding: '0.35rem 1rem',
                      borderRadius: '9999px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      backgroundColor: isCancelled ? '#fee2e2' : '#f0fdf4',
                      color: isCancelled ? '#b91c1c' : '#073327',
                      border: isCancelled ? '1px solid #fecaca' : '1px solid #C48B28',
                    }}
                  >
                    {isCancelled ? '✗ CANCELLED' : '✓ ISSUED'}
                  </span>

                  {/* Actions: Print & Download */}
                  <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      id="invoice-print-btn"
                      onClick={() => window.print()}
                      type="button"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.45rem 1rem',
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #E8DFD1',
                        borderRadius: '9999px',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                        color: '#073327',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      🖨️ Print Invoice
                    </button>
                    <button
                      id="invoice-download-btn"
                      onClick={() => {
                        void handleDownloadPdf();
                      }}
                      disabled={downloadingPdf}
                      type="button"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.45rem 1.15rem',
                        background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                        border: '1.5px solid rgba(196, 139, 40, 0.4)',
                        borderRadius: '9999px',
                        fontSize: '0.825rem',
                        fontWeight: 700,
                        color: '#FFFDF9',
                        boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                        cursor: downloadingPdf ? 'not-allowed' : 'pointer',
                        opacity: downloadingPdf ? 0.7 : 1,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {downloadingPdf ? 'Downloading…' : '⬇️ Download PDF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* PDF Download Error banner */}
              {downloadError && (
                <div
                  role="alert"
                  className="no-print"
                  style={{
                    marginTop: '1rem',
                    padding: '0.75rem 1rem',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    color: '#991b1b',
                  }}
                >
                  <strong>Download Failed:</strong> {downloadError}
                </div>
              )}

              {/* Cancellation notice */}
              {isCancelled && (
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '0.75rem 1rem',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    color: '#991b1b',
                  }}
                >
                  <strong>Invoice Cancelled:</strong> {formatDate(invoice.cancelledAt)}
                  {invoice.cancelReason && (
                    <span> — {invoice.cancelReason}</span>
                  )}
                </div>
              )}
            </div>

            {/* ── Two-column: Seller / Buyer ── */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
                gap: '1.5rem',
              }}
            >
              {/* Seller */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '18px',
                  padding: '1.5rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.75rem 0' }}>
                  Sold By
                </h2>
                <p style={{ fontWeight: 800, fontSize: '1.05rem', color: '#073327', margin: '0 0 0.25rem 0' }}>
                  {invoice.sellerName}
                </p>
                <AddressBlock
                  line1={invoice.sellerAddressLine1}
                  line2={invoice.sellerAddressLine2}
                  city={invoice.sellerCity}
                  state={invoice.sellerState}
                  postalCode={invoice.sellerPostalCode}
                  country={invoice.sellerCountry}
                />
                {invoice.sellerEmail && (
                  <p style={{ fontSize: '0.8rem', color: '#6A665E', margin: '0.4rem 0 0 0' }}>
                    ✉ {invoice.sellerEmail}
                  </p>
                )}
                {invoice.sellerPhone && (
                  <p style={{ fontSize: '0.8rem', color: '#6A665E', margin: '0.25rem 0 0 0' }}>
                    📞 {invoice.sellerPhone}
                  </p>
                )}
                {invoice.sellerGstin && (
                  <p style={{ fontSize: '0.8rem', color: '#073327', margin: '0.5rem 0 0 0', fontFamily: 'monospace', fontWeight: 600 }}>
                    GSTIN: {invoice.sellerGstin}
                  </p>
                )}
              </div>

              {/* Buyer / Billing */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '18px',
                  padding: '1.5rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.75rem 0' }}>
                  Billed To
                </h2>
                {(invoice.billingName ||
                  invoice.billingLine1 ||
                  invoice.billingCity) ? (
                  <AddressBlock
                    name={invoice.billingName}
                    phone={invoice.billingPhone}
                    line1={invoice.billingLine1}
                    line2={invoice.billingLine2}
                    city={invoice.billingCity}
                    state={invoice.billingState}
                    postalCode={invoice.billingPostalCode}
                    country={invoice.billingCountry}
                  />
                ) : (
                  <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
                    Billing details not available.
                  </p>
                )}
                {invoice.customerGstin && (
                  <p style={{ fontSize: '0.8rem', color: '#073327', margin: '0.5rem 0 0 0', fontFamily: 'monospace', fontWeight: 600 }}>
                    GSTIN: {invoice.customerGstin}
                  </p>
                )}
                {invoice.placeOfSupply && (
                  <p style={{ fontSize: '0.8rem', color: '#6A665E', margin: '0.25rem 0 0 0' }}>
                    Place of Supply: {invoice.placeOfSupply}
                  </p>
                )}
              </div>
            </div>

            {/* ── Line Items table ── */}
            {invoice.items && invoice.items.length > 0 && (
              <div
                id="invoice-items-section"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '20px',
                  padding: '1.75rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                  overflowX: 'auto',
                }}
              >
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', marginBottom: '1.25rem', fontFamily: 'var(--font-family-display)' }}>
                  Items
                </h2>

                <table
                  id="invoice-line-items-table"
                  style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#FAF7F0',
                        borderBottom: '1.5px solid #E8DFD1',
                      }}
                    >
                      <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                        Product
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                        SKU
                      </th>
                      <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                        Qty
                      </th>
                      <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                        Unit Price
                      </th>
                      {invoice.items.some((i) => i.discountAmount > 0) && (
                        <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                          Discount
                        </th>
                      )}
                      {invoice.items.some((i) => i.taxAmount > 0) && (
                        <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                          Tax
                        </th>
                      )}
                      <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                        Line Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: '1px solid #EFE9DE',
                          backgroundColor: idx % 2 === 0 ? 'transparent' : '#FAF7F0',
                        }}
                      >
                        <td style={{ padding: '0.75rem', color: '#073327' }}>
                          <div style={{ fontWeight: 600 }}>{item.productName}</div>
                          {item.variantName && (
                            <div style={{ fontSize: '0.8rem', color: '#6A665E' }}>
                              {item.variantName}
                            </div>
                          )}
                          {item.hsnSac && (
                            <div style={{ fontSize: '0.75rem', color: '#8C857B', fontFamily: 'monospace' }}>
                              HSN/SAC: {item.hsnSac}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem', color: '#6A665E', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                          {item.productSku || '—'}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'right', color: '#073327', fontWeight: 600 }}>
                          {item.quantity}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'right', color: '#3B3835' }}>
                          {formatCurrency(item.unitPrice, item.currency)}
                        </td>
                        {invoice.items!.some((i) => i.discountAmount > 0) && (
                          <td style={{ padding: '0.75rem', textAlign: 'right', color: '#073327', fontWeight: 600 }}>
                            {item.discountAmount > 0
                              ? `-${formatCurrency(item.discountAmount, item.currency)}`
                              : '—'}
                          </td>
                        )}
                        {invoice.items!.some((i) => i.taxAmount > 0) && (
                          <td style={{ padding: '0.75rem', textAlign: 'right', color: '#4A453E' }}>
                            {item.taxAmount > 0
                              ? formatCurrency(item.taxAmount, item.currency)
                              : '—'}
                          </td>
                        )}
                        <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 700, color: '#073327' }}>
                          {formatCurrency(item.lineTotal, item.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Financial summary + Invoice metadata ── */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1.5rem',
              }}
            >
              {/* Invoice metadata */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '18px',
                  padding: '1.5rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.75rem 0' }}>
                  Invoice Details
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6A665E' }}>Invoice Type:</span>
                    <span style={{ color: '#073327', fontWeight: 600 }}>{invoice.invoiceType}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6A665E' }}>Currency:</span>
                    <span style={{ color: '#073327', fontWeight: 600 }}>{invoice.currency}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6A665E' }}>Reverse Charge:</span>
                    <span style={{ color: '#073327', fontWeight: 600 }}>{invoice.isReverseCharge ? 'Yes' : 'No'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6A665E' }}>Issue Date:</span>
                    <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(invoice.issuedAt)}</span>
                  </div>
                  {invoice.cancelledAt && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6A665E' }}>Cancelled:</span>
                      <span style={{ color: '#b91c1c', fontWeight: 600 }}>{formatDate(invoice.cancelledAt)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Financial totals */}
              <div
                id="invoice-totals-section"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '18px',
                  padding: '1.5rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#073327', fontWeight: 700, margin: '0 0 0.75rem 0' }}>
                  Summary
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <SummaryRow label="Subtotal:" value={formatCurrency(invoice.subtotal, invoice.currency)} />
                  {invoice.discountTotal > 0 && (
                    <SummaryRow
                      label="Discount:"
                      value={`-${formatCurrency(invoice.discountTotal, invoice.currency)}`}
                      valueStyle={{ color: '#073327', fontWeight: 700 }}
                    />
                  )}
                  {invoice.shippingTotal > 0 ? (
                    <SummaryRow
                      label="Shipping:"
                      value={formatCurrency(invoice.shippingTotal, invoice.currency)}
                    />
                  ) : (
                    <SummaryRow
                      label="Shipping:"
                      value="FREE"
                      valueStyle={{ color: '#073327', fontWeight: 700 }}
                    />
                  )}
                  {invoice.taxTotal > 0 && (
                    <SummaryRow label="Tax:" value={formatCurrency(invoice.taxTotal, invoice.currency)} />
                  )}
                  <SummaryRow
                    label="Grand Total:"
                    value={formatCurrency(invoice.grandTotal, invoice.currency)}
                    valueStyle={{ color: '#073327', fontWeight: 800, fontSize: '1.2rem' }}
                    separator
                  />
                </div>
              </div>
            </div>

            {/* ── Footer note ── */}
            <div
              style={{
                backgroundColor: '#FAF7F0',
                borderRadius: '16px',
                padding: '1.1rem 1.5rem',
                border: '1.5px solid #C48B28',
                fontSize: '0.85rem',
                color: '#073327',
                textAlign: 'center',
              }}
            >
              ✦ This is a computer-generated invoice from <strong>{invoice.sellerName}</strong>. 
              No signature is required. For billing queries, contact us at{' '}
              {invoice.sellerEmail ? (
                <a href={`mailto:${invoice.sellerEmail}`} style={{ color: '#073327', fontWeight: 700, textDecoration: 'underline' }}>
                  {invoice.sellerEmail}
                </a>
              ) : (
                'our customer care team'
              )}
              .
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
