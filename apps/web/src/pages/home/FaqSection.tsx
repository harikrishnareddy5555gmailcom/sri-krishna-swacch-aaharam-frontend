import React, { useState } from 'react';
import type { FaqSectionContent, TrustSectionContent, FaqItem, TrustItem } from '@vishkaraa/types';

interface FaqSectionProps {
  faqsConfig?: FaqSectionContent;
  trustConfig?: TrustSectionContent;
}

export function FaqSection({ faqsConfig, trustConfig }: FaqSectionProps): React.ReactElement {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const heading = faqsConfig?.heading || 'Frequently Asked Questions';
  const badgeText = faqsConfig?.badgeText || 'Help & Common Questions';
  const faqs: FaqItem[] = faqsConfig?.faqs || [
    {
      q: 'What is cold-pressed (wood-pressed) oil?',
      a: 'Cold-pressed oil is extracted by slowly crushing seeds in a traditional wooden mortar (chekku) at ambient temperatures, keeping the natural flavor, aroma, and nutrients intact without artificial heat or chemicals.',
    },
    {
      q: 'Which products are available at Sri Krishna Swacch Aaharam?',
      a: 'We offer cold-pressed groundnut oil, sesame oil, coconut oil, alongside natural grains, pulses, and traditional foods from Macherla.',
    },
    {
      q: 'How should cold-pressed oils be stored at home?',
      a: 'Keep the bottles tightly closed in a cool, dry place away from direct sunlight. Seal the cap firmly after each use to preserve freshness.',
    },
    {
      q: 'Where is your shop located?',
      a: 'Our store is located opposite to ICICI Bank in Macherla. You can also reach us directly at 9491337723.',
    },
  ];

  const trustItems: TrustItem[] = trustConfig?.items || [
    { title: 'Free Shipping', sub: 'Standard dispatch; free shipping on qualified orders' },
    { title: 'Secure Packaging', sub: 'Tamper-evident food-grade containers' },
    { title: 'Cold-Pressed Oils', sub: 'Extracted slowly at room temperatures' },
    { title: 'Direct Contact', sub: 'Call or WhatsApp: 9491337723' },
  ];

  return (
    <div>
      {/* ── FAQ Accordion Section ── */}
      <section
        id="home-faqs"
        aria-labelledby="faq-heading"
        className="faq-section"
        style={{
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div className="container" style={{ maxWidth: '840px', margin: '0 auto' }}>
          <div className="faq-header-wrap" style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span
              className="faq-badge"
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#C48B28',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.35rem',
              }}
            >
              {badgeText}
            </span>
            <h2
              id="faq-heading"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.75rem, 3vw, 2.25rem)',
                fontWeight: 800,
                color: '#073327',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              {heading}
            </h2>
          </div>

          <div className="faq-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {faqs.map((faq: FaqItem, idx: number) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.q}
                  className="faq-card"
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    border: isOpen ? '1.5px solid rgba(196, 139, 40, 0.45)' : '1.5px solid #E8DFD1',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                    boxShadow: isOpen ? '0 4px 16px rgba(196, 139, 40, 0.1)' : '0 2px 8px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="faq-btn"
                    style={{
                      width: '100%',
                      padding: '1.25rem 1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: '#073327',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      gap: '1rem',
                    }}
                  >
                    <span>{faq.q}</span>
                    <span
                      style={{
                        fontSize: '0.9rem',
                        color: '#C48B28',
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s ease',
                        flexShrink: 0,
                      }}
                    >
                      ▼
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      className="faq-answer"
                      style={{
                        padding: '0 1.5rem 1.25rem',
                        fontSize: '0.9rem',
                        color: '#425B4C',
                        lineHeight: 1.65,
                      }}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Factual Trust Information Strip (Lite/Medium Tone) ── */}
      {trustConfig?.enabled !== false && (
        <section
          id="contact-footer"
          aria-label="Store quick information"
          className="contact-footer-section"
          style={{
            padding: '3rem 1rem',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <div className="container" style={{ maxWidth: '1140px', margin: '0 auto' }}>
            <div
              className="faq-trust-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
                gap: '1.5rem',
                textAlign: 'center',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {trustItems.map((item: TrustItem) => (
                <div key={item.title}>
                  <div
                    className="faq-trust-title"
                    style={{
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#073327',
                      fontFamily: 'var(--font-family-display)',
                      marginBottom: '0.35rem',
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    className="faq-trust-sub"
                    style={{
                      fontSize: '0.85rem',
                      color: '#425B4C',
                      lineHeight: 1.4,
                    }}
                  >
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <style>{`
        .faq-section {
          background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
          border-bottom: 1.5px solid #E8DFD1;
          padding: 5rem 1rem;
        }
        .contact-footer-section {
          background: linear-gradient(135deg, #FAF6EE 0%, #F5EDE0 100%);
          border-top: 1.5px solid #E8DFD1;
          border-bottom: 1.5px solid #E8DFD1;
          color: #073327;
        }
        [data-theme='dark'] .faq-section,
        html[data-theme='dark'] .faq-section {
          background: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] .contact-footer-section,
        html[data-theme='dark'] .contact-footer-section {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .faq-card,
        html[data-theme='dark'] .faq-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] #faq-heading,
        html[data-theme='dark'] #faq-heading {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .faq-badge,
        html[data-theme='dark'] .faq-badge {
          color: #F3C55C !important;
        }
        [data-theme='dark'] .faq-btn,
        html[data-theme='dark'] .faq-btn {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .faq-answer,
        html[data-theme='dark'] .faq-answer {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .faq-trust-title,
        html[data-theme='dark'] .faq-trust-title {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .faq-trust-sub,
        html[data-theme='dark'] .faq-trust-sub {
          color: #CAD6CF !important;
        }

        @media (max-width: 640px) {
          #home-faqs {
            padding: 2.25rem 0.85rem 1.75rem !important;
          }
          .faq-header-wrap {
            margin-bottom: 1.25rem !important;
          }
          .faq-badge {
            font-size: 0.72rem !important;
          }
          #faq-heading {
            font-size: 1.35rem !important;
          }
          .faq-list {
            gap: 0.5rem !important;
          }
          .faq-card {
            border-radius: 12px !important;
          }
          .faq-btn {
            padding: 0.75rem 0.95rem !important;
            font-size: 0.85rem !important;
            gap: 0.5rem !important;
          }
          .faq-answer {
            padding: 0 0.95rem 0.75rem !important;
            font-size: 0.8rem !important;
            line-height: 1.45 !important;
          }
          #contact-footer {
            padding: 1.5rem 0.85rem !important;
          }
          .faq-trust-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem 0.5rem !important;
          }
          .faq-trust-title {
            font-size: 0.88rem !important;
            margin-bottom: 0.2rem !important;
          }
          .faq-trust-sub {
            font-size: 0.74rem !important;
            line-height: 1.35 !important;
          }
        }
      `}</style>
    </div>
  );
}
