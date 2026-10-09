/**
 * AdminOrderCountCards
 * 
 * Live order status summary cards for the Admin Dashboard.
 * Polls every 60 seconds for fresh data.
 * Tapping a card navigates to Orders list filtered by that status.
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
      const data = await orderApi.adminGetOrderSummary();
      setSummary(data);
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
      emoji: '🔴',
      color: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
      link: '/admin/orders?status=CONFIRMED',
      urgent: (summary?.confirmed ?? 0) > 0,
    },
    {
      id: 'stat-card-packing',
      label: 'Packing',
      sublabel: 'Being Processed',
      count: summary?.processing ?? 0,
      revenueText: null,
      emoji: '🟡',
      color: '#D97706',
      bg: '#FFFBEB',
      border: '#FDE68A',
      link: '/admin/orders?status=PROCESSING',
      urgent: false,
    },
    {
      id: 'stat-card-shipped',
      label: 'Shipped',
      sublabel: 'On the Way',
      count: summary?.shipped ?? 0,
      revenueText: null,
      emoji: '🔵',
      color: '#2563EB',
      bg: '#EFF6FF',
      border: '#BFDBFE',
      link: '/admin/orders?status=SHIPPED',
      urgent: false,
    },
    {
      id: 'stat-card-revenue',
      label: "Today's Revenue",
      sublabel: 'Active & Fulfilled',
      count: null,
      revenueText: formatRevenue(summary?.todayRevenuePaise ?? 0),
      emoji: '💰',
      color: '#16A34A',
      bg: '#F0FDF4',
      border: '#BBF7D0',
      link: '/admin/orders',
      urgent: false,
    },
  ];

  if (loading) {
    return (
      <div
        id="admin-order-count-cards-skeleton"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              height: '110px',
              borderRadius: '18px',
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
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem',
      }}
    >
      {cards.map((card) => (
        <Link
          key={card.label}
          id={card.id}
          to={card.link}
          style={{ textDecoration: 'none' }}
        >
          <div
            className="admin-stat-card-item"
            style={{
              background: card.urgent
                ? `linear-gradient(135deg, ${card.bg} 0%, #FFFFFF 100%)`
                : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: card.urgent ? `2px solid ${card.border}` : '1.5px solid #E8DFD1',
              borderRadius: '18px',
              padding: '1.15rem 1.15rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
              boxShadow: card.urgent
                ? '0 4px 18px rgba(220, 38, 38, 0.16)'
                : '0 4px 16px rgba(7, 51, 39, 0.05)',
              transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, border-color 0.2s ease',
              cursor: 'pointer',
              animation: card.urgent ? 'pulse-border 2.2s infinite ease-in-out' : 'none',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{card.emoji}</span>
              {card.urgent && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: '#DC2626',
                    background: '#FEE2E2',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '9999px',
                    letterSpacing: '0.04em',
                  }}
                >
                  Action
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: card.count !== null ? '2.1rem' : '1.65rem',
                fontWeight: 800,
                color: card.color,
                lineHeight: 1.1,
                fontFamily: 'serif',
                marginTop: '0.2rem',
              }}
            >
              {card.count !== null ? card.count : card.revenueText}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#073327', lineHeight: 1.2 }}>
              {card.label}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#8A8275' }}>
              {card.sublabel}
            </div>
          </div>
        </Link>
      ))}
      <style>{`
        @keyframes pulse-border {
          0%, 100% {
            box-shadow: 0 4px 16px rgba(220, 38, 38, 0.14);
            border-color: #FECACA;
          }
          50% {
            box-shadow: 0 4px 26px rgba(220, 38, 38, 0.32);
            border-color: #F87171;
            transform: translateY(-2px);
          }
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .admin-stat-card-item:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.12);
        }
      `}</style>
    </div>
  );
}
