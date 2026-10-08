import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { notificationApi } from '../api/notifications.js';
import { useAuth } from '../auth/AuthContext.js';

interface NotificationBellProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * NotificationBell Component — Phase 14F
 *
 * Entry point to the in-app notification center for authenticated users.
 * Displays bell icon and dynamic unread count badge.
 * Navigates directly to the Notification Center page (/notifications).
 */
export const NotificationBell: React.FC<NotificationBellProps> = ({ className, style }) => {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(typeof res.unreadCount === 'number' ? res.unreadCount : 0);
    } catch {
      // Graceful fallback: maintain existing count if network blip occurs
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void fetchUnreadCount();

    // Listen to custom refresh event (e.g. when notifications are marked read in NotificationCenter)
    const handleRefresh = () => {
      void fetchUnreadCount();
    };

    window.addEventListener('vishkaraa:notifications:refresh', handleRefresh);
    window.addEventListener('focus', handleRefresh);

    return () => {
      window.removeEventListener('vishkaraa:notifications:refresh', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
    };
  }, [fetchUnreadCount]);

  if (!isAuthenticated) {
    return null;
  }

  const badgeText = unreadCount > 99 ? '99+' : unreadCount.toString();
  const label = unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications';

  return (
    <Link
      to="/notifications"
      id="notification-bell"
      aria-label={label}
      title={label}
      className={className}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '2.5rem',
        height: '2.5rem',
        borderRadius: 'var(--radius-md, 0.5rem)',
        color: 'var(--color-text, #374151)',
        backgroundColor: 'var(--surface, #ffffff)',
        border: '1px solid var(--color-border, #e5e7eb)',
        textDecoration: 'none',
        transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
        cursor: 'pointer',
        ...style,
      }}
    >
      {/* Bell SVG Icon */}
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>

      {/* Unread Count Badge */}
      {unreadCount > 0 && (
        <span
          id="notification-bell-badge"
          data-testid="notification-bell-badge"
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-0.3rem',
            right: '-0.3rem',
            backgroundColor: '#059669',
            color: '#ffffff',
            fontSize: '0.6875rem',
            fontWeight: 700,
            lineHeight: 1,
            padding: '0.2rem 0.4rem',
            borderRadius: '9999px',
            minWidth: '1.125rem',
            textAlign: 'center',
            boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
            border: '2px solid #ffffff',
          }}
        >
          {badgeText}
        </span>
      )}
    </Link>
  );
};
