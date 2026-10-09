import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import { getPublicStorefrontContent, DEFAULT_VERIFIED_CONTENT } from '../api/content.js';
import type { StorefrontContentDto, PolicyDocument } from '@vishkaraa/types';

interface TopicMeta {
  key: string;
  slug: string;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
}

const TOPICS: TopicMeta[] = [
  {
    key: 'shippingDelivery',
    slug: 'shipping-delivery',
    label: 'Shipping & Delivery',
    shortLabel: 'Shipping',
    icon: '📦',
    description: 'Dispatch timelines, courier partners, and regional delivery schedules',
  },
  {
    key: 'returns',
    slug: 'returns',
    label: 'Returns Policy',
    shortLabel: 'Returns',
    icon: '🔄',
    description: 'Damaged item protocols, inspection requirements, and return eligibility',
  },
  {
    key: 'refunds',
    slug: 'refunds',
    label: 'Refund Policy',
    shortLabel: 'Refunds',
    icon: '💳',
    description: 'Gateway turnaround, payment reversal, and COD transfer procedures',
  },
  {
    key: 'cancellations',
    slug: 'cancellations',
    label: 'Cancellations',
    shortLabel: 'Cancellations',
    icon: '✕',
    description: 'Pre-dispatch order cancellation and dispatch window rules',
  },
  {
    key: 'faqs',
    slug: 'faqs',
    label: 'Frequently Asked Questions',
    shortLabel: 'FAQs',
    icon: '❓',
    description: 'Extraction temperature, chekku process, and shelf life advice',
  },
  {
    key: 'terms',
    slug: 'terms',
    label: 'Terms & Conditions',
    shortLabel: 'Terms',
    icon: '📄',
    description: 'Platform service rules, payment terms, and legal governing guidelines',
  },
  {
    key: 'privacy',
    slug: 'privacy',
    label: 'Privacy Policy',
    shortLabel: 'Privacy',
    icon: '🔒',
    description: 'Customer data protection, order confidentiality, and contact protocols',
  },
  {
    key: 'contact',
    slug: 'contact',
    label: 'Contact & Support',
    shortLabel: 'Contact',
    icon: '📞',
    description: 'Customer care email, operational address, and response hours',
  },
];

export default function HelpCenterPage(): React.ReactElement {
  const { topic: routeTopic } = useParams<{ topic?: string }>();
  const [content, setContent] = useState<StorefrontContentDto>(DEFAULT_VERIFIED_CONTENT);
  const [activeSlug, setActiveSlug] = useState<string>(routeTopic ?? 'shipping-delivery');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const tabListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    getPublicStorefrontContent()
      .then((data) => {
        if (mounted && data) {
          setContent(data);
        }
      })
      .catch(() => {
        // Fallback already initialized with DEFAULT_VERIFIED_CONTENT
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (routeTopic) {
      setActiveSlug(routeTopic);
    }
  }, [routeTopic]);

  // Smooth scroll active tab button into view on mobile
  useEffect(() => {
    const activeEl = document.getElementById(`help-tab-btn-${activeSlug}`);
    if (activeEl && tabListRef.current) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeSlug]);

  const activeTopic = TOPICS.find((t) => t.slug === activeSlug) ?? TOPICS[0]!;

  const getPolicyData = (key: string): PolicyDocument | null => {
    const pols = content?.policies ?? DEFAULT_VERIFIED_CONTENT.policies;
    if (!pols) return null;
    return (pols as unknown as Record<string, PolicyDocument>)[key] ?? null;
  };

  const filteredTopics = TOPICS.filter(
    (t) =>
      t.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      <Header />

      <main id="help-center-page" style={{ flex: 1, paddingBottom: '3rem' }}>
        {/* Compact Hero Banner with Reduced Spacing */}
        <section
          className="help-hero-section"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderBottom: '1.5px solid #E8DFD1',
            padding: '1.5rem 1rem',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          <div style={{ maxWidth: '640px', margin: '0 auto' }}>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#073327',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                background: '#F4F8F5',
                border: '1px solid #D1E5DA',
                padding: '0.2rem 0.65rem',
                borderRadius: '9999px',
                display: 'inline-block',
                marginBottom: '0.35rem',
              }}
            >
              Customer Support &amp; Policies
            </span>
            <h1
              style={{
                fontFamily: 'var(--font-family-display, serif)',
                fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)',
                fontWeight: 700,
                color: '#073327',
                margin: '0.25rem 0',
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              Hello, how can we help?
            </h1>
            <p
              style={{
                color: '#5C5549',
                fontSize: '0.84rem',
                margin: '0.2rem 0 0.85rem',
                lineHeight: 1.4,
              }}
            >
              Clear policies on delivery, returns, refunds, cancellations &amp; products.
            </p>

            {/* Compact Search Input */}
            <div style={{ position: 'relative', maxWidth: '420px', margin: '0 auto' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics (returns, delivery, FAQs)..."
                aria-label="Search help topics"
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.25rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: '#FFFFFF',
                  color: '#1C1917',
                  fontSize: '0.85rem',
                  outline: 'none',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  boxSizing: 'border-box',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '0.85rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#8A8275',
                  fontSize: '0.85rem',
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
              >
                🔍
              </span>
            </div>
          </div>
        </section>

        {/* Responsive Content Container */}
        <div
          className="container help-content-container"
          style={{
            marginTop: '1.25rem',
            maxWidth: '1160px',
            margin: '1.25rem auto 0 auto',
            padding: '0 0.75rem',
            boxSizing: 'border-box',
          }}
        >
          {/* Mobile Category Pill Selector (Horizontal Swipeable Row) */}
          <div className="help-mobile-nav-wrap">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.4rem',
                padding: '0 0.2rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#C48B28',
                  letterSpacing: '0.05em',
                }}
              >
                Select Topic
              </span>
              <span style={{ fontSize: '0.7rem', color: '#7A6B58' }}>
                {activeTopic.label}
              </span>
            </div>

            <div
              ref={tabListRef}
              className="help-mobile-tabs"
              style={{
                display: 'flex',
                gap: '0.45rem',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
                paddingBottom: '0.5rem',
                marginBottom: '0.85rem',
              }}
            >
              {filteredTopics.map((topic) => {
                const isActive = topic.slug === activeTopic.slug;
                return (
                  <Link
                    key={topic.slug}
                    id={`help-tab-btn-${topic.slug}`}
                    to={`/help/${topic.slug}`}
                    onClick={() => setActiveSlug(topic.slug)}
                    style={{
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.42rem 0.8rem',
                      borderRadius: '9999px',
                      textDecoration: 'none',
                      fontSize: '0.78rem',
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#FFFFFF' : '#073327',
                      background: isActive
                        ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)'
                        : '#FFFFFF',
                      border: isActive
                        ? '1.5px solid #C48B28'
                        : '1.5px solid #E8DFD1',
                      boxShadow: isActive
                        ? '0 2px 8px rgba(7, 51, 39, 0.18)'
                        : '0 1px 3px rgba(0,0,0,0.03)',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <span>{topic.icon}</span>
                    <span>{topic.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Main Layout Area: Sidebar on Desktop, Full Width on Mobile */}
          <div className="help-main-layout">
            {/* Desktop Sidebar Navigation */}
            <aside className="help-desktop-sidebar">
              <h2
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#C48B28',
                  margin: '0 0 0.65rem 0.4rem',
                }}
              >
                Help Categories
              </h2>
              <nav
                aria-label="Help topics"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}
              >
                {filteredTopics.map((topic) => {
                  const isActive = topic.slug === activeTopic.slug;
                  return (
                    <Link
                      key={topic.slug}
                      to={`/help/${topic.slug}`}
                      onClick={() => setActiveSlug(topic.slug)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.5rem 0.85rem',
                        minHeight: '38px',
                        borderRadius: '9999px',
                        textDecoration: 'none',
                        color: isActive ? '#FFFDF9' : '#3D3830',
                        background: isActive
                          ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)'
                          : 'transparent',
                        fontWeight: isActive ? 700 : 500,
                        fontSize: '0.84rem',
                        boxShadow: isActive ? '0 3px 10px rgba(7, 51, 39, 0.15)' : 'none',
                        transition: 'all 0.18s ease',
                      }}
                    >
                      <span style={{ fontSize: '1rem' }}>{topic.icon}</span>
                      <span>{topic.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>

            {/* Article Detail View (Full Width on Mobile, Spacious on Desktop) */}
            <article className="help-article-card">
              {/* Foliage corner watermark */}
              <div
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  opacity: 0.65,
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
              >
                <ArtisanalFoliageCorner size={48} color="#073327" goldColor="#C48B28" />
              </div>

              {loading ? (
                <div style={{ padding: '2rem 0', textAlign: 'center', color: '#8A8275' }}>
                  Loading policy content...
                </div>
              ) : activeTopic.slug === 'faqs' ? (
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: '#073327',
                      background: '#F4F8F5',
                      border: '1px solid #D1E5DA',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '9999px',
                      marginBottom: '0.75rem',
                    }}
                  >
                    ✓ Verified Customer FAQs
                  </div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-family-display, serif)',
                      fontSize: 'clamp(1.2rem, 2vw, 1.55rem)',
                      fontWeight: 700,
                      color: '#073327',
                      margin: '0 0 1rem',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Frequently Asked Questions
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {(content?.faqs?.faqs || DEFAULT_VERIFIED_CONTENT.faqs.faqs || []).map((faq) => (
                      <div
                        key={faq.q}
                        style={{
                          padding: '0.95rem 1.1rem',
                          background: '#FAF8F4',
                          borderRadius: '14px',
                          border: '1.5px solid #E8DFD1',
                        }}
                      >
                        <h3
                          style={{
                            fontSize: '0.92rem',
                            fontWeight: 700,
                            color: '#073327',
                            margin: '0 0 0.35rem',
                            lineHeight: 1.3,
                          }}
                        >
                          {faq.q}
                        </h3>
                        <p
                          style={{
                            margin: 0,
                            color: '#5C5549',
                            lineHeight: 1.55,
                            fontSize: '0.84rem',
                          }}
                        >
                          {faq.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : activeTopic.slug === 'contact' ? (
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: '#073327',
                      background: '#F4F8F5',
                      border: '1px solid #D1E5DA',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '9999px',
                      marginBottom: '0.75rem',
                    }}
                  >
                    ✓ Direct Brand Support
                  </div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-family-display, serif)',
                      fontSize: 'clamp(1.2rem, 2vw, 1.55rem)',
                      fontWeight: 700,
                      color: '#073327',
                      margin: '0 0 0.65rem',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Contact &amp; Customer Support
                  </h2>
                  <p style={{ color: '#5C5549', lineHeight: 1.55, fontSize: '0.85rem', margin: 0 }}>
                    Have questions about an ongoing order, delivery dispatch, or our natural cold-pressed products? Our team in Macherla is here to assist you.
                  </p>
                  <div
                    style={{
                      marginTop: '1.15rem',
                      padding: '1.15rem',
                      background: '#FAF8F4',
                      borderRadius: '14px',
                      border: '1.5px solid #E8DFD1',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      fontSize: '0.86rem',
                      color: '#1C1917',
                    }}
                  >
                    <div>
                      <strong>Phone / WhatsApp:</strong>{' '}
                      <a href="tel:9491337723" style={{ color: '#073327', fontWeight: 700, textDecoration: 'none' }}>
                        9491337723
                      </a>
                    </div>
                    <div>
                      <strong>Store &amp; Production Location:</strong> Opp to ICICI Bank, Macherla, Andhra Pradesh
                    </div>
                    <div>
                      <strong>Established:</strong> 2019 • Pure Vaagai Mara Chekku Artisans
                    </div>
                    <div>
                      <strong>Operational Hours:</strong> Monday – Saturday, 9:00 AM – 8:00 PM IST
                    </div>
                  </div>
                </div>
              ) : (
                (() => {
                  const policy = getPolicyData(activeTopic.key);
                  const isApproved = policy?.isPublished ?? true;
                  return (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginBottom: '0.65rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            background: isApproved ? '#F4F8F5' : '#FFFDF9',
                            color: isApproved ? '#073327' : '#C48B28',
                            border: `1.5px solid ${isApproved ? '#D1E5DA' : '#F6E2B3'}`,
                          }}
                        >
                          {isApproved ? '✓ Official Policy • Published' : '⚠️ Business Review'}
                        </span>
                        {policy?.lastUpdated && (
                          <span style={{ fontSize: '0.7rem', color: '#8A8275' }}>
                            Updated: {new Date(policy.lastUpdated).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <h2
                        style={{
                          fontFamily: 'var(--font-family-display, serif)',
                          fontSize: 'clamp(1.2rem, 2vw, 1.55rem)',
                          fontWeight: 700,
                          color: '#073327',
                          margin: '0 0 0.85rem',
                          letterSpacing: '-0.01em',
                          lineHeight: 1.25,
                        }}
                      >
                        {policy?.title ?? activeTopic.label}
                      </h2>

                      <div
                        style={{
                          fontSize: '0.88rem',
                          lineHeight: 1.65,
                          color: '#332E27',
                          whiteSpace: 'pre-line',
                        }}
                      >
                        {policy?.content ??
                          'Policy statement is currently undergoing operational review. Please contact support for immediate dispatch assistance.'}
                      </div>

                      {/* Explicit compliance notice */}
                      <div
                        style={{
                          marginTop: '1.75rem',
                          padding: '0.85rem 1rem',
                          borderRadius: '12px',
                          background: '#F4F8F5',
                          border: '1.5px solid #D1E5DA',
                          fontSize: '0.76rem',
                          color: '#073327',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong>Customer Trust Notice:</strong> Sri Krishna Swacch Aaharam maintains verified, transparent customer policies. For damaged or defective transit issues, please retain product packaging and contact support within 48 hours.
                      </div>
                    </div>
                  );
                })()
              )}
            </article>
          </div>
        </div>
      </main>

      <style>{`
        .help-mobile-tabs::-webkit-scrollbar {
          display: none;
        }

        .help-main-layout {
          display: grid;
          grid-template-columns: 250px 1fr;
          gap: 1.5rem;
          align-items: start;
        }

        .help-mobile-nav-wrap {
          display: none;
        }

        .help-desktop-sidebar {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border-radius: 18px;
          border: 1.5px solid #E8DFD1;
          padding: 1rem;
          box-shadow: 0 4px 16px rgba(7, 51, 39, 0.04);
        }

        .help-article-card {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border-radius: 20px;
          border: 1.5px solid #E8DFD1;
          padding: 1.75rem 2rem;
          box-shadow: 0 6px 20px rgba(7, 51, 39, 0.05);
          position: relative;
          overflow: hidden;
          min-height: 340px;
        }

        /* Mobile & Tablet Styles (Fixes 2-column squash) */
        @media (max-width: 860px) {
          .help-hero-section {
            padding: 1.25rem 0.75rem !important;
          }
          .help-main-layout {
            display: block !important;
          }
          .help-desktop-sidebar {
            display: none !important;
          }
          .help-mobile-nav-wrap {
            display: block !important;
          }
          .help-article-card {
            padding: 1.15rem 1rem !important;
            border-radius: 16px !important;
            width: 100% !important;
            box-sizing: border-box !important;
          }
        }

        /* Dark Theme Support */
        [data-theme='dark'] #help-center-page {
          background-color: var(--color-bg, #07150E) !important;
        }
        [data-theme='dark'] .help-hero-section {
          background: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] #help-center-page h1,
        [data-theme='dark'] #help-center-page h2,
        [data-theme='dark'] #help-center-page h3 {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] #help-center-page p {
          color: #A3B899 !important;
        }
        [data-theme='dark'] #help-center-page input {
          background-color: #0A1C14 !important;
          border-color: #204735 !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .help-desktop-sidebar,
        [data-theme='dark'] .help-article-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
        }
        [data-theme='dark'] .help-desktop-sidebar nav a {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .help-desktop-sidebar nav a:hover {
          background-color: #143525 !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .help-mobile-tabs a {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .help-article-card div[style*="color: '#332E27'"],
        [data-theme='dark'] .help-article-card div[style*="color: #332E27"] {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .help-article-card div[style*="background: '#F4F8F5'"],
        [data-theme='dark'] .help-article-card div[style*="background: #F4F8F5"],
        [data-theme='dark'] .help-article-card div[style*="background: '#FAF8F4'"],
        [data-theme='dark'] .help-article-card div[style*="background: #FAF8F4"] {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #CAD6CF !important;
        }
      `}</style>

      <Footer />
    </div>
  );
}
