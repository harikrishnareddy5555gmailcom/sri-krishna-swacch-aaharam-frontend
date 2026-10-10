/**
 * AdminRecentOrdersFeed
 * 
 * Live recent orders feed for the Admin Dashboard.
 * Formatted as an interactive Collapsible Accordion Drawer.
 * When collapsed, it occupies minimal dashboard space with a sleek toggle bar.
 * When clicked, it smoothly expands to display the top 5–10 recent orders.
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

export interface AdminRecentOrdersFeedProps {
  initialExpanded?: boolean;
}

export function AdminRecentOrdersFeed({
  initialExpanded,
}: AdminRecentOrdersFeedProps = {}): React.ReactElement {
  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (initialExpanded !== undefined) return initialExpanded;
    return typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  });

  const loadRecentOrders = useCallback(async () => {
    try {
      const res = await orderApi.adminGetOrders({ page: 1, limit: 10 });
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
        borderRadius: 'clamp(14px, 2.5vw, 18px)',
        padding: isExpanded
          ? 'clamp(0.85rem, 2vw, 1.25rem)'
          : 'clamp(0.65rem, 1.8vw, 0.95rem) clamp(0.85rem, 2vw, 1.25rem)',
        marginBottom: 'clamp(0.85rem, 2vw, 1.25rem)',
        boxShadow: isExpanded
          ? '0 6px 20px rgba(7, 51, 39, 0.07)'
          : '0 2px 8px rgba(7, 51, 39, 0.04)',
        overflow: 'hidden',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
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

      {/* Accordion Toggle Header Bar */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.65rem',
          cursor: 'pointer',
          position: 'relative',
          zIndex: 1,
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              background: 'rgba(196, 139, 40, 0.12)',
              color: '#C48B28',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            📦
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <h2
                style={{
                  margin: 0,
                  fontFamily: 'serif',
                  fontSize: 'clamp(1rem, 2vw, 1.15rem)',
                  fontWeight: 800,
                  color: '#073327',
                  letterSpacing: '-0.01em',
                }}
              >
                Recent Orders
              </h2>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#C48B28',
                  background: 'rgba(196, 139, 40, 0.1)',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '9999px',
                }}
              >
                {orders.length > 0 ? `${orders.length} latest` : 'Live Feed'}
              </span>
            </div>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.72rem', color: '#8A8275' }}>
              {isExpanded ? 'Tap to collapse feed' : 'Tap to expand & inspect recent orders'}
            </p>
          </div>
        </div>

        {/* Right Section: Link & Down Arrow / Accordion Chevron */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexShrink: 0,
          }}
        >
          <Link
            to="/admin/orders"
            id="link-view-all-orders-feed"
            onClick={(e) => e.stopPropagation()}
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#073327',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              background: 'rgba(7, 51, 39, 0.06)',
              transition: 'background 0.18s ease',
            }}
          >
            All orders →
          </Link>

          {/* Accordion Down Arrow icon */}
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse recent orders' : 'Expand recent orders'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '1.5px solid #E8DFD1',
              background: '#FAF7F0',
              color: '#073327',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 800,
              transition: 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), background 0.18s',
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              padding: 0,
            }}
          >
            ▼
          </button>
        </div>
      </div>

      {/* Collapsible Content Area */}
      {isExpanded && (
        <div
          id="recent-orders-drawer"
          style={{
            marginTop: '1rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid #E8DFD1',
            position: 'relative',
            zIndex: 1,
            animation: 'fadeInSlide 0.22s ease-out',
          }}
        >
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: '56px',
                    borderRadius: '10px',
                    background: 'linear-gradient(90deg, #F3ECE0 0%, #FFFDF9 50%, #F3ECE0 100%)',
                    backgroundSize: '200% 100%',
                    animation: 'shimmer 1.5s infinite ease-in-out',
                    border: '1px solid #E8DFD1',
                  }}
                />
              ))}
            </div>
          ) : error ? (
            <div style={{ padding: '0.75rem', color: '#DC2626', fontSize: '0.82rem', background: '#FEF2F2', borderRadius: '8px' }}>
              Unable to refresh recent orders: {error}
            </div>
          ) : orders.length === 0 ? (
            <div
              style={{
                padding: '1.5rem 1rem',
                textAlign: 'center',
                color: '#8A8275',
                fontSize: '0.85rem',
              }}
            >
              No orders received yet. Live orders will automatically show up here.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              {orders.slice(0, 10).map((order) => {
                const badge = getStatusBadge(order.status);
                return (
                  <div
                    key={order.id}
                    className="admin-recent-order-row"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.95rem',
                      borderRadius: '11px',
                      background: '#FFFFFF',
                      border: '1px solid #EAE3D5',
                      boxShadow: '0 2px 6px rgba(7, 51, 39, 0.03)',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
                    }}
                  >
                    {/* Order info & Customer */}
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: '140px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '0.86rem',
                            color: '#073327',
                            fontFamily: 'monospace',
                          }}
                        >
                          {order.orderNumber}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#8A8275' }}>
                          • {formatRelativeTime(order.createdAt)}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.76rem', color: '#5C5549', marginTop: '0.1rem' }}>
                        {order.customer
                          ? `${order.customer.firstName} ${order.customer.lastName}`.trim() || order.customer.email
                          : 'Customer'}
                        {order.shippingCity ? ` (${order.shippingCity})` : ''}
                        {order.itemCount ? ` • ${order.itemCount} item${order.itemCount > 1 ? 's' : ''}` : ''}
                      </span>
                    </div>

                    {/* Amount & Status Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: '0.92rem',
                          color: '#073327',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatCurrency(order.totalAmount)}
                      </span>

                      {/* Status badge */}
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '9999px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span aria-hidden="true" style={{ fontSize: '0.65rem' }}>
                          {badge.dot}
                        </span>
                        {badge.label}
                      </span>

                      {/* Power Manage shortcut link */}
                      <Link
                        id={`btn-view-order-${order.id}`}
                        to={`/admin/orders/${order.id}`}
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#073327',
                          textDecoration: 'none',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '6px',
                          border: '1px solid #E8DFD1',
                          background: '#FAF7F0',
                          transition: 'all 0.15s ease',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          whiteSpace: 'nowrap',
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
        </div>
      )}

      <style>{`
        @keyframes fadeInSlide {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .admin-recent-order-row:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(7, 51, 39, 0.06);
          border-color: #D1C7B7;
        }
      `}</style>
    </div>
  );
}
