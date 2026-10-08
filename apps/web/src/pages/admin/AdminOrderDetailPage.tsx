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
  }, [loadOrderDetail]);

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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#073327', margin: 0, letterSpacing: '-0.01em' }}>
                Order {order.orderNumber}
              </h1>
              <p style={{ color: '#6B7260', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
                Internal ID: {order.id} &nbsp;•&nbsp; Placed: {formatDate(order.createdAt)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {linkedInvoiceId && (
                <Link
                  to={`/admin/invoices/${linkedInvoiceId}`}
                  id="admin-order-view-invoice-link"
                  style={{
                    padding: '0.45rem 0.95rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    backgroundColor: '#FAF7F0',
                    color: '#073327',
                    border: '1px solid #E8DFD1',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  🧾 View Invoice
                </Link>
              )}
              <span
                style={{
                  padding: '0.35rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  backgroundColor: order.status === OrderStatus.CANCELLED ? '#FBECEB' : '#EBF5EE',
                  color: order.status === OrderStatus.CANCELLED ? '#8A2525' : '#0F5132',
                  border: `1px solid ${order.status === OrderStatus.CANCELLED ? '#F1BCB9' : '#B8DEC8'}`,
                }}
              >
                Status: {order.status}
              </span>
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
                    ⚠️ Notice: Cancellation terminates order fulfillment. Payment refunding is not performed in this phase.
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

        {/* Customer & Shipping Split */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {/* Customer */}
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
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 0.85rem', fontFamily: 'serif' }}>
              Customer Information
            </h2>
            {order.customer ? (
              <div style={{ fontSize: '0.875rem', lineHeight: '1.6', color: '#374151' }}>
                <p style={{ margin: 0, fontWeight: 700, color: '#2A2521' }}>{order.customer.firstName} {order.customer.lastName}</p>
                <p style={{ margin: 0, color: '#073327', fontWeight: 600 }}>{order.customer.email}</p>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#7C7267' }}>User ID: {order.customer.id}</p>
              </div>
            ) : (
              <p style={{ color: '#7C7267', fontSize: '0.875rem' }}>Guest or deleted account.</p>
            )}
          </div>

          {/* Shipping */}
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
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 0.85rem', fontFamily: 'serif' }}>
              Shipping Snapshot
            </h2>
            {order.shipping ? (
              <div style={{ fontSize: '0.875rem', lineHeight: '1.55', color: '#374151' }}>
                <p style={{ margin: 0, fontWeight: 700, color: '#2A2521' }}>{order.shipping.name}</p>
                {order.shipping.phone && <p style={{ margin: 0, color: '#7C7267' }}>📞 {order.shipping.phone}</p>}
                <p style={{ margin: 0 }}>{order.shipping.line1}</p>
                {order.shipping.line2 && <p style={{ margin: 0 }}>{order.shipping.line2}</p>}
                <p style={{ margin: 0 }}>
                  {[order.shipping.city, order.shipping.state, order.shipping.postalCode].filter(Boolean).join(', ')}
                </p>
                <p style={{ margin: 0, fontWeight: 500 }}>{order.shipping.country || 'IN'}</p>
              </div>
            ) : (
              <p style={{ color: '#7C7267', fontSize: '0.875rem' }}>No shipping snapshot available.</p>
            )}
          </div>
        </div>

        {/* Items Table */}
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
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 1rem', fontFamily: 'serif' }}>
            Line Items ({order.items.length})
          </h2>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E8DFD1', color: '#5C554D', backgroundColor: '#FAF8F4' }}>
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
                    <td style={{ padding: '0.85rem 0.75rem', fontWeight: 700, color: '#073327' }}>
                      {item.productName}
                      {item.variantName && (
                        <span style={{ fontWeight: 400, color: '#7C7267', marginLeft: '0.5rem' }}>
                          ({item.variantName})
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 0.75rem', fontFamily: 'monospace', color: '#5C554D' }}>
                      {item.productSku}
                    </td>
                    <td style={{ padding: '0.85rem 0.75rem', color: '#2A2521' }}>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ padding: '0.85rem 0.75rem', color: '#2A2521', fontWeight: 600 }}>{item.quantity}</td>
                    <td style={{ padding: '0.85rem 0.75rem', textAlign: 'right', fontWeight: 800, color: '#073327' }}>
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '1.25rem',
              borderTop: '1px solid #E8DFD1',
              paddingTop: '1rem',
            }}
          >
            <div style={{ width: '300px', fontSize: '0.875rem', lineHeight: '1.8', backgroundColor: '#FAF8F4', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #E8DFD1' }}>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem', color: '#073327', borderTop: '1px solid #E8DFD1', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                <span>Amount Paid:</span>
                <span style={{ color: '#073327' }}>{formatCurrency(order.totalAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#7C7267', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                <span>Payment Status:</span>
                <span style={{ color: '#0F5132', fontWeight: 700 }}>{order.operationalPayment?.status || 'PAID'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#7C7267', fontSize: '0.8rem' }}>
                <span>Refund Amount:</span>
                <span>{order.status === OrderStatus.CANCELLED ? formatCurrency(order.totalAmount) : '₹0.00'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#7C7267', fontSize: '0.8rem' }}>
                <span>Outstanding:</span>
                <span>₹0.00</span>
              </div>
            </div>
          </div>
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

        {/* Audit Trail History */}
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
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', margin: '0 0 1rem', fontFamily: 'serif' }}>
            Order Audit Trail
          </h2>

          {order.auditTrail && order.auditTrail.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {order.auditTrail.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '0.5rem',
                    backgroundColor: '#FAF8F4',
                    border: '1px solid #E8DFD1',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#2A2521' }}>
                    <span>
                      {log.action} ({log.actorRole})
                    </span>
                    <span style={{ color: '#7C7267', fontWeight: 500 }}>{formatDate(log.createdAt)}</span>
                  </div>
                  {log.reason && (
                    <div style={{ color: '#5C554D', marginTop: '0.35rem' }}>
                      <strong style={{ color: '#073327' }}>Reason:</strong> {log.reason}
                    </div>
                  )}
                  {log.newValue && (
                    <div style={{ color: '#7C7267', marginTop: '0.35rem', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                      Payload: {log.newValue}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#7C7267', fontSize: '0.875rem', margin: 0 }}>
              No audit records logged for this order.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
