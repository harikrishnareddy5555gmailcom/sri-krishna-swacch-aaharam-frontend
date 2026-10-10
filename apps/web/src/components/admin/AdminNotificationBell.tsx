/**
 * AdminNotificationBell — Phase 4
 *
 * Displays an animated bell icon in the admin header.
 * - Polls /notifications/unread-count every 30 seconds
 * - Shows a red badge with the unread count (capped at 99+)
 * - Clicking the bell opens a dropdown of the 5 most recent notifications
 * - Bell animates (rings) whenever there are unread notifications
 * - Links to /admin/notifications for the full list
 *
 * Uses the existing notificationApi from apps/web/src/api/notifications.ts
 * which hits /notifications/* on behalf of the authenticated user.
 * Because admins are authenticated users, ADMIN_NEW_ORDER notifications
 * (created in orders.service.ts) land in their notification feed.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { notificationApi } from '../../api/notifications.js';

export function playNotificationChime(): void {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // Tone 1: 523.25 Hz (C5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.18);

    // Tone 2: 659.25 Hz (E5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.12);
    gain2.gain.setValueAtTime(0.12, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.35);
  } catch {
    // Silent fail if AudioContext is not allowed or supported
  }
}

export function AdminNotificationBell(): React.ReactElement {
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('admin_notification_sound_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const prevCountRef = useRef<number | null>(null);
  const [recentNotifs, setRecentNotifs] = useState<Array<{
    id: string;
    title: string;
    body: string;
    isRead: boolean;
    actionUrl?: string | null;
  }>>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // ── Poll unread count every 30 seconds ──────────────────────────────────────
  const pollUnreadCount = useCallback(async () => {
    try {
      const res = await notificationApi.getUnreadCount();
      const newCount = res.unreadCount ?? 0;
      if (
        prevCountRef.current !== null &&
        newCount > prevCountRef.current &&
        soundEnabled
      ) {
        playNotificationChime();
      }
      prevCountRef.current = newCount;
      setUnreadCount(newCount);
    } catch {
      // Silent — don't disrupt the UI on network errors
    }
  }, [soundEnabled]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('admin_notification_sound_enabled', String(next));
      } catch {
        // ignore
      }
      if (next) {
        playNotificationChime();
      }
      return next;
    });
  };

  useEffect(() => {
    void pollUnreadCount();
    const interval = setInterval(() => { void pollUnreadCount(); }, 30_000);
    return () => clearInterval(interval);
  }, [pollUnreadCount]);

  // ── Close dropdown on outside click ─────────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Load 5 recent notifications when dropdown opens ─────────────────────────
  const loadRecentNotifs = useCallback(async () => {
    setLoadingRecent(true);
    try {
      const res = await notificationApi.getNotifications({ page: 1, limit: 5 });
      setRecentNotifs((res.items ?? []) as Array<{
        id: string;
        title: string;
        body: string;
        isRead: boolean;
        actionUrl?: string | null;
      }>);
    } catch {
      // Silent
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  const handleBellClick = () => {
    const nowOpen = !open;
    setOpen(nowOpen);
    if (nowOpen) {
      void loadRecentNotifs();
    }
  };

  const hasUnread = unreadCount > 0;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* ── Bell Button ── */}
      <button
        id="admin-notification-bell"
        onClick={handleBellClick}
        aria-label={`${unreadCount} unread admin notifications`}
        title="Notifications"
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: hasUnread
            ? 'linear-gradient(135deg, #FEF2F2 0%, #FFF5F5 100%)'
            : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          border: hasUnread ? '2px solid #FECACA' : '1.5px solid #E8DFD1',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          transition: 'all 0.2s ease',
          fontSize: '1.2rem',
          flexShrink: 0,
          animation: hasUnread ? 'admin-bell-ring 1s ease 0s 3' : 'none',
          boxShadow: hasUnread
            ? '0 2px 8px rgba(220,38,38,0.18)'
            : '0 2px 8px rgba(7,51,39,0.08)',
        }}
      >
        🔔
        {hasUnread && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#DC2626',
              color: '#fff',
              borderRadius: '9999px',
              minWidth: '18px',
              height: '18px',
              fontSize: '0.65rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 3px',
              border: '2px solid #fff',
              boxShadow: '0 2px 6px rgba(220,38,38,0.45)',
              lineHeight: 1,
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Dropdown ── */}
      {open && (
        <div
          className="admin-notification-dropdown"
          style={{
            position: 'absolute',
            top: '52px',
            right: 0,
            width: '320px',
            maxWidth: '92vw',
            background: '#FFFFFF',
            border: '1.5px solid #E8DFD1',
            borderRadius: '16px',
            boxShadow: '0 12px 40px rgba(7,51,39,0.16)',
            zIndex: 9999,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '0.85rem 1rem',
              borderBottom: '1px solid #E8DFD1',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#FAFAF8',
              flexWrap: 'wrap',
              gap: '0.4rem',
            }}
          >
            <span style={{ fontWeight: 700, color: '#073327', fontSize: '0.9rem' }}>
              🔔 Notifications
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                type="button"
                id="admin-notification-sound-toggle"
                onClick={toggleSound}
                title={soundEnabled ? 'Sound alert enabled (click to mute)' : 'Sound alert muted (click to enable)'}
                aria-label={soundEnabled ? 'Disable notification sound' : 'Enable notification sound'}
                style={{
                  background: soundEnabled ? '#FEF3C7' : '#F3F4F6',
                  border: soundEnabled ? '1px solid #FCD34D' : '1px solid #E5E7EB',
                  borderRadius: '9999px',
                  padding: '0.15rem 0.45rem',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: soundEnabled ? '#92400E' : '#6B7280',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                }}
              >
                {soundEnabled ? '🔊 Sound On' : '🔈 Sound Off'}
              </button>
              {hasUnread && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#DC2626',
                    background: '#FEF2F2',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '9999px',
                    border: '1px solid #FECACA',
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>
          </div>

          {/* Body */}
          {loadingRecent ? (
            <div
              style={{
                padding: '1.5rem',
                textAlign: 'center',
                color: '#8A8275',
                fontSize: '0.875rem',
              }}
            >
              Loading…
            </div>
          ) : recentNotifs.length === 0 ? (
            <div
              style={{
                padding: '1.75rem 1rem',
                textAlign: 'center',
                color: '#8A8275',
                fontSize: '0.875rem',
              }}
            >
              <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>🌿</div>
              No notifications yet
            </div>
          ) : (
            <div>
              {recentNotifs.map((n) => (
                <Link
                  key={n.id}
                  to={n.actionUrl ?? '/admin/orders'}
                  onClick={() => setOpen(false)}
                  style={{
                    display: 'block',
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #F3ECE0',
                    textDecoration: 'none',
                    background: !n.isRead ? '#FFFCF5' : '#FFFFFF',
                    transition: 'background 0.15s ease',
                  }}
                >
                  {!n.isRead && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        background: '#C48B28',
                        marginRight: '6px',
                        verticalAlign: 'middle',
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <span
                    style={{
                      fontWeight: n.isRead ? 500 : 700,
                      color: '#1C1917',
                      fontSize: '0.84rem',
                    }}
                  >
                    {n.title}
                  </span>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#8A8275',
                      marginTop: '0.15rem',
                      paddingLeft: n.isRead ? '0' : '13px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {n.body}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Footer */}
          <Link
            to="/admin/notifications"
            onClick={() => setOpen(false)}
            style={{
              display: 'block',
              padding: '0.75rem 1rem',
              textAlign: 'center',
              color: '#073327',
              fontWeight: 700,
              fontSize: '0.82rem',
              textDecoration: 'none',
              background: '#FAF7F0',
              borderTop: '1px solid #E8DFD1',
              transition: 'background 0.15s ease',
            }}
          >
            View All Notifications →
          </Link>
        </div>
      )}

      {/* ── Bell ring keyframe animation & mobile positioning ── */}
      <style>{`
        @keyframes admin-bell-ring {
          0%,100% { transform: rotate(0deg); }
          15%      { transform: rotate(-18deg); }
          30%      { transform: rotate(18deg); }
          45%      { transform: rotate(-12deg); }
          60%      { transform: rotate(12deg); }
          75%      { transform: rotate(-6deg); }
          90%      { transform: rotate(6deg); }
        }

        @media (max-width: 640px) {
          .admin-notification-dropdown {
            position: fixed !important;
            top: 56px !important;
            left: 8px !important;
            right: 8px !important;
            width: auto !important;
            max-width: calc(100vw - 16px) !important;
            max-height: 82vh !important;
            overflow-y: auto !important;
            box-shadow: 0 16px 48px rgba(0, 0, 0, 0.25) !important;
          }
        }
      `}</style>
    </div>
  );
}
