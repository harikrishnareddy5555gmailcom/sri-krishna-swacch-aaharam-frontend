import React from 'react';
import { Link } from 'react-router-dom';
import type { FinalCtaContent } from '@vishkaraa/types';

interface FinalCtaSectionProps {
  finalCtaConfig?: FinalCtaContent;
}

export function FinalCtaSection({ finalCtaConfig }: FinalCtaSectionProps): React.ReactElement {
  const heading = finalCtaConfig?.heading || 'Pure & Wholesome Traditional Foods';
  const description =
    finalCtaConfig?.description ||
    'Fresh cold-pressed cooking oils and natural pantry essentials prepared with care in Macherla.';
  const primaryText = finalCtaConfig?.primaryBtnText || 'Browse Catalog';
  const primaryLink = finalCtaConfig?.primaryBtnLink || '/products';
  const secondaryText = finalCtaConfig?.secondaryBtnText || 'Create Account';
  const secondaryLink = finalCtaConfig?.secondaryBtnLink || '/register';

  return (
    <section
      id="home-final-cta"
      aria-labelledby="cta-heading"
      className="final-cta-section"
      style={{
        padding: 'clamp(3.5rem, 6vw, 5.5rem) 1rem',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
        width: '100%',
        maxWidth: '100vw',
        boxSizing: 'border-box',
      }}
    >
      {/* Decorative ambient aura */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'clamp(320px, 90vw, 700px)',
          height: 'clamp(320px, 90vw, 700px)',
          background: 'radial-gradient(circle, rgba(196, 139, 40, 0.08) 0%, transparent 68%)',
          borderRadius: '50%',
          pointerEvents: 'none',
        }}
      />

      <div
        className="container final-cta-card"
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          position: 'relative',
          zIndex: 1,
          padding: 'clamp(2rem, 4vw, 3rem) clamp(1.25rem, 3vw, 2.5rem)',
          borderRadius: '24px',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          border: '1.5px solid #E8DFD1',
          boxShadow: '0 8px 30px rgba(7, 51, 39, 0.06)',
        }}
      >
        {/* Eyebrow */}
        <div
          className="final-cta-eyebrow"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 1.15rem',
            background: 'linear-gradient(135deg, rgba(196, 139, 40, 0.12) 0%, rgba(7, 51, 39, 0.08) 100%)',
            border: '1.5px solid rgba(196, 139, 40, 0.35)',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#073327',
            marginBottom: '1.25rem',
          }}
        >
          ✦ Sri Krishna Swacch Aaharam ✦
        </div>

        <h2
          id="cta-heading"
          style={{
            fontFamily: 'var(--font-family-display)',
            fontSize: 'clamp(1.85rem, 3.5vw, 2.5rem)',
            fontWeight: 800,
            color: '#073327',
            letterSpacing: '-0.025em',
            lineHeight: 1.18,
            margin: '0 0 1rem 0',
          }}
        >
          {heading}
        </h2>

        <p
          className="final-cta-desc"
          style={{
            color: '#425B4C',
            fontSize: '1rem',
            lineHeight: 1.6,
            margin: '0 0 2rem 0',
          }}
        >
          {description}
        </p>

        <div className="final-cta-btns" style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            to={primaryLink}
            id="home-cta-browse"
            className="final-cta-btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.85rem 1.85rem',
              borderRadius: '9999px',
              backgroundColor: '#073327',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.95rem',
              textDecoration: 'none',
              border: '1.5px solid rgba(196, 139, 40, 0.45)',
              boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
              transition: 'all 0.2s ease',
            }}
          >
            {primaryText} →
          </Link>

          {secondaryLink.startsWith('/') ? (
            <Link
              to={secondaryLink}
              id="home-cta-register"
              className="final-cta-btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.65rem',
                background: '#FFFFFF',
                color: '#073327',
                fontSize: '0.95rem',
                fontWeight: 600,
                borderRadius: '9999px',
                textDecoration: 'none',
                border: '1.5px solid #E8DFD1',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.05)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {secondaryText}
            </Link>
          ) : (
            <a
              href={secondaryLink}
              id="home-cta-register"
              className="final-cta-btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.65rem',
                background: '#FFFFFF',
                color: '#073327',
                fontSize: '0.95rem',
                fontWeight: 600,
                borderRadius: '9999px',
                textDecoration: 'none',
                border: '1.5px solid #E8DFD1',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.05)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {secondaryText}
            </a>
          )}
        </div>

        {/* Factual trust strip */}
        <div
          className="final-cta-checks"
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '1.5rem',
            marginTop: '2.5rem',
            paddingTop: '1.5rem',
            borderTop: '1.5px solid #E8DFD1',
            flexWrap: 'wrap',
          }}
        >
          {['Cold Pressed Oils', 'Natural Foods', 'Established 2019', 'Macherla'].map((t) => (
            <div
              key={t}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.825rem',
                color: '#073327',
                fontWeight: 600,
              }}
            >
              <span style={{ color: '#C48B28', fontWeight: 800 }}>✓</span>
              {t}
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .final-cta-section {
          background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
          border-top: 1.5px solid #E8DFD1;
        }
        [data-theme='dark'] .final-cta-section,
        html[data-theme='dark'] .final-cta-section {
          background: #07150E !important;
          border-top-color: #1B3C2D !important;
        }
        [data-theme='dark'] .final-cta-card,
        html[data-theme='dark'] .final-cta-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5) !important;
        }
        [data-theme='dark'] .final-cta-eyebrow,
        html[data-theme='dark'] .final-cta-eyebrow {
          color: #F3C55C !important;
          background: rgba(196, 139, 40, 0.15) !important;
          border-color: rgba(196, 139, 40, 0.4) !important;
        }
        [data-theme='dark'] #cta-heading,
        html[data-theme='dark'] #cta-heading {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .final-cta-desc,
        html[data-theme='dark'] .final-cta-desc {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .final-cta-btn-secondary,
        html[data-theme='dark'] .final-cta-btn-secondary {
          background: #132D21 !important;
          color: #FAF6ED !important;
          border-color: #1B3C2D !important;
        }
        [data-theme='dark'] .final-cta-checks {
          border-top-color: #1B3C2D !important;
        }
        [data-theme='dark'] .final-cta-checks div,
        html[data-theme='dark'] .final-cta-checks div {
          color: #FAF6ED !important;
        }

        @media (max-width: 640px) {
          #home-final-cta {
            padding: 2.25rem 0.85rem !important;
          }
          .final-cta-card {
            padding: 1.35rem 1rem !important;
            border-radius: 16px !important;
          }
          .final-cta-eyebrow {
            padding: 0.25rem 0.65rem !important;
            font-size: 0.68rem !important;
            margin-bottom: 0.75rem !important;
          }
          #cta-heading {
            font-size: 1.4rem !important;
            margin-bottom: 0.5rem !important;
          }
          .final-cta-desc {
            font-size: 0.82rem !important;
            margin-bottom: 1.15rem !important;
            line-height: 1.45 !important;
          }
          .final-cta-btns {
            gap: 0.5rem !important;
          }
          .final-cta-btn-primary,
          .final-cta-btn-secondary {
            flex: 1 1 0 !important;
            padding: 0.6rem 0.75rem !important;
            font-size: 0.82rem !important;
            white-space: nowrap !important;
            justify-content: center !important;
          }
          .final-cta-checks {
            margin-top: 1.25rem !important;
            padding-top: 1rem !important;
            gap: 0.65rem 1rem !important;
          }
        }
      `}</style>
    </section>
  );
}
