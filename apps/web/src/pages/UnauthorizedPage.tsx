import React from 'react';
import { Link } from 'react-router-dom';
import { ArtisanalShieldIcon, ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';

export default function UnauthorizedPage(): React.ReactElement {
  return (
    <main
      id="unauthorized-page"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          border: '1.5px solid #E8DFD1',
          borderRadius: '24px',
          boxShadow: '0 12px 36px rgba(7, 51, 39, 0.08)',
          padding: '3rem 2rem',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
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
          <ArtisanalFoliageCorner size={60} color="#073327" goldColor="#C48B28" />
        </div>

        <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
          <span
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#FEF2F2',
              border: '1.5px solid #FECACA',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArtisanalShieldIcon size={32} />
          </span>
        </div>

        <h1
          id="unauthorized-heading"
          style={{
            fontFamily: 'serif',
            fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)',
            fontWeight: 700,
            color: '#991B1B',
            marginBottom: '0.75rem',
          }}
        >
          403 — Unauthorized
        </h1>
        <p style={{ color: '#5C5549', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: 1.6 }}>
          You do not have permission to access this administrative or protected resource.
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.65rem 1.5rem',
            minHeight: '44px',
            borderRadius: '9999px',
            background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
            color: '#FFFDF9',
            fontWeight: 700,
            fontSize: '0.9rem',
            textDecoration: 'none',
            boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
            border: '1px solid rgba(196, 139, 40, 0.35)',
            transition: 'all 0.2s ease',
          }}
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}
