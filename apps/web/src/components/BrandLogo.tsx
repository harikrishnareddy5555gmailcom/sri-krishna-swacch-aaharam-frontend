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
  /** Light text mode for dark backgrounds (like footer) */
  inverted?: boolean;
  /** Logo variant: 'clean' (Logo B without phone/address) or 'full' (Logo A with phone/address/est) */
  variant?: 'clean' | 'full';
}

/**
 * Official Brand Logo for Sri Krishna Swacch Aaharam
 *
 * Uses the customer-uploaded circular logo images preserving original aspect ratio.
 * - 'clean' (Logo B): used in header, mobile, login, register, admin shell
 * - 'full' (Logo A): used in footer, about, contact, trust sections
 */
export function BrandLogo({
  size = 44,
  showText = true,
  subtitle = 'Cold Pressed Oils & Natural Foods',
  className = '',
  inverted = false,
  variant = 'clean',
}: BrandLogoProps): React.ReactElement {
  const logoSrc = variant === 'full' ? '/logo-full.jpg' : '/logo-clean.jpg';

  return (
    <div
      className={`brand-logo-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.65rem',
        textDecoration: 'none',
        flexShrink: 0,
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
        <div className="brand-logo-text-block" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1.15 }}>
          <span
            className="brand-logo-text-title"
            style={{
              fontFamily: 'var(--font-family-display, inherit)',
              fontSize: size > 40 ? '1.025rem' : '0.925rem',
              fontWeight: 800,
              letterSpacing: '-0.01em',
              color: inverted ? '#ffffff' : '#0e4d2a',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            Sri Krishna Swacch Aaharam
          </span>
          {subtitle && (
            <span
              className="brand-logo-text-subtitle"
              style={{
                fontSize: size > 40 ? '0.65rem' : '0.6rem',
                fontWeight: 600,
                color: inverted ? '#d49f2b' : '#c89228',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginTop: '1px',
                whiteSpace: 'nowrap',
              }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
      <style>{`
        @media (max-width: 1140px) {
          .brand-logo-text-title {
            font-size: 0.84rem !important;
          }
          .brand-logo-text-subtitle {
            display: none !important;
          }
        }
        @media (max-width: 820px) {
          .brand-logo-img {
            width: 34px !important;
            height: 34px !important;
          }
          .brand-logo-text-title {
            font-size: 0.78rem !important;
            line-height: 1.15 !important;
          }
          .brand-logo-text-subtitle {
            display: none !important;
          }
        }
        @media (max-width: 480px) {
          .brand-logo-img {
            width: 32px !important;
            height: 32px !important;
          }
          .brand-logo-text-title {
            font-size: 0.72rem !important;
            line-height: 1.1 !important;
          }
          .brand-logo-text-subtitle {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default BrandLogo;
