import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { orderApi } from '../api/orders.js';
import { invoiceApi } from '../api/invoices.js';
import { shippingApi, isSafeTrackingUrl } from '../api/shipping.js';
import { Header, Footer } from '../components/index.js';
import { VishkaraaBrandMark } from '../components/BotanicalIcons.js';
import {
  ArtisanalBottlesIcon,
  ArtisanalTruckIcon,
  ArtisanalScrollsIcon,
  ArtisanalFoliageCorner,
} from '../components/ArtisanalIcons.js';
import { OrderStatus, ShipmentStatus, type OrderDto, type CustomerShipmentDto } from '@vishkaraa/types';

function formatCurrency(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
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

const LIFECYCLE_STEPS = [
  { key: 'CONFIRMED', label: 'Order Confirmed', description: 'Payment captured & order received' },
  { key: 'PROCESSING', label: 'Processing', description: 'Preparing your natural items' },
  { key: 'SHIPPED', label: 'Shipped', description: 'Handed over for delivery' },
  { key: 'DELIVERED', label: 'Delivered', description: 'Package delivered to your address' },
];

function getStepIndex(status: string): number {
  switch (status) {
    case 'CONFIRMED':
      return 0;
    case 'PROCESSING':
      return 1;
    case 'SHIPPED':
      return 2;
    case 'DELIVERED':
      return 3;
    default:
      return -1;
  }
}

export function getShipmentStatusBadge(status: ShipmentStatus): { label: string; bg: string; color: string; border: string } {
  switch (status) {
    case ShipmentStatus.CREATED:
      return { label: 'Created', bg: '#f3f4f6', color: '#4b5563', border: '#e5e7eb' };
    case ShipmentStatus.PACKING:
      return { label: 'Packing', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
    case ShipmentStatus.PACKED:
      return { label: 'Packed', bg: '#e0e7ff', color: '#4338ca', border: '#c7d2fe' };
    case ShipmentStatus.READY_TO_SHIP:
      return { label: 'Ready to Ship', bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' };
    case ShipmentStatus.SHIPPED:
      return { label: 'Shipped', bg: '#ecfeff', color: '#0e7490', border: '#a5f3fc' };
    case ShipmentStatus.IN_TRANSIT:
      return { label: 'In Transit', bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
    case ShipmentStatus.OUT_FOR_DELIVERY:
      return { label: 'Out for Delivery', bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' };
    case ShipmentStatus.DELIVERED:
      return { label: 'Delivered', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
    case ShipmentStatus.DELIVERY_FAILED:
      return { label: 'Delivery Failed', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' };
    case ShipmentStatus.RTO_INITIATED:
      return { label: 'RTO Initiated', bg: '#fff1f2', color: '#be123c', border: '#fecdd3' };
    case ShipmentStatus.RTO_DELIVERED:
      return { label: 'RTO Delivered', bg: '#f8fafc', color: '#475569', border: '#cbd5e1' };
    case ShipmentStatus.CANCELLED:
      return { label: 'Cancelled', bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' };
    case ShipmentStatus.LOST:
      return { label: 'Lost', bg: '#450a0a', color: '#fee2e2', border: '#991b1b' };
    default:
      return { label: status, bg: '#f3f4f6', color: '#374151', border: '#d1d5db' };
  }
}

export default function OrderDetailPage(): React.ReactElement {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Shipments state
  const [shipments, setShipments] = useState<CustomerShipmentDto[]>([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [shipmentsError, setShipmentsError] = useState<string | null>(null);

  // Invoice-fetch state (lazy — only triggered when user clicks "View Invoice")
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceNotFound, setInvoiceNotFound] = useState(false);

  // Cancellation state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');
  const [cancelNotes, setCancelNotes] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  const handleCancelRequest = async () => {
    if (!order) return;
    setSubmittingCancel(true);
    setCancelError(null);
    try {
      const fullReason = cancelNotes.trim() ? `${cancelReason}: ${cancelNotes.trim()}` : cancelReason;
      await orderApi.requestCancellation(order.id, { reason: fullReason });
      setCancelSuccess('Cancellation request submitted successfully. Our team will review and approve it shortly.');
      setShowCancelModal(false);
      // reload order
      const refreshed = await orderApi.getOrderByNumber(order.orderNumber);
      setOrder(refreshed);
    } catch (err) {
      setCancelError((err as Error).message || 'Failed to submit cancellation request');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleViewInvoice = useCallback(async (orderId: string) => {
    setInvoiceLoading(true);
    setInvoiceNotFound(false);
    try {
      const inv = await invoiceApi.getInvoiceByOrderId(orderId);
      void navigate(`/account/invoices/${encodeURIComponent(inv.id)}`);
    } catch {
      setInvoiceNotFound(true);
    } finally {
      setInvoiceLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!orderNumber) return;

    let mounted = true;
    setLoading(true);
    setError(null);

    orderApi
      .getOrderByNumber(orderNumber)
      .then((res) => {
        if (mounted) setOrder(res);
      })
      .catch((err: unknown) => {
        if (mounted) {
          const msg = err instanceof Error ? err.message : 'Failed to retrieve order details. Please check the order reference.';
          setError(msg);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [orderNumber]);

  useEffect(() => {
    if (!order?.id) return;
    let mounted = true;
    setShipmentsLoading(true);
    setShipmentsError(null);

    shippingApi
      .getShipmentsForOrder(order.id)
      .then((data) => {
        if (mounted) setShipments(data);
      })
      .catch((err: unknown) => {
        if (mounted) {
          const msg = err instanceof Error ? err.message : 'Unable to load shipment information.';
          setShipmentsError(msg);
        }
      })
      .finally(() => {
        if (mounted) setShipmentsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [order?.id]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <div
        id="user-order-detail-page"
        style={{
          flex: 1,
          backgroundColor: '#FAF8F4',
          padding: '2.5rem 1rem 4rem',
          fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
          width: '100%',
          maxWidth: '100vw',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: '960px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        {/* Navigation back */}
        <div style={{ marginBottom: '1.5rem' }}>
          <Link
            to="/orders"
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
            ← Back to All Orders
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div
            id="order-detail-loading"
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
            Loading order details...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div
            id="order-detail-error"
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
              Order Not Found
            </h2>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>{error}</p>
          </div>
        )}

        {/* Order Content */}
        {!loading && !error && order && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Header Card */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '20px',
                padding: '1.75rem',
                border: '1.5px solid #E8DFD1',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={32} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#6A665E', letterSpacing: '0.05em', fontWeight: 600 }}>
                  Order Reference
                </span>
                <h1 style={{ fontSize: 'clamp(1.2rem, 4vw, 1.6rem)', fontWeight: 800, color: '#073327', margin: '0.25rem 0', fontFamily: 'monospace', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>
                  {order.orderNumber}
                </h1>
                <p style={{ color: '#6A665E', fontSize: '0.875rem', margin: 0 }}>
                  Placed on {formatDate(order.createdAt)}
                </p>
              </div>

              <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '0.35rem 1rem',
                    borderRadius: '9999px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    backgroundColor: order.status === OrderStatus.CANCELLED ? '#fee2e2' : '#f0fdf4',
                    color: order.status === OrderStatus.CANCELLED ? '#b91c1c' : '#073327',
                    border: order.status === OrderStatus.CANCELLED ? '1px solid #fecaca' : '1px solid #C48B28',
                  }}
                >
                  {order.status}
                </span>

                {/* View Invoice action (only for non-cancelled orders) */}
                {order.status !== OrderStatus.CANCELLED && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <button
                      id="order-detail-view-invoice-btn"
                      onClick={() => { void handleViewInvoice(order.id); }}
                      disabled={invoiceLoading}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        padding: '0.45rem 1rem',
                        fontSize: '0.825rem',
                        fontWeight: 700,
                        color: invoiceLoading ? '#9ca3af' : '#FFFDF9',
                        border: '1.5px solid rgba(196, 139, 40, 0.4)',
                        borderRadius: '9999px',
                        background: invoiceLoading ? '#E8DFD1' : 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                        boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                        cursor: invoiceLoading ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {invoiceLoading ? '⏳ Loading…' : '🧾 View Invoice'}
                    </button>

                    {/* Customer Cancellation Request Button */}
                    {!(order as any).cancellationRequestedAt &&
                      (order.status === OrderStatus.CONFIRMED || order.status === OrderStatus.PROCESSING) &&
                      shipments.length === 0 && (
                        <button
                          id="order-detail-cancel-btn"
                          type="button"
                          onClick={() => setShowCancelModal(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            padding: '0.45rem 1rem',
                            fontSize: '0.825rem',
                            fontWeight: 600,
                            color: '#dc2626',
                            border: '1.5px solid #fca5a5',
                            borderRadius: '9999px',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          ✕ Cancel Order
                        </button>
                      )}
                  </div>
                )}
                {invoiceNotFound && (
                  <p
                    role="alert"
                    id="invoice-not-found-notice"
                    style={{
                      fontSize: '0.75rem',
                      color: '#b45309',
                      margin: '0.375rem 0 0 0',
                    }}
                  >
                    Invoice not yet available.
                  </p>
                )}
              </div>
            </div>

            {/* Cancellation Success Feedback */}
            {cancelSuccess && (
              <div
                role="status"
                style={{
                  backgroundColor: '#edf7ed',
                  border: '1px solid #c8e6c9',
                  borderRadius: '0.75rem',
                  padding: '1rem 1.25rem',
                  color: '#1e4620',
                  fontSize: '0.9rem',
                }}
              >
                ✓ {cancelSuccess}
              </div>
            )}

            {/* Cancellation Status Banner */}
            {(order as any).cancellationRejectedAt && order.status !== OrderStatus.CANCELLED && (
              <div
                style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '0.75rem',
                  padding: '1.25rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.25rem' }}>❌</span>
                <div>
                  <strong style={{ color: '#991b1b', fontSize: '0.95rem' }}>
                    Cancellation Request Declined
                  </strong>
                  <p style={{ margin: '0.25rem 0 0', color: '#b91c1c', fontSize: '0.85rem', lineHeight: 1.5 }}>
                    Your cancellation request was reviewed and could not be approved because your order has already entered dispatch.
                    {(order as any).cancellationAdminNotes && (
                      <span style={{ display: 'block', marginTop: '0.25rem', fontWeight: 600 }}>
                        Admin note: "{(order as any).cancellationAdminNotes}"
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}

            {!(order as any).cancellationRejectedAt && (order as any).cancellationRequestedAt && order.status !== OrderStatus.CANCELLED && (
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '0.75rem',
                  padding: '1.25rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.25rem' }}>⏳</span>
                <div>
                  <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>
                    Cancellation Request Under Review
                  </strong>
                  <p style={{ margin: '0.25rem 0 0', color: '#b45309', fontSize: '0.85rem', lineHeight: 1.5 }}>
                    You requested order cancellation on {formatDate((order as any).cancellationRequestedAt)}.
                    {(order as any).cancellationReason && ` Reason: "${(order as any).cancellationReason}".`}
                    An administrator will verify that the order has not been dispatched and process your cancellation.
                  </p>
                </div>
              </div>
            )}

            {/* Status Progression Tracker / Cancellation Notice */}
            {order.status === OrderStatus.CANCELLED ? (
              <div
                style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '0.75rem',
                  padding: '1.25rem',
                  color: '#991b1b',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem' }}>
                  <span>⚠️</span> Order Cancelled
                </div>
                <p style={{ fontSize: '0.875rem', marginTop: '0.5rem', marginBottom: 0, color: '#7f1d1d' }}>
                  This order was cancelled on {formatDate(order.cancelledAt)}. Order fulfillment is terminated.
                  For any billing, questions, or assistance, please reach out to customer care.
                </p>
              </div>
            ) : (
              <div
                id="order-progress-stepper"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '20px',
                  padding: '1.75rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', marginBottom: '1.5rem', fontFamily: 'var(--font-family-display)' }}>
                  Order Status
                </h2>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
                    gap: '1rem',
                  }}
                >
                  {LIFECYCLE_STEPS.map((step, idx) => {
                    const currentIdx = getStepIndex(order.status);
                    const isCompleted = currentIdx >= idx;
                    const isCurrent = currentIdx === idx;

                    return (
                      <div
                        key={step.key}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          padding: '0.85rem',
                          borderRadius: '14px',
                          backgroundColor: isCurrent ? '#FAF7F0' : '#FFFFFF',
                          border: isCurrent ? '1.5px solid #C48B28' : '1px solid #E8DFD1',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '9999px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: isCompleted ? '#073327' : '#FAF7F0',
                              color: isCompleted ? '#FFFDF9' : '#6A665E',
                              border: isCompleted ? '1.5px solid #C48B28' : '1px solid #E8DFD1',
                            }}
                          >
                            {isCompleted ? '✓' : idx + 1}
                          </span>
                          <strong style={{ fontSize: '0.875rem', color: isCompleted || isCurrent ? '#073327' : '#9ca3af' }}>
                            {step.label}
                          </strong>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: '#6A665E', marginLeft: '2.1rem' }}>
                          {step.description}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shipments & Delivery Card */}
            <div
              id="order-shipments-section"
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'var(--font-family-display)' }}>
                  📦 Shipments &amp; Delivery {shipments.length > 0 && `(${shipments.length})`}
                </h2>
                {shipments.length > 1 && (
                  <span style={{ fontSize: '0.75rem', color: '#073327', fontWeight: 700, backgroundColor: '#FAF7F0', border: '1px solid #C48B28', padding: '0.25rem 0.65rem', borderRadius: '9999px' }}>
                    Split Delivery ({shipments.length} Packages)
                  </span>
                )}
              </div>

              {shipmentsLoading && (
                <div id="shipments-loading" style={{ padding: '1.5rem', textAlign: 'center', color: '#6A665E', fontSize: '0.875rem' }}>
                  Loading delivery and tracking details...
                </div>
              )}

              {!shipmentsLoading && shipmentsError && (
                <div id="shipments-error" role="alert" style={{ padding: '1rem', backgroundColor: '#fef2f2', color: '#991b1b', borderRadius: '12px', fontSize: '0.875rem' }}>
                  {shipmentsError}
                </div>
              )}

              {!shipmentsLoading && !shipmentsError && shipments.length === 0 && (
                <div
                  id="shipments-empty"
                  style={{
                    padding: '1.5rem',
                    backgroundColor: '#FAF7F0',
                    borderRadius: '14px',
                    border: '1.5px dashed #E8DFD1',
                    color: '#6A665E',
                    fontSize: '0.875rem',
                    textAlign: 'center',
                  }}
                >
                  ✦ Your order is being processed at our warehouse. Tracking and courier details will appear here once your items are packed.
                </div>
              )}

              {!shipmentsLoading && !shipmentsError && shipments.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {shipments.map((shipment, index) => {
                    const badge = getShipmentStatusBadge(shipment.status);
                    return (
                      <div
                        key={shipment.id}
                        id={`customer-shipment-${shipment.id}`}
                        style={{
                          backgroundColor: '#FAF7F0',
                          borderRadius: '14px',
                          border: '1.5px solid #E8DFD1',
                          padding: '1.25rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontSize: '0.95rem', fontWeight: 800, fontFamily: 'monospace', color: '#073327' }}>
                                {shipment.shipmentNumber}
                              </span>
                              {shipments.length > 1 && (
                                <span style={{ fontSize: '0.75rem', backgroundColor: '#FFFFFF', color: '#073327', border: '1px solid #E8DFD1', padding: '0.125rem 0.5rem', borderRadius: '9999px', fontWeight: 600 }}>
                                  Package {index + 1} of {shipments.length}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.8125rem', color: '#6A665E', marginTop: '0.25rem' }}>
                              Carrier: <strong>{shipment.carrierName}</strong>
                              {shipment.serviceType && <span> ({shipment.serviceType})</span>}
                            </div>
                          </div>
                          <span
                            id={`shipment-status-badge-${shipment.id}`}
                            style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.8125rem',
                              fontWeight: 700,
                              backgroundColor: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                        </div>

                        {/* Tracking and Timestamps */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: '0.75rem',
                            fontSize: '0.8125rem',
                            marginBottom: '1rem',
                            backgroundColor: '#FFFFFF',
                            padding: '0.75rem',
                            borderRadius: '10px',
                            border: '1px solid #E8DFD1',
                          }}
                        >
                          <div>
                            <span style={{ color: '#6A665E', display: 'block', fontSize: '0.75rem' }}>Tracking Number</span>
                            <strong style={{ color: '#073327', fontFamily: 'monospace' }}>
                              {shipment.trackingNumber || 'Pending assignment'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: '#6A665E', display: 'block', fontSize: '0.75rem' }}>Dispatched On</span>
                            <span style={{ color: '#374151' }}>
                              {formatDate(shipment.shippedAt)}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: '#6A665E', display: 'block', fontSize: '0.75rem' }}>Delivered On</span>
                            <span style={{ color: '#374151' }}>
                              {formatDate(shipment.deliveredAt)}
                            </span>
                          </div>
                          {isSafeTrackingUrl(shipment.trackingUrl) && (
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <a
                                href={shipment.trackingUrl!}
                                target="_blank"
                                rel="noopener noreferrer"
                                id={`track-shipment-link-${shipment.id}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.375rem',
                                  padding: '0.4rem 1rem',
                                  fontSize: '0.8125rem',
                                  fontWeight: 700,
                                  color: '#FFFDF9',
                                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                                  border: '1.5px solid rgba(196, 139, 40, 0.4)',
                                  borderRadius: '9999px',
                                  textDecoration: 'none',
                                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.15)',
                                }}
                              >
                                Track Package ↗
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Items in this shipment */}
                        {shipment.items && shipment.items.length > 0 && (
                          <div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#073327', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
                              Items in this package ({shipment.items.reduce((sum, item) => sum + item.quantity, 0)})
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                              {shipment.items.map((item) => (
                                <div
                                  key={item.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontSize: '0.8125rem',
                                    padding: '0.35rem 0',
                                    borderBottom: '1px dashed #E8DFD1',
                                  }}
                                >
                                  <div>
                                    <span style={{ color: '#073327', fontWeight: 600 }}>{item.productName}</span>
                                    {item.variantName && <span style={{ color: '#6A665E' }}> — {item.variantName}</span>}
                                    <span style={{ color: '#8C857B', fontSize: '0.75rem', marginLeft: '0.5rem' }}>
                                      ({item.productSku})
                                    </span>
                                  </div>
                                  <strong style={{ color: '#073327' }}>Qty: {item.quantity}</strong>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Items Card */}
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
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', marginBottom: '1.25rem', fontFamily: 'var(--font-family-display)' }}>
                Items Ordered ({order.items.reduce((acc, i) => acc + i.quantity, 0)})
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      paddingBottom: '1rem',
                      borderBottom: '1px solid #EFE9DE',
                    }}
                  >
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.productName}
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '12px',
                          objectFit: 'cover',
                          backgroundColor: '#F5F0E6',
                          border: '1px solid #E8DFD1',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '12px',
                          backgroundColor: '#FAF7F0',
                          border: '1px solid #E8DFD1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <VishkaraaBrandMark size={28} />
                      </div>
                    )}

                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#073327', margin: 0 }}>
                        {item.productName}
                      </h3>
                      <div style={{ fontSize: '0.8rem', color: '#6A665E', marginTop: '0.25rem' }}>
                        {item.variantName && <span>Variant: {item.variantName} &nbsp;•&nbsp; </span>}
                        <span>SKU: {item.productSku}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#4A453E', marginTop: '0.25rem' }}>
                        Price: {formatCurrency(item.unitPrice)} × {item.quantity}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ fontSize: '1rem', color: '#073327', fontWeight: 800 }}>
                        {formatCurrency(item.lineTotal)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Two Column Layout: Shipping & Payment Summary */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '1.5rem',
              }}
            >
              {/* Shipping Address Snapshot */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '20px',
                  padding: '1.75rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', marginBottom: '1rem', fontFamily: 'var(--font-family-display)' }}>
                  Shipping Address
                </h2>
                {order.shipping ? (
                  <div style={{ fontSize: '0.875rem', color: '#4A453E', lineHeight: '1.5' }}>
                    <p style={{ fontWeight: 700, margin: '0 0 0.25rem 0', color: '#073327' }}>
                      {order.shipping.name || 'Recipient'}
                    </p>
                    {order.shipping.phone && (
                      <p style={{ margin: '0 0 0.5rem 0', color: '#6A665E' }}>
                        📞 {order.shipping.phone}
                      </p>
                    )}
                    <p style={{ margin: 0 }}>{order.shipping.line1}</p>
                    {order.shipping.line2 && <p style={{ margin: 0 }}>{order.shipping.line2}</p>}
                    <p style={{ margin: 0 }}>
                      {[order.shipping.city, order.shipping.state, order.shipping.postalCode]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    <p style={{ margin: 0 }}>{order.shipping.country || 'India'}</p>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>No shipping details available.</p>
                )}
              </div>

              {/* Payment & Financial Snapshot */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '20px',
                  padding: '1.75rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', marginBottom: '1rem', fontFamily: 'var(--font-family-display)' }}>
                    Payment &amp; Totals
                  </h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4A453E' }}>
                      <span>Subtotal:</span>
                      <span style={{ fontWeight: 600, color: '#073327' }}>{formatCurrency(order.subtotal)}</span>
                    </div>
                    {order.tax > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4A453E' }}>
                        <span>Tax:</span>
                        <span style={{ fontWeight: 600, color: '#073327' }}>{formatCurrency(order.tax)}</span>
                      </div>
                    )}
                    {order.discount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#073327' }}>
                        <span>Discount:</span>
                        <span style={{ fontWeight: 700, color: '#073327' }}>-{formatCurrency(order.discount)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4A453E', alignItems: 'flex-start' }}>
                      <span style={{ flexShrink: 0 }}>Delivery:</span>
                      <span style={{ color: '#6A665E', fontSize: '0.8125rem', textAlign: 'right' }}>
                        Delivery information is provided with your order
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: '1.5px solid #E8DFD1',
                        paddingTop: '0.75rem',
                        marginTop: '0.25rem',
                        fontWeight: 800,
                        fontSize: '1.15rem',
                        color: '#073327',
                      }}
                    >
                      <span>Total Paid:</span>
                      <span style={{ color: '#073327' }}>{formatCurrency(order.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* Provider-independent payment summary */}
                <div
                  style={{
                    marginTop: '1.5rem',
                    padding: '0.85rem',
                    backgroundColor: '#FAF7F0',
                    borderRadius: '12px',
                    border: '1px solid #E8DFD1',
                    fontSize: '0.8rem',
                    color: '#6A665E',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Payment Status: <span style={{ color: '#073327' }}>{order.payment?.status || 'Paid'}</span>
                  </div>
                  {order.payment?.paidAt && (
                    <div>Paid on: {formatDate(order.payment.paidAt)}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* Order Cancellation Confirmation Modal */}
    {showCancelModal && order && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-modal-title"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem',
          backdropFilter: 'blur(3px)',
        }}
      >
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            padding: '2rem',
            maxWidth: '520px',
            width: '100%',
            boxShadow: '0 20px 25px -5px rgba(7, 51, 39, 0.15)',
            border: '1.5px solid #E8DFD1',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <VishkaraaBrandMark size={32} />
            <h2 id="cancel-modal-title" style={{ margin: 0, color: '#073327', fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-family-display)' }}>
              Cancel Order {order.orderNumber}?
            </h2>
          </div>

          <p style={{ color: '#4A453E', fontSize: '0.875rem', lineHeight: 1.5, margin: '0 0 1.25rem' }}>
            Because our traditional wood-pressed oils are cold-extracted and packed fresh, our fulfillment team reviews cancellation requests prior to dispatch.
          </p>

          {cancelError && (
            <div
              role="alert"
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#fee2e2',
                color: '#b91c1c',
                borderRadius: '12px',
                fontSize: '0.85rem',
                marginBottom: '1rem',
                border: '1px solid #fca5a5',
              }}
            >
              ⚠️ {cancelError}
            </div>
          )}

          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="cancel-reason-select" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem' }}>
              Reason for Cancellation:
            </label>
            <select
              id="cancel-reason-select"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem',
                borderRadius: '10px',
                border: '1.5px solid #E8DFD1',
                fontSize: '0.875rem',
                backgroundColor: '#FAF7F0',
                color: '#073327',
              }}
            >
              <option value="Ordered by mistake">Ordered by mistake</option>
              <option value="Need to change delivery address">Need to change delivery address</option>
              <option value="Found a better price or offer">Found a better price or offer</option>
              <option value="Delivery time too long">Delivery time too long</option>
              <option value="Changed mind">Changed mind</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="cancel-notes-input" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem' }}>
              Additional Details (Optional):
            </label>
            <textarea
              id="cancel-notes-input"
              value={cancelNotes}
              onChange={(e) => setCancelNotes(e.target.value)}
              rows={3}
              placeholder="Tell us more about your request..."
              style={{
                width: '100%',
                padding: '0.625rem',
                borderRadius: '10px',
                border: '1.5px solid #E8DFD1',
                fontSize: '0.875rem',
                backgroundColor: '#FFFFFF',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              disabled={submittingCancel}
              onClick={() => setShowCancelModal(false)}
              style={{
                padding: '0.6rem 1.35rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                backgroundColor: '#ffffff',
                color: '#073327',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Keep Order
            </button>
            <button
              type="button"
              id="btn-confirm-cancel-request"
              disabled={submittingCancel}
              onClick={handleCancelRequest}
              style={{
                padding: '0.6rem 1.35rem',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: '#dc2626',
                color: '#ffffff',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: submittingCancel ? 'not-allowed' : 'pointer',
                opacity: submittingCancel ? 0.7 : 1,
              }}
            >
              {submittingCancel ? 'Submitting…' : 'Submit Cancellation Request'}
            </button>
          </div>
        </div>
      </div>
    )}

    <style>{`
      [data-theme='dark'] #user-order-detail-page {
        background-color: var(--color-bg, #07150E) !important;
      }

      [data-theme='dark'] #user-order-detail-page a[href="/orders"] {
        background-color: #0D2218 !important;
        border-color: #1B3C2D !important;
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #user-order-detail-page h1,
      [data-theme='dark'] #user-order-detail-page h2,
      [data-theme='dark'] #user-order-detail-page h3 {
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #user-order-detail-page p {
        color: #A3B899 !important;
      }

      [data-theme='dark'] #user-order-detail-page > div > div {
        background: #0D2218 !important;
        border-color: #1B3C2D !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
      }

      [data-theme='dark'] #user-order-detail-page table {
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #user-order-detail-page th {
        background-color: #132D21 !important;
        color: #F3C55C !important;
        border-color: #1B3C2D !important;
      }

      [data-theme='dark'] #user-order-detail-page td {
        border-color: #1B3C2D !important;
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #modal-cancel-request > div {
        background-color: #0D2218 !important;
        border-color: #1B3C2D !important;
        color: #FAF6ED !important;
      }
    `}</style>

    <Footer />
  </div>
  );
}
