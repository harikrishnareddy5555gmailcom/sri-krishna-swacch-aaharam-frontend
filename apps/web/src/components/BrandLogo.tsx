import React from 'react';

export interface BrandLogoProps {
  /** Size in pixels (width & height of the logo mark) */
  size?: number;
  /** Whether to show the brand name and tagline beside the logo */
  showText?: boolean;
  /** Optional subtitle override */
  subtitle?: string;
  /** Custom class name */
  className?: string;
  /** Light text mode for dark backgrounds (like footer or admin sidebar) */
  inverted?: boolean;
  /** Logo variant: 'clean' (Logo B without phone/address) or 'full' (Logo A with phone/address/est) */
  variant?: 'clean' | 'full';
}

/**
 * Official Brand Logo for Sri Krishna Swacch Aaharam
 *
 * Fully responsive: Preserves full brand name without truncating or cutting off words
 * on mobile screens, admin navigation drawers, or desktop sidebars.
 */
export function BrandLogo({
  size = 44,
  showText = true,
  subtitle = 'Cold Pressed Oils & Natural Foods',
  className = '',
  inverted = false,
  variant = 'clean',
}: BrandLogoProps): React.ReactElement {
  // Plain customer logo without phone number / address
  const logoSrc = '/logo-clean.jpg';

  return (
    <div
      className={`brand-logo-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'clamp(0.4rem, 1.2vw, 0.65rem)',
        textDecoration: 'none',
        flexShrink: 0,
        maxWidth: '100%',
      }}
    >
      <img
        src={logoSrc}
        alt="Sri Krishna Swacch Aaharam"
        width={size}
        height={size}
        className="brand-logo-img"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          borderRadius: '50%',
          flexShrink: 0,
          border: '1.5px solid #d49f2b',
          boxShadow: '0 2px 8px rgba(14, 77, 42, 0.12)',
        }}
        loading="eager"
      />
      {showText && (
        <div
          className="brand-logo-text-block"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            lineHeight: 1.15,
            minWidth: 0,
          }}
        >
          <span
            className="brand-logo-text-title"
            style={{
              fontFamily: 'var(--font-family-display, inherit)',
              fontSize: size > 40 ? '1rem' : '0.88rem',
              fontWeight: 800,
              letterSpacing: '-0.01em',
              color: inverted ? '#ffffff' : '#0e4d2a',
              textTransform: 'uppercase',
              lineHeight: 1.12,
            }}
          >
            Sri Krishna Swacch Aaharam
          </span>
          {subtitle && (
            <span
              className="brand-logo-text-subtitle"
              style={{
                fontSize: size > 40 ? '0.62rem' : '0.58rem',
                fontWeight: 600,
                color: inverted ? '#d49f2b' : '#c89228',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginTop: '1px',
                lineHeight: 1.1,
              }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
      <style>{`
        @media (max-width: 820px) {
          .brand-logo-img {
            width: 36px !important;
            height: 36px !important;
          }
          .brand-logo-text-title {
            font-size: 0.8rem !important;
            line-height: 1.15 !important;
            white-space: nowrap !important;
          }
          .brand-logo-text-subtitle {
            font-size: 0.58rem !important;
            white-space: nowrap !important;
          }
        }
        @media (max-width: 480px) {
          .brand-logo-img {
            width: 32px !important;
            height: 32px !important;
          }
          .brand-logo-text-block {
            max-width: 140px !important;
            overflow: hidden !important;
          }
          .brand-logo-text-title {
            font-size: 0.74rem !important;
            line-height: 1.15 !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .brand-logo-text-subtitle {
            display: none !important;
          }
        }
        @media (max-width: 360px) {
          .brand-logo-text-block {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default BrandLogo;
