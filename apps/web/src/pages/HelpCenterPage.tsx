import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import { getPublicStorefrontContent } from '../api/content.js';
import type { StorefrontContentDto, PolicyDocument } from '@vishkaraa/types';

interface TopicMeta {
  key: string;
  slug: string;
  label: string;
  icon: string;
  description: string;
}

const TOPICS: TopicMeta[] = [
  {
    key: 'shippingDelivery',
    slug: 'shipping-delivery',
    label: 'Shipping & Delivery',
    icon: '📦',
    description: 'Dispatch timelines, courier partners, and regional delivery schedules',
  },
  {
    key: 'returns',
    slug: 'returns',
    label: 'Returns Policy',
    icon: '🔄',
    description: 'Damaged item protocols, inspection requirements, and return eligibility',
  },
  {
    key: 'refunds',
    slug: 'refunds',
    label: 'Refund Policy',
    icon: '💳',
    description: 'Gateway turnaround, payment reversal, and COD transfer procedures',
  },
  {
    key: 'cancellations',
    slug: 'cancellations',
    label: 'Cancellations',
    icon: '✕',
    description: 'Pre-dispatch order cancellation and dispatch window rules',
  },
  {
    key: 'faqs',
    slug: 'faqs',
    label: 'Frequently Asked Questions',
    icon: '❓',
    description: 'Extraction temperature, chekku process, and shelf life advice',
  },
  {
    key: 'terms',
    slug: 'terms',
    label: 'Terms & Conditions',
    icon: '📄',
    description: 'Platform service rules, payment terms, and legal governing guidelines',
  },
  {
    key: 'privacy',
    slug: 'privacy',
    label: 'Privacy Policy',
    icon: '🔒',
    description: 'Customer data protection, order confidentiality, and contact protocols',
  },
  {
    key: 'contact',
    slug: 'contact',
    label: 'Contact & Support',
    icon: '📞',
    description: 'Customer care email, operational address, and response hours',
  },
];

export default function HelpCenterPage(): React.ReactElement {
  const { topic: routeTopic } = useParams<{ topic?: string }>();
  const [content, setContent] = useState<StorefrontContentDto | null>(null);
  const [activeSlug, setActiveSlug] = useState<string>(routeTopic ?? 'shipping-delivery');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    getPublicStorefrontContent()
      .then((data) => {
        if (mounted) {
          setContent(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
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

  const activeTopic = TOPICS.find((t) => t.slug === activeSlug) ?? TOPICS[0]!;

  const getPolicyData = (key: string): PolicyDocument | null => {
    if (!content?.policies) return null;
    return (content.policies as unknown as Record<string, PolicyDocument>)[key] ?? null;
  };

  const filteredTopics = TOPICS.filter(
    (t) =>
      t.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#faf8f4',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      <Header />

      <main id="help-center-page" style={{ flex: 1, paddingBottom: '4rem' }}>
        {/* Hero Banner */}
        <section
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderBottom: '1.5px solid #E8DFD1',
            padding: '3.5rem 1.5rem',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          <div style={{ maxWidth: '680px', margin: '0 auto' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#073327',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                background: '#F4F8F5',
                border: '1px solid #D1E5DA',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                display: 'inline-block',
              }}
            >
              Sri Krishna Swacch Aaharam Customer Support &amp; Information
            </span>
            <h1
              style={{
                fontFamily: 'serif',
                fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                fontWeight: 700,
                color: '#073327',
                margin: '1rem 0 0.5rem',
                letterSpacing: '-0.02em',
              }}
            >
              Hello, how can we help?
            </h1>
            <p style={{ color: '#5C5549', fontSize: '1rem', margin: '0 0 1.75rem' }}>
              Clear, authentic policies on delivery, returns, refunds, and pure cold-pressed oils.
            </p>

            {/* Search Input */}
            <div style={{ position: 'relative', maxWidth: '460px', margin: '0 auto' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics (e.g. returns, temperature, delivery)..."
                aria-label="Search help topics"
                style={{
                  width: '100%',
                  padding: '0.85rem 1.25rem 0.85rem 2.85rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: '#FFFFFF',
                  color: '#1C1917',
                  fontSize: '0.95rem',
                  outline: 'none',
                  boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
                  boxSizing: 'border-box',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '1.15rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#8A8275',
                  fontSize: '1rem',
                }}
                aria-hidden="true"
              >
                🔍
              </span>
            </div>
          </div>
        </section>

        {/* Content Container */}
        <div className="container" style={{ marginTop: '2.5rem', maxWidth: '1100px', padding: '0 1rem' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(260px, 320px) 1fr',
              gap: '2.5rem',
              alignItems: 'start',
            }}
          >
            {/* Sidebar Navigation */}
            <aside
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '20px',
                border: '1.5px solid #E8DFD1',
                padding: '1.25rem',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.04)',
              }}
            >
              <h2
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#C48B28',
                  margin: '0 0 0.85rem 0.5rem',
                }}
              >
                Help Categories
              </h2>
              <nav aria-label="Help topics" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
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
                        gap: '0.75rem',
                        padding: '0.65rem 1rem',
                        minHeight: '44px',
                        borderRadius: '9999px',
                        textDecoration: 'none',
                        color: isActive ? '#FFFDF9' : '#5C5549',
                        background: isActive ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : 'transparent',
                        fontWeight: isActive ? 700 : 500,
                        fontSize: '0.9rem',
                        boxShadow: isActive ? '0 4px 12px rgba(7, 51, 39, 0.15)' : 'none',
                        transition: 'all 0.18s ease',
                      }}
                    >
                      <span style={{ fontSize: '1.1rem' }}>{topic.icon}</span>
                      <span>{topic.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>

            {/* Article Detail View */}
            <article
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '24px',
                border: '1.5px solid #E8DFD1',
                padding: '2.5rem',
                boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06)',
                minHeight: '400px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Foliage corner watermark */}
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
                <ArtisanalFoliageCorner size={64} color="#073327" goldColor="#C48B28" />
              </div>

              {loading ? (
                <div style={{ padding: '3rem 0', textAlign: 'center', color: '#8A8275' }}>
                  Loading policy content...
                </div>
              ) : activeTopic.slug === 'faqs' ? (
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#073327',
                      background: '#F4F8F5',
                      border: '1px solid #D1E5DA',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '9999px',
                      marginBottom: '1rem',
                    }}
                  >
                    ✓ Verified Customer FAQs
                  </div>
                  <h2
                    style={{
                      fontFamily: 'serif',
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: '#073327',
                      margin: '0 0 1.5rem',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Frequently Asked Questions
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {(content?.faqs?.faqs || []).map((faq) => (
                      <div
                        key={faq.q}
                        style={{
                          padding: '1.35rem',
                          background: '#FAF8F4',
                          borderRadius: '16px',
                          border: '1.5px solid #E8DFD1',
                        }}
                      >
                        <h3
                          style={{
                            fontSize: '1.05rem',
                            fontWeight: 700,
                            color: '#073327',
                            margin: '0 0 0.5rem',
                          }}
                        >
                          {faq.q}
                        </h3>
                        <p
                          style={{
                            margin: 0,
                            color: '#5C5549',
                            lineHeight: 1.6,
                            fontSize: '0.925rem',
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
                      gap: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#073327',
                      background: '#F4F8F5',
                      border: '1px solid #D1E5DA',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '9999px',
                      marginBottom: '1rem',
                    }}
                  >
                    ✓ Direct Brand Support
                  </div>
                  <h2
                    style={{
                      fontFamily: 'serif',
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: '#073327',
                      margin: '0 0 1rem',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Contact &amp; Customer Support
                  </h2>
                  <p style={{ color: '#5C5549', lineHeight: 1.6 }}>
                    Have questions about an ongoing order, delivery dispatch, or our natural cold-pressed products? Our team is here to assist you.
                  </p>
                  <div
                    style={{
                      marginTop: '1.5rem',
                      padding: '1.5rem',
                      background: '#FAF8F4',
                      borderRadius: '16px',
                      border: '1.5px solid #E8DFD1',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem',
                      color: '#1C1917',
                    }}
                  >
                    <div>
                      <strong>Phone:</strong>{' '}
                      <a href="tel:9491337723" style={{ color: '#073327', fontWeight: 700, textDecoration: 'none' }}>
                        9491337723
                      </a>
                    </div>
                    <div>
                      <strong>Store &amp; Production Location:</strong> Opp to ICICI Bank, Macherla
                    </div>
                    <div>
                      <strong>Established:</strong> 2019
                    </div>
                    <div>
                      <strong>Operational Hours:</strong> Monday – Saturday, 9:00 AM – 8:00 PM IST
                    </div>
                  </div>
                </div>
              ) : (
                (() => {
                  const policy = getPolicyData(activeTopic.key);
                  const isApproved = policy?.isPublished ?? false;
                  return (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            background: isApproved ? '#F4F8F5' : '#FFFDF9',
                            color: isApproved ? '#073327' : '#C48B28',
                            border: `1.5px solid ${isApproved ? '#D1E5DA' : '#F6E2B3'}`,
                          }}
                        >
                          {isApproved ? '✓ Official Policy • Published' : '⚠️ Pending Final Business Approval'}
                        </span>
                        {policy?.lastUpdated && (
                          <span style={{ fontSize: '0.75rem', color: '#8A8275' }}>
                            Updated: {new Date(policy.lastUpdated).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <h2
                        style={{
                          fontFamily: 'serif',
                          fontSize: '1.75rem',
                          fontWeight: 700,
                          color: '#073327',
                          margin: '0 0 1.25rem',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {policy?.title ?? activeTopic.label}
                      </h2>

                      <div
                        style={{
                          fontSize: '0.975rem',
                          lineHeight: 1.7,
                          color: '#332E27',
                          whiteSpace: 'pre-line',
                        }}
                      >
                        {policy?.content ??
                          'Policy statement is currently undergoing administrative review. Please contact support for operational guidance.'}
                      </div>

                      {/* Explicit compliance notice */}
                      <div
                        style={{
                          marginTop: '2.5rem',
                          padding: '1.15rem 1.35rem',
                          borderRadius: '16px',
                          background: '#F4F8F5',
                          border: '1.5px solid #D1E5DA',
                          fontSize: '0.825rem',
                          color: '#073327',
                          lineHeight: 1.6,
                        }}
                      >
                        Note: Sri Krishna Swacch Aaharam maintains verified, honest customer policies. Backend return merchandise authorization (RMA) workflows govern all return requests and require operational inspection upon receipt.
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
        [data-theme='dark'] #help-center-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #help-center-page section:first-of-type {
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

        [data-theme='dark'] #help-center-page nav,
        [data-theme='dark'] #help-center-page article {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] #help-center-page nav a {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #help-center-page nav a:hover {
          background-color: #143525 !important;
        }

        [data-theme='dark'] #help-center-page div[style*="color: '#332E27'"],
        [data-theme='dark'] #help-center-page div[style*="color: #332E27"] {
          color: #CAD6CF !important;
        }

        [data-theme='dark'] #help-center-page div[style*="background: '#F4F8F5'"],
        [data-theme='dark'] #help-center-page div[style*="background: #F4F8F5"] {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #A3B899 !important;
        }
      `}</style>

      <Footer />
    </div>
  );
}
