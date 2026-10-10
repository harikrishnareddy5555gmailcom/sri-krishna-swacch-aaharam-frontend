import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { UserRole } from '@vishkaraa/types';
import {
  ArtisanalShieldIcon,
  ArtisanalFoliageCorner,
  ArtisanalLedgerIcon,
  ArtisanalBottlesIcon,
} from '../components/ArtisanalIcons.js';

export default function UnauthorizedPage(): React.ReactElement {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const isCustomer = user?.role === UserRole.USER;
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;

  const handleSwitchAccount = async (): Promise<void> => {
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <main
      id="unauthorized-page"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          border: '1.5px solid #E8DFD1',
          borderRadius: '24px',
          boxShadow: '0 16px 40px rgba(7, 51, 39, 0.09)',
          padding: 'clamp(2rem, 5vw, 3rem) clamp(1.25rem, 4vw, 2.5rem)',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Subtle Decorative Foliage Accent */}
        <div
          style={{
            position: 'absolute',
            top: '-4px',
            right: '-4px',
            opacity: 0.85,
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        >
          <ArtisanalFoliageCorner size={64} color="#073327" goldColor="#C48B28" />
        </div>

        {/* Status Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.85rem',
              borderRadius: '9999px',
              backgroundColor: '#FEF2F2',
              border: '1.2px solid #FECACA',
              color: '#991B1B',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            <ArtisanalShieldIcon size={16} />
            HTTP 403 · Access Restricted
          </span>
        </div>

        <h1
          id="unauthorized-heading"
          style={{
            fontFamily: 'serif',
            fontSize: 'clamp(1.6rem, 3.5vw, 2.1rem)',
            fontWeight: 700,
            color: '#073327',
            margin: '0 0 0.75rem 0',
            letterSpacing: '-0.02em',
          }}
        >
          {isCustomer
            ? 'Administrator Access Required'
            : isAdmin
              ? 'Permission Level Required'
              : 'Sign-in Required'}
        </h1>

        {/* Detailed Explanation Box — Tells the user WHY */}
        <div
          id="unauthorized-reason-box"
          style={{
            textAlign: 'left',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E8DFD1',
            borderRadius: '16px',
            padding: '1.15rem 1.25rem',
            margin: '1.25rem 0 1.75rem 0',
            fontSize: '0.875rem',
            lineHeight: 1.6,
            color: '#4A4337',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
          }}
        >
          {isAuthenticated && user ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#78716C', fontWeight: 600 }}>Currently Signed In As:</span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '9999px',
                    backgroundColor: isCustomer ? '#FEF3C7' : '#DCFCE7',
                    border: `1px solid ${isCustomer ? '#FDE68A' : '#BBF7D0'}`,
                    color: isCustomer ? '#92400E' : '#166534',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  {isCustomer ? '👤 Customer / User' : `👑 ${user.role}`}
                </span>
              </div>
              <div style={{ fontWeight: 600, color: '#1C1917', marginBottom: '0.4rem', wordBreak: 'break-all' }}>
                {user.email || (user as unknown as { phone?: string })?.phone || 'Active Session'}
              </div>
              <p style={{ margin: 0, color: '#57534E', fontSize: '0.825rem' }}>
                {isCustomer
                  ? 'This page is part of the Administrative Portal (orders processing, catalog, invoices, or financial reporting). Customer accounts do not have administrator permissions.'
                  : 'Your administrator account does not currently have the specific permissions required to access this feature.'}
              </p>
            </>
          ) : (
            <p style={{ margin: 0, color: '#57534E', fontSize: '0.85rem' }}>
              You are currently signed out. This administrative resource is protected and requires an active Store Administrator or Super Admin session.
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            alignItems: 'stretch',
          }}
        >
          {isCustomer ? (
            <>
              <button
                type="button"
                id="unauthorized-switch-account-btn"
                onClick={() => { void handleSwitchAccount(); }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  minHeight: '46px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>🔑</span>
                <span>Sign In with Admin Account</span>
              </button>
              <Link
                to="/"
                id="unauthorized-back-home-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.7rem 1.5rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  background: '#FFFFFF',
                  color: '#073327',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  border: '1.5px solid #D1E5DA',
                  transition: 'all 0.2s ease',
                }}
              >
                ← Return to Store Home
              </Link>
              <Link
                to="/orders"
                style={{
                  marginTop: '0.35rem',
                  color: '#78716C',
                  fontSize: '0.8rem',
                  textDecoration: 'underline',
                  fontWeight: 500,
                }}
              >
                View My Customer Orders & Account
              </Link>
            </>
          ) : isAdmin ? (
            <>
              <Link
                to="/admin/finance"
                id="unauthorized-goto-finance-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  minHeight: '46px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                  transition: 'all 0.2s ease',
                }}
              >
                <ArtisanalLedgerIcon size={18} />
                <span>Go to Admin Finance</span>
              </Link>
              <Link
                to="/admin"
                id="unauthorized-goto-admin-dashboard-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.7rem 1.5rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  background: '#FFFFFF',
                  color: '#073327',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  border: '1.5px solid #D1E5DA',
                  transition: 'all 0.2s ease',
                }}
              >
                ← Admin Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                id="unauthorized-signin-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.75rem 1.5rem',
                  minHeight: '46px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                  transition: 'all 0.2s ease',
                }}
              >
                Sign In to Account
              </Link>
              <Link
                to="/"
                id="unauthorized-back-home-guest-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.7rem 1.5rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  background: '#FFFFFF',
                  color: '#073327',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  border: '1.5px solid #D1E5DA',
                  transition: 'all 0.2s ease',
                }}
              >
                ← Back to Home
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
