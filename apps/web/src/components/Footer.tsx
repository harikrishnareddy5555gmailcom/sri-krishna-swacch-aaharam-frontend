import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.js';

export function Footer(): React.ReactElement {
  return (
    <footer
      id="contact-footer"
      className="site-footer"
      style={{
        backgroundColor: '#051d16',
        color: '#e5e7eb',
        borderTop: '1px solid rgba(196, 139, 40, 0.2)',
        padding: '3.5rem 1rem 1.75rem',
        marginTop: 'auto',
        fontSize: 'var(--font-size-sm)',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        <div
          className="footer-main-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1fr) minmax(0, 1fr)',
            gap: 'clamp(1.5rem, 3.5vw, 3rem)',
            marginBottom: '2.5rem',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {/* Column 1: About Sri Krishna Swacch Aaharam & Contact */}
          <div className="footer-brand-col">
            <div style={{ marginBottom: '1rem' }}>
              <BrandLogo size={48} inverted={true} showText={true} variant="clean" />
            </div>
            <p
              style={{
                color: '#d1d5db',
                lineHeight: 1.65,
                fontSize: '0.875rem',
                margin: '0 0 1.25rem 0',
                maxWidth: '480px',
              }}
            >
              Pure, authentic cold-pressed oils and natural foods traditionally prepared for healthy living. Serving families with uncompromised quality.
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                fontSize: '0.85rem',
                color: '#9ca3af',
              }}
            >
              <div>
                <strong style={{ color: '#FAF6ED' }}>Location:</strong> Opp to ICICI Bank, Macherla
              </div>
              <div>
                <strong style={{ color: '#FAF6ED' }}>Phone:</strong>{' '}
                <a
                  href="tel:9491337723"
                  style={{ color: '#D49F2B', textDecoration: 'none', fontWeight: 600 }}
                  aria-label="Call 9491337723"
                >
                  9491337723
                </a>
              </div>
              <div>
                <strong style={{ color: '#FAF6ED' }}>Established:</strong> 2019
              </div>
            </div>
          </div>

          {/* Links Wrapper: Auto-adjusts cleanly on mobile to 2 balanced columns */}
          <div className="footer-links-wrapper">
            {/* Column 2: Essential Contact & Support */}
            <div className="footer-links-col">
              <div
                style={{
                  color: '#ffffff',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                Contact &amp; Support
              </div>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <li>
                  <Link to="/help/contact" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/help/faqs" style={{ color: '#9ca3af', textDecoration: 'none' }}>
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <Link to="/help/shipping-delivery" style={{ color: '#9ca3af', textDecoration: 'none' }}>
                    Shipping &amp; Delivery
                  </Link>
                </li>
                <li>
                  <Link to="/help/returns" style={{ color: '#9ca3af', textDecoration: 'none' }}>
                    Returns &amp; Refunds
                  </Link>
                </li>
                <li>
                  <Link to="/help/cancellations" style={{ color: '#9ca3af', textDecoration: 'none' }}>
                    Cancellations
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Essential Privacy & Terms */}
            <div className="footer-links-col">
              <div
                style={{
                  color: '#ffffff',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                Privacy &amp; Terms
              </div>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <li>
                  <Link to="/help/terms" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/help/privacy" style={{ color: '#9ca3af', textDecoration: 'none' }}>
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          className="footer-bottom-bar"
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            color: '#9ca3af',
            fontSize: 'var(--font-size-xs)',
          }}
        >
          <div>© {new Date().getFullYear()} Sri Krishna Swacch Aaharam. All rights reserved.</div>
          <div style={{ color: '#d1d5db' }}>Cold Pressed Oils &amp; Natural Foods • Macherla</div>
        </div>
      </div>

      <style>{`
        .footer-links-wrapper {
          display: contents;
        }
        @media (max-width: 768px) {
          .site-footer {
            padding: 2.5rem 1rem 1.5rem !important;
          }
          .footer-main-grid {
            grid-template-columns: 1fr !important;
            gap: 2rem !important;
            margin-bottom: 2rem !important;
          }
          .footer-links-wrapper {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 1.5rem !important;
          }
          .footer-bottom-bar {
            flex-direction: column !important;
            text-align: center !important;
            gap: 0.5rem !important;
          }
        }
        @media (max-width: 360px) {
          .footer-links-wrapper {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
        }
      `}</style>
    </footer>
  );
}

