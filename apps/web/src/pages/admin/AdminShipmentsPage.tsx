import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { shippingApi, isSafeTrackingUrl } from '../../api/shipping.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { useAuth } from '../../auth/AuthContext.js';
import {
  Permissions,
  UserRole,
  ShipmentStatus,
  type AdminShipmentDto,
  type CreateShipmentInput,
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

export default function AdminShipmentsPage(): React.ReactElement {
  const { user } = useAuth();
  const { can } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();

  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;
  const canView = isSuperAdmin || can(Permissions.SHIPPING_VIEW);
  const canCreate = isSuperAdmin || can(Permissions.SHIPPING_CREATE);
  const canReconcile = isSuperAdmin || can(Permissions.SHIPPING_RECONCILE);

  // Filter state synced with URL where applicable
  const [activeTab, setActiveTab] = useState<'all' | 'reconciliation'>(
    searchParams.get('tab') === 'reconciliation' ? 'reconciliation' : 'all',
  );
  const [page, setPage] = useState<number>(Number(searchParams.get('page')) || 1);
  const [limit] = useState<number>(20);
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | ''>(
    (searchParams.get('status') as ShipmentStatus) || '',
  );
  const [carrierFilter, setCarrierFilter] = useState<string>(searchParams.get('carrierCode') || '');
  const [trackingFilter, setTrackingFilter] = useState<string>(searchParams.get('trackingNumber') || '');
  const [orderIdFilter, setOrderIdFilter] = useState<string>(searchParams.get('orderId') || '');
  const [searchFilter, setSearchFilter] = useState<string>(searchParams.get('search') || '');

  // Data state
  const [shipments, setShipments] = useState<AdminShipmentDto[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Create Shipment Modal state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [createOrderId, setCreateOrderId] = useState<string>('');
  const [createOrderItemId, setCreateOrderItemId] = useState<string>('');
  const [createQuantity, setCreateQuantity] = useState<number>(1);
  const [createCarrierName, setCreateCarrierName] = useState<string>('Delhivery');
  const [createCarrierCode, setCreateCarrierCode] = useState<string>('DELHIVERY');
  const [createTrackingNumber, setCreateTrackingNumber] = useState<string>('');
  const [createWeightGrams, setCreateWeightGrams] = useState<number>(500);
  const [creating, setCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchShipments = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);

    try {
      if (activeTab === 'reconciliation' && canReconcile) {
        const res = await shippingApi.adminGetReconciliationQueue({ page, limit });
        const anyRes: any = res;
        const list = Array.isArray(anyRes) ? anyRes : Array.isArray(anyRes?.data) ? anyRes.data : [];
        const totalCount = anyRes && typeof anyRes.total === 'number' ? anyRes.total : list.length;
        setShipments(list);
        setTotal(totalCount);
      } else {
        const res = await shippingApi.adminListShipments({
          page,
          limit,
          status: statusFilter || undefined,
          carrierCode: carrierFilter || undefined,
          trackingNumber: trackingFilter || undefined,
          orderId: orderIdFilter || undefined,
          search: searchFilter || undefined,
          reconciliationRequired: activeTab === 'reconciliation' ? true : undefined,
        });
        const anyRes: any = res;
        const list = Array.isArray(anyRes)
          ? anyRes
          : Array.isArray(anyRes?.data)
            ? anyRes.data
            : [];
        const totalCount = anyRes && typeof anyRes.total === 'number'
          ? anyRes.total
          : list.length;
        setShipments(list);
        setTotal(totalCount);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve shipments';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [
    canView,
    activeTab,
    canReconcile,
    page,
    limit,
    statusFilter,
    carrierFilter,
    trackingFilter,
    orderIdFilter,
    searchFilter,
  ]);

  useEffect(() => {
    void fetchShipments();
  }, [fetchShipments]);

  const handleTabChange = (tab: 'all' | 'reconciliation') => {
    setActiveTab(tab);
    setPage(1);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('tab', tab);
      p.set('page', '1');
      return p;
    });
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatusFilter('');
    setCarrierFilter('');
    setTrackingFilter('');
    setOrderIdFilter('');
    setSearchFilter('');
    setPage(1);
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createOrderId.trim() || !createOrderItemId.trim() || createQuantity < 1) {
      setCreateError('Please provide a valid Order ID, Order Item ID, and Quantity >= 1.');
      return;
    }

    setCreating(true);
    setCreateError(null);

    try {
      const input: CreateShipmentInput = {
        orderId: createOrderId.trim(),
        carrierName: createCarrierName.trim() || undefined,
        carrierCode: createCarrierCode.trim() || undefined,
        trackingNumber: createTrackingNumber.trim() || undefined,
        weightGrams: createWeightGrams > 0 ? createWeightGrams : 500,
        items: [
          {
            orderItemId: createOrderItemId.trim(),
            quantity: createQuantity,
          },
        ],
      };
      await shippingApi.adminCreateShipment(input);
      setShowCreateModal(false);
      setCreateOrderId('');
      setCreateOrderItemId('');
      setCreateQuantity(1);
      setCreateTrackingNumber('');
      void fetchShipments();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Shipment creation failed';
      setCreateError(msg);
    } finally {
      setCreating(false);
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  if (!canView) {
    return (
      <main
        id="admin-shipments-unauthorized"
        style={{
          minHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          backgroundColor: '#f9fafb',
          fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            backgroundColor: '#ffffff',
            borderRadius: '0.75rem',
            padding: '2rem',
            border: '1px solid #fee2e2',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔒</div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#991b1b', marginBottom: '0.5rem' }}>
            Access Denied
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#4b5563', marginBottom: '1.5rem' }}>
            You do not possess the <code>SHIPPING.VIEW</code> permission required to access platform fulfillment records.
          </p>
          <Link
            to="/admin"
            style={{
              display: 'inline-block',
              padding: '0.5rem 1rem',
              backgroundColor: '#059669',
              color: '#ffffff',
              borderRadius: '0.375rem',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            ← Return to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      id="admin-shipments-page"
      style={{
        minHeight: '85vh',
        backgroundColor: '#FAF8F4',
        padding: '2.5rem 1.5rem',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Navigation Breadcrumb */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <Link
            to="/admin"
            id="shipments-back-to-dashboard"
            aria-label="Return to Admin Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 1rem',
              backgroundColor: '#FFFFFF',
              color: '#073327',
              border: '1px solid #E8DFD1',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
            }}
          >
            ← Admin Dashboard
          </Link>
          {canCreate && (
            <button
              id="admin-create-shipment-btn"
              onClick={() => setShowCreateModal(true)}
              style={{
                backgroundColor: '#073327',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '0.55rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
                minHeight: '40px',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
              }}
            >
              + Create Shipment
            </button>
          )}
        </div>

        {/* Page Header */}
        <div style={{ marginBottom: '2rem' }}>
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
            🚚 Logistics &amp; Fulfillment
          </div>
          <h1
            id="admin-shipments-heading"
            style={{
              fontSize: '1.875rem',
              fontWeight: 800,
              color: '#073327',
              margin: '0 0 0.35rem 0',
              fontFamily: "'Playfair Display', Georgia, serif",
              letterSpacing: '-0.02em',
            }}
          >
            Shipment Management
          </h1>
          <p style={{ color: '#667085', fontSize: '0.875rem', margin: 0 }}>
            Monitor courier dispatch, tracking status, line allocations, and reconciliation queue
          </p>
        </div>

        {/* Tab Controls (All vs Reconciliation) */}
        {canReconcile && (
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #E8DFD1', paddingBottom: '0.25rem' }}>
            <button
              id="tab-all-shipments"
              onClick={() => handleTabChange('all')}
              style={{
                padding: '0.625rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                border: 'none',
                borderBottom: activeTab === 'all' ? '2px solid #073327' : '2px solid transparent',
                backgroundColor: 'transparent',
                color: activeTab === 'all' ? '#073327' : '#667085',
                cursor: 'pointer',
              }}
            >
              All Shipments
            </button>
            <button
              id="tab-reconciliation-queue"
              onClick={() => handleTabChange('reconciliation')}
              style={{
                padding: '0.625rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                border: 'none',
                borderBottom: activeTab === 'reconciliation' ? '2px solid #991B1B' : '2px solid transparent',
                backgroundColor: 'transparent',
                color: activeTab === 'reconciliation' ? '#991B1B' : '#667085',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              ⚠️ Reconciliation Queue
            </button>
          </div>
        )}

        {/* Filter Bar (Only on 'all' tab) */}
        {activeTab === 'all' && (
          <form
            onSubmit={handleFilterSubmit}
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              padding: '1.5rem',
              borderRadius: '20px',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 16px rgba(7, 51, 39, 0.03)',
              marginBottom: '1.75rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              alignItems: 'end',
            }}
          >
            <div>
              <label htmlFor="filter-status" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem', letterSpacing: '0.04em' }}>
                Status
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ShipmentStatus | '')}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  fontSize: '0.875rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                }}
              >
                <option value="">All Statuses</option>
                {Object.values(ShipmentStatus).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-carrier" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem', letterSpacing: '0.04em' }}>
                Carrier Code
              </label>
              <input
                id="filter-carrier"
                type="text"
                placeholder="e.g. DELHIVERY, BLUEDART"
                value={carrierFilter}
                onChange={(e) => setCarrierFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  fontSize: '0.875rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label htmlFor="filter-tracking" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem', letterSpacing: '0.04em' }}>
                Tracking Number
              </label>
              <input
                id="filter-tracking"
                type="text"
                placeholder="Search tracking..."
                value={trackingFilter}
                onChange={(e) => setTrackingFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  fontSize: '0.875rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label htmlFor="filter-order" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.35rem', letterSpacing: '0.04em' }}>
                Order ID
              </label>
              <input
                id="filter-order"
                type="text"
                placeholder="Order UUID..."
                value={orderIdFilter}
                onChange={(e) => setOrderIdFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  fontSize: '0.875rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="submit"
                id="filter-submit-btn"
                style={{
                  flex: 1,
                  padding: '0.625rem 1.25rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  backgroundColor: '#073327',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                  minHeight: '44px',
                  boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                }}
              >
                Filter
              </button>
              <button
                type="button"
                id="filter-reset-btn"
                onClick={handleResetFilters}
                style={{
                  padding: '0.625rem 1.15rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  backgroundColor: '#FAF8F4',
                  color: '#073327',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                  minHeight: '44px',
                }}
              >
                Reset
              </button>
            </div>
          </form>
        )}

        {/* Loading state */}
        {loading && (
          <div
            id="admin-shipments-loading"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '24px',
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
              color: '#667085',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 20px rgba(7, 51, 39, 0.03)',
            }}
          >
            <div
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
            <p style={{ marginTop: '0.85rem', fontSize: '0.875rem', fontWeight: 500, color: '#073327' }}>Loading shipment data...</p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div
            id="admin-shipments-error"
            role="alert"
            style={{
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
              padding: '1.25rem',
              borderRadius: '16px',
              border: '1px solid #FECACA',
              marginBottom: '1.5rem',
            }}
          >
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && shipments.length === 0 && (
          <div
            id="admin-shipments-empty"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '24px',
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
              color: '#667085',
              border: '1px solid #E8DFD1',
              boxShadow: '0 4px 20px rgba(7, 51, 39, 0.03)',
            }}
          >
            <div style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>📦</div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#073327', margin: '0 0 0.35rem 0', fontFamily: "'Playfair Display', Georgia, serif" }}>
              No shipments found
            </h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: '#667085' }}>
              {activeTab === 'reconciliation'
                ? 'No shipments currently require operational reconciliation.'
                : 'No shipments match the selected criteria.'}
            </p>
          </div>
        )}

        {/* Shipment Table */}
        {!loading && !error && shipments.length > 0 && (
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

            <div style={{ overflowX: 'auto' }}>
              <table
                id="admin-shipments-table"
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left',
                  fontSize: '0.875rem',
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1px solid #E8DFD1' }}>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Shipment Number</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Status</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Carrier</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Tracking Number</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Items</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Created</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((shp) => {
                    const badge = getShipmentStatusBadge(shp.status);
                    return (
                      <tr
                        key={shp.id}
                        id={`shipment-row-${shp.id}`}
                        style={{
                          borderBottom: '1px solid #E8DFD1',
                          backgroundColor: shp.reconciliationRequired ? '#FFFBEB' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '0.875rem 1.25rem', fontWeight: 700, fontFamily: 'monospace' }}>
                          <Link
                            to={`/admin/shipments/${shp.id}`}
                            style={{ color: '#073327', textDecoration: 'none' }}
                          >
                            {shp.shipmentNumber}
                          </Link>
                          {shp.reconciliationRequired && (
                            <div style={{ marginTop: '0.25rem' }}>
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  backgroundColor: '#FEF2F2',
                                  color: '#991B1B',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '9999px',
                                  border: '1px solid #FECACA',
                                }}
                              >
                                ⚠️ RECONCILE
                              </span>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <span
                            style={{
                              padding: '0.25rem 0.65rem',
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
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#1F2937', fontWeight: 500 }}>
                          {shp.carrierName || shp.carrierCode}
                          {shp.serviceType && <span style={{ color: '#667085', fontSize: '0.75rem', display: 'block' }}>{shp.serviceType}</span>}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', fontFamily: 'monospace' }}>
                          {shp.trackingNumber ? (
                            isSafeTrackingUrl(shp.labelUrl) ? (
                              <a
                                href={shp.labelUrl!}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#C48B28', textDecoration: 'underline', fontWeight: 600 }}
                              >
                                {shp.trackingNumber} ↗
                              </a>
                            ) : (
                              shp.trackingNumber
                            )
                          ) : (
                            <span style={{ color: '#A0AEC0' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#4B5563' }}>
                          {shp.items && shp.items.length > 0
                            ? `${shp.items.length} item(s) (${shp.items.reduce((acc, it) => acc + it.quantity, 0)} units)`
                            : '—'}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#667085', fontSize: '0.8125rem' }}>
                          {formatDate(shp.createdAt)}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', textAlign: 'right' }}>
                          <Link
                            to={`/admin/shipments/${shp.id}`}
                            id={`view-shipment-${shp.id}`}
                            style={{
                              padding: '0.4rem 0.95rem',
                              fontSize: '0.8125rem',
                              fontWeight: 600,
                              color: '#073327',
                              backgroundColor: '#FAF8F4',
                              border: '1px solid #E8DFD1',
                              borderRadius: '9999px',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              minHeight: '34px',
                            }}
                          >
                            View Detail
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem 1.5rem',
                borderTop: '1px solid #E8DFD1',
                backgroundColor: '#FAF8F4',
                fontSize: '0.875rem',
                color: '#667085',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                Showing <strong>{shipments.length}</strong> of <strong>{total}</strong> shipments
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  id="admin-shipments-prev-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    backgroundColor: page <= 1 ? '#FAF8F4' : '#FFFFFF',
                    color: page <= 1 ? '#A0AEC0' : '#073327',
                    cursor: page <= 1 ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    minHeight: '38px',
                  }}
                >
                  Previous
                </button>
                <span style={{ fontWeight: 600, color: '#073327', padding: '0 0.5rem' }}>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>
                <button
                  id="admin-shipments-next-btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    backgroundColor: page >= totalPages ? '#FAF8F4' : '#FFFFFF',
                    color: page >= totalPages ? '#A0AEC0' : '#073327',
                    cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    minHeight: '38px',
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Shipment Modal */}
        {showCreateModal && (
          <div
            id="create-shipment-modal"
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
                maxWidth: '500px',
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
                Create New Shipment
              </h2>

              {createError && (
                <div
                  id="create-shipment-error"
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
                  {createError}
                </div>
              )}

              <form onSubmit={(e) => { void handleCreateShipment(e); }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label htmlFor="create-order-id" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Order UUID *
                  </label>
                  <input
                    id="create-order-id"
                    type="text"
                    required
                    value={createOrderId}
                    onChange={(e) => setCreateOrderId(e.target.value)}
                    placeholder="Enter order ID..."
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label htmlFor="create-order-item-id" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                    Order Item UUID *
                  </label>
                  <input
                    id="create-order-item-id"
                    type="text"
                    required
                    value={createOrderItemId}
                    onChange={(e) => setCreateOrderItemId(e.target.value)}
                    placeholder="Enter order item ID..."
                    style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label htmlFor="create-quantity" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                      Quantity *
                    </label>
                    <input
                      id="create-quantity"
                      type="number"
                      min={1}
                      required
                      value={createQuantity}
                      onChange={(e) => setCreateQuantity(Number(e.target.value))}
                      style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label htmlFor="create-weight" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                      Weight (g)
                    </label>
                    <input
                      id="create-weight"
                      type="number"
                      min={1}
                      value={createWeightGrams}
                      onChange={(e) => setCreateWeightGrams(Number(e.target.value))}
                      style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label htmlFor="create-carrier" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                      Carrier Name
                    </label>
                    <input
                      id="create-carrier"
                      type="text"
                      value={createCarrierName}
                      onChange={(e) => {
                        setCreateCarrierName(e.target.value);
                        setCreateCarrierCode(e.target.value.toUpperCase().replace(/\s+/g, '_'));
                      }}
                      style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label htmlFor="create-tracking" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#073327', marginBottom: '0.25rem' }}>
                      Tracking Number
                    </label>
                    <input
                      id="create-tracking"
                      type="text"
                      placeholder="Optional tracking #"
                      value={createTrackingNumber}
                      onChange={(e) => setCreateTrackingNumber(e.target.value)}
                      style={{ width: '100%', padding: '0.625rem 0.85rem', fontSize: '0.875rem', border: '1px solid #E8DFD1', borderRadius: '12px', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => { setShowCreateModal(false); setCreateError(null); }}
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
                    id="submit-create-shipment-btn"
                    disabled={creating}
                    style={{
                      padding: '0.625rem 1.25rem',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: '#073327',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '9999px',
                      cursor: creating ? 'not-allowed' : 'pointer',
                      minHeight: '40px',
                      boxShadow: '0 2px 8px rgba(7, 51, 39, 0.2)',
                    }}
                  >
                    {creating ? 'Allocating…' : 'Allocate & Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 640px) {
          #admin-shipments-page, main {
            padding: 0.75rem 0.5rem !important;
          }
          #admin-shipments-table th,
          #admin-shipments-table td {
            padding: 0.65rem 0.75rem !important;
          }
          #filter-submit-btn,
          #filter-reset-btn,
          #create-shipment-open-btn {
            min-height: 48px !important;
          }
        }
      `}</style>
    </main>
  );
}
