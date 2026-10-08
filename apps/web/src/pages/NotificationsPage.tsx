import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/notifications.js';
import { VishkaraaBrandMark } from '../components/BotanicalIcons.js';
import { NotificationCategory, type CustomerNotificationItemDto } from '@vishkaraa/types';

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
function getEventIcon(eventType: string): string {
  if (eventType.startsWith('ORDER_')) return '🛍️';
  if (eventType.startsWith('PAYMENT_')) return '💳';
  if (eventType.startsWith('SHIPMENT_')) return '🚚';
  if (eventType.startsWith('INVOICE_')) return '🧾';
  if (eventType.startsWith('RETURN_') || eventType.startsWith('REFUND_')) return '🔄';
  if (eventType.startsWith('AUTH_')) return '👋';
  return '🔔';
}

/**
 * Category badge colors.
 */
function getCategoryBadgeStyle(category: NotificationCategory): { bg: string; color: string; label: string } {
  switch (category) {
    case NotificationCategory.TRANSACTIONAL:
      return { bg: 'rgba(7, 51, 39, 0.08)', color: '#073327', label: 'Order & Billing' };
    case NotificationCategory.OPERATIONAL:
      return { bg: 'rgba(196, 139, 40, 0.12)', color: '#8E6014', label: 'System & Delivery' };
    case NotificationCategory.MARKETING:
      return { bg: 'rgba(139, 92, 246, 0.1)', color: '#6D28D9', label: 'Offer' };
    default:
      return { bg: '#F3F0E9', color: '#5C6E66', label: String(category) };
  }
}

export default function NotificationsPage(): React.ReactElement {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<CustomerNotificationItemDto[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const limit = 10;

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationApi.getNotifications({
        page,
        limit,
        unreadOnly: filterUnreadOnly,
      });
      setNotifications(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages || 1);
      setUnreadCount(res.unreadCount);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load notifications. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, filterUnreadOnly]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  /**
   * Mark a single notification as read.
   */
  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = notifications.find((n) => n.id === id);
    if (!target || target.isRead) return;

    setActionInProgress(id);
    try {
      await notificationApi.markAsRead(id);
      // Optimistically update item locally
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date() } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to mark notification as read.';
      setError(msg);
    } finally {
      setActionInProgress(null);
    }
  };

  /**
   * Mark all unread notifications as read.
   */
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || loading) return;

    setActionInProgress('all');
    try {
      await notificationApi.markAllAsRead();
      // Mark all visible items read
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date() })),
      );
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent('vishkaraa:notifications:refresh'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to mark all as read.';
      setError(msg);
    } finally {
      setActionInProgress(null);
    }
  };

  /**
   * Handle click on notification card or action button.
   */
  const handleCardClick = (notification: CustomerNotificationItemDto) => {
    if (!notification.isRead) {
      void handleMarkAsRead(notification.id);
    }
    if (notification.actionUrl) {
      void navigate(notification.actionUrl);
    }
  };

  return (
    <div
      id="notification-center-page"
      style={{
        minHeight: '85vh',
        backgroundColor: '#FAF8F4',
        padding: '2.5rem 1rem',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ maxWidth: '840px', margin: '0 auto' }}>
        {/* ── Header ── */}
        <div
          style={{
            marginBottom: '2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1.25rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#C48B28', display: 'block', width: '100%' }}>
                Account Activity &amp; Alerts
              </span>
              <h1
                id="notifications-heading"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif' }}
              >
                Notifications
              </h1>
              {unreadCount > 0 && (
                <span
                  id="notifications-unread-chip"
                  data-testid="notifications-unread-chip"
                  style={{
                    backgroundColor: 'rgba(7, 51, 39, 0.1)',
                    color: '#073327',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.65rem',
                    borderRadius: '9999px',
                    border: '1px solid rgba(7, 51, 39, 0.2)',
                  }}
                >
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p style={{ color: '#5C6E66', fontSize: '0.9rem', marginTop: '0.35rem', marginBottom: 0 }}>
              Recent updates about your orders, deliveries, and account.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link
              to="/dashboard"
              id="back-to-dashboard-link"
              style={{
                fontSize: '0.85rem',
                color: '#073327',
                textDecoration: 'none',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0.5rem 1.15rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                backgroundColor: '#FFFFFF',
                minHeight: '44px',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.2s ease',
              }}
            >
              ← Back to Dashboard
            </Link>

            <button
              id="mark-all-read-button"
              data-testid="mark-all-read-button"
              onClick={() => { void handleMarkAllAsRead(); }}
              disabled={unreadCount === 0 || actionInProgress === 'all'}
              style={{
                fontSize: '0.85rem',
                fontWeight: 700,
                color: unreadCount > 0 ? '#FFFDF9' : '#8A9A90',
                background: unreadCount > 0 ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : '#EDE8DF',
                border: unreadCount > 0 ? '1.5px solid rgba(196, 139, 40, 0.35)' : '1px solid #DCD5C9',
                padding: '0.5rem 1.15rem',
                borderRadius: '9999px',
                cursor: unreadCount > 0 ? 'pointer' : 'not-allowed',
                minHeight: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                boxShadow: unreadCount > 0 ? '0 4px 12px rgba(7, 51, 39, 0.12)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              ✓ Mark all as read
            </button>
          </div>
        </div>

        {/* ── Filter Tabs ── */}
        <div
          role="tablist"
          aria-label="Filter notifications"
          style={{
            display: 'flex',
            gap: '0.65rem',
            marginBottom: '1.75rem',
            borderBottom: '1.5px solid #E8DFD1',
            paddingBottom: '1rem',
          }}
        >
          <button
            id="filter-all-tab"
            role="tab"
            aria-selected={!filterUnreadOnly}
            onClick={() => {
              setFilterUnreadOnly(false);
              setPage(1);
            }}
            style={{
              padding: '0.55rem 1.35rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              borderRadius: '9999px',
              border: !filterUnreadOnly ? '1.5px solid rgba(196, 139, 40, 0.35)' : '1.5px solid #E8DFD1',
              cursor: 'pointer',
              background: !filterUnreadOnly ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : '#FFFFFF',
              color: !filterUnreadOnly ? '#FFFDF9' : '#5C6E66',
              boxShadow: !filterUnreadOnly ? '0 4px 12px rgba(7, 51, 39, 0.12)' : '0 2px 6px rgba(7, 51, 39, 0.03)',
              minHeight: '42px',
              transition: 'all 0.2s ease',
            }}
          >
            All Notifications
          </button>

          <button
            id="filter-unread-tab"
            role="tab"
            aria-selected={filterUnreadOnly}
            onClick={() => {
              setFilterUnreadOnly(true);
              setPage(1);
            }}
            style={{
              padding: '0.55rem 1.35rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              borderRadius: '9999px',
              border: filterUnreadOnly ? '1.5px solid rgba(196, 139, 40, 0.35)' : '1.5px solid #E8DFD1',
              cursor: 'pointer',
              background: filterUnreadOnly ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : '#FFFFFF',
              color: filterUnreadOnly ? '#FFFDF9' : '#5C6E66',
              boxShadow: filterUnreadOnly ? '0 4px 12px rgba(7, 51, 39, 0.12)' : '0 2px 6px rgba(7, 51, 39, 0.03)',
              minHeight: '42px',
              transition: 'all 0.2s ease',
            }}
          >
            Unread only {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
        </div>

        {/* ── Error State ── */}
        {error && (
          <div
            id="notifications-error"
            role="alert"
            style={{
              backgroundColor: '#FFF5F5',
              color: '#C53030',
              padding: '1.25rem 1.5rem',
              borderRadius: '16px',
              border: '1.5px solid #FED7D7',
              marginBottom: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 14px rgba(197, 48, 48, 0.08)',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <p style={{ fontWeight: 700, margin: 0, fontSize: '0.95rem' }}>Error loading notifications</p>
              <p style={{ fontSize: '0.85rem', margin: '0.25rem 0 0', color: '#9B2C2C' }}>{error}</p>
            </div>
            <button
              id="notifications-retry-button"
              onClick={() => { void fetchNotifications(); }}
              style={{
                backgroundColor: '#DC2626',
                color: '#ffffff',
                border: 'none',
                padding: '0.55rem 1.35rem',
                borderRadius: '9999px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.85rem',
                minHeight: '44px',
                boxShadow: '0 2px 8px rgba(220, 38, 38, 0.2)',
                transition: 'all 0.15s ease',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Loading Skeleton State ── */}
        {loading && (
          <div id="notifications-loading" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '18px',
                  padding: '1.35rem',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.04)',
                  minHeight: '90px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      height: '1.1rem',
                      width: '35%',
                      backgroundColor: '#EAE4D9',
                      borderRadius: '6px',
                    }}
                  />
                  <div
                    style={{
                      height: '0.85rem',
                      width: '15%',
                      backgroundColor: '#F3EFE8',
                      borderRadius: '6px',
                    }}
                  />
                </div>
                <div
                  style={{
                    height: '0.85rem',
                    width: '75%',
                    backgroundColor: '#F3EFE8',
                    borderRadius: '6px',
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ── Empty State ── */}
        {!loading && !error && notifications.length === 0 && (
          <div
            id="notifications-empty"
            data-testid="notifications-empty"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '24px',
              padding: '3.75rem 2rem',
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(7, 51, 39, 0.04)',
              border: '1.5px dashed #D4C9BA',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #E8DFD1',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
                boxShadow: '0 4px 12px rgba(7, 51, 39, 0.06)',
                fontSize: '2rem',
              }}
            >
              {filterUnreadOnly ? '🎉' : <VishkaraaBrandMark size={42} />}
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif' }}>
              {filterUnreadOnly ? "You're all caught up!" : 'No notifications yet'}
            </h2>
            <p
              style={{
                color: '#5C6E66',
                fontSize: '0.9rem',
                marginTop: '0.65rem',
                marginBottom: '1.75rem',
                maxWidth: '440px',
                marginLeft: 'auto',
                marginRight: 'auto',
                lineHeight: 1.6,
              }}
            >
              {filterUnreadOnly
                ? 'All of your notifications have been read. Switch to all notifications to review your past activity.'
                : 'When you place orders, make payments, or receive tracking updates, your alerts will appear here.'}
            </p>
            {filterUnreadOnly ? (
              <button
                onClick={() => setFilterUnreadOnly(false)}
                style={{
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  border: '1.5px solid rgba(196, 139, 40, 0.4)',
                  padding: '0.65rem 1.65rem',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  minHeight: '44px',
                  boxShadow: '0 4px 12px rgba(7, 51, 39, 0.14)',
                  transition: 'all 0.2s ease',
                }}
              >
                View All Notifications
              </button>
            ) : (
              <Link
                to="/products"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  border: '1.5px solid rgba(196, 139, 40, 0.4)',
                  textDecoration: 'none',
                  padding: '0.65rem 1.65rem',
                  borderRadius: '9999px',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  minHeight: '44px',
                  boxShadow: '0 4px 12px rgba(7, 51, 39, 0.14)',
                  transition: 'all 0.2s ease',
                }}
              >
                Explore Natural Wellness
              </Link>
            )}
          </div>
        )}

        {/* ── Populated Notification List ── */}
        {!loading && !error && notifications.length > 0 && (
          <div
            id="notifications-list"
            data-testid="notifications-list"
            role="list"
            aria-label="Notification list"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            {notifications.map((item) => {
              const catBadge = getCategoryBadgeStyle(item.category);
              const eventIcon = getEventIcon(item.eventType);
              const isUnread = !item.isRead;

              return (
                <div
                  key={item.id}
                  id={`notification-item-${item.id}`}
                  data-testid="notification-item"
                  data-unread={isUnread ? 'true' : 'false'}
                  role="listitem"
                  tabIndex={0}
                  onClick={() => handleCardClick(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick(item);
                    }
                  }}
                  style={{
                    background: isUnread
                      ? 'linear-gradient(180deg, #FFFFFF 0%, #F5FBF7 100%)'
                      : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderLeft: isUnread ? '5px solid #073327' : '5px solid transparent',
                    borderTop: isUnread ? '1.5px solid rgba(7, 51, 39, 0.22)' : '1.5px solid #E8DFD1',
                    borderRight: isUnread ? '1.5px solid rgba(7, 51, 39, 0.22)' : '1.5px solid #E8DFD1',
                    borderBottom: isUnread ? '1.5px solid rgba(7, 51, 39, 0.22)' : '1.5px solid #E8DFD1',
                    borderRadius: '18px',
                    padding: '1.35rem',
                    boxShadow: isUnread
                      ? '0 6px 18px rgba(7, 51, 39, 0.06)'
                      : '0 2px 10px rgba(7, 51, 39, 0.03)',
                    cursor: item.actionUrl ? 'pointer' : 'default',
                    transition: 'all 0.15s ease',
                    position: 'relative',
                    outline: 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.85rem',
                    }}
                  >
                    {/* Left: Icon & Content */}
                    <div style={{ display: 'flex', gap: '0.85rem', flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: '1.5rem',
                          lineHeight: 1,
                          marginTop: '0.125rem',
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      >
                        {eventIcon}
                      </span>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            flexWrap: 'wrap',
                            marginBottom: '0.35rem',
                          }}
                        >
                          <h3
                            style={{
                              fontSize: '0.95rem',
                              fontWeight: isUnread ? 700 : 600,
                              color: isUnread ? '#073327' : '#2C3E35',
                              margin: 0,
                            }}
                          >
                            {item.title}
                          </h3>

                          {/* Unread Pill */}
                          {isUnread && (
                            <span
                              style={{
                                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                                color: '#FFFDF9',
                                fontSize: '0.6875rem',
                                fontWeight: 700,
                                padding: '0.12rem 0.5rem',
                                borderRadius: '9999px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                boxShadow: '0 2px 6px rgba(7, 51, 39, 0.15)',
                              }}
                            >
                              New
                            </span>
                          )}

                          {/* Category Badge */}
                          <span
                            style={{
                              backgroundColor: catBadge.bg,
                              color: catBadge.color,
                              fontSize: '0.6875rem',
                              fontWeight: 600,
                              padding: '0.12rem 0.55rem',
                              borderRadius: '9999px',
                            }}
                          >
                            {catBadge.label}
                          </span>
                        </div>

                        {/* Notification Body */}
                        <p
                          style={{
                            fontSize: '0.875rem',
                            color: isUnread ? '#1F2937' : '#5C6E66',
                            margin: '0.25rem 0 0.5rem 0',
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.body}
                        </p>

                        {/* Action link if available */}
                        {item.actionUrl && (
                          <div style={{ marginTop: '0.5rem' }}>
                            <span
                              style={{
                                color: '#073327',
                                fontSize: '0.8125rem',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                              }}
                            >
                              View details →
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Timestamp & Mark Read action */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: '0.5rem',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.75rem',
                          color: '#7A8C82',
                          whiteSpace: 'nowrap',
                          fontWeight: 500,
                        }}
                      >
                        {formatRelativeTime(item.createdAt)}
                      </span>

                      {isUnread && (
                        <button
                          id={`mark-read-btn-${item.id}`}
                          aria-label={`Mark "${item.title}" as read`}
                          onClick={(e) => { void handleMarkAsRead(item.id, e); }}
                          disabled={actionInProgress === item.id}
                          style={{
                            fontSize: '0.75rem',
                            color: '#073327',
                            backgroundColor: '#FFFDF9',
                            border: '1.5px solid #E8DFD1',
                            padding: '0.3rem 0.75rem',
                            borderRadius: '9999px',
                            cursor: 'pointer',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            minHeight: '38px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            boxShadow: '0 2px 6px rgba(7, 51, 39, 0.05)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          ✓ Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Pagination Controls ── */}
        {!loading && !error && totalPages > 1 && (
          <div
            id="notifications-pagination"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1.75rem',
              padding: '1rem 0',
              borderTop: '1.5px solid #E8DFD1',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span style={{ fontSize: '0.85rem', color: '#5C6E66', fontWeight: 500 }}>
              Showing {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} of {total}
            </span>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                id="pagination-prev-button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={{
                  padding: '0.5rem 1.15rem',
                  fontSize: '0.85rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page <= 1 ? '#FAF8F4' : '#FFFFFF',
                  color: page <= 1 ? '#A09C94' : '#073327',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  minHeight: '44px',
                  boxShadow: page <= 1 ? 'none' : '0 2px 6px rgba(7, 51, 39, 0.04)',
                  transition: 'all 0.15s ease',
                }}
              >
                Previous
              </button>

              <button
                id="pagination-next-button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={{
                  padding: '0.5rem 1.15rem',
                  fontSize: '0.85rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: page >= totalPages ? '#FAF8F4' : '#FFFFFF',
                  color: page >= totalPages ? '#A09C94' : '#073327',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  minHeight: '44px',
                  boxShadow: page >= totalPages ? 'none' : '0 2px 6px rgba(7, 51, 39, 0.04)',
                  transition: 'all 0.15s ease',
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        [data-theme='dark'] #notification-center-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #notification-center-page h1 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #notification-center-page button[role="tab"] {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page button[role="tab"][style*="linear-gradient"] {
          background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%) !important;
          border-color: #C48B28 !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page div[style*="background: #FFFFFF"],
        [data-theme='dark'] #notification-center-page div[style*="backgroundColor: '#FFFFFF'"],
        [data-theme='dark'] #notification-center-page div[style*="linear-gradient(180deg"] {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page h3,
        [data-theme='dark'] #notification-center-page h4 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page a[href="/dashboard"] {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #notification-center-page button:not([role="tab"]) {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
      `}</style>
    </div>
  );
}
