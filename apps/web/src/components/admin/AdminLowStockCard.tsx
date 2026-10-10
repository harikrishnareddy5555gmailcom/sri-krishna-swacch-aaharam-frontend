/**
 * AdminLowStockCard
 *
 * Dashboard alert card for low-stock inventory variants.
 * Polls every 60 seconds (same pattern as AdminOrderCountCards).
 * Tapping opens the interactive QuickStockManagerModal right on the dashboard,
 * allowing instant stock and price updates that immediately reflect on the user storefront.
 * 
 * Auto-scales smoothly across mobile and desktop screens with space-optimized compact proportions.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminGetInventorySummary, adminGetLowStockCount, type InventorySummaryDto } from '../../api/catalog.js';
import { QuickStockManagerModal } from './QuickStockManagerModal.js';

export function AdminLowStockCard(): React.ReactElement {
  const [count, setCount] = useState<number | null>(null);
  const [summary, setSummary] = useState<InventorySummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await adminGetInventorySummary();
      setSummary(s);
      setCount(s.count);
    } catch {
      try {
        const c = await adminGetLowStockCount();
        setCount(c);
        setSummary({ count: c, lowStockCount: c, totalOnHand: 0, totalAvailable: 0 });
      } catch {
        // silent fail — dashboard still works without low stock count
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Refresh every 60 seconds to match AdminOrderCountCards interval
    const interval = window.setInterval(() => {
      void load();
    }, 60000);
    return () => clearInterval(interval);
  }, [load]);

  // Also listen for real-time stock updates across tabs and within the app
  useEffect(() => {
    const handleStockUpdate = () => {
      void load();
    };
    window.addEventListener('catalog:stock-updated', handleStockUpdate);
    window.addEventListener('storage', handleStockUpdate);
    return () => {
      window.removeEventListener('catalog:stock-updated', handleStockUpdate);
      window.removeEventListener('storage', handleStockUpdate);
    };
  }, [load]);

  // On-load automatic alert popup for stock managers when low stock exists
  useEffect(() => {
    if (count !== null && count > 0) {
      try {
        const alreadyAlerted = sessionStorage.getItem('sksa_low_stock_auto_alerted');
        if (!alreadyAlerted) {
          setIsModalOpen(true);
          sessionStorage.setItem('sksa_low_stock_auto_alerted', 'true');
        }
      } catch {}
    }
  }, [count]);

  const isUrgent = (count ?? 0) > 0;
  const totalUnits = summary?.totalOnHand ?? 0;

  if (loading) {
    return (
      <div
        id="admin-low-stock-card-skeleton"
        style={{
          height: '76px',
          borderRadius: '14px',
          background: 'linear-gradient(90deg, #FEF3C7 0%, #FFFDF9 50%, #FEF3C7 100%)',
          backgroundSize: '200% 100%',
          animation: 'shimmer 1.5s infinite ease-in-out',
          border: '1.5px solid #FDE68A',
          marginBottom: 'clamp(0.75rem, 1.5vw, 1.25rem)',
        }}
      />
    );
  }

  return (
    <>
      <Link
        id="admin-low-stock-card"
        to="/admin/catalog?filter=low_stock"
        onClick={(e) => {
          // Prevent page navigation to open instant modal manager on dashboard
          e.preventDefault();
          setIsModalOpen(true);
        }}
        style={{
          textDecoration: 'none',
          display: 'block',
          marginBottom: 'clamp(0.75rem, 1.5vw, 1.25rem)',
        }}
      >
        <div
          className="admin-low-stock-box"
          style={{
            background: isUrgent
              ? 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%)'
              : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: isUrgent ? '1.5px solid #FCD34D' : '1.5px solid #E8DFD1',
            borderRadius: '14px',
            padding: 'clamp(0.6rem, 1.5vw, 0.85rem) clamp(0.75rem, 2vw, 1.15rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'clamp(0.6rem, 2vw, 1rem)',
            boxShadow: isUrgent
              ? '0 3px 14px rgba(217, 119, 6, 0.12)'
              : '0 2px 8px rgba(7, 51, 39, 0.04)',
            transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, border-color 0.18s ease',
            cursor: 'pointer',
            animation: isUrgent ? 'pulse-amber 2.5s infinite ease-in-out' : 'none',
            boxSizing: 'border-box',
          }}
        >
          {/* Left Block: Icon + Metrics */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(0.55rem, 1.5vw, 0.85rem)', minWidth: 0 }}>
            {/* Status Icon Badge */}
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: isUrgent ? 'rgba(217, 119, 6, 0.12)' : 'rgba(14, 77, 42, 0.08)',
                color: isUrgent ? '#D97706' : '#0E4D2A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isUrgent ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              )}
            </div>

            {/* Title & Count */}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: 'clamp(1.15rem, 2.5vw, 1.45rem)',
                    fontWeight: 800,
                    color: isUrgent ? '#D97706' : '#15803D',
                    lineHeight: 1,
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {count ?? 0}
                </span>

                <span
                  style={{
                    fontSize: 'clamp(0.66rem, 1vw, 0.72rem)',
                    fontWeight: 700,
                    color: isUrgent ? '#B45309' : '#15803D',
                    background: isUrgent ? '#FEF3C7' : '#DCFCE7',
                    border: isUrgent ? '1px solid #FDE68A' : '1px solid #BBF7D0',
                    padding: '0.1rem 0.45rem',
                    borderRadius: '9999px',
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isUrgent ? 'Needs Restock' : `${totalUnits > 0 ? `${totalUnits} in stock • ` : ''}Healthy`}
                </span>

                <span
                  style={{
                    fontSize: 'clamp(0.78rem, 1.2vw, 0.85rem)',
                    fontWeight: 800,
                    color: '#073327',
                    lineHeight: 1.2,
                  }}
                >
                  Low Stock
                </span>
              </div>

              <div
                style={{
                  fontSize: 'clamp(0.64rem, 1vw, 0.72rem)',
                  color: '#8A8275',
                  lineHeight: 1.2,
                  marginTop: '0.15rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {isUrgent
                  ? `${count} product variant(s) below threshold • Click to restock`
                  : `${totalUnits > 0 ? `${totalUnits} total units in stock • ` : ''}Click to manage stock & prices`}
              </div>
            </div>
          </div>

          {/* Right Block: Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            {isUrgent && (
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color: '#D97706',
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '9999px',
                  letterSpacing: '0.04em',
                  whiteSpace: 'nowrap',
                }}
              >
                Restock
              </span>
            )}

            <span
              className="manage-stock-action-pill"
              style={{
                fontSize: 'clamp(0.7rem, 1.1vw, 0.76rem)',
                fontWeight: 700,
                color: '#073327',
                background: '#FAF7F0',
                border: '1.5px solid #E8DFD1',
                padding: '0.3rem 0.65rem',
                borderRadius: '9999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
                transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#C48B28" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span>Manage Stock</span>
            </span>
          </div>
        </div>

        <style>{`
          @keyframes pulse-amber {
            0%, 100% {
              box-shadow: 0 3px 12px rgba(217, 119, 6, 0.12);
              border-color: #FCD34D;
            }
            50% {
              box-shadow: 0 4px 20px rgba(217, 119, 6, 0.25);
              border-color: #F59E0B;
              transform: translateY(-1px);
            }
          }
          .admin-low-stock-box:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 18px rgba(7, 51, 39, 0.08);
          }
          .admin-low-stock-box:active {
            transform: scale(0.99);
          }
          .manage-stock-action-pill:hover {
            background: #FFFFFF !important;
            border-color: #C48B28 !important;
            box-shadow: 0 2px 8px rgba(196, 139, 40, 0.2) !important;
          }
          .manage-stock-action-pill:active {
            transform: scale(0.96);
          }
        `}</style>
      </Link>

      {/* Instant Stock & Price Manager Modal */}
      <QuickStockManagerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialFilter={isUrgent ? 'LOW_STOCK' : 'ALL'}
        onStockUpdated={() => {
          void load();
        }}
      />
    </>
  );
}
