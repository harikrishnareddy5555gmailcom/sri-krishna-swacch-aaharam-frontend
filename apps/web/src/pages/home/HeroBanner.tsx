import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { HeroContent } from '@vishkaraa/types';

interface HeroBannerProps {
  hero: HeroContent;
}

export function HeroBanner({ hero }: HeroBannerProps): React.ReactElement {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <section
      id="home-hero"
      aria-labelledby="home-heading"
      className="hero-section"
      style={{
        position: 'relative',
        padding: 'clamp(1rem, 2.5vw, 2.5rem) 1rem clamp(1.5rem, 3vw, 2.5rem)',
        overflow: 'hidden',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="container"
        style={{
          maxWidth: '1240px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* ── Main Rounded Banner with Full Background Image & Left-to-Right Blur ── */}
        <div
          className="hero-rounded-card"
          style={{
            position: 'relative',
            borderRadius: 'clamp(20px, 3.5vw, 32px)',
            overflow: 'hidden',
            border: '1.5px solid #E8DFD1',
            boxShadow: '0 16px 44px rgba(7, 51, 39, 0.09)',
            minHeight: 'clamp(460px, 58vh, 580px)',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FAF6EE',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {/* Full Background Image */}
          <img
            src="/hero-natural-foods.jpg"
            alt="Sri Krishna Swacch Aaharam authentic cold pressed oils and wholesome natural foods"
            width={1240}
            height={600}
            onLoad={() => setImageLoaded(true)}
            className="hero-full-bg-image"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'right center',
              zIndex: 0,
              opacity: imageLoaded ? 1 : 0.85,
              transition: 'opacity 0.4s ease',
            }}
            loading="eager"
          />

          {/* 1. Left-to-Right Backdrop Blur Layer */}
          <div
            className="hero-blur-layer"
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              zIndex: 1,
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.3) 72%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.3) 72%, rgba(0,0,0,0) 100%)',
            }}
          />

          {/* 2. Left-to-Right Soft Warm Gradient Scrim Layer for Perfect Contrast */}
          <div
            className="hero-gradient-scrim"
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              zIndex: 2,
              background:
                'linear-gradient(to right, rgba(255, 253, 249, 0.96) 0%, rgba(255, 253, 249, 0.92) 42%, rgba(255, 253, 249, 0.6) 70%, rgba(255, 253, 249, 0.12) 100%)',
            }}
          />

          {/* ── All Brand Matter Overlaid on the Background Image ── */}
          <div
            className="hero-matter-content"
            style={{
              position: 'relative',
              zIndex: 3,
              padding: 'clamp(2rem, 4.5vw, 3.75rem)',
              maxWidth: '640px',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            {/* Origin Badge */}
            <div
              className="hero-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(245, 237, 224, 0.85) 100%)',
                color: '#073327',
                fontSize: '0.825rem',
                fontWeight: 700,
                marginBottom: '1.25rem',
                border: '1.5px solid rgba(196, 139, 40, 0.4)',
                boxShadow: '0 2px 8px rgba(196, 139, 40, 0.12)',
              }}
            >
              <span style={{ color: '#C48B28' }}>✦</span>
              <span>Macherla • Serving Since 2019</span>
            </div>

            {/* Display Headline */}
            <h1
              id="home-heading"
              className="hero-headline"
              style={{
                fontSize: 'clamp(1.95rem, 4.8vw, 3.2rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#182B21',
                marginBottom: '0.85rem',
                letterSpacing: '-0.02em',
                overflowWrap: 'break-word',
              }}
            >
              Sri Krishna
              <br />
              <span style={{ color: '#073327' }}>Swacch Aaharam</span>
            </h1>

            {/* Business Tagline */}
            <div
              className="hero-tagline"
              style={{
                fontSize: 'clamp(0.95rem, 2.2vw, 1.15rem)',
                fontWeight: 700,
                color: '#C48B28',
                marginBottom: '0.75rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                overflowWrap: 'break-word',
              }}
            >
              Cold Pressed Oils &amp; Natural Foods
            </div>

            {/* Explanatory Paragraph */}
            <p
              className="hero-description"
              style={{
                fontSize: 'clamp(0.9rem, 2vw, 1.025rem)',
                lineHeight: 1.65,
                color: '#344c3d',
                marginBottom: '1.85rem',
                maxWidth: '520px',
                overflowWrap: 'break-word',
              }}
            >
              Freshly prepared cold pressed cooking oils and wholesome natural foods directly from Macherla. Pure ingredients, traditional taste, and honest quality for your home.
            </p>

            {/* CTA Buttons */}
            <div
              className="hero-cta-row"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.85rem',
                alignItems: 'center',
                marginBottom: '2rem',
              }}
            >
              <Link
                to="/products"
                className="hero-cta-primary"
                id="home-btn-shop"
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
                  boxShadow: '0 4px 16px rgba(7, 51, 39, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              >
                Shop Products →
              </Link>

              <a
                href="#category-showcase"
                className="hero-cta-secondary"
                id="home-btn-categories"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.85rem 1.65rem',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  color: '#073327',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  border: '1.5px solid #E8DFD1',
                  boxShadow: '0 2px 8px rgba(7, 51, 39, 0.06)',
                  transition: 'all 0.2s ease',
                }}
              >
                Explore Categories
              </a>
            </div>

            {/* Trust Checkmarks */}
            <div
              className="hero-trust-strip"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 125px), 1fr))',
                gap: '0.75rem',
                paddingTop: '1.15rem',
                borderTop: '1.5px solid rgba(196, 139, 40, 0.25)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#073327', minWidth: 0 }}>
                <span style={{ color: '#C48B28', flexShrink: 0 }}>✓</span> <span>Cold Pressed Oils</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#073327', minWidth: 0 }}>
                <span style={{ color: '#C48B28', flexShrink: 0 }}>✓</span> <span>Natural Foods</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#073327', minWidth: 0 }}>
                <span style={{ color: '#C48B28', flexShrink: 0 }}>✓</span> <span>Established 2019</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#073327', minWidth: 0 }}>
                <span style={{ color: '#C48B28', flexShrink: 0 }}>✓</span> <span>Macherla</span>
              </div>
            </div>
          </div>

          {/* Floating Visual Pill at Top Right over clear image window (Mobile) */}
          <div
            className="hero-mobile-image-tag"
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '0.85rem',
              right: '0.85rem',
              zIndex: 3,
              padding: '0.35rem 0.75rem',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 253, 249, 0.94)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1.5px solid rgba(196, 139, 40, 0.4)',
              boxShadow: '0 4px 12px rgba(7, 51, 39, 0.12)',
              display: 'none',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#073327',
            }}
          >
            <span style={{ color: '#C48B28' }}>✦</span>
            <span>100% Pure &amp; Traditional</span>
          </div>

          {/* Floating Visual Pill at Bottom Right (Desktop only) */}
          <div
            className="hero-desktop-floating-badge"
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: '1.5rem',
              right: '1.5rem',
              zIndex: 3,
              padding: '0.75rem 1.15rem',
              borderRadius: '16px',
              backgroundColor: 'rgba(255, 253, 249, 0.94)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.5px solid rgba(196, 139, 40, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              boxShadow: '0 6px 20px rgba(7, 51, 39, 0.1)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#073327' }}>
                Cold Pressed Cooking Oils &amp; Foods
              </div>
              <div style={{ fontSize: '0.75rem', color: '#425B4C' }}>
                Pure Groundnut • Sesame • Coconut • Grains
              </div>
            </div>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#073327',
                backgroundColor: 'rgba(196, 139, 40, 0.15)',
                border: '1px solid rgba(196, 139, 40, 0.3)',
                padding: '0.25rem 0.65rem',
                borderRadius: '9999px',
              }}
            >
              Macherla
            </span>
          </div>
        </div>
      </div>

      <style>{`
        .hero-section {
          background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
          border-bottom: 1.5px solid #E8DFD1;
        }
        /* Dark Theme Support */
        [data-theme='dark'] .hero-section,
        html[data-theme='dark'] .hero-section {
          background: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] .hero-rounded-card,
        html[data-theme='dark'] .hero-rounded-card {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 16px 44px rgba(0, 0, 0, 0.55) !important;
        }
        [data-theme='dark'] .hero-gradient-scrim {
          background: linear-gradient(to right, 
            rgba(17, 24, 20, 0.97) 0%, 
            rgba(17, 24, 20, 0.93) 42%, 
            rgba(17, 24, 20, 0.6) 70%, 
            rgba(17, 24, 20, 0.15) 100%
          ) !important;
        }
        [data-theme='dark'] .hero-headline {
          color: #F5F2EB !important;
        }
        [data-theme='dark'] .hero-headline span {
          color: #D49F2B !important;
        }
        [data-theme='dark'] .hero-description {
          color: #C2CDC7 !important;
        }
        [data-theme='dark'] .hero-badge {
          background: rgba(26, 36, 30, 0.9) !important;
          color: #E6EFEA !important;
          border-color: rgba(212, 159, 43, 0.4) !important;
        }
        [data-theme='dark'] .hero-cta-secondary {
          background-color: #1A241E !important;
          color: #F5F2EB !important;
          border-color: #384A40 !important;
        }
        [data-theme='dark'] .hero-trust-strip div {
          color: #D8E2DC !important;
        }
        [data-theme='dark'] .hero-desktop-floating-badge {
          background-color: rgba(20, 28, 23, 0.95) !important;
          border-color: rgba(212, 159, 43, 0.3) !important;
          color: #F5F2EB !important;
        }
        [data-theme='dark'] .hero-desktop-floating-badge div:first-child > div:first-child {
          color: #F5F2EB !important;
        }
        [data-theme='dark'] .hero-desktop-floating-badge div:first-child > div:last-child {
          color: #A8B7AE !important;
        }

        /* ── Mobile View: Premium Partially Visible Image Feature ── */
        @media (max-width: 768px) {
          #home-hero {
            padding: 0.65rem 0.65rem 1.25rem !important;
          }
          .hero-rounded-card {
            border-radius: 22px !important;
            min-height: auto !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: flex-end !important;
            align-items: stretch !important;
            padding: 0 !important;
            position: relative !important;
            box-sizing: border-box !important;
            overflow: hidden !important;
            box-shadow: 0 14px 38px rgba(7, 51, 39, 0.1) !important;
          }
          .hero-full-bg-image {
            display: block !important;
            object-fit: cover !important;
            object-position: 72% 24% !important;
            opacity: 1 !important;
            height: 100% !important;
          }
          /* Top 0-120px has 0% blur (clear image); then fades smoothly to frosted blur */
          .hero-blur-layer {
            display: block !important;
            mask-image: linear-gradient(to bottom, 
              rgba(0,0,0,0) 0%, 
              rgba(0,0,0,0) 120px, 
              rgba(0,0,0,0.5) 170px, 
              rgba(0,0,0,1) 220px, 
              rgba(0,0,0,1) 100%
            ) !important;
            -webkit-mask-image: linear-gradient(to bottom, 
              rgba(0,0,0,0) 0%, 
              rgba(0,0,0,0) 120px, 
              rgba(0,0,0,0.5) 170px, 
              rgba(0,0,0,1) 220px, 
              rgba(0,0,0,1) 100%
            ) !important;
            backdrop-filter: blur(12px) !important;
            -webkit-backdrop-filter: blur(12px) !important;
          }
          /* Top 0-110px is transparent (clear crisp image); fades smoothly to rich cream */
          .hero-gradient-scrim {
            display: block !important;
            background: linear-gradient(180deg, 
              rgba(255, 253, 249, 0) 0%, 
              rgba(255, 253, 249, 0) 110px, 
              rgba(255, 253, 249, 0.55) 160px, 
              rgba(255, 253, 249, 0.94) 205px, 
              rgba(255, 253, 249, 1) 245px, 
              rgba(255, 253, 249, 1) 100%
            ) !important;
          }
          [data-theme='dark'] .hero-gradient-scrim {
            background: linear-gradient(180deg, 
              rgba(17, 24, 20, 0) 0%, 
              rgba(17, 24, 20, 0) 110px, 
              rgba(17, 24, 20, 0.6) 160px, 
              rgba(17, 24, 20, 0.95) 205px, 
              rgba(17, 24, 20, 1) 245px, 
              rgba(17, 24, 20, 1) 100%
            ) !important;
          }
          .hero-mobile-image-tag {
            display: inline-flex !important;
          }
          [data-theme='dark'] .hero-mobile-image-tag {
            background-color: rgba(20, 28, 23, 0.92) !important;
            color: #F5F2EB !important;
            border-color: rgba(212, 159, 43, 0.45) !important;
          }
          .hero-desktop-floating-badge {
            display: none !important;
          }
          .hero-matter-content {
            display: block !important;
            background: transparent !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            border-radius: 0 !important;
            border: none !important;
            box-shadow: none !important;
            padding: clamp(140px, 24vh, 185px) 1.25rem 1.65rem 1.25rem !important;
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            position: relative !important;
            z-index: 3 !important;
          }
          .hero-badge {
            margin-bottom: 0.65rem !important;
            padding: 0.28rem 0.8rem !important;
            font-size: 0.74rem !important;
            background: rgba(255, 255, 255, 0.95) !important;
            backdrop-filter: blur(8px) !important;
            -webkit-backdrop-filter: blur(8px) !important;
            border: 1.5px solid rgba(196, 139, 40, 0.45) !important;
            box-shadow: 0 4px 12px rgba(7, 51, 39, 0.08) !important;
          }
          .hero-headline {
            font-size: clamp(1.55rem, 5.5vw, 2.05rem) !important;
            margin-bottom: 0.4rem !important;
            line-height: 1.16 !important;
          }
          .hero-tagline {
            font-size: 0.85rem !important;
            margin-bottom: 0.45rem !important;
          }
          .hero-description {
            font-size: 0.875rem !important;
            line-height: 1.55 !important;
            margin-bottom: 1.25rem !important;
          }
          .hero-cta-row {
            gap: 0.65rem !important;
            margin-bottom: 1.35rem !important;
            display: flex !important;
            flex-direction: row !important;
          }
          .hero-cta-primary,
          .hero-cta-secondary {
            flex: 1 1 0 !important;
            padding: 0.72rem 0.85rem !important;
            font-size: 0.85rem !important;
            font-weight: 700 !important;
            text-align: center !important;
            justify-content: center !important;
            white-space: nowrap !important;
          }
          .hero-trust-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.65rem 0.5rem !important;
            padding-top: 1rem !important;
            font-size: 0.78rem !important;
          }
        }

        @media (max-width: 360px) {
          .hero-cta-row {
            flex-direction: column !important;
          }
          .hero-cta-primary,
          .hero-cta-secondary {
            width: 100% !important;
          }
        }
      `}</style>
    </section>
  );
}
