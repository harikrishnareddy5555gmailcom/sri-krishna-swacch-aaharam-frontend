import React from 'react';
import { Link } from 'react-router-dom';

const NATURAL_FOOD_GROUPS = [
  {
    id: 'honey',
    title: 'Pure Raw Honey',
    desc: 'Unprocessed natural wild honey rich in enzymes and traditional goodness.',
    image: '/icons/icon-honey.png',
  },
  {
    id: 'natural-foods',
    title: 'Traditional Sweets & Foods',
    desc: 'Homemade traditional ladoos, savouries, and wholesome kitchen foods.',
    image: '/icons/icon-natural-foods.png',
  },
  {
    id: 'millets',
    title: 'Millets & Whole Grains',
    desc: 'Foxtail millet, little millet, and native grains for nutritious daily meals.',
    image: '/icons/icon-millets.png',
  },
  {
    id: 'pulses',
    title: 'Pulses & Lentils',
    desc: 'Unpolished traditional lentils and pulses rich in natural protein.',
    image: '/icons/icon-pulses.png',
  },
  {
    id: 'spices-flours',
    title: 'Spices & Stone-Ground Flours',
    desc: 'Aromatic whole spices, pure turmeric, and fresh traditional flours.',
    image: '/icons/icon-spices.png',
  },
  {
    id: 'jaggery-sweets',
    title: 'Jaggery & Natural Sweeteners',
    desc: 'Traditional unrefined jaggery and palm sweeteners free of chemicals.',
    image: '/icons/icon-jaggery.png',
  },
];

export function AdditionalCollection(): React.ReactElement {
  return (
    <section
      id="natural-foods-collection"
      aria-labelledby="natural-foods-heading"
      className="additional-col-section"
      style={{
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .additional-col-section {
          padding: 4.5rem 1rem;
          background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
          border-bottom: 1.5px solid #E8DFD1;
        }
        [data-theme='dark'] .additional-col-section,
        html[data-theme='dark'] .additional-col-section {
          background: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] .additional-col-group-card,
        html[data-theme='dark'] .additional-col-group-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] #btn-explore-natural-foods {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] #btn-explore-natural-foods:hover {
          background: #143525 !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }
        .additional-col-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1rem;
          margin-bottom: 2.5rem;
        }
        .additional-col-main-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
          gap: 2rem;
          align-items: stretch;
          width: 100%;
          box-sizing: border-box;
        }
        .additional-col-feature-card {
          position: relative;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.08);
          border: 1.5px solid #E8DFD1;
          min-height: 340px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 2rem;
          background-color: #FFFFFF;
          width: 100%;
          box-sizing: border-box;
        }
        .additional-col-group-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
          gap: 1.25rem;
          width: 100%;
          box-sizing: border-box;
        }
        .additional-col-group-card {
          border-radius: 18px;
          border: 1.5px solid #E8DFD1;
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
          box-shadow: 0 4px 18px rgba(7, 51, 39, 0.05);
          transition: all 0.25s ease;
        }
        .additional-col-group-card:hover {
          border-color: rgba(196, 139, 40, 0.5) !important;
          transform: translateY(-2px);
          box-shadow: 0 6px 22px rgba(196, 139, 40, 0.12) !important;
        }
        @media (max-width: 640px) {
          .additional-col-section {
            padding: 2.25rem 0.85rem !important;
          }
          .additional-col-header {
            margin-bottom: 1.25rem !important;
            gap: 0.75rem !important;
          }
          .additional-col-main-grid {
            gap: 1rem !important;
          }
          .additional-col-feature-card {
            min-height: 190px !important;
            padding: 1.15rem !important;
            border-radius: 16px !important;
          }
          .additional-col-group-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem !important;
          }
          .additional-col-group-card {
            padding: 0.75rem 0.65rem !important;
            gap: 0.35rem !important;
            border-radius: 14px !important;
          }
          .additional-col-group-icon {
            width: 38px !important;
            height: 38px !important;
          }
          .additional-col-group-title {
            font-size: 0.88rem !important;
          }
          .additional-col-group-desc {
            font-size: 0.72rem !important;
            line-height: 1.35 !important;
          }
        }
        @media (max-width: 340px) {
          .additional-col-group-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      <div className="container" style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Section Header */}
        <div className="additional-col-header">
          <div>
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
              Natural Foods
            </span>
            <h2
              id="natural-foods-heading"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.4rem, 4vw, 2.35rem)',
                fontWeight: 800,
                color: 'var(--brand-forest)',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Our Natural Foods
            </h2>
            <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.9rem', margin: '0.35rem 0 0 0' }}>
              Alongside cold pressed oils, we prepare and source wholesome traditional foods for your home.
            </p>
          </div>

          <Link
            to="/products"
            id="btn-explore-natural-foods"
            style={{
              fontSize: '0.875rem',
              fontWeight: 700,
              color: 'var(--brand-forest)',
              textDecoration: 'none',
              padding: '0.55rem 1.15rem',
              borderRadius: '9999px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--surface)',
              boxShadow: 'var(--shadow-premium-sm)',
              transition: 'all 0.2s ease',
            }}
          >
            Explore All Products →
          </Link>
        </div>

        {/* Natural Foods Showcase Banner + Feature Grid */}
        <div className="additional-col-main-grid">
          {/* Visual Showcase Feature Card */}
          <Link
            to="/products?category=natural-foods"
            className="additional-col-feature-card"
            style={{ textDecoration: 'none', color: 'inherit', display: 'flex' }}
            aria-label="Browse Traditional Kitchen Natural Foods"
          >
            <img
              src="/category-natural-foods.jpg"
              alt="Natural grains, pulses, spices, and traditional foods"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              loading="lazy"
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(to top, rgba(7, 21, 14, 0.92) 0%, rgba(7, 21, 14, 0.4) 60%, rgba(7, 21, 14, 0.1) 100%)',
              }}
            />
            <div style={{ position: 'relative', zIndex: 1, color: '#ffffff' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--brand-gold-light)',
                  display: 'block',
                  marginBottom: '0.25rem',
                }}
              >
                Traditional Kitchen
              </span>
              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  margin: '0 0 0.35rem 0',
                  color: '#ffffff',
                }}
              >
                Wholesome &amp; Authentic
              </h3>
              <p
                style={{
                  fontSize: '0.85rem',
                  color: 'rgba(255, 255, 255, 0.88)',
                  margin: 0,
                  lineHeight: 1.4,
                }}
              >
                Prepared with care following time-honoured food traditions without artificial chemicals.
              </p>
            </div>
          </Link>

          {/* Product Category Group Cards */}
          <div className="additional-col-group-grid">
            {NATURAL_FOOD_GROUPS.map((item) => (
              <Link
                key={item.id}
                to="/products?category=natural-foods"
                className="card-hover additional-col-group-card"
                style={{ textDecoration: 'none', color: 'inherit', display: 'flex' }}
                aria-label={`Browse ${item.title}`}
              >
                <div
                  className="additional-col-group-icon"
                  style={{
                    width: '46px',
                    height: '46px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-hidden="true"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.14))',
                    }}
                    loading="lazy"
                  />
                </div>
                <h4
                  className="additional-col-group-title"
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    color: 'var(--color-text)',
                    margin: 0,
                  }}
                >
                  {item.title}
                </h4>
                <p
                  className="additional-col-group-desc"
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--color-text-subtle)',
                    lineHeight: 1.45,
                    margin: 0,
                  }}
                >
                  {item.desc}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
