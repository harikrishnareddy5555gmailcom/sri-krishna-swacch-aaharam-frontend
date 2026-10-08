import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { healthApi } from '../api/health.api.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import type { HealthCheckResponse } from '@vishkaraa/types';

/**
 * Health Page — Frontend ↔ Backend connectivity verification.
 * Shows the backend health status.
 */
export default function HealthPage(): React.ReactElement {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [data, setData] = useState<HealthCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkHealth = async (): Promise<void> => {
      try {
        const response = await healthApi.check();
        setData(response.data);
        setStatus('ok');
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    };

    void checkHealth();
  }, []);

  return (
    <main
      id="health-page"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
        fontFamily: 'var(--font-family-sans)',
        background: '#FAF8F4',
      }}
    >
      <div
        id="health-status"
        style={{
          width: '100%',
          maxWidth: '480px',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          borderRadius: '24px',
          border: '1.5px solid #E8DFD1',
          boxShadow: '0 12px 36px rgba(7, 51, 39, 0.08)',
          padding: '2.5rem 2rem',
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

        <h1
          style={{
            fontFamily: 'serif',
            fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)',
            fontWeight: 700,
            color: '#073327',
            marginBottom: '1.25rem',
          }}
        >
          System Health Check
        </h1>

        {status === 'loading' && (
          <p id="health-loading" aria-live="polite" style={{ color: '#5C5549' }}>
            Checking backend health…
          </p>
        )}

        {status === 'ok' && data && (
          <div id="health-ok">
            <p
              style={{ color: '#0A4A38', fontWeight: 700, fontSize: '1.15rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
            >
              <span>✅</span> API is Online
            </p>
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: '#5C5549', fontSize: '0.9rem' }}>
              <p style={{ margin: 0 }}>
                Status: <strong style={{ color: '#073327' }}>{data.status}</strong>
              </p>
              <p style={{ margin: 0 }}>
                Version: <strong style={{ color: '#073327' }}>{data.version}</strong>
              </p>
              <p style={{ margin: 0 }}>
                Database: <strong style={{ color: '#073327' }}>{data.services.database}</strong>
              </p>
              <p
                style={{
                  color: '#8A8275',
                  fontSize: '0.8rem',
                  marginTop: '0.5rem',
                }}
              >
                {new Date(data.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div id="health-error">
            <p style={{ color: '#991B1B', fontWeight: 700, fontSize: '1.15rem' }}>
              ❌ API Unreachable
            </p>
            <p
              style={{
                marginTop: '0.5rem',
                color: '#5C5549',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </p>
            <p
              style={{ marginTop: '0.5rem', color: '#8A8275', fontSize: '0.75rem' }}
            >
              Make sure the API server is running on port 3001.
            </p>
          </div>
        )}

        <div style={{ marginTop: '2rem' }}>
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
      </div>

      <style>{`
        [data-theme='dark'] #health-page {
          background: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #health-status {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
        }

        [data-theme='dark'] #health-page h1,
        [data-theme='dark'] #health-page h2 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #health-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #health-details-card {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }
      `}</style>
    </main>
  );
}
