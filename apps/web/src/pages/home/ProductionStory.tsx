import React from 'react';
import { Link } from 'react-router-dom';
import { PuritySealIcon } from '../../components/BotanicalIcons.js';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';
import type { StorySectionContent, ProcessSectionContent, ProcessStep } from '@vishkaraa/types';

interface ProductionStoryProps {
  storyConfig?: StorySectionContent;
  processConfig?: ProcessSectionContent;
}

export function ProductionStory({
  storyConfig,
  processConfig,
}: ProductionStoryProps): React.ReactElement {
  const storyTag = storyConfig?.tag || 'Our Story';
  const storyHeading = storyConfig?.heading || 'Sri Krishna Swacch Aaharam';
  const paragraphs: string[] = storyConfig?.paragraphs || [
    'At Sri Krishna Swacch Aaharam, we offer pure cold pressed cooking oils and wholesome natural foods from Macherla.',
    'Serving our community since 2019, our oils are extracted using traditional wooden chekku at ambient temperatures, retaining their authentic aroma and natural taste.',
    'We believe in honest, fresh foods made with patience and care, free of chemical refining or artificial additives.',
  ];

  const steps: ProcessStep[] = processConfig?.steps || [
    {
      step: '01',
      title: 'Whole Seed Selection',
      desc: 'Selected whole groundnuts, coconuts, and sesame seeds inspected for cleanliness.',
    },
    {
      step: '02',
      title: 'Sun-Drying & Grading',
      desc: 'Cleaned and dried to the right moisture level before traditional crushing.',
    },
    {
      step: '03',
      title: 'Traditional Wooden Press',
      desc: 'Crushed slowly in wooden chekku at gentle speeds without artificial heat.',
    },
    {
      step: '04',
      title: 'Natural Cloth Settling',
      desc: 'Naturally settled and filtered through clean cotton cloth for clarity.',
    },
  ];

  return (
    <div id="about-story">
      {/* ── Brand Story Section ── */}
      {/* ── Brand Story / Philosophy Section ── */}
      <section
        id="story-brand-section"
        aria-labelledby="story-heading"
        style={{
          backgroundColor: 'var(--color-bg)',
          padding: 'clamp(2.5rem, 5vw, 4.5rem) 1rem',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div className="container" style={{ maxWidth: '1140px', margin: '0 auto' }}>
          {/* Philosophy Banner with Image Background */}
          <div
            className="philosophy-banner-card"
            style={{
              position: 'relative',
              borderRadius: 'clamp(18px, 3.2vw, 28px)',
              overflow: 'hidden',
              border: '1.5px solid #E8DFD1',
              boxShadow: '0 16px 40px rgba(7, 51, 39, 0.08)',
              minHeight: '440px',
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#FAF6EE',
            }}
          >
            {/* Background Image */}
            <img
              src="/hero-natural-foods.jpg"
              alt="Sri Krishna Swacch Aaharam authentic philosophy and natural foods"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'right center',
                zIndex: 0,
              }}
              loading="lazy"
            />

            {/* Gradient Scrim for Contrast & Legibility */}
            <div
              className="philosophy-scrim"
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 1,
                background:
                  'linear-gradient(to right, rgba(255, 253, 249, 0.96) 0%, rgba(255, 253, 249, 0.92) 50%, rgba(255, 253, 249, 0.72) 75%, rgba(255, 253, 249, 0.35) 100%)',
              }}
            />

            {/* Philosophy Copy Directly Overlaid on Image */}
            <div
              className="philosophy-content"
              style={{
                position: 'relative',
                zIndex: 2,
                padding: 'clamp(2rem, 4.5vw, 3.5rem)',
                maxWidth: '680px',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--brand-gold)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  display: 'block',
                  marginBottom: '0.5rem',
                }}
              >
                {storyTag}
              </span>

              <h2
                id="story-heading"
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)',
                  fontWeight: 800,
                  color: 'var(--brand-forest)',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.2,
                  margin: '0 0 1rem 0',
                }}
              >
                {storyHeading}
              </h2>

              <div
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(14, 77, 42, 0.08)',
                  color: 'var(--brand-forest)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  marginBottom: '1.25rem',
                  border: '1px solid rgba(196, 139, 40, 0.25)',
                }}
              >
                📍 Macherla • Serving Since 2019
              </div>

              {paragraphs.map((p: string, idx: number) => (
                <p
                  key={idx}
                  style={{
                    fontSize: '0.975rem',
                    color: '#283B32',
                    lineHeight: 1.7,
                    margin: '0 0 1rem 0',
                    fontWeight: 500,
                  }}
                >
                  {p}
                </p>
              ))}

              <div style={{ marginTop: '1.75rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <Link
                  to="/products"
                  id="home-story-cta"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    backgroundColor: 'var(--brand-forest)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    padding: '0.75rem 1.65rem',
                    borderRadius: '9999px',
                    textDecoration: 'none',
                    boxShadow: 'var(--shadow-premium-sm)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  Explore Products →
                </Link>

                <div
                  className="philosophy-origin-seal"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.4rem 0.85rem',
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(255, 255, 255, 0.85)',
                    border: '1px solid rgba(196, 139, 40, 0.35)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#073327',
                  }}
                >
                  <PuritySealIcon size={18} color="var(--brand-forest)" accentColor="var(--brand-gold)" />
                  <span>Traditional Wooden Chekku</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Traditional Process Timeline ── */}
      <section
        id="production-process"
        style={{
          backgroundColor: 'var(--color-bg)',
          padding: '5rem 1rem',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div className="container" style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 3rem' }}>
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
              Traditional Process
            </span>
            <h3
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)',
                fontWeight: 800,
                color: 'var(--brand-forest)',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              How We Make Our Oils
            </h3>
            <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.975rem', margin: '0.35rem 0 0 0' }}>
              Extracted slowly in seasoned wooden chekku at gentle speeds to retain authentic flavor and aroma.
            </p>
          </div>

          {/* 4 Process Step Cards */}
          <div
            className="process-steps-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: '1.25rem',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            {steps.map((st: ProcessStep) => (
              <div
                key={st.step}
                className="card-hover process-step-card"
                style={{
                  borderRadius: '18px',
                  border: '1.5px solid #E8DFD1',
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  boxShadow: '0 4px 18px rgba(7, 51, 39, 0.05)',
                  transition: 'all 0.25s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <span className="process-step-corner">
                  <ArtisanalFoliageCorner size={28} opacity={0.3} />
                </span>
                <div
                  className="process-step-badge"
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #FAF6EE 0%, #F5EDE0 100%)',
                    border: '1.5px solid rgba(196, 139, 40, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem',
                    fontWeight: 800,
                    color: '#C48B28',
                    fontFamily: 'var(--font-family-mono)',
                    boxShadow: '0 2px 6px rgba(196, 139, 40, 0.1)',
                  }}
                >
                  {st.step}
                </div>
                <h4
                  className="process-step-title"
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    color: '#073327',
                    margin: 0,
                  }}
                >
                  {st.title}
                </h4>
                <p
                  className="process-step-desc"
                  style={{
                    fontSize: '0.875rem',
                    color: '#425B4C',
                    lineHeight: 1.55,
                    margin: 0,
                  }}
                >
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <style>{`
          [data-theme='dark'] .philosophy-banner-card {
            background-color: #0D2218 !important;
            border-color: #1B3C2D !important;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45) !important;
          }
          [data-theme='dark'] .philosophy-scrim {
            background: linear-gradient(to right, 
              rgba(13, 34, 24, 0.97) 0%, 
              rgba(13, 34, 24, 0.92) 50%, 
              rgba(13, 34, 24, 0.72) 75%, 
              rgba(13, 34, 24, 0.35) 100%
            ) !important;
          }
          [data-theme='dark'] .philosophy-origin-seal {
            background-color: rgba(19, 45, 33, 0.9) !important;
            border-color: rgba(229, 172, 53, 0.4) !important;
            color: #FAF6ED !important;
          }
          [data-theme='dark'] .process-step-card {
            background: linear-gradient(180deg, #0D2218 0%, #07150E 100%) !important;
            border-color: #1B3C2D !important;
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
          }
          [data-theme='dark'] .process-step-card:hover {
            border-color: #C48B28 !important;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6) !important;
          }
          [data-theme='dark'] .process-step-badge {
            background: linear-gradient(135deg, #143525 0%, #0A1C14 100%) !important;
            border-color: rgba(196, 139, 40, 0.4) !important;
            color: #F3C55C !important;
          }
          [data-theme='dark'] .process-step-title {
            color: #FAF6ED !important;
          }
          [data-theme='dark'] .process-step-desc {
            color: #CAD6CF !important;
          }

          @media (max-width: 640px) {
            #story-brand-section {
              padding: 1.25rem 0.75rem 1.5rem !important;
            }
            .philosophy-banner-card {
              border-radius: 22px !important;
              min-height: auto !important;
              display: flex !important;
              flex-direction: column !important;
              justify-content: flex-end !important;
            }
            .philosophy-banner-card img {
              object-position: 72% 20% !important;
            }
            .philosophy-scrim {
              background: linear-gradient(180deg, 
                rgba(255, 253, 249, 0) 0%, 
                rgba(255, 253, 249, 0) 90px, 
                rgba(255, 253, 249, 0.6) 140px, 
                rgba(255, 253, 249, 0.96) 180px, 
                rgba(255, 253, 249, 1) 215px, 
                rgba(255, 253, 249, 1) 100%
              ) !important;
              backdrop-filter: blur(10px) !important;
              -webkit-backdrop-filter: blur(10px) !important;
              mask-image: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 90px, rgba(0,0,0,1) 170px, rgba(0,0,0,1) 100%) !important;
              -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 90px, rgba(0,0,0,1) 170px, rgba(0,0,0,1) 100%) !important;
            }
            [data-theme='dark'] .philosophy-scrim {
              background: linear-gradient(180deg, 
                rgba(13, 34, 24, 0) 0%, 
                rgba(13, 34, 24, 0) 90px, 
                rgba(13, 34, 24, 0.65) 140px, 
                rgba(13, 34, 24, 0.96) 180px, 
                rgba(13, 34, 24, 1) 215px, 
                rgba(13, 34, 24, 1) 100%
              ) !important;
            }
            .philosophy-content {
              padding: clamp(110px, 18vh, 150px) 1.25rem 1.75rem 1.25rem !important;
            }
            #story-heading {
              font-size: clamp(1.45rem, 5.2vw, 1.85rem) !important;
              margin-bottom: 0.75rem !important;
            }
            #home-story-cta {
              padding: 0.65rem 1.35rem !important;
              font-size: 0.88rem !important;
            }
            .philosophy-origin-seal {
              font-size: 0.74rem !important;
              padding: 0.35rem 0.7rem !important;
            }
            #production-process {
              padding: 2.5rem 1rem !important;
            }
            .process-steps-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 0.75rem !important;
            }
            .process-step-card {
              padding: 0.85rem !important;
              gap: 0.45rem !important;
              border-radius: 14px !important;
            }
            .process-step-badge {
              width: 32px !important;
              height: 32px !important;
              font-size: 0.8rem !important;
            }
            .process-step-title {
              font-size: 0.85rem !important;
              line-height: 1.25 !important;
            }
            .process-step-desc {
              font-size: 0.74rem !important;
              line-height: 1.35 !important;
            }
            .process-step-corner {
              display: none !important;
            }
          }
          @media (max-width: 350px) {
            .process-steps-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>
      </section>
    </div>
  );
}
