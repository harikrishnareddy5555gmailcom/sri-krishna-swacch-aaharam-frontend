import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublicCategories } from '../../api/catalog.js';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';
import type { PublicCategoryDto, CategorySectionContent } from '@vishkaraa/types';

interface CategoryShowcaseProps {
  categoriesConfig?: CategorySectionContent;
}

function getFallbackImage(slug: string, name: string): string {
  const lower = (slug + ' ' + name).toLowerCase();
  if (lower.includes('groundnut') || lower.includes('ground nut') || lower.includes('peanut')) {
    return '/category-groundnut.jpg';
  }
  if (lower.includes('sesame') || lower.includes('gingelly')) {
    return '/category-sesame.jpg';
  }
  if (lower.includes('coconut')) {
    return '/category-natural-foods.jpg';
  }
  if (lower.includes('oil')) {
    return '/hero-natural-foods.jpg';
  }
  return '/category-natural-foods.jpg';
}

function getCategoryIcon(slug: string, name: string): string | null {
  const lower = (slug + ' ' + name).toLowerCase();
  if (lower.includes('groundnut') || lower.includes('ground nut') || lower.includes('peanut')) {
    return '/icons/icon-groundnut.png';
  }
  if (lower.includes('sesame') || lower.includes('gingelly')) {
    return '/icons/icon-sesame.png';
  }
  if (lower.includes('coconut')) {
    return '/icons/icon-coconut.png';
  }
  if (lower.includes('honey') || lower.includes('raw-honey')) {
    return '/icons/icon-honey.png';
  }
  if (lower.includes('natural-food') || lower.includes('natural food')) {
    return '/icons/icon-natural-foods.png';
  }
  if (lower.includes('millet')) {
    return '/icons/icon-millets.png';
  }
  if (lower.includes('pulse') || lower.includes('lentil') || lower.includes('dal')) {
    return '/icons/icon-pulses.png';
  }
  if (lower.includes('spice') || lower.includes('flour')) {
    return '/icons/icon-spices.png';
  }
  if (lower.includes('jaggery') || lower.includes('sweet')) {
    return '/icons/icon-jaggery.png';
  }
  if (lower.includes('oil')) {
    return '/icons/icon-all.png';
  }
  return null;
}

interface MainMarketplaceCategory {
  id: string;
  name: string;
  teluguName: string;
  slug: string;
  badge: string;
  description: string;
  imageUrl: string;
  iconSrc?: string;
  productCount?: number;
}

const PRIMARY_MARKETPLACE_CATEGORIES: MainMarketplaceCategory[] = [
  {
    id: 'cat-cold-pressed-oils',
    name: 'Cold-Pressed Oils',
    teluguName: 'సాంప్రదాయ చెక్క నూనెలు',
    slug: 'cold-pressed-oils',
    badge: 'Vaagai Mara Chekku',
    description: '100% Traditional wood-pressed groundnut, sesame, coconut & mustard cooking oils.',
    imageUrl: '/hero-oil.jpg',
    iconSrc: '/icons/icon-all.png',
  },
  {
    id: 'cat-natural-foods',
    name: 'Natural Foods',
    teluguName: 'సేంద్రియ ఆహారాలు',
    slug: 'natural-foods',
    badge: 'Pure Farm Harvest',
    description: 'Crispy healthy snacks, chemical-free palm jaggery, homemade crisps and seeds.',
    imageUrl: '/category-natural-foods.jpg',
    iconSrc: '/icons/icon-natural-foods.png',
  },
  {
    id: 'cat-native-spices',
    name: 'Native Spices & Masalas',
    teluguName: 'దేశవాళీ సుగంధ ద్రవ్యాలు',
    slug: 'native-spices',
    badge: 'Sun-Dried & Stone-Ground',
    description: 'High-curcumin Lakadong turmeric, whole aromatic spices, and traditional spice blends.',
    imageUrl: '/category-sesame.jpg',
    iconSrc: '/icons/icon-spices.png',
  },
  {
    id: 'cat-raw-honey',
    name: 'Raw Wild Honey',
    teluguName: 'స్వచ్ఛమైన అటవీ తేనె',
    slug: 'raw-honey',
    badge: '100% Forest Apiary',
    description: 'Unheated, unprocessed wild forest multi-flora honey harvested from tribal apiaries.',
    imageUrl: '/auth-botanical.jpg',
    iconSrc: '/icons/icon-honey.png',
  },
  {
    id: 'cat-traditional-rice',
    name: 'Traditional Rice & Millets',
    teluguName: 'సాంప్రదాయ బియ్యం',
    slug: 'traditional-rice-millets',
    badge: 'Unpolished Heritage Paddy',
    description: 'Hand-pounded Sona Masoori, nutrient-dense Black Rice, and rainfed native Siridhanya millets.',
    imageUrl: '/hero-natural-foods.jpg',
    iconSrc: '/icons/icon-millets.png',
  },
  {
    id: 'cat-organic-pulses',
    name: 'Organic Pulses & Dals',
    teluguName: 'దేశవాళీ పప్పు దినుసులు',
    slug: 'organic-pulses',
    badge: 'Country Protein Dals',
    description: 'Pesticide-free unpolished Toor Dal, Moong Dal, Chana Dal and Urad Dal from farm lands.',
    imageUrl: '/category-groundnut.jpg',
    iconSrc: '/icons/icon-pulses.png',
  },
];

export function CategoryShowcase({ categoriesConfig }: CategoryShowcaseProps): React.ReactElement {
  const heading = categoriesConfig?.heading || 'Browse by Category';
  const subheading =
    categoriesConfig?.subheading || 'Pure cold-pressed cooking oils, natural foods, spices and farm staples';

  const [categories, setCategories] = useState<MainMarketplaceCategory[]>(PRIMARY_MARKETPLACE_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicCategories(false)
      .then((data) => {
        if (!active) return;
        // Merge real database counts and custom images into the curated main categories
        const merged = PRIMARY_MARKETPLACE_CATEGORIES.map((main) => {
          // Find matching category in API (by slug or partial match)
          const matched = data.find(
            (c) =>
              c.slug === main.slug ||
              c.slug.includes(main.slug.replace(/s$/, '')) ||
              c.name.toLowerCase().includes(main.name.toLowerCase().split(' ')[0]!)
          );
          // If this is Cold-Pressed Oils, also sum counts of sub-oils (groundnut, sesame, coconut)
          let count = matched?.productCount ?? 0;
          if (main.slug === 'cold-pressed-oils') {
            const oilCats = data.filter((c) => c.slug.includes('oil') || c.name.toLowerCase().includes('oil'));
            const subCount = oilCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          } else if (main.slug === 'natural-foods') {
            const foodCats = data.filter((c) => c.slug.includes('food') || c.slug.includes('snack') || c.slug.includes('jaggery'));
            const subCount = foodCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          } else if (main.slug === 'native-spices') {
            const spiceCats = data.filter((c) => c.slug.includes('spice') || c.slug.includes('masala') || c.slug.includes('turmeric'));
            const subCount = spiceCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          }

          return {
            ...main,
            id: matched?.id || main.id,
            imageUrl: matched?.imageUrl || main.imageUrl,
            productCount: count,
          };
        });
        setCategories(merged);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setCategories(PRIMARY_MARKETPLACE_CATEGORIES);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="category-showcase"
      aria-labelledby="categories-heading"
      className="category-showcase-section"
      style={{
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div className="container" style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Section Header */}
        <div
          className="category-showcase-header"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '2.5rem',
          }}
        >
          <div>
            <span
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
              Our Categories
            </span>
            <h2
              id="categories-heading"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)',
                fontWeight: 800,
                color: '#073327',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              {heading}
            </h2>
            <p style={{ color: '#425B4C', fontSize: '0.975rem', margin: '0.35rem 0 0 0' }}>
              {subheading}
            </p>
          </div>

          <Link
            to="/products"
            id="home-btn-all-categories"
            style={{
              fontSize: '0.9rem',
              fontWeight: 700,
              color: '#073327',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 1.25rem',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.05)',
              transition: 'all 0.2s ease',
            }}
          >
            <span>Explore All Products</span>
            <span style={{ color: '#C48B28' }}>→</span>
          </Link>
        </div>

        {/* Dynamic Category Cards Grid */}
        <style>{`
          .category-showcase-section {
            padding: 4.5rem 1rem;
            background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
            border-bottom: 1.5px solid #E8DFD1;
          }
          [data-theme='dark'] .category-showcase-section,
          html[data-theme='dark'] .category-showcase-section {
            background: #07150E !important;
            border-bottom-color: #1B3C2D !important;
          }
          [data-theme='dark'] #categories-heading,
          html[data-theme='dark'] #categories-heading {
            color: #FAF6ED !important;
          }
          [data-theme='dark'] #home-btn-all-categories,
          html[data-theme='dark'] #home-btn-all-categories {
            background-color: #0D2218 !important;
            border-color: #1B3C2D !important;
            color: #FAF6ED !important;
          }
          [data-theme='dark'] #home-btn-all-categories:hover,
          html[data-theme='dark'] #home-btn-all-categories:hover {
            background-color: #143525 !important;
            border-color: #C48B28 !important;
            color: #F3C55C !important;
          }
          [data-theme='dark'] .category-showcase-grid > div.card-hover,
          html[data-theme='dark'] .category-showcase-grid > div.card-hover {
            background: linear-gradient(180deg, #0D2218 0%, #07150E 100%) !important;
            border-color: #1B3C2D !important;
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
          }
          [data-theme='dark'] .category-showcase-grid > div.card-hover:hover,
          html[data-theme='dark'] .category-showcase-grid > div.card-hover:hover {
            border-color: #C48B28 !important;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6) !important;
          }
          [data-theme='dark'] .category-card-icon-wrap,
          html[data-theme='dark'] .category-card-icon-wrap {
            background: linear-gradient(135deg, #143525 0%, #0A1C14 100%) !important;
            border-color: rgba(196, 139, 40, 0.4) !important;
          }
          [data-theme='dark'] .category-card-title a,
          html[data-theme='dark'] .category-card-title a {
            color: #FAF6ED !important;
          }
          [data-theme='dark'] .category-card-title a:hover,
          html[data-theme='dark'] .category-card-title a:hover {
            color: #F3C55C !important;
          }
          [data-theme='dark'] .category-card-desc,
          html[data-theme='dark'] .category-card-desc {
            color: #CAD6CF !important;
          }
          [data-theme='dark'] .category-card-link,
          html[data-theme='dark'] .category-card-link {
            color: #F3C55C !important;
          }
          .category-showcase-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
            gap: 1.5rem;
            width: 100%;
            boxSizing: border-box;
          }
          .category-card-img-wrap {
            height: 190px;
          }
          .category-card-body {
            padding: 1.25rem;
          }
          .category-card-title {
            font-size: 1.2rem;
          }
          .category-card-desc {
            font-size: 0.875rem;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .category-card-link {
            font-size: 0.9rem;
          }
          .category-card-icon-wrap {
            position: absolute;
            top: 0.6rem;
            left: 0.6rem;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: linear-gradient(135deg, #FFFFFF 0%, #FAF6EE 100%);
            border: 1.5px solid rgba(196, 139, 40, 0.35);
            box-shadow: 0 2px 8px rgba(0,0,0,0.12);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 4px;
            box-sizing: border-box;
            z-index: 2;
            pointer-events: none;
          }
          @media (max-width: 640px) {
            .category-showcase-section {
              padding: 2.25rem 0.85rem !important;
            }
            .category-showcase-header {
              margin-bottom: 1.25rem !important;
            }
            .category-showcase-grid {
              grid-template-columns: repeat(2, 1fr) !important;
              gap: 0.75rem !important;
            }
            .category-card-img-wrap {
              height: 135px !important;
            }
            .category-card-icon-wrap {
              width: 28px !important;
              height: 28px !important;
              top: 0.4rem !important;
              left: 0.4rem !important;
              padding: 3px !important;
            }
            .category-card-body {
              padding: 0.65rem 0.6rem !important;
              gap: 0.4rem !important;
            }
            .category-card-title {
              font-size: 0.88rem !important;
              margin-bottom: 0.2rem !important;
            }
            .category-card-desc {
              font-size: 0.72rem !important;
              line-height: 1.3 !important;
              -webkit-line-clamp: 1 !important;
            }
            .category-card-badge {
              font-size: 0.625rem !important;
              padding: 0.15rem 0.45rem !important;
              top: 0.4rem !important;
              right: 0.4rem !important;
            }
            .category-card-link {
              font-size: 0.75rem !important;
            }
          }
        `}</style>

        <div className="category-showcase-grid">
          {loading &&
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="shimmer-loading"
                style={{
                  borderRadius: '16px',
                  height: '240px',
                  border: '1px solid var(--color-border)',
                }}
              />
            ))}

          {!loading &&
            categories.map((cat) => {
              const imageSrc = cat.imageUrl || getFallbackImage(cat.slug, cat.name);
              const iconSrc = getCategoryIcon(cat.slug, cat.name);
              const cardId = `home-cat-${cat.slug}`;

              return (
                <div
                  key={cat.id}
                  id={cardId}
                  className="card-hover"
                  style={{
                    borderRadius: '18px',
                    border: '1.5px solid #E8DFD1',
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 4px 18px rgba(7, 51, 39, 0.05)',
                    transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
                    position: 'relative',
                  }}
                >
                  <ArtisanalFoliageCorner size={26} style={{ opacity: 0.3 }} />

                  {/* Category Image Link */}
                  <Link
                    to={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="category-card-img-wrap"
                    style={{
                      overflow: 'hidden',
                      position: 'relative',
                      backgroundColor: '#FAF5EC',
                      display: 'block',
                      textDecoration: 'none',
                    }}
                    aria-label={`Browse ${cat.name} category`}
                  >
                    <img
                      src={imageSrc}
                      alt={`${cat.name} products`}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.4s ease',
                      }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = getFallbackImage(cat.slug, cat.name);
                      }}
                    />
                    {iconSrc && (
                      <div
                        className="category-card-icon-wrap"
                        style={{
                          position: 'absolute',
                          top: '0.6rem',
                          left: '0.6rem',
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF6EE 100%)',
                          border: '1.5px solid rgba(196, 139, 40, 0.35)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px',
                          boxSizing: 'border-box',
                          zIndex: 2,
                          pointerEvents: 'none',
                        }}
                      >
                        <img
                          src={iconSrc}
                          alt=""
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      </div>
                    )}
                    {cat.productCount != null && cat.productCount > 0 && (
                      <span
                        className="category-card-badge"
                        style={{
                          position: 'absolute',
                          top: '0.65rem',
                          right: '0.65rem',
                          backgroundColor: 'rgba(7, 51, 39, 0.85)',
                          backdropFilter: 'blur(8px)',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          border: '1px solid rgba(196, 139, 40, 0.3)',
                        }}
                      >
                        {cat.productCount} {cat.productCount === 1 ? 'Product' : 'Products'}
                      </span>
                    )}
                  </Link>

                  {/* Category Details */}
                  <div
                    className="category-card-body"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      flex: 1,
                      justifyContent: 'space-between',
                      gap: '0.65rem',
                    }}
                  >
                    <div>
                      {cat.badge && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            color: '#9E6815',
                            backgroundColor: '#FFF9EE',
                            border: '1px solid #F6DEB4',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '9999px',
                            display: 'inline-block',
                            marginBottom: '0.35rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          ✦ {cat.badge}
                        </span>
                      )}
                      <h3
                        className="category-card-title"
                        style={{
                          fontFamily: 'var(--font-family-display)',
                          fontWeight: 700,
                          margin: '0 0 0.2rem 0',
                        }}
                      >
                        <Link
                          to={`/products?category=${encodeURIComponent(cat.slug)}`}
                          style={{ color: '#073327', textDecoration: 'none' }}
                        >
                          {cat.name}
                        </Link>
                      </h3>
                      {cat.teluguName && (
                        <div style={{ fontSize: '0.78rem', color: '#7A6B58', fontWeight: 600, marginBottom: '0.35rem' }}>
                          {cat.teluguName}
                        </div>
                      )}

                      <p
                        className="category-card-desc"
                        style={{
                          color: '#425B4C',
                          lineHeight: 1.45,
                          margin: 0,
                        }}
                      >
                        {cat.description || 'Authentic traditional quality prepared with care in Macherla.'}
                      </p>
                    </div>

                    {/* Explore Link */}
                    <div style={{ paddingTop: '0.35rem' }}>
                      <Link
                        to={`/products?category=${encodeURIComponent(cat.slug)}`}
                        aria-label={`Browse ${cat.name}`}
                        className="category-card-link"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: '#073327',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <span>Explore {cat.name}</span>
                        <span style={{ color: '#C48B28' }}>→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </section>
  );
}
