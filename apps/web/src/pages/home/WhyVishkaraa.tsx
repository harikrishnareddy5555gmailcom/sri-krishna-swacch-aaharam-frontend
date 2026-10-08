import React from 'react';
import {
  ArtisanalBottlesIcon,
  ArtisanalScrollsIcon,
  ArtisanalShieldIcon,
  ArtisanalTruckIcon,
  ArtisanalFoliageCorner,
} from '../../components/ArtisanalIcons.js';

const pillars = [
  {
    icon: <ArtisanalBottlesIcon size={38} />,
    title: 'Cold Pressed Oils',
    body: 'Extracted slowly in traditional wooden chekku at gentle speeds to retain authentic natural taste and aroma.',
    iconBg: 'rgba(14, 77, 42, 0.08)',
  },
  {
    icon: <ArtisanalScrollsIcon size={38} />,
    title: 'Natural Foods',
    body: 'Wholesome grains, pulses, flours, spices, and traditional homemade food essentials for your family.',
    iconBg: 'rgba(212, 159, 43, 0.1)',
  },
  {
    icon: <ArtisanalShieldIcon size={38} />,
    title: 'Serving Since 2019',
    body: 'Over half a decade of trusted quality and community relationships built on honest traditional food.',
    iconBg: 'rgba(14, 77, 42, 0.08)',
  },
  {
    icon: <ArtisanalTruckIcon size={38} />,
    title: 'Macherla Location',
    body: 'Locally operated opposite to ICICI Bank in Macherla, with direct contact and personal care for every customer.',
    iconBg: 'rgba(212, 159, 43, 0.1)',
  },
];

const stats = [
  { value: '100%', label: 'Cold Pressed' },
  { value: 'Natural', label: 'Foods & Grains' },
  { value: '2019', label: 'Established' },
  { value: 'Macherla', label: 'Store Location' },
];

export function WhyVishkaraa(): React.ReactElement {
  return (
    <section
      id="why-choose-us"
      aria-labelledby="why-heading"
      style={{
        backgroundColor: 'var(--color-bg)',
        padding: '5rem 1rem',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <div className="container" style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 3.5rem' }}>
          <span
            style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--brand-gold)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              display: 'block',
              marginBottom: '0.35rem',
            }}
          >
            Why Choose Us
          </span>
          <h2
            id="why-heading"
            aria-label="Why Choose Sri Krishna Swacch Aaharam"
            style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)',
              fontWeight: 800,
              color: 'var(--brand-forest)',
              letterSpacing: '-0.02em',
              margin: '0 0 0.5rem 0',
            }}
          >
            Why Choose Sri Krishna Swacch Aaharam
          </h2>
          <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.975rem', margin: 0, lineHeight: 1.5 }}>
            Pure cold pressed oils and natural foods prepared with traditional care and uncompromised honesty.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div
          className="why-pillars-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
            gap: '1.25rem',
            marginBottom: '3.5rem',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {pillars.map((p) => (
            <div
              key={p.title}
              className="card-hover why-pillar-card"
              style={{
                borderRadius: '18px',
                border: '1.5px solid #E8DFD1',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                padding: '2rem 1.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                boxShadow: '0 4px 18px rgba(7, 51, 39, 0.05)',
                transition: 'all 0.25s ease',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Delicate foliage corner watermark */}
              <span className="why-pillar-corner">
                <ArtisanalFoliageCorner size={34} opacity={0.35} />
              </span>

              <div
                className="why-pillar-icon-box"
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #F5EDE0 100%)',
                  border: '1.5px solid rgba(196, 139, 40, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 2px 8px rgba(196, 139, 40, 0.12)',
                }}
                aria-hidden="true"
              >
                {p.icon}
              </div>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <h3
                  className="why-pillar-title"
                  style={{
                    fontFamily: 'var(--font-family-display)',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#073327',
                    margin: '0 0 0.5rem 0',
                  }}
                >
                  {p.title}
                </h3>
                <p
                  className="why-pillar-body"
                  style={{
                    fontSize: '0.9rem',
                    color: '#425B4C',
                    lineHeight: 1.55,
                    margin: 0,
                  }}
                >
                  {p.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Factual Information Stats Strip */}
        <div
          className="why-stats-strip"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
            gap: '1.25rem',
            padding: 'clamp(1.25rem, 3vw, 2rem)',
            borderRadius: '20px',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            boxShadow: '0 4px 20px rgba(7, 51, 39, 0.05)',
            textAlign: 'center',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {stats.map((s) => (
            <div key={s.label}>
              <div
                className="why-stat-value"
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)',
                  fontWeight: 800,
                  color: '#C48B28',
                  lineHeight: 1.1,
                  marginBottom: '0.25rem',
                }}
              >
                {s.value}
              </div>
              <div
                className="why-stat-label"
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#073327',
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        [data-theme='dark'] #why-choose-us {
          background-color: #07150E !important;
        }
        [data-theme='dark'] .why-pillar-card {
          background: linear-gradient(180deg, #0D2218 0%, #07150E 100%) !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] .why-pillar-card:hover {
          border-color: #C48B28 !important;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6) !important;
        }
        [data-theme='dark'] .why-pillar-icon-box {
          background: linear-gradient(135deg, #143525 0%, #0A1C14 100%) !important;
          border-color: rgba(196, 139, 40, 0.4) !important;
        }
        [data-theme='dark'] .why-pillar-title {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .why-pillar-body {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .why-stats-strip {
          background: linear-gradient(180deg, #0D2218 0%, #07150E 100%) !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] .why-stat-value {
          color: #F3C55C !important;
        }
        [data-theme='dark'] .why-stat-label {
          color: #CAD6CF !important;
        }

        @media (max-width: 640px) {
          #why-choose-us {
            padding: 2.75rem 1rem !important;
          }
          .why-pillars-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem !important;
            margin-bottom: 1.75rem !important;
          }
          .why-pillar-card {
            padding: 0.85rem !important;
            gap: 0.5rem !important;
            border-radius: 14px !important;
          }
          .why-pillar-corner {
            display: none !important;
          }
          .why-pillar-icon-box {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
          }
          .why-pillar-icon-box svg {
            width: 22px !important;
            height: 22px !important;
          }
          .why-pillar-title {
            font-size: 0.85rem !important;
            margin-bottom: 0.25rem !important;
            line-height: 1.25 !important;
          }
          .why-pillar-body {
            font-size: 0.74rem !important;
            line-height: 1.35 !important;
          }
          .why-stats-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem !important;
            padding: 1rem 0.75rem !important;
            border-radius: 14px !important;
          }
          .why-stat-value {
            font-size: 1.35rem !important;
          }
          .why-stat-label {
            font-size: 0.75rem !important;
          }
        }
        @media (max-width: 350px) {
          .why-pillars-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
