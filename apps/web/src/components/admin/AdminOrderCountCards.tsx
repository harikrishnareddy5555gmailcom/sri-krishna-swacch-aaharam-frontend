/**
 * AdminOrderCountCards
 * 
 * Live order status summary cards for the Admin Dashboard.
 * Polls every 60 seconds for fresh data.
 * Tapping a card navigates to Orders list filtered by that status.
 * 
 * Auto-scales smoothly across mobile and desktop screens with
 * compact proportions, luxury Ayurvedic/organic branding, and tabular typography.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orders.js';

interface OrderSummary {
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  todayRevenuePaise: number;
  totalOrders: number;
}

function formatRevenue(paise: number): string {
  const rupees = paise / 100;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (rupees >= 1000)   return `₹${(rupees / 1000).toFixed(1)}K`;
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export function AdminOrderCountCards(): React.ReactElement {
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [summaryRes, ordersRes] = await Promise.allSettled([
        orderApi.adminGetOrderSummary(),
        orderApi.adminGetOrders({ page: 1, limit: 100 }),
      ]);

      let sum: OrderSummary | null = null;
      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        sum = summaryRes.value;
      }

      // If summary returned zeroes or failed, but orders exist in adminGetOrders, compute accurate counts
      if (ordersRes.status === 'fulfilled' && ordersRes.value?.orders) {
        const list = ordersRes.value.orders;
        const confirmedCount = list.filter((o) => o.status === 'CONFIRMED').length;
        const processingCount = list.filter((o) => o.status === 'PROCESSING').length;
        const shippedCount = list.filter((o) => o.status === 'SHIPPED').length;
        const deliveredCount = list.filter((o) => o.status === 'DELIVERED').length;
        const cancelledCount = list.filter((o) => o.status === 'CANCELLED').length;
        const totalRevenue = list
          .filter((o) => ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(o.status))
          .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

        if (!sum || (sum.totalOrders === 0 && list.length > 0)) {
          sum = {
            confirmed: confirmedCount,
            processing: processingCount,
            shipped: shippedCount,
            delivered: deliveredCount,
            cancelled: cancelledCount,
            todayRevenuePaise: sum?.todayRevenuePaise || totalRevenue,
            totalOrders: list.length,
          };
        }
      }

      if (sum) {
        setSummary(sum);
      }
    } catch {
      // silent fail — dashboard still works without counts
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Refresh every 60 seconds
    const interval = window.setInterval(() => { void load(); }, 60000);
    return () => clearInterval(interval);
  }, [load]);

  const cards = [
    {
      id: 'stat-card-new-orders',
      label: 'New Orders',
      sublabel: 'Need Action',
      count: summary?.confirmed ?? 0,
      revenueText: null,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 6 12 12 14 14" />
        </svg>
      ),
      color: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
      iconBg: 'rgba(220, 38, 38, 0.12)',
      link: '/admin/orders?status=CONFIRMED',
      urgent: (summary?.confirmed ?? 0) > 0,
    },
    {
      id: 'stat-card-packing',
      label: 'Packing',
      sublabel: 'Being Processed',
      count: summary?.processing ?? 0,
      revenueText: null,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      ),
      color: '#D97706',
      bg: '#FFFBEB',
      border: '#FDE68A',
      iconBg: 'rgba(217, 119, 6, 0.12)',
      link: '/admin/orders?status=PROCESSING',
      urgent: false,
    },
    {
      id: 'stat-card-shipped',
      label: 'Shipped',
      sublabel: 'On the Way',
      count: summary?.shipped ?? 0,
      revenueText: null,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      ),
      color: '#2563EB',
      bg: '#EFF6FF',
      border: '#BFDBFE',
      iconBg: 'rgba(37, 99, 235, 0.12)',
      link: '/admin/orders?status=SHIPPED',
      urgent: false,
    },
    {
      id: 'stat-card-revenue',
      label: "Today's Revenue",
      sublabel: 'Active & Fulfilled',
      count: null,
      revenueText: formatRevenue(summary?.todayRevenuePaise ?? 0),
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="6" y1="4" x2="18" y2="4" />
          <line x1="6" y1="9" x2="18" y2="9" />
          <path d="M6 4h7a4 4 0 0 1 0 8H6" />
          <line x1="6" y1="12" x2="15" y2="20" />
        </svg>
      ),
      color: '#16A34A',
      bg: '#F0FDF4',
      border: '#BBF7D0',
      iconBg: 'rgba(22, 163, 74, 0.12)',
      link: '/admin/orders',
      urgent: false,
    },
  ];

  if (loading) {
    return (
      <div
        id="admin-order-count-cards-skeleton"
        className="admin-stat-cards-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
          gap: 'clamp(0.4rem, 1.2vw, 0.75rem)',
          marginBottom: 'clamp(0.75rem, 1.5vw, 1.25rem)',
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              height: '84px',
              borderRadius: '14px',
              background: 'linear-gradient(90deg, #F3ECE0 0%, #FFFDF9 50%, #F3ECE0 100%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.5s infinite ease-in-out',
              border: '1.5px solid #E8DFD1',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      id="admin-order-count-cards"
      className="admin-stat-cards-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
        gap: 'clamp(0.4rem, 1.2vw, 0.75rem)',
        marginBottom: 'clamp(0.75rem, 1.5vw, 1.25rem)',
      }}
    >
      {cards.map((card) => (
        <Link
          key={card.label}
          id={card.id}
          to={card.link}
          style={{ textDecoration: 'none', minWidth: 0, display: 'block' }}
        >
          <div
            className="admin-stat-card-item"
            style={{
              position: 'relative',
              background: card.urgent
                ? `linear-gradient(135deg, ${card.bg} 0%, #FFFFFF 100%)`
                : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: card.urgent ? `1.5px solid ${card.border}` : '1.5px solid #E8DFD1',
              borderRadius: '14px',
              padding: 'clamp(0.6rem, 1.5vw, 0.85rem) clamp(0.7rem, 1.8vw, 0.95rem)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: '84px',
              boxShadow: card.urgent
                ? '0 3px 12px rgba(220, 38, 38, 0.12)'
                : '0 2px 8px rgba(7, 51, 39, 0.04)',
              transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, border-color 0.18s ease',
              cursor: 'pointer',
              animation: card.urgent ? 'pulse-border 2.2s infinite ease-in-out' : 'none',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {/* Top Row: Mini Icon & Optional Action Badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '7px',
                  background: card.iconBg,
                  color: card.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {card.icon}
              </div>

              {card.urgent && (
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: '#DC2626',
                    background: '#FEE2E2',
                    border: '1px solid #FECACA',
                    padding: '0.1rem 0.45rem',
                    borderRadius: '9999px',
                    letterSpacing: '0.04em',
                    lineHeight: 1.2,
                  }}
                >
                  Action
                </span>
              )}
            </div>

            {/* Middle: Crisp Tabular Metric Number */}
            <div
              style={{
                fontSize: card.count !== null ? 'clamp(1.35rem, 3vw, 1.75rem)' : 'clamp(1.15rem, 2.5vw, 1.45rem)',
                fontWeight: 800,
                color: card.color,
                lineHeight: 1.1,
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em',
                margin: '0.2rem 0',
              }}
            >
              {card.count !== null ? card.count : card.revenueText}
            </div>

            {/* Bottom: Label and Sublabel */}
            <div>
              <div
                style={{
                  fontSize: 'clamp(0.74rem, 1.2vw, 0.82rem)',
                  fontWeight: 700,
                  color: '#073327',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {card.label}
              </div>
              <div
                style={{
                  fontSize: 'clamp(0.64rem, 1vw, 0.7rem)',
                  color: '#8A8275',
                  lineHeight: 1.2,
                  marginTop: '0.1rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {card.sublabel}
              </div>
            </div>
          </div>
        </Link>
      ))}

      <style>{`
        @keyframes pulse-border {
          0%, 100% {
            box-shadow: 0 3px 12px rgba(220, 38, 38, 0.12);
            border-color: #FECACA;
          }
          50% {
            box-shadow: 0 4px 18px rgba(220, 38, 38, 0.25);
            border-color: #F87171;
            transform: translateY(-1px);
          }
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .admin-stat-card-item:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 18px rgba(7, 51, 39, 0.09);
        }
        @media (max-width: 639px) {
          .admin-stat-cards-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.5rem !important;
          }
        }
      `}</style>
    </div>
  );
}
