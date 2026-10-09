/**
 * AdminRecentOrdersFeed
 * 
 * Live recent orders feed for the Admin Dashboard.
 * Fetches the latest 5 orders and renders an actionable, responsive card feed.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';
import type { AdminOrderListItemDto } from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../ArtisanalIcons.js';

function formatCurrency(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function formatRelativeTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  } catch {
    return isoString;
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'New Order', bg: '#FEF2F2', color: '#DC2626', border: '#FECACA', dot: '🔴' };
    case 'PROCESSING':
      return { label: 'Packing', bg: '#FFFBEB', color: '#D97706', border: '#FDE68A', dot: '🟡' };
    case 'SHIPPED':
      return { label: 'Shipped', bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE', dot: '🔵' };
    case 'DELIVERED':
      return { label: 'Delivered', bg: '#F0FDF4', color: '#16A34A', border: '#BBF7D0', dot: '🟢' };
    case 'CANCELLED':
      return { label: 'Cancelled', bg: '#F3F4F6', color: '#4B5563', border: '#E5E7EB', dot: '⚪' };
    default:
      return { label: status, bg: '#F9FAFB', color: '#374151', border: '#E5E7EB', dot: '⚪' };
  }
}

export function AdminRecentOrdersFeed(): React.ReactElement {
  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecentOrders = useCallback(async () => {
    try {
      const res = await orderApi.adminGetOrders({ page: 1, limit: 5 });
      setOrders(res.orders || []);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load recent orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecentOrders();
    const interval = window.setInterval(() => { void loadRecentOrders(); }, 60000);
    return () => clearInterval(interval);
  }, [loadRecentOrders]);

  return (
    <div
      id="admin-recent-orders-feed"
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        border: '1.5px solid #E8DFD1',
        borderRadius: '20px',
        padding: '1.5rem 1.75rem',
        marginBottom: '2rem',
        boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06)',
        overflow: 'hidden',
      }}
    >
      {/* Decorative Foliage */}
      <div
        style={{
          position: 'absolute',
          top: '-5px',
          right: '-5px',
          opacity: 0.85,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        <ArtisanalFoliageCorner size={60} color="#073327" goldColor="#C48B28" />
      </div>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#C48B28' }}>
              📦 Live Feed
            </span>
          </div>
          <h2
            style={{
              margin: '0.2rem 0 0',
              fontFamily: 'serif',
              fontSize: '1.25rem',
              fontWeight: 700,
              color: '#073327',
              letterSpacing: '-0.01em',
            }}
          >
            Recent Orders
          </h2>
        </div>

        <Link
          to="/admin/orders"
          id="link-view-all-orders-feed"
          style={{
            fontSize: '0.875rem',
            fontWeight: 700,
            color: '#073327',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.4rem 0.85rem',
            borderRadius: '9999px',
            background: 'rgba(7, 51, 39, 0.06)',
            transition: 'background 0.2s ease',
          }}
        >
          View all orders →
        </Link>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                height: '68px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg, #F3ECE0 0%, #FFFDF9 50%, #F3ECE0 100%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite ease-in-out',
                border: '1px solid #E8DFD1',
              }}
            />
          ))}
        </div>
      ) : error ? (
        <div style={{ padding: '1rem', color: '#DC2626', fontSize: '0.875rem' }}>
          Unable to refresh recent orders: {error}
        </div>
      ) : orders.length === 0 ? (
        <div
          style={{
            padding: '2rem 1rem',
            textAlign: 'center',
            color: '#8A8275',
            fontSize: '0.9rem',
          }}
        >
          No orders received yet. Live orders will automatically show up here.
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {orders.map((order) => {
            const badge = getStatusBadge(order.status);
            return (
              <div
                key={order.id}
                className="admin-recent-order-row"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem 1.1rem',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  border: '1px solid #EAE3D5',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.03)',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
                }}
              >
                {/* Order info & Customer */}
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: '150px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        color: '#073327',
                        fontFamily: 'monospace',
                      }}
                    >
                      {order.orderNumber}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#8A8275' }}>
                      • {formatRelativeTime(order.createdAt)}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.82rem', color: '#5C5549', marginTop: '0.15rem' }}>
                    {order.customer
                      ? `${order.customer.firstName} ${order.customer.lastName}`.trim() || order.customer.email
                      : 'Customer'}
                    {order.shippingCity ? ` (${order.shippingCity})` : ''}
                    {order.itemCount ? ` • ${order.itemCount} item${order.itemCount > 1 ? 's' : ''}` : ''}
                  </span>
                </div>

                {/* Amount & Status Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontFamily: 'serif',
                      fontWeight: 700,
                      fontSize: '1.05rem',
                      color: '#073327',
                    }}
                  >
                    {formatCurrency(order.totalAmount)}
                  </span>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      background: badge.bg,
                      color: badge.color,
                      border: `1px solid ${badge.border}`,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                    }}
                  >
                    <span style={{ fontSize: '0.65rem' }}>{badge.dot}</span>
                    {badge.label}
                  </span>

                  {/* View Details link */}
                  <Link
                    to={`/admin/orders/${order.id}`}
                    id={`btn-view-order-${order.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#073327',
                      background: '#F5EFE6',
                      border: '1px solid #D9CEBA',
                      borderRadius: '8px',
                      padding: '0.35rem 0.75rem',
                      transition: 'background 0.2s ease',
                    }}
                  >
                    Manage →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .admin-recent-order-row:hover {
          border-color: #C48B28;
          box-shadow: 0 4px 12px rgba(7, 51, 39, 0.08);
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}
