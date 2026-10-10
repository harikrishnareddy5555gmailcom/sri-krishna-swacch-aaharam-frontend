import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';
import { invoiceApi } from '../../api/invoices.js';
import { shippingApi } from '../../api/shipping.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { useAuth } from '../../auth/AuthContext.js';
import { Permissions, UserRole, OrderStatus, type AdminOrderDetailDto, type AdminShipmentDto } from '@vishkaraa/types';
import { getShipmentStatusBadge } from '../OrderDetailPage.js';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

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

function getValidNextTransitions(status: string): OrderStatus[] {
  switch (status) {
    case 'CONFIRMED':
      return [OrderStatus.PROCESSING, OrderStatus.CANCELLED];
    case 'PROCESSING':
      return [OrderStatus.SHIPPED, OrderStatus.CANCELLED];
    case 'SHIPPED':
      return [OrderStatus.DELIVERED];
    default:
      return []; // Terminal: DELIVERED, CANCELLED
  }
}

interface NextStepBannerProps {
  order: AdminOrderDetailDto;
  canUpdate: boolean;
  submitting: boolean;
  onAdvance: (nextStatus: OrderStatus) => void;
}

function NextStepBanner({
  order,
  canUpdate,
  submitting,
  onAdvance,
}: NextStepBannerProps): React.ReactElement | null {
  const steps: Record<
    string,
    {
      bg: string;
      border: string;
      icon: string;
      title: string;
      desc: string;
      button: string;
      nextStatus: OrderStatus;
      buttonColor: string;
    }
  > = {
    CONFIRMED: {
      bg: '#FEF9EC',
      border: '#F59E0B',
      icon: '📦',
      title: 'Step: Pack This Order',
      desc: 'Pick items from warehouse shelf, package securely, then click to mark packing.',
      button: 'Mark as Packing',
      nextStatus: OrderStatus.PROCESSING,
      buttonColor: '#D97706',
    },
    PROCESSING: {
      bg: '#EFF6FF',
      border: '#3B82F6',
      icon: '🚚',
      title: 'Step: Ship This Order',
      desc: 'Hand package over to courier. Enter tracking details below, then click to mark shipped.',
      button: 'Mark as Shipped',
      nextStatus: OrderStatus.SHIPPED,
      buttonColor: '#2563EB',
    },
    SHIPPED: {
      bg: '#F0FDF4',
      border: '#22C55E',
      icon: '✅',
      title: 'Step: Confirm Delivery',
      desc: 'Customer received the parcel? Confirm final delivery status and close order.',
      button: 'Mark as Delivered',
      nextStatus: OrderStatus.DELIVERED,
      buttonColor: '#16A34A',
    },
  };

  const step = steps[order.status];
  if (!step) {
    if (order.status === OrderStatus.DELIVERED) {
      return (
        <div
          id="order-next-step-banner-delivered"
          style={{
            background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
            border: '2px solid #10B981',
            borderRadius: '16px',
            padding: '1.15rem 1.35rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.08)',
          }}
        >
          <span style={{ fontSize: '2rem' }}>🎉</span>
          <div>
            <div style={{ fontWeight: 800, color: '#065F46', fontSize: '1rem', marginBottom: '0.2rem' }}>
              Order Delivered &amp; Completed
            </div>
            <div style={{ fontSize: '0.85rem', color: '#047857' }}>
              This order has completed its delivery journey and is in its final fulfilled state.
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <div
      id="order-next-step-banner"
      style={{
        background: step.bg,
        border: `2px solid ${step.border}`,
        borderRadius: '16px',
        padding: '1.15rem 1.35rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap',
        boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
      }}
    >
      <span style={{ fontSize: '2.2rem' }}>{step.icon}</span>
      <div style={{ flex: 1, minWidth: '220px' }}>
        <div style={{ fontWeight: 800, color: '#1C1917', fontSize: '1.02rem', marginBottom: '0.2rem' }}>
          {step.title}
        </div>
        <div style={{ fontSize: '0.85rem', color: '#5C5549' }}>{step.desc}</div>
      </div>
      {canUpdate && (
        <button
          type="button"
          id="btn-next-step-advance"
          disabled={submitting}
          onClick={() => onAdvance(step.nextStatus)}
          style={{
            padding: '0.75rem 1.6rem',
            minHeight: '48px',
            borderRadius: '9999px',
            border: 'none',
            background: step.buttonColor,
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.95rem',
            cursor: submitting ? 'not-allowed' : 'pointer',
            opacity: submitting ? 0.7 : 1,
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            whiteSpace: 'nowrap',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            transition: 'transform 0.15s ease',
          }}
        >
          {submitting ? 'Updating...' : `${step.button} →`}
        </button>
      )}
    </div>
  );
}

export default function AdminOrderDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { can } = usePermissions();

  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;
  const canUpdate = isSuperAdmin || can(Permissions.ORDERS_UPDATE);
  const canCancel = isSuperAdmin || can(Permissions.ORDERS_CANCEL);

  const [order, setOrder] = useState<AdminOrderDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // Transition form state
  const [selectedTargetStatus, setSelectedTargetStatus] = useState<OrderStatus | ''>('');
  const [reasonInput, setReasonInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [linkedInvoiceId, setLinkedInvoiceId] = useState<string | null>(null);

  // Cancellation review state
  const [cancellationNotes, setCancellationNotes] = useState('');
  const [reviewingCancellation, setReviewingCancellation] = useState(false);
  const [cancellationReviewMessage, setCancellationReviewMessage] = useState<string | null>(null);
  const [cancellationReviewError, setCancellationReviewError] = useState<string | null>(null);

  // Refund Management state
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundMode, setRefundMode] = useState<'full' | 'partial' | 'delivery'>('full');
  const [customRefundAmountRupees, setCustomRefundAmountRupees] = useState<string>('');
  const [refundReason, setRefundReason] = useState('Customer Order Cancellation');
  const [refundMethod, setRefundMethod] = useState('PAYMENT_GATEWAY');
  const [refundReferenceNotes, setRefundReferenceNotes] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refundSuccess, setRefundSuccess] = useState<string | null>(null);
  const [orderRefunds, setOrderRefunds] = useState<any[]>([]);
  const [loadingRefunds, setLoadingRefunds] = useState(false);

  // Phase 3: Tracking state
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [savingTracking, setSavingTracking] = useState(false);
  const [trackingSuccess, setTrackingSuccess] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Phase 3: Admin Notes state
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSuccess, setNotesSuccess] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);

  const loadOrderRefunds = useCallback(async (orderId: string) => {
    try {
      setLoadingRefunds(true);
      const res = await orderApi.adminGetRefunds(orderId);
      if (res && res.refunds) {
        setOrderRefunds(res.refunds);
      } else if (Array.isArray(res)) {
        setOrderRefunds(res);
      }
    } catch {
      setOrderRefunds([]);
    } finally {
      setLoadingRefunds(false);
    }
  }, []);

  const handleProcessRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmittingRefund(true);
    setRefundError(null);
    setRefundSuccess(null);

    try {
      let amountPaise = 0;
      const totalPaise = order.totalAmount;
      const deliveryPaise = (order as any).deliveryCharge || (order as any).shippingFee || 0;

      if (refundMode === 'full') {
        amountPaise = totalPaise;
      } else if (refundMode === 'delivery') {
        amountPaise = deliveryPaise > 0 ? deliveryPaise : 5000;
      } else {
        const parsed = parseFloat(customRefundAmountRupees);
        if (isNaN(parsed) || parsed <= 0) {
          throw new Error('Please enter a valid refund amount in Rupees.');
        }
        amountPaise = Math.round(parsed * 100);
      }

      if (amountPaise <= 0 || amountPaise > totalPaise) {
        throw new Error(`Refund amount must be between ₹1 and ${formatCurrency(totalPaise)}.`);
      }

      const notes = [
        `Method: ${refundMethod}`,
        refundReferenceNotes.trim() ? `Ref: ${refundReferenceNotes.trim()}` : null,
      ].filter(Boolean).join(' | ');

      await orderApi.adminCreateRefund(order.id, {
        amount: amountPaise,
        reason: refundReason,
        source: 'MANUAL',
        notes,
      });

      setRefundSuccess(`Successfully recorded refund of ${formatCurrency(amountPaise)}! Ledger has been updated.`);
      setShowRefundModal(false);
      setCustomRefundAmountRupees('');
      setRefundReferenceNotes('');
      await loadOrderDetail();
      await loadOrderRefunds(order.id);
    } catch (err: unknown) {
      setRefundError(err instanceof Error ? err.message : 'Failed to process refund');
    } finally {
      setSubmittingRefund(false);
    }
  };

  const handleReviewCancellation = async (approved: boolean) => {
    if (!order) return;
    setReviewingCancellation(true);
    setCancellationReviewError(null);
    setCancellationReviewMessage(null);
    try {
      await orderApi.adminReviewCancellation(order.id, {
        approved,
        notes: cancellationNotes.trim() || undefined,
      });
      setCancellationReviewMessage(
        approved ? 'Cancellation approved. Order is cancelled.' : 'Cancellation request declined.',
      );
      void loadOrderDetail();
    } catch (err) {
      setCancellationReviewError((err as Error).message || 'Failed to review cancellation request');
    } finally {
      setReviewingCancellation(false);
    }
  };

  const loadOrderDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await orderApi.adminGetOrderById(id);
      if (res) {
        setOrder(res);
        setSelectedTargetStatus('');
        setReasonInput('');
        setNotesInput('');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load admin order detail';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrderDetail();
    if (id) void loadOrderRefunds(id);
  }, [loadOrderDetail, loadOrderRefunds, id]);

  useEffect(() => {
    if (!order?.orderNumber || !can(Permissions.INVOICES_VIEW)) return;
    void invoiceApi
      .adminListInvoices({ orderNumber: order.orderNumber, limit: 1 })
      .then((invRes) => {
        if (invRes?.items && invRes.items.length > 0 && invRes.items[0]) {
          setLinkedInvoiceId(invRes.items[0].id);
        }
      })
      .catch(() => {});
  }, [order?.orderNumber, can]);

  const canViewShipping = isSuperAdmin || can(Permissions.SHIPPING_VIEW);
  const [orderShipments, setOrderShipments] = useState<AdminShipmentDto[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(false);

  useEffect(() => {
    if (!order?.id || !canViewShipping) return;
    setLoadingShipments(true);
    shippingApi
      .adminListShipments({ orderId: order.id, limit: 50 })
      .then((res: unknown) => {
        const anyRes = res as { data?: AdminShipmentDto[] } | AdminShipmentDto[] | null;
        const list = Array.isArray(anyRes)
          ? anyRes
          : Array.isArray(anyRes?.data)
            ? anyRes.data
            : [];
        setOrderShipments(list);
      })
      .catch(() => {
        setOrderShipments([]);
      })
      .finally(() => {
        setLoadingShipments(false);
      });
  }, [order?.id, canViewShipping]);

  // Auto-scroll to refund section if hash target present
  useEffect(() => {
    if (window.location.hash === '#admin-refund-section' && order) {
      const timer = setTimeout(() => {
        const el = document.getElementById('admin-refund-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [order]);

  // Synchronize tracking & notes from loaded order
  useEffect(() => {
    if (order?.notes) {
      const trackingMatch = order.notes.match(/\[TRACKING:([^#\]]*)#?([^\]]*)\]/);
      if (trackingMatch) {
        setCourierName(trackingMatch[1] || '');
        setTrackingNumber(trackingMatch[2] || '');
      }
      const clean = order.notes.replace(/\[TRACKING:[^\]]*\]/, '').trim();
      setAdminNotes(clean);
    } else {
      setAdminNotes('');
      setCourierName('');
      setTrackingNumber('');
    }
  }, [order?.notes]);

  // Synchronize tracking from shipment records if present and fields empty
  useEffect(() => {
    if (orderShipments.length > 0 && !trackingNumber) {
      const first = orderShipments[0];
      if (first) {
        if (first.carrierName && !courierName) setCourierName(first.carrierName);
        if (first.trackingNumber) setTrackingNumber(first.trackingNumber);
      }
    }
  }, [orderShipments, courierName, trackingNumber]);

  const handleQuickAdvance = async (nextStatus: OrderStatus) => {
    if (!order) return;
    setSubmitting(true);
    setTransitionError(null);
    setConflictWarning(null);

    try {
      await orderApi.adminUpdateOrderStatus(order.id, {
        status: nextStatus,
        reason: `Status advanced to ${nextStatus}`,
      });
      await loadOrderDetail();
    } catch (err: unknown) {
      const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err
        ? (err as { statusCode?: number }).statusCode
        : undefined;
      const status = typeof err === 'object' && err !== null && 'status' in err
        ? (err as { status?: number }).status
        : undefined;
      if (statusCode === 409 || status === 409) {
        setConflictWarning(
          'Stale update conflict (409): This order status was changed concurrently by another operation. Data refreshed.',
        );
        await loadOrderDetail();
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to advance order status';
        setTransitionError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveTracking = async () => {
    if (!order) return;
    setSavingTracking(true);
    setTrackingSuccess(null);
    setTrackingError(null);
    try {
      const trackingPayload: { courierName?: string; trackingNumber?: string } = {};
      const trimmedCourier = courierName.trim();
      const trimmedTracking = trackingNumber.trim();
      if (trimmedCourier) trackingPayload.courierName = trimmedCourier;
      if (trimmedTracking) trackingPayload.trackingNumber = trimmedTracking;
      await orderApi.adminUpdateTracking(order.id, trackingPayload);
      setTrackingSuccess('Tracking details saved successfully!');
      await loadOrderDetail();
    } catch (err: unknown) {
      setTrackingError(err instanceof Error ? err.message : 'Failed to save tracking details');
    } finally {
      setSavingTracking(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!order) return;
    setSavingNotes(true);
    setNotesSuccess(null);
    setNotesError(null);
    try {
      await orderApi.adminSaveNotes(order.id, adminNotes.trim());
      setNotesSuccess('Admin internal note saved!');
      await loadOrderDetail();
    } catch (err: unknown) {
      setNotesError(err instanceof Error ? err.message : 'Failed to save note');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleStatusTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !selectedTargetStatus) return;
    const targetStatus = selectedTargetStatus;

    if (targetStatus === OrderStatus.CANCELLED && (!reasonInput.trim() || reasonInput.trim().length < 3)) {
      setTransitionError('Cancellation requires a clear reason (minimum 3 characters).');
      return;
    }

    setSubmitting(true);
    setTransitionError(null);
    setConflictWarning(null);

    try {
      await orderApi.adminUpdateOrderStatus(order.id, {
        status: targetStatus,
        reason: reasonInput.trim() || undefined,
        notes: notesInput.trim() || undefined,
      });
      await loadOrderDetail();
    } catch (err: unknown) {
      const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err
        ? err.statusCode
        : undefined;
      const status = typeof err === 'object' && err !== null && 'status' in err
        ? err.status
        : undefined;
      if (statusCode === 409 || status === 409) {
        setConflictWarning(
          'Stale update conflict (409): This order status was changed concurrently by another operation. Data refreshed.',
        );
        await loadOrderDetail();
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to transition order status';
        setTransitionError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '3.5rem', textAlign: 'center', color: '#6B7260', background: '#FAF8F4', minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#8A2525', background: '#FAF8F4', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #F1BCB9', borderRadius: '1rem', padding: '2rem', maxWidth: '480px', boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)' }}>
          <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 700 }}>Error Loading Order</h2>
          <p style={{ margin: '0 0 1rem 0', color: '#6B7260' }}>{error || 'Order not found'}</p>
          <Link to="/admin/orders" style={{ color: '#073327', textDecoration: 'none', fontWeight: 600 }}>
            <span style={{ color: '#C48B28' }}>←</span> Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const validTransitions = getValidNextTransitions(order.status);
  const isTerminal = validTransitions.length === 0;

  return (
    <div
      id="admin-order-detail-page"
      style={{
        padding: '2rem 1.5rem',
        backgroundColor: 'transparent',
        minHeight: '85vh',
        fontFamily: 'inherit',
        color: '#1B2A20',
      }}
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Navigation & Header */}
        <div>
          <Link
            to="/admin/orders"
            id="order-detail-back-to-orders"
            aria-label="Return to Orders list"
            style={{ color: '#073327', textDecoration: 'none', fontWeight: 600, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <span style={{ color: '#C48B28' }}>←</span> Back to Order List
          </Link>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{
                  fontFamily: 'monospace',
                  fontSize: '1rem',
                  fontWeight: 800,
                  color: '#073327',
                  background: '#FAF7F0',
                  border: '1.5px solid #E8DFD1',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '8px',
                }}>
                  #{order.orderNumber}
                </span>
                <span
                  style={{
                    padding: '0.22rem 0.7rem',
                    borderRadius: '9999px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    backgroundColor: order.status === OrderStatus.CANCELLED ? '#FBECEB' : '#EBF5EE',
                    color: order.status === OrderStatus.CANCELLED ? '#8A2525' : '#0F5132',
                    border: `1px solid ${order.status === OrderStatus.CANCELLED ? '#F1BCB9' : '#B8DEC8'}`,
                  }}
                >
                  {order.status}
                </span>
                <span style={{ fontSize: '1rem', fontWeight: 800, color: '#073327' }}>
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
              <p style={{ color: '#6B7260', fontSize: '0.78rem', margin: '0.25rem 0 0' }}>
                Placed: {formatDate(order.createdAt)} &nbsp;•&nbsp; Internal ID: {order.id.slice(0, 10)}…
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                id="admin-order-print-button"
                onClick={() => window.print()}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  backgroundColor: '#FAF7F0',
                  color: '#073327',
                  border: '1.5px solid #E8DFD1',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                }}
              >
                🖨️ Print
              </button>
              {linkedInvoiceId && (
                <Link
                  to={`/admin/invoices/${linkedInvoiceId}`}
                  id="admin-order-view-invoice-link"
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '9999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    backgroundColor: '#FAF7F0',
                    color: '#073327',
                    border: '1.5px solid #E8DFD1',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  🧾 Invoice
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Conflict Alert (409) */}
        {conflictWarning && (
          <div
            role="alert"
            style={{
              padding: '1rem',
              backgroundColor: '#fffbeb',
              color: '#b45309',
              borderRadius: '0.5rem',
              border: '1px solid #fde68a',
              fontWeight: 500,
            }}
          >
            ⚠️ {conflictWarning}
          </div>
        )}

        {/* Customer Cancellation Request Review Card */}
        {Boolean((order as unknown as Record<string, string | null | undefined>)['cancellationRequestedAt']) && order.status !== OrderStatus.CANCELLED && (
          <div
            id="admin-cancellation-review-card"
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FDF9F0 100%)',
              border: '1.5px solid #F1E3CD',
              borderRadius: '1rem',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(196, 139, 40, 0.08)',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.25} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '1.25rem' }}>⚠️</span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#92400e', margin: 0, fontFamily: 'serif' }}>
                Customer Cancellation Request Pending Review
              </h2>
            </div>

            <p style={{ color: '#78350f', fontSize: '0.875rem', margin: '0 0 0.75rem', lineHeight: '1.5' }}>
              The customer submitted a cancellation request on <strong>{formatDate((order as unknown as Record<string, string | null | undefined>)['cancellationRequestedAt'])}</strong>.
            </p>
            <div
              style={{
                backgroundColor: '#FAF8F4',
                border: '1px solid #E8DFD1',
                padding: '0.875rem 1rem',
                borderRadius: '0.625rem',
                fontSize: '0.875rem',
                color: '#2A2521',
                marginBottom: '1rem',
              }}
            >
              <strong style={{ color: '#073327' }}>Customer Stated Reason:</strong> &ldquo;{(order as unknown as Record<string, string | null | undefined>)['cancellationReason'] || 'No reason specified'}&rdquo;
            </div>

            {cancellationReviewMessage && (
              <div style={{ padding: '0.75rem 1rem', backgroundColor: '#EBF5EE', color: '#0F5132', border: '1px solid #B8DEC8', borderRadius: '0.5rem', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600 }}>
                ✓ {cancellationReviewMessage}
              </div>
            )}
            {cancellationReviewError && (
              <div style={{ padding: '0.75rem 1rem', backgroundColor: '#FBECEB', color: '#8A2525', border: '1px solid #F1BCB9', borderRadius: '0.5rem', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600 }}>
                ⚠️ {cancellationReviewError}
              </div>
            )}

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#78350f', marginBottom: '0.35rem' }}>
                Review Notes / Resolution Remarks (Optional):
              </label>
              <input
                type="text"
                value={cancellationNotes}
                onChange={(e) => setCancellationNotes(e.target.value)}
                placeholder="e.g. Verified package not yet handed over to courier. Authorizing refund."
                style={{
                  width: '100%',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #E8DFD1',
                  backgroundColor: '#FFFFFF',
                  fontSize: '0.875rem',
                  color: '#2A2521',
                  outline: 'none',
                  boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                id="btn-admin-approve-cancellation"
                disabled={reviewingCancellation}
                onClick={() => { void handleReviewCancellation(true); }}
                style={{
                  padding: '0.55rem 1.25rem',
                  backgroundColor: '#8A2525',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  borderRadius: '0.5rem',
                  border: 'none',
                  fontSize: '0.875rem',
                  cursor: reviewingCancellation ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 8px rgba(138, 37, 37, 0.2)',
                }}
              >
                {reviewingCancellation ? 'Processing...' : '✓ Approve & Cancel Order'}
              </button>

              <button
                type="button"
                id="btn-admin-decline-cancellation"
                disabled={reviewingCancellation}
                onClick={() => { void handleReviewCancellation(false); }}
                style={{
                  padding: '0.55rem 1.25rem',
                  backgroundColor: '#FAF8F4',
                  color: '#5C554D',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  border: '1px solid #E8DFD1',
                  fontSize: '0.875rem',
                  cursor: reviewingCancellation ? 'not-allowed' : 'pointer',
                }}
              >
                ✕ Decline Request (Proceed Fulfillment)
              </button>
            </div>
          </div>
        )}

        {/* ── 1. Ordered Line Items & Financial Breakdown (Top Priority) ── */}
        <div
          id="admin-order-items-card"
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '1.25rem',
            border: '1.5px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'serif' }}>
              Ordered Items ({order.items.length})
            </h2>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#073327', background: '#F5F0E6', padding: '0.15rem 0.6rem', borderRadius: '9999px' }}>
              Total: {formatCurrency(order.totalAmount)}
            </span>
          </div>

          {/* Desktop Table View (hidden on mobile <= 640px) */}
          <div className="admin-order-items-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="admin-order-items-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid #E8DFD1', color: '#5C554D', backgroundColor: '#FAF8F4' }}>
                  <th style={{ padding: '0.65rem 0.75rem', fontWeight: 700 }}>Product</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontWeight: 700 }}>SKU</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontWeight: 700 }}>Unit Price</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontWeight: 700 }}>Qty</th>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'right', fontWeight: 700 }}>Line Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #F1ECE1' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 700, color: '#073327' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {item.primaryImageUrl ? (
                          <img
                            src={item.primaryImageUrl}
                            alt={item.productName}
                            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #E8DFD1' }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '6px',
                              backgroundColor: '#FAF7F0',
                              border: '1px solid #E8DFD1',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.2rem',
                            }}
                          >
                            🌿
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700, color: '#073327' }}>{item.productName}</div>
                          {item.variantName && (
                            <span style={{ fontWeight: 500, fontSize: '0.8rem', color: '#7C7267' }}>
                              Variant: {item.variantName}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#5C554D' }}>
                      {item.productSku}
                    </td>
                    <td style={{ padding: '0.75rem', color: '#2A2521' }}>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '9999px',
                          backgroundColor: '#FAF7F0',
                          border: '1px solid #E8DFD1',
                          fontWeight: 700,
                          color: '#073327',
                          fontSize: '0.8rem',
                        }}
                      >
                        Qty: {item.quantity}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 800, color: '#073327' }}>
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Items List (displayed on mobile <= 640px) */}
          <div className="admin-order-items-mobile-list">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="admin-order-item-mobile-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.65rem',
                  padding: '0.65rem 0.75rem',
                  background: '#FFFFFF',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '12px',
                  marginBottom: '0.5rem',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                  {item.primaryImageUrl ? (
                    <img
                      src={item.primaryImageUrl}
                      alt={item.productName}
                      style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E8DFD1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '8px',
                        backgroundColor: '#FAF7F0',
                        border: '1px solid #E8DFD1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                        flexShrink: 0,
                      }}
                    >
                      🌿
                    </div>
                  )}
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                    <div style={{ fontWeight: 700, color: '#073327', fontSize: '0.88rem', lineHeight: 1.25 }}>
                      {item.productName}
                    </div>
                    {item.variantName && (
                      <span style={{ fontSize: '0.78rem', color: '#6A665E', fontWeight: 500 }}>
                        {item.variantName}
                      </span>
                    )}
                    <span style={{ fontSize: '0.76rem', color: '#8A8275', fontWeight: 600 }}>
                      Qty: {item.quantity} × {formatCurrency(item.unitPrice)}
                    </span>
                  </div>
                </div>

                <div style={{ fontWeight: 800, color: '#073327', fontSize: '0.95rem', whiteSpace: 'nowrap', textAlign: 'right', flexShrink: 0 }}>
                  {formatCurrency(item.lineTotal)}
                </div>
              </div>
            ))}
          </div>

          {/* Financial Breakdown (Clean, Proportional Box) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '0.85rem',
              borderTop: '1.5px dashed #E8DFD1',
              paddingTop: '0.75rem',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '340px',
                fontSize: '0.85rem',
                lineHeight: '1.7',
                backgroundColor: '#FAF8F4',
                padding: '0.75rem 0.95rem',
                borderRadius: '0.75rem',
                border: '1px solid #E8DFD1',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#5C554D' }}>
                <span>Order Amount:</span>
                <span style={{ fontWeight: 600, color: '#2A2521' }}>{formatCurrency(order.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#5C554D' }}>
                <span>Discount:</span>
                <span>₹0.00</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#5C554D' }}>
                <span>Delivery Charge:</span>
                <span style={{ color: '#0F5132', fontWeight: 700 }}>Free</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem', color: '#073327', borderTop: '1px solid #E8DFD1', paddingTop: '0.45rem', marginTop: '0.45rem' }}>
                <span>Amount Paid:</span>
                <span style={{ color: '#073327' }}>{formatCurrency(order.totalAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#7C7267', fontSize: '0.78rem', marginTop: '0.2rem' }}>
                <span>Payment Status:</span>
                <span style={{ color: '#0F5132', fontWeight: 700 }}>{order.operationalPayment?.status || 'PAID'}</span>
              </div>
              {order.status === OrderStatus.CANCELLED && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8A2525', fontSize: '0.78rem', fontWeight: 600 }}>
                  <span>Refunded Amount:</span>
                  <span>{formatCurrency(order.totalAmount)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 2. Customer & Delivery Address Split (Second Priority) ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {/* Customer Card */}
          <div
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '1rem',
              padding: '1.25rem',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.2} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 0.65rem', fontFamily: 'serif' }}>
              👤 Customer Information
            </h2>
            {order.customer ? (
              <div style={{ fontSize: '0.85rem', lineHeight: '1.55', color: '#374151' }}>
                <p style={{ margin: 0, fontWeight: 700, color: '#2A2521' }}>{order.customer.firstName} {order.customer.lastName}</p>
                <p style={{ margin: 0, color: '#073327', fontWeight: 600 }}>{order.customer.email}</p>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#7C7267' }}>Customer ID: {order.customer.id.slice(0, 12)}…</p>
              </div>
            ) : (
              <p style={{ color: '#7C7267', fontSize: '0.85rem', margin: 0 }}>Guest customer.</p>
            )}
          </div>

          {/* Shipping Address Card */}
          <div
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '1rem',
              padding: '1.25rem',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.2} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 0.65rem', fontFamily: 'serif' }}>
              📍 Delivery Address
            </h2>
            {order.shipping ? (
              <div style={{ fontSize: '0.85rem', lineHeight: '1.5', color: '#374151' }}>
                <p style={{ margin: 0, fontWeight: 700, color: '#2A2521' }}>{order.shipping.name}</p>
                {order.shipping.phone && <p style={{ margin: 0, color: '#073327', fontWeight: 600 }}>📞 {order.shipping.phone}</p>}
                <p style={{ margin: '0.15rem 0 0' }}>{order.shipping.line1}</p>
                {order.shipping.line2 && <p style={{ margin: 0 }}>{order.shipping.line2}</p>}
                <p style={{ margin: 0, fontWeight: 600, color: '#073327' }}>
                  {[order.shipping.city, order.shipping.state, order.shipping.postalCode].filter(Boolean).join(', ')}
                </p>
                <p style={{ margin: 0, color: '#7C7267', fontSize: '0.78rem' }}>{order.shipping.country || 'IN'}</p>
              </div>
            ) : (
              <p style={{ color: '#7C7267', fontSize: '0.85rem', margin: 0 }}>No delivery address recorded.</p>
            )}
          </div>
        </div>

        {/* ── 3. Next Step Guidance Action Banner ── */}
        <NextStepBanner
          order={order}
          canUpdate={canUpdate}
          submitting={submitting}
          onAdvance={handleQuickAdvance}
        />

        {/* Courier & Shipping Tracking Section (Phase 3.3) */}
        {(order.status === OrderStatus.PROCESSING || order.status === OrderStatus.SHIPPED || order.status === OrderStatus.CONFIRMED) && (
          <div
            id="admin-order-tracking-card"
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFF 100%)',
              border: '1.5px solid #BFDBFE',
              borderRadius: '1rem',
              padding: '1.25rem 1.35rem',
              boxShadow: '0 4px 16px rgba(59, 130, 246, 0.05)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontWeight: 800, color: '#073327', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '1.2rem' }}>🚚</span> Shipping &amp; Courier Tracking Details
              </div>
              {trackingSuccess && (
                <span style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 700, backgroundColor: '#DCFCE7', padding: '0.2rem 0.65rem', borderRadius: '9999px' }}>
                  ✓ {trackingSuccess}
                </span>
              )}
              {trackingError && (
                <span style={{ fontSize: '0.8rem', color: '#DC2626', fontWeight: 700, backgroundColor: '#FEE2E2', padding: '0.2rem 0.65rem', borderRadius: '9999px' }}>
                  ⚠️ {trackingError}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div>
                <label htmlFor="admin-courier-name-select" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5C5549', display: 'block', marginBottom: '0.35rem' }}>
                  Courier Company
                </label>
                <select
                  id="admin-courier-name-select"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  disabled={!canUpdate}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1.5px solid #E8DFD1',
                    fontSize: '0.875rem',
                    backgroundColor: '#FFFFFF',
                    color: '#1C1917',
                    outline: 'none',
                  }}
                >
                  <option value="">Select Courier Company</option>
                  <option value="Delhivery">Delhivery</option>
                  <option value="DTDC">DTDC</option>
                  <option value="India Post">India Post</option>
                  <option value="Blue Dart">Blue Dart</option>
                  <option value="Ekart">Ekart</option>
                  <option value="Shadowfax">Shadowfax</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-tracking-number-input" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5C5549', display: 'block', marginBottom: '0.35rem' }}>
                  Tracking Number / Airway Bill (AWB)
                </label>
                <input
                  id="admin-tracking-number-input"
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter tracking number..."
                  disabled={!canUpdate}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1.5px solid #E8DFD1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    backgroundColor: '#FFFFFF',
                    color: '#1C1917',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {canUpdate && (
              <div style={{ marginTop: '0.85rem' }}>
                <button
                  type="button"
                  id="btn-save-tracking-info"
                  disabled={savingTracking}
                  onClick={handleSaveTracking}
                  style={{
                    padding: '0.55rem 1.35rem',
                    borderRadius: '9999px',
                    background: '#073327',
                    color: '#FFFDF9',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: savingTracking ? 'not-allowed' : 'pointer',
                    opacity: savingTracking ? 0.7 : 1,
                    boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                  }}
                >
                  {savingTracking ? 'Saving...' : '💾 Save Tracking Info'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* State Machine Transition Control Panel */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '1.5rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: '0 0 1rem', fontFamily: 'serif' }}>
            Fulfillment & Lifecycle Operations
          </h2>

          {isTerminal ? (
            <p style={{ color: '#7C7267', fontSize: '0.875rem', margin: 0 }}>
              This order is in a <strong>terminal state ({order.status})</strong>. No further status transitions are permitted in Phase 08.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                void handleStatusTransition(e);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              {/* Quick Status Action Buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#5C554D', marginRight: '0.25rem' }}>
                  Quick Action:
                </span>
                {validTransitions.map((st) => {
                  const isCancel = st === OrderStatus.CANCELLED;
                  const hasPerm = isCancel ? canCancel : canUpdate;
                  if (!hasPerm) return null;
                  return (
                    <button
                      key={st}
                      type="button"
                      id={`btn-quick-target-${st.toLowerCase()}`}
                      onClick={() => setSelectedTargetStatus(st)}
                      style={{
                        padding: '0.35rem 0.85rem',
                        borderRadius: '9999px',
                        border: selectedTargetStatus === st
                          ? (isCancel ? '2px solid #8A2525' : '2px solid #073327')
                          : '1px solid #E8DFD1',
                        backgroundColor: selectedTargetStatus === st
                          ? (isCancel ? '#FBECEB' : '#EBF5EE')
                          : '#FFFFFF',
                        color: isCancel ? '#8A2525' : '#073327',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        boxShadow: selectedTargetStatus === st ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {isCancel ? '✕ ' : '→ '} {st}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#5C554D', marginBottom: '0.35rem' }}>
                    Next Allowed Status Transition:
                  </label>
                  <select
                    value={selectedTargetStatus}
                    onChange={(e) => setSelectedTargetStatus(e.target.value as OrderStatus)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #E8DFD1',
                      fontSize: '0.875rem',
                      backgroundColor: '#FFFFFF',
                      color: '#2A2521',
                      outline: 'none',
                    }}
                  >
                    <option value="">Select transition...</option>
                    {validTransitions.map((st) => {
                      const requiresCancel = st === OrderStatus.CANCELLED;
                      const hasPerm = requiresCancel ? canCancel : canUpdate;
                      return (
                        <option key={st} value={st} disabled={!hasPerm}>
                          {st} {!hasPerm ? (requiresCancel ? '(Requires ORDERS.CANCEL)' : '(Requires ORDERS.UPDATE)') : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div style={{ flex: 2, minWidth: '240px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#5C554D', marginBottom: '0.35rem' }}>
                    Notes / Tracking remarks (optional):
                  </label>
                  <input
                    type="text"
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="e.g. Packing station 2 assigned, carrier airway bill generated..."
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.85rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #E8DFD1',
                      fontSize: '0.875rem',
                      backgroundColor: '#FFFFFF',
                      color: '#2A2521',
                      outline: 'none',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!selectedTargetStatus || submitting}
                  style={{
                    padding: '0.6rem 1.35rem',
                    background: selectedTargetStatus === OrderStatus.CANCELLED
                      ? '#8A2525'
                      : 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: !selectedTargetStatus || submitting ? 'not-allowed' : 'pointer',
                    opacity: !selectedTargetStatus || submitting ? 0.6 : 1,
                    fontSize: '0.875rem',
                    boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {submitting ? 'Updating...' : `Transition to ${selectedTargetStatus || '...'}`}
                </button>
              </div>

              {/* Cancellation Reason Requirement */}
              {selectedTargetStatus === OrderStatus.CANCELLED && (
                <div
                  style={{
                    backgroundColor: '#FBECEB',
                    border: '1px solid #F1BCB9',
                    borderRadius: '0.625rem',
                    padding: '1rem',
                  }}
                >
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#8A2525', marginBottom: '0.35rem' }}>
                    Cancellation Reason (Mandatory):
                  </label>
                  <textarea
                    rows={2}
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder="State reason for operational cancellation (e.g. Damaged inventory, address unreachable)..."
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #F1BCB9',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.875rem',
                      outline: 'none',
                      color: '#2A2521',
                    }}
                  />
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: '#8A2525', fontWeight: 600 }}>
                    ⚠️ Cancellation terminates fulfillment. Use the "Refund & Money Return" section below to record and return customer money.
                  </p>
                </div>
              )}

              {transitionError && (
                <div style={{ color: '#8A2525', fontSize: '0.875rem', fontWeight: 600, backgroundColor: '#FBECEB', padding: '0.5rem 0.75rem', borderRadius: '0.375rem', border: '1px solid #F1BCB9' }}>
                  ⚠️ {transitionError}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Operational Payment & Gateway References (Admin Only) */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '1.5rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: '0 0 1rem', fontFamily: 'serif' }}>
            Authorized Operational Payment References
          </h2>

          {order.operationalPayment ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                fontSize: '0.875rem',
              }}
            >
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Payment Provider</span>
                <strong style={{ color: '#073327' }}>{order.operationalPayment.provider}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Payment Status</span>
                <span style={{ color: '#0F5132', fontWeight: 700, backgroundColor: '#EBF5EE', padding: '0.15rem 0.5rem', borderRadius: '4px', border: '1px solid #B8DEC8' }}>
                  {order.operationalPayment.status}
                </span>
              </div>
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Provider Order ID</span>
                <code style={{ backgroundColor: '#FAF4E8', padding: '0.15rem 0.4rem', borderRadius: '0.25rem', border: '1px solid #F1E3CD', color: '#073327', fontSize: '0.8rem' }}>
                  {order.operationalPayment.providerOrderId || 'N/A'}
                </code>
              </div>
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Provider Payment ID</span>
                <code style={{ backgroundColor: '#FAF4E8', padding: '0.15rem 0.4rem', borderRadius: '0.25rem', border: '1px solid #F1E3CD', color: '#073327', fontSize: '0.8rem' }}>
                  {order.operationalPayment.providerPaymentId || 'N/A'}
                </code>
              </div>
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Payment Attempt UUID</span>
                <code style={{ fontSize: '0.75rem', color: '#5C554D' }}>{order.operationalPayment.paymentAttemptId}</code>
              </div>
              <div style={{ backgroundColor: '#FAF8F4', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                <span style={{ color: '#7C7267', fontSize: '0.75rem', display: 'block', fontWeight: 600, marginBottom: '0.2rem' }}>Checkout Session UUID</span>
                <code style={{ fontSize: '0.75rem', color: '#5C554D' }}>{order.operationalPayment.checkoutSessionId}</code>
              </div>
            </div>
          ) : (
            <p style={{ color: '#7C7267', fontSize: '0.875rem' }}>No payment attempt data linked.</p>
          )}
        </div>

        {/* Fulfillment & Shipments Section */}
        {canViewShipping && (
          <div
            id="admin-order-shipments-section"
            style={{
              position: 'relative',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '1rem',
              padding: '1.5rem',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.2} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'serif' }}>
                🚚 Fulfillment &amp; Shipments ({(orderShipments ?? []).length})
              </h2>
              <Link
                to="/admin/shipments"
                style={{ fontSize: '0.8125rem', color: '#073327', fontWeight: 700, textDecoration: 'none' }}
              >
                Go to Shipping Hub →
              </Link>
            </div>

            {loadingShipments && (
              <p style={{ color: '#7C7267', fontSize: '0.875rem' }}>Loading shipment records...</p>
            )}

            {!loadingShipments && (orderShipments ?? []).length === 0 && (
              <p id="admin-no-shipments" style={{ color: '#7C7267', fontSize: '0.875rem', margin: 0 }}>
                No shipments created for this order yet.
              </p>
            )}

            {!loadingShipments && (orderShipments ?? []).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {(orderShipments ?? []).map((shp) => {
                  const badge = getShipmentStatusBadge(shp.status);
                  return (
                    <div
                      key={shp.id}
                      id={`admin-order-shipment-${shp.id}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.85rem 1rem',
                        backgroundColor: '#FAF8F4',
                        borderRadius: '0.625rem',
                        border: '1px solid #E8DFD1',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Link
                            to={`/admin/shipments/${shp.id}`}
                            style={{ fontWeight: 700, fontFamily: 'monospace', color: '#073327', textDecoration: 'none' }}
                          >
                            {shp.shipmentNumber}
                          </Link>
                          <span
                            style={{
                              padding: '0.2rem 0.55rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                          {shp.reconciliationRequired && (
                            <span style={{ fontSize: '0.7rem', color: '#8A2525', backgroundColor: '#FBECEB', padding: '0.15rem 0.45rem', borderRadius: '0.25rem', fontWeight: 700, border: '1px solid #F1BCB9' }}>
                              RECONCILE REQUIRED
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#7C7267', marginTop: '0.3rem' }}>
                          Carrier: {shp.carrierName || shp.carrierCode} • Tracking: {shp.trackingNumber || 'Pending'} • Allocated items: {shp.items?.reduce((s, it) => s + it.quantity, 0) || 0}
                        </div>
                      </div>

                      <Link
                        to={`/admin/shipments/${shp.id}`}
                        style={{
                          padding: '0.4rem 0.85rem',
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          color: '#073327',
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #073327',
                          borderRadius: '0.5rem',
                          textDecoration: 'none',
                          boxShadow: '0 1px 3px rgba(7, 51, 39, 0.05)',
                        }}
                      >
                        Inspect Shipment
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Refund & Money Return Management ── */}
        <div
          id="admin-refund-section"
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFF9F0 0%, #FFFDF8 100%)',
            borderRadius: '1rem',
            padding: '1.5rem',
            border: '2px solid #F0C060',
            boxShadow: '0 4px 20px rgba(176, 112, 0, 0.08)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.15} />

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'serif' }}>
                💰 Refund &amp; Money Return
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#7C7267' }}>
                Record refunds for cancelled or returned orders. All refunds are tracked in the finance ledger.
              </p>
            </div>
            <button
              onClick={() => {
                setShowRefundModal(true);
                setRefundError(null);
                setRefundSuccess(null);
                if (order) loadOrderRefunds(order.id);
              }}
              style={{
                padding: '0.6rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                color: '#FFFFFF',
                background: 'linear-gradient(135deg, #073327 0%, #0F5132 100%)',
                border: 'none',
                borderRadius: '0.625rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.25)',
              }}
            >
              + Process Refund
            </button>
          </div>

          {/* Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {[
              { label: 'Amount Paid', value: formatCurrency(order?.totalAmount ?? 0), color: '#073327', bg: '#E8F4ED' },
              { label: 'Refunds Issued', value: formatCurrency(orderRefunds.reduce((s: number, r: any) => s + (r.amount || 0), 0)), color: '#8A2525', bg: '#FBECEB' },
              { label: 'Net Retained', value: formatCurrency(Math.max(0, (order?.totalAmount ?? 0) - orderRefunds.reduce((s: number, r: any) => s + (r.amount || 0), 0))), color: '#5C554D', bg: '#FAF8F4' },
              { label: 'Refund Count', value: String(orderRefunds.length), color: '#B07000', bg: '#FFF3CD' },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  backgroundColor: stat.bg,
                  borderRadius: '0.75rem',
                  padding: '0.85rem 1rem',
                  border: '1px solid rgba(0,0,0,0.06)',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#7C7267', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{stat.label}</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: stat.color }}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Refund Success Banner */}
          {refundSuccess && (
            <div style={{ backgroundColor: '#E8F4ED', border: '1px solid #B2DFCC', borderRadius: '0.5rem', padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#073327', fontWeight: 600, fontSize: '0.875rem' }}>
              ✅ {refundSuccess}
            </div>
          )}

          {/* Refund History List */}
          {loadingRefunds ? (
            <p style={{ color: '#7C7267', fontSize: '0.875rem' }}>Loading refund records…</p>
          ) : orderRefunds.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', backgroundColor: '#FAF8F4', borderRadius: '0.75rem', border: '1px dashed #D4C8B0' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>💸</div>
              <p style={{ margin: 0, color: '#7C7267', fontSize: '0.875rem' }}>No refunds recorded yet.</p>
              <p style={{ margin: '0.25rem 0 0', color: '#B0A898', fontSize: '0.8rem' }}>Click "Process Refund" to record a refund for this order.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {orderRefunds.map((r: any, idx: number) => (
                <div
                  key={r.id || idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.85rem 1rem',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#073327', fontSize: '0.9rem' }}>
                      {formatCurrency(r.amount || 0)}
                      <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', fontWeight: 600, color: '#7C7267' }}>
                        via {r.notes?.match(/Method: ([^|]+)/)?.[1]?.trim() ?? 'Manual'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#7C7267', marginTop: '0.2rem' }}>
                      {r.reason || 'Refund'} • {r.createdAt ? formatDate(r.createdAt) : 'Just now'}
                    </div>
                    {r.notes && (
                      <div style={{ fontSize: '0.75rem', color: '#B0A898', marginTop: '0.15rem' }}>{r.notes}</div>
                    )}
                  </div>
                  <span
                    style={{
                      padding: '0.2rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: r.status === 'COMPLETED' ? '#E8F4ED' : '#FFF3CD',
                      color: r.status === 'COMPLETED' ? '#073327' : '#B07000',
                      border: `1px solid ${r.status === 'COMPLETED' ? '#B2DFCC' : '#F0C060'}`,
                    }}
                  >
                    {r.status || 'RECORDED'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* ── Refund Modal ── */}
          {showRefundModal && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,0.45)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
              }}
              onClick={(e) => { if (e.target === e.currentTarget) setShowRefundModal(false); }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: '1rem',
                  padding: '2rem',
                  width: '100%',
                  maxWidth: '480px',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                  border: '1px solid #E8DFD1',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#073327', fontFamily: 'serif' }}>
                    💸 Process Refund
                  </h3>
                  <button
                    onClick={() => setShowRefundModal(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.25rem', color: '#7C7267', lineHeight: 1 }}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleProcessRefund}>
                  {/* Refund Type */}
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#073327', marginBottom: '0.4rem' }}>
                      Refund Type
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                      {(['full', 'partial', 'delivery'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setRefundMode(mode)}
                          style={{
                            padding: '0.6rem 0.5rem',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '0.5rem',
                            border: `2px solid ${refundMode === mode ? '#073327' : '#E8DFD1'}`,
                            backgroundColor: refundMode === mode ? '#073327' : '#FFFFFF',
                            color: refundMode === mode ? '#FFFFFF' : '#5C554D',
                            cursor: 'pointer',
                          }}
                        >
                          {mode === 'full' ? '💯 Full' : mode === 'partial' ? '✂️ Partial' : '🚚 Delivery'}
                        </button>
                      ))}
                    </div>
                    <p style={{ margin: '0.4rem 0 0', fontSize: '0.75rem', color: '#7C7267' }}>
                      {refundMode === 'full'
                        ? `Full refund of ${formatCurrency(order?.totalAmount ?? 0)}`
                        : refundMode === 'delivery'
                        ? 'Refund only the delivery charge paid'
                        : 'Enter a custom partial amount below'}
                    </p>
                  </div>

                  {/* Custom Amount */}
                  {refundMode === 'partial' && (
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#073327', marginBottom: '0.4rem' }}>
                        Refund Amount (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        placeholder="Enter amount in Rupees"
                        value={customRefundAmountRupees}
                        onChange={(e) => setCustomRefundAmountRupees(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '0.5rem',
                          border: '1.5px solid #D4C8B0',
                          fontSize: '0.9rem',
                          color: '#2A2521',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  )}

                  {/* Reason */}
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#073327', marginBottom: '0.4rem' }}>
                      Reason
                    </label>
                    <select
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '0.5rem',
                        border: '1.5px solid #D4C8B0',
                        fontSize: '0.875rem',
                        color: '#2A2521',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="Customer Order Cancellation">Customer Order Cancellation</option>
                      <option value="Admin Cancelled Order">Admin Cancelled Order</option>
                      <option value="Product Return">Product Return</option>
                      <option value="Damaged Product">Damaged Product</option>
                      <option value="Wrong Product Delivered">Wrong Product Delivered</option>
                      <option value="Customer Not Satisfied">Customer Not Satisfied</option>
                      <option value="Delivery Failed">Delivery Failed</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Refund Method */}
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#073327', marginBottom: '0.4rem' }}>
                      Refund Method
                    </label>
                    <select
                      value={refundMethod}
                      onChange={(e) => setRefundMethod(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '0.5rem',
                        border: '1.5px solid #D4C8B0',
                        fontSize: '0.875rem',
                        color: '#2A2521',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="PAYMENT_GATEWAY">Payment Gateway (original method)</option>
                      <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                      <option value="STORE_CREDIT">Store Credit / Wallet</option>
                    </select>
                  </div>

                  {/* Reference / Notes */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#073327', marginBottom: '0.4rem' }}>
                      Reference / Notes (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Transaction ID, UTR, or any reference…"
                      value={refundReferenceNotes}
                      onChange={(e) => setRefundReferenceNotes(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '0.5rem',
                        border: '1.5px solid #D4C8B0',
                        fontSize: '0.875rem',
                        color: '#2A2521',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {refundError && (
                    <div style={{ backgroundColor: '#FBECEB', border: '1px solid #F1BCB9', borderRadius: '0.5rem', padding: '0.65rem 0.85rem', marginBottom: '1rem', color: '#8A2525', fontSize: '0.85rem', fontWeight: 600 }}>
                      ⚠️ {refundError}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      type="button"
                      onClick={() => setShowRefundModal(false)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        color: '#5C554D',
                        backgroundColor: '#F5F0E8',
                        border: '1px solid #D4C8B0',
                        borderRadius: '0.625rem',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingRefund}
                      style={{
                        flex: 2,
                        padding: '0.75rem',
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        color: '#FFFFFF',
                        background: submittingRefund ? '#B0A898' : 'linear-gradient(135deg, #073327 0%, #0F5132 100%)',
                        border: 'none',
                        borderRadius: '0.625rem',
                        cursor: submittingRefund ? 'not-allowed' : 'pointer',
                        boxShadow: submittingRefund ? 'none' : '0 2px 8px rgba(7, 51, 39, 0.25)',
                      }}
                    >
                      {submittingRefund ? 'Processing…' : '✓ Record Refund'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* 3.5 Admin Notes Section */}
        <div
          id="admin-order-notes-card"
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '1.5rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'serif' }}>
              📝 Admin Notes (Internal)
            </h2>
            {notesSuccess && (
              <span style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 700, backgroundColor: '#DCFCE7', padding: '0.2rem 0.65rem', borderRadius: '9999px' }}>
                ✓ {notesSuccess}
              </span>
            )}
            {notesError && (
              <span style={{ fontSize: '0.8rem', color: '#DC2626', fontWeight: 700, backgroundColor: '#FEE2E2', padding: '0.2rem 0.65rem', borderRadius: '9999px' }}>
                ⚠️ {notesError}
              </span>
            )}
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.825rem', color: '#7C7267' }}>
            Internal notes for order processing, packaging, or customer support. These notes are not visible to the customer.
          </p>
          <textarea
            id="admin-notes-textarea"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Add internal notes here... (not visible to customer)"
            rows={3}
            disabled={!canUpdate}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '12px',
              border: '1.5px solid #E8DFD1',
              fontSize: '0.875rem',
              resize: 'vertical',
              boxSizing: 'border-box',
              backgroundColor: '#FFFFFF',
              color: '#1C1917',
              outline: 'none',
            }}
          />
          {canUpdate && (
            <button
              type="button"
              id="btn-save-admin-notes"
              disabled={savingNotes}
              onClick={handleSaveNotes}
              style={{
                marginTop: '0.65rem',
                padding: '0.55rem 1.35rem',
                borderRadius: '9999px',
                background: '#FAF7F0',
                border: '1.5px solid #E8DFD1',
                color: '#073327',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: savingNotes ? 'not-allowed' : 'pointer',
                opacity: savingNotes ? 0.7 : 1,
                boxShadow: '0 1px 4px rgba(7, 51, 39, 0.05)',
              }}
            >
              {savingNotes ? 'Saving...' : '💾 Save Note'}
            </button>
          )}
        </div>

        {/* 3.4 Order History Timeline & Audit Trail */}
        <div
          id="admin-order-history-section"
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '1.5rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 1rem', fontFamily: 'serif' }}>
            📋 Order History &amp; Audit Trail
          </h2>

          {order.auditTrail && order.auditTrail.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {order.auditTrail.map((log, idx) => {
                let statusLabel: string | null = null;
                try {
                  if (log.newValue) {
                    const parsed = typeof log.newValue === 'string' ? JSON.parse(log.newValue) : log.newValue;
                    if (parsed?.status) statusLabel = parsed.status;
                  }
                } catch {
                  // silent
                }

                return (
                  <div key={log.id || idx} style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
                    <div
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: statusLabel === OrderStatus.CANCELLED ? '#DC2626' : '#073327',
                        marginTop: '6px',
                        flexShrink: 0,
                        boxShadow: '0 0 0 3px #FAF7F0',
                      }}
                    />
                    <div
                      style={{
                        flex: 1,
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        backgroundColor: '#FAF8F4',
                        border: '1px solid #E8DFD1',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.2rem' }}>
                        <div style={{ fontWeight: 700, color: '#1C1917' }}>
                          {statusLabel ? `Transitioned to ${statusLabel}` : log.action.replace(/_/g, ' ')}
                          {log.actorRole && (
                            <span style={{ fontWeight: 500, color: '#7C7267', fontSize: '0.8rem', marginLeft: '0.4rem' }}>
                              by {log.actorRole}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#7C7267' }}>{formatDate(log.createdAt)}</div>
                      </div>
                      {log.reason && (
                        <div style={{ fontSize: '0.8rem', color: '#5C5549', marginTop: '0.25rem' }}>
                          <strong style={{ color: '#073327' }}>Remarks:</strong> {log.reason}
                        </div>
                      )}
                      {log.newValue && !statusLabel && (
                        <div style={{ color: '#7C7267', marginTop: '0.25rem', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          Payload: {log.newValue}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: '#7C7267', fontSize: '0.875rem', margin: 0 }}>
              No audit records logged for this order.
            </p>
          )}
        </div>
      </div>

      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          header,
          aside,
          nav,
          footer,
          .admin-topbar,
          .admin-sidebar,
          .admin-mobile-toggle,
          #order-detail-back-to-orders,
          #admin-order-back-link,
          #admin-order-print-button,
          #admin-order-view-invoice-link,
          #admin-cancellation-review-card,
          form,
          button,
          input,
          select,
          textarea {
            display: none !important;
          }
          .admin-main-wrapper {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
        }

        /* ── Responsive Line Items ── */
        .admin-order-items-mobile-list {
          display: none;
        }
        .admin-order-items-table-wrapper {
          display: block;
        }

        /* ── Mobile Polish (Phase 6) ── */
        @media (max-width: 640px) {
          #admin-order-detail-page {
            padding: 0.5rem 0.65rem !important;
          }
          .admin-order-items-table-wrapper {
            display: none !important;
          }
          .admin-order-items-mobile-list {
            display: flex !important;
            flex-direction: column !important;
          }
          #admin-order-items-card {
            padding: 0.85rem !important;
            border-radius: 14px !important;
          }
          #admin-order-print-button,
          #admin-order-view-invoice-link {
            min-height: 38px !important;
            padding: 0.35rem 0.75rem !important;
            font-size: 0.78rem !important;
          }
          .admin-order-detail-grid {
            grid-template-columns: 1fr !important;
          }
          button[id^="btn-order-advance-"],
          button[id^="btn-order-ship-"],
          button[id^="btn-order-deliver-"],
          button[id^="btn-order-cancel-"] {
            min-height: 44px !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}

