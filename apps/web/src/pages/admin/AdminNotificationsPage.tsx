import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notifications.js';
import type { CustomerNotificationItemDto } from '@vishkaraa/types';

/**
 * Format timestamp into relative/human-readable format.
 */
function formatRelativeTime(dateInput: Date | string): string {
  try {
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(dateInput);
  }
}

/**
 * Select a contextual icon based on notification eventType.
 */
function getNotificationIcon(eventType: string): { icon: string; bg: string; color: string } {
  if (eventType === 'ADMIN_NEW_ORDER' || eventType.startsWith('ORDER_')) {
    return { icon: '📦', bg: '#FEF2F2', color: '#DC2626' };
  }
  if (eventType.startsWith('PAYMENT_')) {
    return { icon: '💳', bg: '#ECFDF5', color: '#059669' };
  }
  if (eventType.startsWith('SHIPMENT_')) {
    return { icon: '🚚', bg: '#EFF6FF', color: '#2563EB' };
  }
  if (eventType.startsWith('INVOICE_')) {
    return { icon: '🧾', bg: '#FFFBEB', color: '#D97706' };
  }
  if (eventType.startsWith('INVENTORY_') || eventType.includes('STOCK')) {
    return { icon: '⚠️', bg: '#FEF3C7', color: '#B45309' };
  }
  return { icon: '🔔', bg: '#F5F5F4', color: '#57534E' };
}

/**
 * AdminNotificationsPage — Phase 4
 *
 * Dedicated admin notifications view with filterable list,
 * mark-as-read controls, pagination, and direct links to admin workflows.
 */
export function AdminNotificationsPage(): React.ReactElement {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<CustomerNotificationItemDto[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<boolean>(false);

  const limit = 15;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, countRes] = await Promise.all([
        notificationApi.getNotifications({ page, limit, unreadOnly }),
        notificationApi.getUnreadCount(),
      ]);

      setNotifications(listRes.items ?? []);
      setTotal(listRes.total ?? 0);
      setTotalPages(listRes.totalPages || Math.ceil((listRes.total ?? 0) / limit) || 1);
      setUnreadCount(countRes.unreadCount ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
    } catch {
      // silent
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleRowClick = (item: CustomerNotificationItemDto) => {
    if (!item.isRead) {
      void notificationApi.markAsRead(item.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
    }

    if (item.actionUrl) {
      navigate(item.actionUrl);
    }
  };

  return (
    <div
      id="admin-notifications-page"
      style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '1rem 0 3rem 0',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      {/* Header Breadcrumb & Title */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Link
            to="/admin"
            style={{
              color: '#8A8275',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: 500,
            }}
          >
            ← Admin Dashboard
          </Link>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)',
                fontWeight: 700,
                color: '#073327',
                margin: '0 0 0.35rem 0',
                fontFamily: 'serif',
                letterSpacing: '-0.02em',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
              }}
            >
              <span>🔔</span> Notification Center
            </h1>
            <p style={{ margin: 0, color: '#5C5549', fontSize: '0.9rem' }}>
              Real-time operational alerts for new orders, payments, shipments, and inventory events.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              id="admin-mark-all-read-btn"
              type="button"
              onClick={handleMarkAllRead}
              disabled={markingAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.15rem',
                borderRadius: '12px',
                background: '#FFFFFF',
                border: '1.5px solid #E8DFD1',
                color: '#073327',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: markingAll ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 6px rgba(7, 51, 39, 0.05)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>✓✓</span>
              <span>{markingAll ? 'Marking Read...' : 'Mark All Read'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1.5px solid #E8DFD1',
          paddingBottom: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => { setUnreadOnly(false); setPage(1); }}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '10px',
            border: 'none',
            background: !unreadOnly ? '#073327' : 'transparent',
            color: !unreadOnly ? '#FFFFFF' : '#5C5549',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          All Notifications {!unreadOnly && total > 0 ? `(${total})` : ''}
        </button>
        <button
          type="button"
          onClick={() => { setUnreadOnly(true); setPage(1); }}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '10px',
            border: 'none',
            background: unreadOnly ? '#073327' : 'transparent',
            color: unreadOnly ? '#FFFFFF' : '#5C5549',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.15s ease',
          }}
        >
          <span>Unread Only</span>
          {unreadCount > 0 && (
            <span
              style={{
                background: unreadOnly ? '#EF4444' : '#FEE2E2',
                color: unreadOnly ? '#FFFFFF' : '#DC2626',
                padding: '0.1rem 0.5rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: 800,
              }}
            >
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1.5px solid #FECACA',
            borderRadius: '12px',
            padding: '1rem',
            color: '#DC2626',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            style={{
              background: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '0.35rem 0.75rem',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.8rem',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                height: '84px',
                background: '#FAF7F0',
                borderRadius: '16px',
                border: '1.5px solid #E8DFD1',
                animation: 'pulse 1.5s infinite ease-in-out',
              }}
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        /* Empty State */
        <div
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '20px',
            padding: '3.5rem 1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>✨</div>
          <h3
            style={{
              fontSize: '1.25rem',
              fontWeight: 700,
              color: '#073327',
              margin: '0 0 0.5rem 0',
              fontFamily: 'serif',
            }}
          >
            All clear! No notifications.
          </h3>
          <p style={{ color: '#8A8275', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
            {unreadOnly
              ? 'You have caught up with all operational alerts.'
              : 'As new orders and operational events occur, they will appear here in real time.'}
          </p>
          {unreadOnly && (
            <button
              type="button"
              onClick={() => { setUnreadOnly(false); setPage(1); }}
              style={{
                padding: '0.5rem 1.25rem',
                borderRadius: '10px',
                background: '#073327',
                color: '#FFFFFF',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View All Notifications
            </button>
          )}
        </div>
      ) : (
        /* Notification List */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((item) => {
            const iconInfo = getNotificationIcon(item.eventType);
            return (
              <div
                key={item.id}
                onClick={() => handleRowClick(item)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  padding: '1.15rem 1.25rem',
                  background: !item.isRead ? '#FFFFFF' : '#FAF8F4',
                  border: !item.isRead ? '1.5px solid #C48B28' : '1.5px solid #E8DFD1',
                  borderRadius: '16px',
                  boxShadow: !item.isRead
                    ? '0 4px 16px rgba(196, 139, 40, 0.12)'
                    : '0 2px 6px rgba(7, 51, 39, 0.03)',
                  cursor: item.actionUrl ? 'pointer' : 'default',
                  position: 'relative',
                  transition: 'all 0.18s ease',
                }}
              >
                {/* Icon Tile */}
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: iconInfo.bg,
                    color: iconInfo.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.3rem',
                    flexShrink: 0,
                  }}
                >
                  {iconInfo.icon}
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginBottom: '0.25rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          fontWeight: !item.isRead ? 700 : 600,
                          color: '#073327',
                          fontSize: '0.95rem',
                        }}
                      >
                        {item.title}
                      </span>
                      {!item.isRead && (
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: '#DC2626',
                            display: 'inline-block',
                          }}
                          title="Unread"
                        />
                      )}
                    </div>
                    <span style={{ fontSize: '0.78rem', color: '#8A8275', whiteSpace: 'nowrap' }}>
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: '0 0 0.5rem 0',
                      color: '#4B5563',
                      fontSize: '0.875rem',
                      lineHeight: '1.45',
                    }}
                  >
                    {item.body}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    {item.actionUrl && (
                      <span
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#073327',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        View Details →
                      </span>
                    )}

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={(e) => void handleMarkAsRead(item.id, e)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#8A8275',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.75rem',
            marginTop: '2rem',
          }}
        >
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '10px',
              border: '1.5px solid #E8DFD1',
              background: '#FFFFFF',
              color: page <= 1 ? '#C4B5A5' : '#073327',
              fontWeight: 600,
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
            }}
          >
            ← Previous
          </button>
          <span style={{ fontSize: '0.875rem', color: '#5C5549', fontWeight: 600 }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '10px',
              border: '1.5px solid #E8DFD1',
              background: '#FFFFFF',
              color: page >= totalPages ? '#C4B5A5' : '#073327',
              fontWeight: 600,
              cursor: page >= totalPages ? 'not-allowed' : 'pointer',
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

export default AdminNotificationsPage;
