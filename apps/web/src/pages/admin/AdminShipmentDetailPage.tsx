import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { shippingApi, isSafeTrackingUrl } from '../../api/shipping.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { useAuth } from '../../auth/AuthContext.js';
import {
  Permissions,
  UserRole,
  ShipmentStatus,
  type AdminShipmentDto,
  type UpdateShipmentStatusInput,
  type CancelShipmentInput,
  type ReconcileShipmentInput,
} from '@vishkaraa/types';
import { getShipmentStatusBadge } from '../OrderDetailPage.js';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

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

function formatPaise(paise: number): string {
  return (paise / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
  });
}

function getNextSuggestedStatuses(current: ShipmentStatus): ShipmentStatus[] {
  switch (current) {
    case ShipmentStatus.CREATED:
      return [ShipmentStatus.PACKING, ShipmentStatus.CANCELLED];
    case ShipmentStatus.PACKING:
      return [ShipmentStatus.PACKED, ShipmentStatus.CANCELLED];
    case ShipmentStatus.PACKED:
      return [ShipmentStatus.READY_TO_SHIP, ShipmentStatus.CANCELLED];
    case ShipmentStatus.READY_TO_SHIP:
      return [ShipmentStatus.SHIPPED, ShipmentStatus.CANCELLED];
    case ShipmentStatus.SHIPPED:
      return [ShipmentStatus.IN_TRANSIT, ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED, ShipmentStatus.DELIVERY_FAILED, ShipmentStatus.LOST];
    case ShipmentStatus.IN_TRANSIT:
      return [ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED, ShipmentStatus.DELIVERY_FAILED, ShipmentStatus.LOST];
    case ShipmentStatus.OUT_FOR_DELIVERY:
      return [ShipmentStatus.DELIVERED, ShipmentStatus.DELIVERY_FAILED];
    case ShipmentStatus.DELIVERY_FAILED:
      return [ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.RTO_INITIATED, ShipmentStatus.DELIVERED];
    case ShipmentStatus.RTO_INITIATED:
      return [ShipmentStatus.RTO_DELIVERED, ShipmentStatus.LOST];
    default:
      return []; // Terminal: DELIVERED, RTO_DELIVERED, CANCELLED, LOST
  }
}

export default function AdminShipmentDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { can } = usePermissions();

  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;
  const canView = isSuperAdmin || can(Permissions.SHIPPING_VIEW);
  const canUpdate = isSuperAdmin || can(Permissions.SHIPPING_UPDATE);
  const canCancel = isSuperAdmin || can(Permissions.SHIPPING_CANCEL);
  const canReconcile = isSuperAdmin || can(Permissions.SHIPPING_RECONCILE);

  const [shipment, setShipment] = useState<AdminShipmentDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  // Status Update Modal state
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [targetStatus, setTargetStatus] = useState<ShipmentStatus | ''>('');
  const [statusReason, setStatusReason] = useState<string>('');
  const [statusLocation, setStatusLocation] = useState<string>('');
  const [statusDesc, setStatusDesc] = useState<string>('');
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Cancellation Modal state
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelConfirmed, setCancelConfirmed] = useState<boolean>(false);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Reconciliation Modal state
  const [showReconcileModal, setShowReconcileModal] = useState<boolean>(false);
  const [reconcileNotes, setReconcileNotes] = useState<string>('');
  const [reconcileTargetStatus, setReconcileTargetStatus] = useState<ShipmentStatus | ''>('');
  const [reconciling, setReconciling] = useState<boolean>(false);
  const [reconcileError, setReconcileError] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!id || !canView) return;
    setLoading(true);
    setError(null);
    try {
      const data = await shippingApi.adminGetShipmentById(id);
      setShipment(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve shipment details';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id, canView]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !targetStatus) return;

    setUpdatingStatus(true);
    setStatusError(null);
    setConflictNotice(null);

    try {
      const input: UpdateShipmentStatusInput = {
        status: targetStatus,
        reason: statusReason.trim() || undefined,
        location: statusLocation.trim() || undefined,
        description: statusDesc.trim() || undefined,
      };
      const updated = await shippingApi.adminUpdateShipmentStatus(id, input);
      setShipment(updated);
      setShowStatusModal(false);
      setTargetStatus('');
      setStatusReason('');
      setStatusLocation('');
      setStatusDesc('');
    } catch (err: unknown) {
      const isConflict =
        (err as { status?: number })?.status === 409 ||
        (err as { statusCode?: number })?.statusCode === 409;
      if (isConflict) {
        setConflictNotice('Notice: Shipment status was modified concurrently. Authoritative state refreshed.');
        void fetchDetail();
        setShowStatusModal(false);
      } else {
        const msg = err instanceof Error ? err.message : 'Status transition failed';
        setStatusError(msg);
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !cancelReason.trim()) {
      setCancelError('Please provide a cancellation reason.');
      return;
    }
    if (!cancelConfirmed) {
      setCancelError('Please confirm the cancellation consequence checkbox.');
      return;
    }

    setCancelling(true);
    setCancelError(null);
    setConflictNotice(null);

    try {
      const input: CancelShipmentInput = {
        reason: cancelReason.trim(),
      };
      const updated = await shippingApi.adminCancelShipment(id, input);
      setShipment(updated);
      setShowCancelModal(false);
      setCancelReason('');
      setCancelConfirmed(false);
    } catch (err: unknown) {
      const isConflict =
        (err as { status?: number })?.status === 409 ||
        (err as { statusCode?: number })?.statusCode === 409;
      if (isConflict) {
        setConflictNotice('Notice: Shipment was modified concurrently. Authoritative state refreshed.');
        void fetchDetail();
        setShowCancelModal(false);
      } else {
        const msg = err instanceof Error ? err.message : 'Cancellation failed';
        setCancelError(msg);
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleReconcileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !reconcileNotes.trim()) {
      setReconcileError('Please provide operational reconciliation notes (minimum 5 characters).');
      return;
    }

    setReconciling(true);
    setReconcileError(null);

    try {
      const input: ReconcileShipmentInput = {
        notes: reconcileNotes.trim(),
        targetStatus: reconcileTargetStatus ? reconcileTargetStatus : undefined,
      };
      const updated = await shippingApi.adminReconcileShipment(id, input);
      setShipment(updated);
      setShowReconcileModal(false);
      setReconcileNotes('');
      setReconcileTargetStatus('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Reconciliation resolution failed';
      setReconcileError(msg);
    } finally {
      setReconciling(false);
    }
  };

  if (!canView) {
    return (
      <main
        id="admin-shipment-detail-unauthorized"
        style={{
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f9fafb',
          fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
        }}
      >
        <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: '#ffffff', borderRadius: '0.75rem', border: '1px solid #fee2e2' }}>
          <h1 style={{ color: '#991b1b', fontSize: '1.25rem', fontWeight: 700 }}>Access Denied</h1>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: '0.5rem 0 1.5rem 0' }}>
            Requires <code>SHIPPING.VIEW</code> permission.
          </p>
          <Link to="/admin/shipments" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none' }}>
            ← Back to Shipments
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <div id="admin-shipment-detail-loading" style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
        Loading operational shipment detail...
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <main style={{ padding: '2rem 1.5rem', maxWidth: '800px', margin: '0 auto' }}>
        <Link to="/admin/shipments" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none' }}>
          ← Back to Shipments
        </Link>
        <div
          id="admin-shipment-detail-error"
          role="alert"
          style={{
            marginTop: '1rem',
            padding: '1.5rem',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '0.75rem',
            border: '1px solid #fecaca',
          }}
        >
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 0.5rem 0' }}>
            Shipment Not Found
          </h2>
          <p style={{ margin: 0, fontSize: '0.875rem' }}>{error || 'The requested shipment does not exist.'}</p>
        </div>
      </main>
    );
  }

  const badge = getShipmentStatusBadge(shipment.status);
  const isPostDispatch = [
    ShipmentStatus.SHIPPED,
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.RTO_INITIATED,
    ShipmentStatus.RTO_DELIVERED,
    ShipmentStatus.CANCELLED,
    ShipmentStatus.LOST,
  ].includes(shipment.status);

  return (
    <main
      id="admin-shipment-detail-page"
      style={{
        minHeight: '85vh',
        backgroundColor: '#FAF8F4',
        padding: '2.5rem 1.5rem',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {/* Navigation Breadcrumb */}
        <div style={{ marginBottom: '1.5rem' }}>
          <Link
            to="/admin/shipments"
            id="shipment-detail-back-to-shipments"
            aria-label="Return to Shipments list"
            style={{
              color: '#073327',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: 600,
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
            ← Back to All Shipments
          </Link>
        </div>

        {/* Concurrency conflict banner */}
        {conflictNotice && (
          <div
            id="shipment-conflict-alert"
            role="alert"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FFFBEB',
              color: '#92400E',
              borderRadius: '16px',
              border: '1px solid #FDE68A',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            ⚠️ {conflictNotice}
          </div>
        )}

        {/* Reconciliation Warning Banner */}
        {shipment.reconciliationRequired && (
          <div
            id="shipment-reconciliation-alert"
            role="alert"
            style={{
              position: 'relative',
              padding: '1.5rem',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '20px',
              color: '#9F1239',
              marginBottom: '1.75rem',
              boxShadow: '0 4px 16px rgba(159, 18, 57, 0.04)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <strong style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: "'Playfair Display', Georgia, serif" }}>
                  ⚠️ Operational Reconciliation Required
                </strong>
                <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.875rem', color: '#9F1239' }}>
                  {shipment.reconciliationNotes || 'This shipment encountered a carrier status discrepancy or terminal conflict.'}
                </p>
              </div>
              {canReconcile && (
                <button
                  id="reconcile-shipment-btn"
                  onClick={() => setShowReconcileModal(true)}
                  style={{
                    backgroundColor: '#991B1B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    minHeight: '38px',
                    boxShadow: '0 2px 8px rgba(153, 27, 27, 0.25)',
                  }}
                >
                  Resolve Reconciliation
                </button>
              )}
            </div>
          </div>
        )}

        {/* Header Card */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            padding: '1.75rem 2rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 24px rgba(7, 51, 39, 0.04)',
            marginBottom: '1.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <ArtisanalFoliageCorner size={32} opacity={0.3} />

          <div>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#073327', letterSpacing: '0.06em', fontWeight: 700 }}>
              Operational Shipment Reference
            </span>
            <h1
              id="shipment-heading"
              style={{
                fontSize: '1.875rem',
                fontWeight: 800,
                color: '#073327',
                margin: '0.35rem 0',
                fontFamily: 'monospace',
                letterSpacing: '-0.02em',
              }}
            >
              {shipment.shipmentNumber}
            </h1>
            <div style={{ fontSize: '0.875rem', color: '#667085', marginTop: '0.25rem' }}>
              Order Reference:{' '}
              <Link
                to={`/admin/orders/${shipment.orderId}`}
                style={{ color: '#C48B28', fontWeight: 700, textDecoration: 'none' }}
              >
                {shipment.orderId}
              </Link>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
            <span
              id="shipment-detail-status-badge"
              style={{
                padding: '0.35rem 1rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 700,
                backgroundColor: badge.bg,
                color: badge.color,
                border: `1px solid ${badge.border}`,
              }}
            >
              {badge.label}
            </span>

            {/* Operational Action Buttons */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {canUpdate && (
                <button
                  id="admin-update-status-btn"
                  onClick={() => setShowStatusModal(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#073327',
                    backgroundColor: '#FAF8F4',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    minHeight: '38px',
                    boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  Update Status
                </button>
              )}
              {canCancel && !isPostDispatch && (
                <button
                  id="admin-cancel-shipment-btn"
                  onClick={() => setShowCancelModal(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#991B1B',
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    minHeight: '38px',
                  }}
                >
                  Cancel Shipment
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Overview Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.5rem',
            marginBottom: '1.75rem',
          }}
        >
          {/* Logistics Courier Details */}
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '20px',
              padding: '1.5rem',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.03)',
            }}
          >
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#073327', marginBottom: '1rem', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Logistics &amp; Courier
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.875rem' }}>
              <div>
                <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>Carrier / Partner</span>
                <strong style={{ color: '#073327' }}>{shipment.carrierName} ({shipment.carrierCode})</strong>
              </div>
              <div>
                <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>Service Type</span>
                <span style={{ color: '#1F2937' }}>{shipment.serviceType || 'Standard Ground'}</span>
              </div>
              <div>
                <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>Tracking Number</span>
                <strong style={{ color: '#073327', fontFamily: 'monospace' }}>
                  {shipment.trackingNumber || 'None'}
                </strong>
                {isSafeTrackingUrl(shipment.labelUrl) && (
                  <div style={{ marginTop: '0.25rem' }}>
                    <a
                      href={shipment.labelUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      id="admin-tracking-link"
                      style={{ color: '#C48B28', fontSize: '0.8125rem', textDecoration: 'underline', fontWeight: 600 }}
                    >
                      Open Carrier Portal ↗
                    </a>
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', borderTop: '1px solid #E8DFD1', paddingTop: '0.75rem' }}>
                <div>
                  <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>Weight</span>
                  <span style={{ fontWeight: 600, color: '#073327' }}>{shipment.weightGrams} g</span>
                </div>
                <div>
                  <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>Payment</span>
                  <span style={{ fontWeight: 600, color: '#073327' }}>{shipment.isCod ? `COD (${formatPaise(shipment.codAmountPaise)})` : 'Prepaid'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Timestamps & Lifecycle Card */}
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '20px',
              padding: '1.5rem',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.03)',
            }}
          >
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#073327', marginBottom: '1rem', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Lifecycle Timestamps
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.8125rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #FAF8F4' }}>
                <span style={{ color: '#667085' }}>Created:</span>
                <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(shipment.createdAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #FAF8F4' }}>
                <span style={{ color: '#667085' }}>Packed:</span>
                <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(shipment.packedAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #FAF8F4' }}>
                <span style={{ color: '#667085' }}>Dispatched:</span>
                <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(shipment.shippedAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #FAF8F4' }}>
                <span style={{ color: '#667085' }}>Out For Delivery:</span>
                <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(shipment.outForDeliveryAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #FAF8F4' }}>
                <span style={{ color: '#667085' }}>Delivered:</span>
                <span style={{ color: '#073327', fontWeight: 600 }}>{formatDate(shipment.deliveredAt)}</span>
              </div>
              {shipment.cancelledAt && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', color: '#991B1B', fontWeight: 600 }}>
                  <span>Cancelled ({shipment.cancelReason}):</span>
                  <span>{formatDate(shipment.cancelledAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Allocated Items Card */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            padding: '1.75rem 2rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 24px rgba(7, 51, 39, 0.04)',
            marginBottom: '1.75rem',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.25} />

          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#073327', marginBottom: '1.25rem', fontFamily: "'Playfair Display', Georgia, serif" }}>
            Allocated Order Items ({shipment.items?.reduce((s, it) => s + it.quantity, 0) || 0})
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {shipment.items && shipment.items.length > 0 ? (
              shipment.items.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '16px',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#073327' }}>{it.productName}</div>
                    <div style={{ fontSize: '0.8rem', color: '#667085', marginTop: '0.15rem' }}>
                      {it.variantName && <span>Variant: {it.variantName} • </span>}
                      <span>SKU: {it.productSku}</span> • <span style={{ fontFamily: 'monospace' }}>Item ID: {it.orderItemId}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: '#073327' }}>
                      {it.quantity} unit(s)
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: '#667085', fontSize: '0.875rem' }}>No item allocations recorded.</p>
            )}
          </div>
        </div>

        {/* Event History / Timeline (No Raw Payloads) */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            padding: '1.75rem 2rem',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 24px rgba(7, 51, 39, 0.04)',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.25} />

          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#073327', marginBottom: '1.25rem', fontFamily: "'Playfair Display', Georgia, serif" }}>
            Telemetry &amp; Audit Events ({shipment.events?.length || 0})
          </h2>

          {shipment.events && shipment.events.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {shipment.events.map((evt) => {
                const eventBadge = getShipmentStatusBadge(evt.status);
                return (
                  <div
                    key={evt.id}
                    id={`event-${evt.id}`}
                    style={{
                      padding: '0.875rem 1.25rem',
                      borderRadius: '16px',
                      border: '1px solid #E8DFD1',
                      backgroundColor: evt.isStale ? '#FAF8F4' : '#FFFFFF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '0.15rem 0.55rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: eventBadge.bg,
                            color: eventBadge.color,
                            border: `1px solid ${eventBadge.border}`,
                          }}
                        >
                          {eventBadge.label}
                        </span>
                        {evt.isStale && (
                          <span style={{ fontSize: '0.7rem', color: '#667085', backgroundColor: '#FAF8F4', padding: '0.15rem 0.45rem', borderRadius: '9999px', border: '1px solid #E8DFD1' }}>
                            Stale Telemetry
                          </span>
                        )}
                        {evt.location && (
                          <span style={{ fontSize: '0.8rem', color: '#073327', fontWeight: 600 }}>
                            📍 {evt.location}
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: '#1F2937' }}>
                        {evt.description}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#667085', whiteSpace: 'nowrap' }}>
                      {formatDate(evt.eventTimestamp)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: '#667085', fontSize: '0.875rem', margin: 0 }}>
              No telemetry events recorded yet.
            </p>
          )}
        </div>

        {/* Update Status Modal */}
        {showStatusModal && (
          <div
            id="status-update-modal"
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
              zIndex: 50,
              padding: '1rem',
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

              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#073327',
                  margin: '0 0 1.25rem 0',
                  fontFamily: "'Playfair Display', Georgia, serif",
                }}
              >
                Update Shipment Status
              </h2>

              {statusError && (
                <div
                  id="status-update-error"
                  role="alert"
                  style={{
                    backgroundColor: '#FEF2F2',
                    color: '#991B1B',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem',
                    border: '1px solid #FECACA',
                  }}
                >
                  {statusError}
                </div>
              )}

              <form onSubmit={(e) => { void handleStatusSubmit(e); }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label htmlFor="select-target-status" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Target Status *
                  </label>
                  <select
                    id="select-target-status"
                    required
                    value={targetStatus}
                    onChange={(e) => setTargetStatus(e.target.value as ShipmentStatus)}
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', backgroundColor: '#FFFFFF', color: '#1F2937' }}
                  >
                    <option value="">Select Target Status</option>
                    {getNextSuggestedStatuses(shipment.status).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                    <optgroup label="Other Canonical Statuses">
                      {Object.values(ShipmentStatus)
                        .filter((st) => !getNextSuggestedStatuses(shipment.status).includes(st))
                        .map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label htmlFor="input-status-reason" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Reason / Notes
                  </label>
                  <input
                    id="input-status-reason"
                    type="text"
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="e.g. Scanned at regional distribution center"
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label htmlFor="input-status-location" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Location (Optional)
                  </label>
                  <input
                    id="input-status-location"
                    type="text"
                    value={statusLocation}
                    onChange={(e) => setStatusLocation(e.target.value)}
                    placeholder="e.g. Bengaluru Hub, KA"
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label htmlFor="input-status-desc" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Public Milestone Description
                  </label>
                  <input
                    id="input-status-desc"
                    type="text"
                    value={statusDesc}
                    onChange={(e) => setStatusDesc(e.target.value)}
                    placeholder="e.g. Package arrived at local sorting hub"
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => { setShowStatusModal(false); setStatusError(null); }}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#FFFFFF',
                      color: '#073327',
                      border: '1px solid #E8DFD1',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                      minHeight: '40px',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="confirm-update-status-btn"
                    disabled={updatingStatus}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#073327',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '9999px',
                      cursor: updatingStatus ? 'not-allowed' : 'pointer',
                      minHeight: '40px',
                      boxShadow: '0 2px 8px rgba(7, 51, 39, 0.2)',
                    }}
                  >
                    {updatingStatus ? 'Transitioning…' : 'Apply Transition'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Cancellation Modal */}
        {showCancelModal && (
          <div
            id="cancellation-modal"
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
              zIndex: 50,
              padding: '1rem',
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

              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#991B1B',
                  margin: '0 0 0.5rem 0',
                  fontFamily: "'Playfair Display', Georgia, serif",
                }}
              >
                Cancel Shipment
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#4B5563', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                Cancelling this shipment is terminal. Line item allocations will be released back to the order unfulfilled inventory pool.
              </p>

              {cancelError && (
                <div
                  id="cancellation-error"
                  role="alert"
                  style={{
                    backgroundColor: '#FEF2F2',
                    color: '#991B1B',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem',
                    border: '1px solid #FECACA',
                  }}
                >
                  {cancelError}
                </div>
              )}

              <form onSubmit={(e) => { void handleCancelSubmit(e); }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label htmlFor="input-cancel-reason" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Cancellation Reason (Minimum 3 characters) *
                  </label>
                  <textarea
                    id="input-cancel-reason"
                    required
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Enter authoritative cancellation reason..."
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <input
                    id="confirm-cancel-checkbox"
                    type="checkbox"
                    checked={cancelConfirmed}
                    onChange={(e) => setCancelConfirmed(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#073327' }}
                  />
                  <label htmlFor="confirm-cancel-checkbox" style={{ fontSize: '0.8125rem', color: '#073327', fontWeight: 500 }}>
                    I understand that this action releases inventory and cannot be undone.
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => { setShowCancelModal(false); setCancelError(null); }}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#FFFFFF',
                      color: '#073327',
                      border: '1px solid #E8DFD1',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                      minHeight: '40px',
                    }}
                  >
                    Keep Shipment
                  </button>
                  <button
                    type="submit"
                    id="confirm-cancel-shipment-btn"
                    disabled={cancelling}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#991B1B',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '9999px',
                      cursor: cancelling ? 'not-allowed' : 'pointer',
                      minHeight: '40px',
                      boxShadow: '0 2px 8px rgba(153, 27, 27, 0.25)',
                    }}
                  >
                    {cancelling ? 'Cancelling…' : 'Confirm Cancellation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reconciliation Modal */}
        {showReconcileModal && (
          <div
            id="reconcile-modal"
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
              zIndex: 50,
              padding: '1rem',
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

              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#073327',
                  margin: '0 0 0.5rem 0',
                  fontFamily: "'Playfair Display', Georgia, serif",
                }}
              >
                Resolve Operational Discrepancy
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#4B5563', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                Provide operational notes verifying customer delivery or carrier resolution to clear this flag.
              </p>

              {reconcileError && (
                <div
                  id="reconcile-error"
                  role="alert"
                  style={{
                    backgroundColor: '#FEF2F2',
                    color: '#991B1B',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem',
                    border: '1px solid #FECACA',
                  }}
                >
                  {reconcileError}
                </div>
              )}

              <form onSubmit={(e) => { void handleReconcileSubmit(e); }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label htmlFor="input-reconcile-notes" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Resolution Notes (Required, min 5 characters) *
                  </label>
                  <textarea
                    id="input-reconcile-notes"
                    required
                    rows={3}
                    value={reconcileNotes}
                    onChange={(e) => setReconcileNotes(e.target.value)}
                    placeholder="e.g. Verified delivery POD with courier manager"
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label htmlFor="select-reconcile-status" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Status Override (Optional)
                  </label>
                  <select
                    id="select-reconcile-status"
                    value={reconcileTargetStatus}
                    onChange={(e) => setReconcileTargetStatus(e.target.value as ShipmentStatus | '')}
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', backgroundColor: '#FFFFFF', color: '#1F2937' }}
                  >
                    <option value="">Retain Current Status ({shipment.status})</option>
                    <option value={ShipmentStatus.DELIVERED}>Force DELIVERED (Confirmed)</option>
                    <option value={ShipmentStatus.LOST}>Force LOST (Investigated)</option>
                    <option value={ShipmentStatus.RTO_DELIVERED}>Force RTO_DELIVERED</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => { setShowReconcileModal(false); setReconcileError(null); }}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#FFFFFF',
                      color: '#073327',
                      border: '1px solid #E8DFD1',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                      minHeight: '40px',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="confirm-reconcile-shipment-btn"
                    disabled={reconciling}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#073327',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '9999px',
                      cursor: reconciling ? 'not-allowed' : 'pointer',
                      minHeight: '40px',
                      boxShadow: '0 2px 8px rgba(7, 51, 39, 0.2)',
                    }}
                  >
                    {reconciling ? 'Resolving…' : 'Record Resolution'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
