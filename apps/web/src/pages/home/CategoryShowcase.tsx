import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getPublicCategories } from '../../api/catalog.js';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';
import type { CategorySectionContent } from '@vishkaraa/types';

interface CategoryShowcaseProps {
  categoriesConfig?: CategorySectionContent;
}

interface MainMarketplaceCategory {
  id: string;
  name: string;
  teluguName: string;
  slug: string;
  badge: string;
  description: string;
  imageUrl?: string;
  iconSrc: string;
  themeGradient: string;
  accentColor: string;
  badgeBg: string;
  productCount?: number;
}

const PRIMARY_MARKETPLACE_CATEGORIES: MainMarketplaceCategory[] = [
  {
    id: 'cat-cold-pressed-oils',
    name: 'Cold-Pressed Oils',
    teluguName: 'సాంప్రదాయ చెక్క నూనెలు',
    slug: 'cold-pressed-oils',
    badge: 'Mara Chekku',
    description: 'Wood-pressed groundnut, sesame & coconut oils.',
    imageUrl: '/hero-oil.jpg',
    iconSrc: '/icons/icon-all.png',
    themeGradient: 'linear-gradient(135deg, #FFF7E5 0%, #FCECC8 100%)',
    accentColor: '#B87814',
    badgeBg: '#FFF4DF',
  },
  {
    id: 'cat-natural-foods',
    name: 'Natural Foods',
    teluguName: 'సేంద్రియ ఆహారాలు',
    slug: 'natural-foods',
    badge: 'Farm Harvest',
    description: 'Crispy snacks, palm jaggery, healthy seeds.',
    imageUrl: '/category-natural-foods.jpg',
    iconSrc: '/icons/icon-natural-foods.png',
    themeGradient: 'linear-gradient(135deg, #EEF7F1 0%, #DAEDE0 100%)',
    accentColor: '#1E683A',
    badgeBg: '#E7F5EC',
  },
  {
    id: 'cat-native-spices',
    name: 'Native Spices',
    teluguName: 'దేశవాళీ మసాలాలు & సుగంధ ద్రవ్యాలు',
    slug: 'native-spices',
    badge: 'Stone-Ground',
    description: 'Lakadong turmeric, whole spices, country blends.',
    imageUrl: '/category-spices.jpg',
    iconSrc: '/icons/icon-spices.png',
    themeGradient: 'linear-gradient(135deg, #FFF3EB 0%, #FEDECC 100%)',
    accentColor: '#BA4616',
    badgeBg: '#FFE9DE',
  },
  {
    id: 'cat-raw-honey',
    name: 'Raw Wild Honey',
    teluguName: 'స్వచ్ఛమైన అటవీ తేనె',
    slug: 'raw-honey',
    badge: 'Forest Apiary',
    description: 'Pure unprocessed multi-flora forest honey.',
    imageUrl: '/category-honey.jpg',
    iconSrc: '/icons/icon-honey.png',
    themeGradient: 'linear-gradient(135deg, #FFF8E6 0%, #FEEBC2 100%)',
    accentColor: '#A36800',
    badgeBg: '#FFF3D4',
  },
  {
    id: 'cat-traditional-rice',
    name: 'Rice & Millets',
    teluguName: 'సాంప్రదాయ బియ్యం & చిరుధాన్యాలు',
    slug: 'traditional-rice-millets',
    badge: 'Heritage Paddy',
    description: 'Unpolished Sona Masoori & rainfed millets.',
    imageUrl: '/category-rice-millets.jpg',
    iconSrc: '/icons/icon-millets.png',
    themeGradient: 'linear-gradient(135deg, #FAF7E8 0%, #F5ECBF 100%)',
    accentColor: '#8C6712',
    badgeBg: '#FCF5D9',
  },
  {
    id: 'cat-organic-pulses',
    name: 'Organic Pulses',
    teluguName: 'సేంద్రియ దేశవాళీ పప్పులు',
    slug: 'organic-pulses',
    badge: 'Country Dals',
    description: 'Pesticide-free unpolished Toor & Moong dal.',
    imageUrl: '/category-pulses.jpg',
    iconSrc: '/icons/icon-pulses.png',
    themeGradient: 'linear-gradient(135deg, #F8F3EA 0%, #EFE1CB 100%)',
    accentColor: '#884F1F',
    badgeBg: '#F8ECE0',
  },
];

export function CategoryShowcase({ categoriesConfig }: CategoryShowcaseProps): React.ReactElement {
  const heading = categoriesConfig?.heading || 'Browse by Category';
  const subheading =
    categoriesConfig?.subheading || 'Cold-pressed oils, natural foods, native spices & farm staples';

  const baseCategories: MainMarketplaceCategory[] =
    categoriesConfig?.items && categoriesConfig.items.length > 0
      ? categoriesConfig.items.map((item) => {
          const fallback = PRIMARY_MARKETPLACE_CATEGORIES.find((c) => c.slug === item.slug || c.id === item.id);
          return {
            id: item.id || fallback?.id || `cat-${item.slug}`,
            name: item.name || fallback?.name || '',
            teluguName: item.teluguName || fallback?.teluguName || '',
            slug: item.slug || fallback?.slug || '',
            badge: item.badge || fallback?.badge || '',
            description: item.description || fallback?.description || '',
            imageUrl: item.imageUrl || fallback?.imageUrl,
            iconSrc: item.iconSrc || fallback?.iconSrc || '/icons/icon-all.png',
            themeGradient: item.themeGradient || fallback?.themeGradient || 'linear-gradient(135deg, #FFF7E5 0%, #FCECC8 100%)',
            accentColor: item.accentColor || fallback?.accentColor || '#B87814',
            badgeBg: item.badgeBg || fallback?.badgeBg || '#FFF4DF',
          } as MainMarketplaceCategory;
        })
      : PRIMARY_MARKETPLACE_CATEGORIES;

  const [categories, setCategories] = useState<MainMarketplaceCategory[]>(baseCategories);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Check scroll position to update arrows
  const updateScrollButtons = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = Math.max(200, Math.floor(scrollRef.current.clientWidth * 0.65));
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    let active = true;
    getPublicCategories(false)
      .then((data) => {
        if (!active) return;
        const merged = baseCategories.map((main) => {
          const matched = data.find(
            (c) =>
              c.slug === main.slug ||
              c.slug.includes(main.slug.replace(/s$/, '')) ||
              c.name.toLowerCase().includes(main.name.toLowerCase().split(' ')[0]!)
          );
          let count = matched?.productCount ?? 0;
          if (main.slug === 'cold-pressed-oils') {
            const oilCats = data.filter((c) => c.slug.includes('oil') || c.name.toLowerCase().includes('oil'));
            const subCount = oilCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          } else if (main.slug === 'natural-foods') {
            const foodCats = data.filter(
              (c) => c.slug.includes('food') || c.slug.includes('snack') || c.slug.includes('jaggery')
            );
            const subCount = foodCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          } else if (main.slug === 'native-spices') {
            const spiceCats = data.filter(
              (c) => c.slug.includes('spice') || c.slug.includes('masala') || c.slug.includes('turmeric')
            );
            const subCount = spiceCats.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
            count = Math.max(count, subCount);
          }

          return {
            ...main,
            id: matched?.id || main.id,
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

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    updateScrollButtons();
    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
    };
  }, [categories]);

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
      <div className="container" style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 0.75rem' }}>
        {/* Section Header with Left / Right Slider Controls */}
        <div
          className="category-showcase-header"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#C48B28',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.2rem',
              }}
            >
              Our Categories
            </span>
            <h2
              id="categories-heading"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)',
                fontWeight: 800,
                color: '#073327',
                letterSpacing: '-0.02em',
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              {heading}
            </h2>
            <p
              style={{
                color: '#425B4C',
                fontSize: '0.86rem',
                margin: '0.25rem 0 0 0',
                maxWidth: '650px',
              }}
            >
              {subheading}
            </p>
          </div>

          {/* Action Row: Left/Right arrow slider controls + View All Link */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Link
              to="/products"
              id="home-btn-all-categories"
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#073327',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.95rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                transition: 'all 0.2s ease',
              }}
            >
              <span>View All</span>
              <span style={{ color: '#C48B28', fontWeight: 800 }}>→</span>
            </Link>

            {/* Slider Navigation Buttons (Move Left / Right) */}
            <div className="cat-slider-nav-wrap" style={{ display: 'flex', gap: '0.35rem' }}>
              <button
                type="button"
                onClick={() => handleScroll('left')}
                disabled={!canScrollLeft}
                aria-label="Previous categories"
                className="cat-nav-btn"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: '1.5px solid #E8DFD1',
                  background: canScrollLeft ? '#FFFFFF' : '#F7F4EE',
                  color: canScrollLeft ? '#073327' : '#B8AA98',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: canScrollLeft ? 'pointer' : 'default',
                  boxShadow: canScrollLeft ? '0 2px 6px rgba(7, 51, 39, 0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  padding: 0,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => handleScroll('right')}
                disabled={!canScrollRight}
                aria-label="Next categories"
                className="cat-nav-btn"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: '1.5px solid #E8DFD1',
                  background: canScrollRight ? '#FFFFFF' : '#F7F4EE',
                  color: canScrollRight ? '#073327' : '#B8AA98',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: canScrollRight ? 'pointer' : 'default',
                  boxShadow: canScrollRight ? '0 2px 6px rgba(7, 51, 39, 0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  padding: 0,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Left-to-Right Scrolling Category Row */}
        <div
          ref={scrollRef}
          className="category-showcase-row"
          style={{
            display: 'flex',
            gap: '0.85rem',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            padding: '0.25rem 0.15rem 0.75rem 0.15rem',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {loading &&
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="shimmer-loading"
                style={{
                  flex: '0 0 180px',
                  borderRadius: '16px',
                  height: '215px',
                  border: '1px solid #E8DFD1',
                }}
              />
            ))}

          {!loading &&
            categories.map((cat) => {
              const cardId = `home-cat-${cat.slug}`;

              return (
                <div
                  key={cat.id}
                  id={cardId}
                  className="category-compact-card card-hover"
                  style={{
                    flex: '0 0 clamp(146px, 19vw, 190px)',
                    scrollSnapAlign: 'start',
                    borderRadius: '16px',
                    border: '1.5px solid #E8DFD1',
                    background: '#FFFFFF',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 3px 12px rgba(7, 51, 39, 0.04)',
                    transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                    position: 'relative',
                    boxSizing: 'border-box',
                  }}
                >
                  <ArtisanalFoliageCorner size={20} style={{ opacity: 0.25 }} />

                  {/* Category Visual Header (Exactly Matching Image & Artwork) */}
                  <Link
                    to={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="cat-card-visual"
                    style={{
                      height: '92px',
                      background: cat.themeGradient,
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      textDecoration: 'none',
                      borderBottom: '1px solid rgba(196, 139, 40, 0.15)',
                    }}
                    aria-label={`Browse ${cat.name}`}
                  >
                    {/* Category Background Photo Banner */}
                    {cat.imageUrl && (
                      <img
                        src={cat.imageUrl}
                        alt=""
                        loading="lazy"
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          opacity: 0.88,
                          filter: 'saturate(1.15) brightness(0.96)',
                        }}
                      />
                    )}
                    {/* Subtle warm overlay behind icon badge */}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'radial-gradient(circle, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.3) 100%)',
                        pointerEvents: 'none',
                      }}
                    />

                    {/* Centered Authentic Porcelain Icon Badge (100% matched to category) */}
                    <div
                      className="cat-icon-container"
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF7F0 100%)',
                        border: '1.5px solid rgba(196, 139, 40, 0.35)',
                        boxShadow: '0 3px 10px rgba(0, 0, 0, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px',
                        boxSizing: 'border-box',
                        zIndex: 2,
                        transition: 'transform 0.22s ease',
                      }}
                    >
                      <img
                        src={cat.iconSrc}
                        alt={`${cat.name} icon`}
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.12))',
                        }}
                      />
                    </div>

                    {/* Product Count Pill */}
                    {cat.productCount != null && cat.productCount > 0 && (
                      <span
                        className="cat-count-badge"
                        style={{
                          position: 'absolute',
                          top: '0.4rem',
                          right: '0.4rem',
                          backgroundColor: 'rgba(7, 51, 39, 0.88)',
                          color: '#FFFFFF',
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          padding: '0.15rem 0.45rem',
                          borderRadius: '9999px',
                          border: '1px solid rgba(196, 139, 40, 0.3)',
                          zIndex: 3,
                          letterSpacing: '0.02em',
                        }}
                      >
                        {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                      </span>
                    )}
                  </Link>

                  {/* Compact Card Details */}
                  <div
                    className="cat-card-body"
                    style={{
                      padding: '0.55rem 0.65rem 0.7rem 0.65rem',
                      display: 'flex',
                      flexDirection: 'column',
                      flex: 1,
                      justifyContent: 'space-between',
                      gap: '0.35rem',
                    }}
                  >
                    <div>
                      {/* Authentic Pillar Badge */}
                      {cat.badge && (
                        <span
                          style={{
                            fontSize: '0.6rem',
                            fontWeight: 700,
                            color: cat.accentColor,
                            backgroundColor: cat.badgeBg,
                            padding: '0.12rem 0.4rem',
                            borderRadius: '9999px',
                            display: 'inline-block',
                            marginBottom: '0.2rem',
                            letterSpacing: '0.03em',
                            textTransform: 'uppercase',
                          }}
                        >
                          ✦ {cat.badge}
                        </span>
                      )}

                      {/* Category Name */}
                      <h3
                        className="cat-title"
                        style={{
                          fontFamily: 'var(--font-family-display)',
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          lineHeight: 1.25,
                          margin: '0 0 0.15rem 0',
                        }}
                      >
                        <Link
                          to={`/products?category=${encodeURIComponent(cat.slug)}`}
                          style={{
                            color: '#073327',
                            textDecoration: 'none',
                          }}
                        >
                          {cat.name}
                        </Link>
                      </h3>

                      {/* Native Regional Label */}
                      {cat.teluguName && (
                        <div
                          style={{
                            fontSize: '0.68rem',
                            color: '#7A6B58',
                            fontWeight: 600,
                            lineHeight: 1.2,
                            marginBottom: '0.2rem',
                          }}
                        >
                          {cat.teluguName}
                        </div>
                      )}

                      {/* Concise Description */}
                      <p
                        className="cat-desc"
                        style={{
                          color: '#425B4C',
                          fontSize: '0.72rem',
                          lineHeight: 1.3,
                          margin: 0,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {cat.description}
                      </p>
                    </div>

                    {/* Explore Link */}
                    <div style={{ paddingTop: '0.3rem', borderTop: '1px dashed #EDE5D8' }}>
                      <Link
                        to={`/products?category=${encodeURIComponent(cat.slug)}`}
                        className="cat-explore-link"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          color: '#073327',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <span>Explore</span>
                        <span style={{ color: '#C48B28' }}>→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      <style>{`
        .category-showcase-section {
          padding: 2.25rem 0.5rem;
          background: linear-gradient(180deg, #FAF8F4 0%, #FFFDF9 100%);
          border-bottom: 1.5px solid #E8DFD1;
        }
        .category-showcase-row::-webkit-scrollbar {
          display: none;
        }
        .category-compact-card:hover {
          transform: translateY(-3px);
          border-color: #C48B28 !important;
          box-shadow: 0 8px 20px rgba(7, 51, 39, 0.08) !important;
        }
        .category-compact-card:hover .cat-icon-container {
          transform: scale(1.08);
          border-color: #C48B28 !important;
        }
        .category-compact-card:hover .cat-explore-link {
          color: #C48B28 !important;
        }
        .cat-nav-btn:hover:not(:disabled) {
          background-color: #073327 !important;
          color: #FAF6ED !important;
          border-color: #073327 !important;
        }

        /* Dark Theme Support */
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
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }
        [data-theme='dark'] .cat-nav-btn,
        html[data-theme='dark'] .cat-nav-btn {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .category-compact-card,
        html[data-theme='dark'] .category-compact-card {
          background: #0B1C14 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] .category-compact-card:hover,
        html[data-theme='dark'] .category-compact-card:hover {
          border-color: #C48B28 !important;
          box-shadow: 0 6px 22px rgba(0, 0, 0, 0.6) !important;
        }
        [data-theme='dark'] .cat-title a,
        html[data-theme='dark'] .cat-title a {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .cat-title a:hover,
        html[data-theme='dark'] .cat-title a:hover {
          color: #F3C55C !important;
        }
        [data-theme='dark'] .cat-desc,
        html[data-theme='dark'] .cat-desc {
          color: #CAD6CF !important;
        }
        [data-theme='dark'] .cat-explore-link,
        html[data-theme='dark'] .cat-explore-link {
          color: #F3C55C !important;
        }
        [data-theme='dark'] .cat-icon-container,
        html[data-theme='dark'] .cat-icon-container {
          background: #132D21 !important;
          border-color: rgba(196, 139, 40, 0.4) !important;
        }

        @media (max-width: 640px) {
          .category-showcase-section {
            padding: 1.5rem 0.35rem !important;
          }
          .category-compact-card {
            flex: 0 0 148px !important;
          }
          .cat-card-visual {
            height: 78px !important;
          }
          .cat-icon-container {
            width: 44px !important;
            height: 44px !important;
            padding: 4px !important;
          }
          .cat-title {
            font-size: 0.82rem !important;
          }
          .cat-desc {
            font-size: 0.68rem !important;
            -webkit-line-clamp: 1 !important;
          }
          .cat-card-body {
            padding: 0.45rem 0.5rem 0.55rem 0.5rem !important;
          }
        }
      `}</style>
    </section>
  );
}
