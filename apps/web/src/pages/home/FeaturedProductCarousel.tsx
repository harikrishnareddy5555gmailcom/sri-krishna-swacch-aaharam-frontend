import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useCartSafe } from '../../cart/CartContext.js';
import { useCurrency } from '../../context/CurrencyContext.js';
import { calculateDiscountPercentage } from '@vishkaraa/shared';
import { ColdPressedAllIcon } from '../../components/BotanicalIcons.js';
import type { FeaturedSectionContent } from '@vishkaraa/types';

export interface CarouselProduct {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  price: number;
  compareAtPrice?: number;
  unit?: string;
  imageUrl?: string;
  variantId?: string;
}

interface FeaturedProductCarouselProps {
  products: CarouselProduct[];
  featuredConfig?: FeaturedSectionContent;
}

export function FeaturedProductCarousel({
  products,
  featuredConfig,
}: FeaturedProductCarouselProps): React.ReactElement {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const isAdjustingRef = useRef(false);

  const cartContext = useCartSafe();
  const { formatDualPrice } = useCurrency();
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const heading = featuredConfig?.heading || 'Our Bestsellers';
  const subheading =
    featuredConfig?.subheading ||
    'Traditional wood-pressed cold oils extracted slowly in seasoned wooden chekku';

  const shouldLoop = products.length >= 3;

  // Render 3 sets when looping is possible (set 0: aria-hidden, set 1: accessible main, set 2: aria-hidden)
  const productSets = shouldLoop
    ? [
        { copyIndex: 0, ariaHidden: true },
        { copyIndex: 1, ariaHidden: false },
        { copyIndex: 2, ariaHidden: true },
      ]
    : [{ copyIndex: 0, ariaHidden: false }];

  // Measure single set width
  const getSingleSetWidth = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !shouldLoop) return 0;
    // Each item is 290px + 24px gap = 314px
    return products.length * 314;
  }, [products.length, shouldLoop]);

  // Normalize scroll position to middle set without visual jump
  const handleScroll = useCallback(() => {
    if (!shouldLoop || isAdjustingRef.current) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const setWidth = getSingleSetWidth();
    if (setWidth <= 0) return;

    if (el.scrollLeft >= setWidth * 2) {
      isAdjustingRef.current = true;
      el.scrollLeft -= setWidth;
      // Allow next scroll event to register normally
      requestAnimationFrame(() => {
        isAdjustingRef.current = false;
      });
    } else if (el.scrollLeft <= 5) {
      isAdjustingRef.current = true;
      el.scrollLeft += setWidth;
      requestAnimationFrame(() => {
        isAdjustingRef.current = false;
      });
    }
  }, [getSingleSetWidth, shouldLoop]);

  // Center on initial mount
  useEffect(() => {
    if (!shouldLoop) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const setWidth = getSingleSetWidth();
    if (setWidth > 0) {
      el.scrollLeft = setWidth;
    }
  }, [getSingleSetWidth, shouldLoop]);

  // Attach passive scroll listener for seamless loop wrapping
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !shouldLoop) return;

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
    };
  }, [handleScroll, shouldLoop]);

  const scrollByDirection = useCallback((dir: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const cardStep = 314;
    const scrollAmount = dir === 'left' ? -cardStep : cardStep;
    el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  }, []);

  // Autoplay effect
  useEffect(() => {
    if (!shouldLoop) return;

    // Check prefers-reduced-motion safely for SSR/test environments
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || isHovered || isFocused) {
      return;
    }

    const interval = setInterval(() => {
      scrollByDirection('right');
    }, 3500);

    return () => clearInterval(interval);
  }, [shouldLoop, isHovered, isFocused, scrollByDirection]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartXRef.current = touch.clientX;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touch = e.changedTouches[0];
    if (touch) {
      const touchEndX = touch.clientX;
      const diff = touchStartXRef.current - touchEndX;
      if (Math.abs(diff) > 40) {
        scrollByDirection(diff > 0 ? 'right' : 'left');
      }
    }
    touchStartXRef.current = null;
  };

  const handleQuickAdd = async (product: CarouselProduct) => {
    if (!cartContext || addingId) return;
    setAddingId(product.id);
    try {
      const variantIdToUse = product.variantId || product.id;
      await cartContext.addToCart(product.id, variantIdToUse, 1);
      setAddedId(product.id);
      setTimeout(() => setAddedId(null), 2200);
    } catch {
      // Graceful error recovery
    } finally {
      setAddingId(null);
    }
  };

  return (
    <section
      id="featured-bestsellers"
      aria-labelledby="featured-heading"
      className="featured-carousel-section"
      style={{
        backgroundColor: 'var(--color-bg)',
        borderBottom: '1px solid var(--color-border)',
        overflow: 'hidden',
        maxWidth: '100vw',
        width: '100%',
        boxSizing: 'border-box',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    >
      <style>{`
        .featured-carousel-section {
          padding: clamp(3rem, 6vw, 5rem) 1rem;
        }
        [data-theme='dark'] .featured-carousel-section {
          background-color: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] .featured-product-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
        }
        [data-theme='dark'] .featured-product-card:hover {
          border-color: #C48B28 !important;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6) !important;
        }
        [data-theme='dark'] .featured-card-img-wrap {
          background: radial-gradient(circle, #10261C 15%, #0B1D15 70%, #07150E 100%) !important;
        }
        [data-theme='dark'] .featured-card-title {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .featured-card-price {
          color: #FAF6ED !important;
        }
        [data-theme='dark'] .featured-carousel-header button {
          background-color: #0D2218 !important;
          color: #FAF6ED !important;
          border-color: #1B3C2D !important;
        }
        [data-theme='dark'] .featured-carousel-header button:hover {
          background-color: #143525 !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }
        [data-theme='dark'] #home-btn-all-products {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }
        [data-theme='dark'] #home-btn-all-products:hover {
          background-color: #143525 !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }
        [data-theme='dark'] .featured-card-badge-wood {
          background: rgba(13, 34, 24, 0.95) !important;
          color: #F3C55C !important;
          border-color: rgba(196, 139, 40, 0.35) !important;
        }
        .featured-carousel-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1.25rem;
          margin-bottom: 2.5rem;
        }
        .featured-carousel-track {
          display: flex;
          gap: 1.25rem;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
          padding: 0.25rem 0.25rem 1rem;
          max-width: 100%;
          width: 100%;
          box-sizing: border-box;
          -webkit-overflow-scrolling: touch;
        }
        .featured-product-card {
          flex: 0 0 clamp(240px, 75vw, 290px);
          max-width: calc(100vw - 2.5rem);
          scroll-snap-align: start;
          background-color: var(--surface);
          border-radius: var(--radius-xl);
          border: 1px solid var(--color-border);
          box-shadow: var(--card-shadow);
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .featured-card-img-wrap {
          position: relative;
          height: 220px;
          background: radial-gradient(circle, #ffffff 15%, #fbf8f0 70%, #f4eee2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .featured-card-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          padding: 1.25rem;
          transition: transform 0.3s ease;
        }
        .featured-card-body {
          padding: 1.25rem;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
        }
        .featured-card-title {
          font-size: 1rem;
          font-weight: 700;
          color: var(--color-text);
          font-family: var(--font-family-display);
          margin: 0;
          line-height: 1.3;
        }
        .featured-card-price {
          font-size: 1.15rem;
          font-weight: 800;
          color: #073327;
          font-family: var(--font-family-display);
        }
        .featured-card-tagline {
          font-size: 0.8rem;
          color: var(--color-text-subtle);
          margin: 0;
          line-height: 1.4;
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        @media (max-width: 640px) {
          .featured-carousel-section {
            padding: 2.25rem 0.85rem !important;
          }
          .featured-carousel-header {
            margin-bottom: 1.25rem !important;
            gap: 0.75rem !important;
          }
          .featured-carousel-track {
            gap: 0.75rem !important;
            padding-bottom: 0.5rem !important;
          }
          .featured-product-card {
            flex: 0 0 clamp(155px, 46vw, 185px) !important;
            max-width: 185px !important;
            border-radius: 16px !important;
          }
          .featured-card-img-wrap {
            height: 135px !important;
          }
          .featured-card-img {
            padding: 0.5rem !important;
          }
          .featured-card-body {
            padding: 0.65rem 0.6rem !important;
            gap: 0.25rem !important;
          }
          .featured-card-badge-wrap {
            top: 0.4rem !important;
            left: 0.4rem !important;
            right: 0.4rem !important;
          }
          .featured-card-badge-disc {
            font-size: 0.58rem !important;
            padding: 0.15rem 0.35rem !important;
          }
          .featured-card-badge-wood {
            font-size: 0.58rem !important;
            padding: 0.15rem 0.35rem !important;
          }
          .featured-card-chekku {
            font-size: 0.62rem !important;
          }
          .featured-card-title {
            font-size: 0.85rem !important;
            line-height: 1.25 !important;
          }
          .featured-card-rating {
            font-size: 0.68rem !important;
          }
          .featured-card-unit {
            font-size: 0.62rem !important;
            padding: 0.1rem 0.35rem !important;
          }
          .featured-card-tagline {
            display: none !important;
          }
          .featured-card-price {
            font-size: 0.95rem !important;
          }
          .featured-card-mrp {
            font-size: 0.68rem !important;
          }
          .featured-card-tax {
            font-size: 0.58rem !important;
          }
          .featured-card-btn {
            padding: 0.35rem 0.65rem !important;
            font-size: 0.72rem !important;
            border-radius: 6px !important;
          }
        }
      `}</style>
      <div className="container" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Section Header with Carousel Navigation Controls */}
        <div className="featured-carousel-header">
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
              Best Sellers
            </span>
            <h2
              id="featured-heading"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)',
                fontWeight: 800,
                color: 'var(--brand-forest)',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Our Best Sellers
            </h2>
            <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.975rem', margin: '0.35rem 0 0 0' }}>
              Fresh cold pressed cooking oils and natural foods prepared with care
            </p>
          </div>

          {/* Right Action: Catalog Link + Slider Arrows */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Link
              to="/products"
              id="home-btn-all-products"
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
              View Full Catalog →
            </Link>

            {/* Circular Carousel Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => scrollByDirection('left')}
                aria-label="Previous products"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid rgba(7, 51, 39, 0.2)',
                  backgroundColor: '#ffffff',
                  color: '#073327',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                  transition: 'all 0.2s ease',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                }}
              >
                ←
              </button>

              <button
                type="button"
                onClick={() => scrollByDirection('right')}
                aria-label="Next products"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid rgba(7, 51, 39, 0.2)',
                  backgroundColor: '#ffffff',
                  color: '#073327',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                  transition: 'all 0.2s ease',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                }}
              >
                →
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Smooth-Scroll Carousel Track */}
        <div
          ref={scrollContainerRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{
            display: 'flex',
            gap: '1.25rem',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            scrollbarWidth: 'none',
            padding: '0.25rem 0.25rem 1rem',
            maxWidth: '100%',
            width: '100%',
            boxSizing: 'border-box',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {productSets.map(({ copyIndex, ariaHidden }) => (
            <React.Fragment key={`set-${copyIndex}`}>
              {products.map((product) => {
                const discountPct =
                  product.compareAtPrice && product.compareAtPrice > product.price
                    ? calculateDiscountPercentage(product.compareAtPrice, product.price)
                    : 0;

                const isAdding = addingId === product.id;
                const isAdded = addedId === product.id;

                return (
                  <article
                    key={`${product.id}-${copyIndex}`}
                    aria-label={product.name}
                    aria-hidden={ariaHidden ? 'true' : undefined}
                    className="featured-product-card"
                    style={{
                      scrollSnapAlign: 'start',
                      background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                      borderRadius: '18px',
                      border: '1.5px solid #E8DFD1',
                      boxShadow: '0 4px 18px rgba(7, 51, 39, 0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
                    }}
                  >
                    {/* Discount and Wood-Pressed Badges */}
                    <div
                      className="featured-card-badge-wrap"
                      style={{
                        position: 'absolute',
                        top: '0.75rem',
                        left: '0.75rem',
                        right: '0.75rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        zIndex: 2,
                        pointerEvents: 'none',
                        gap: '0.35rem',
                      }}
                    >
                      {discountPct > 0 ? (
                        <span
                          className="featured-card-badge-disc"
                          style={{
                            background: 'linear-gradient(135deg, #C48B28 0%, #B27A1E 100%)',
                            color: '#ffffff',
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '0.16rem 0.5rem',
                            borderRadius: '9999px',
                            boxShadow: '0 2px 6px rgba(196, 139, 40, 0.25)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {discountPct}% OFF
                        </span>
                      ) : (
                        <span />
                      )}

                      {(product.name.toLowerCase().includes('oil') || product.slug.includes('oil')) && (
                        <span
                          className="featured-card-badge-wood"
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            color: '#073327',
                            background: 'rgba(255, 253, 249, 0.94)',
                            padding: '0.15rem 0.5rem',
                            borderRadius: 'var(--radius-full)',
                            border: '1px solid rgba(196, 139, 40, 0.3)',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Wood-Pressed
                        </span>
                      )}
                    </div>

                    {/* Product Image Link */}
                    <Link
                      to={`/products/${product.slug}`}
                      tabIndex={ariaHidden ? -1 : 0}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <div
                        className="featured-card-img-wrap"
                        style={{
                          position: 'relative',
                          background: 'radial-gradient(circle, #ffffff 15%, #fbf8f0 70%, #f4eee2 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="featured-card-img"
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                              transition: 'transform 0.3s ease',
                            }}
                            loading="lazy"
                          />
                        ) : (
                          <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                            <ColdPressedAllIcon size={64} />
                          </div>
                        )}
                      </div>
                    </Link>

                    {/* Details Body */}
                    <div
                      className="featured-card-body"
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      {/* Ambient Chekku indicator */}
                      <div
                        className="featured-card-chekku"
                        style={{
                          fontSize: '0.7rem',
                          color: '#047857',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        <span>✓</span>
                        <span>Ambient Chekku Extracted</span>
                      </div>

                      {/* Title */}
                      <h3
                        className="featured-card-title"
                        style={{
                          fontFamily: 'var(--font-family-display)',
                          margin: 0,
                        }}
                      >
                        <Link
                          to={`/products/${product.slug}`}
                          tabIndex={ariaHidden ? -1 : 0}
                          style={{ textDecoration: 'none', color: 'inherit' }}
                        >
                          {product.name}
                        </Link>
                      </h3>

                      {/* Social Proof Rating */}
                      <div
                        className="featured-card-rating"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.75rem',
                        }}
                      >
                        <span style={{ color: '#f59e0b', fontSize: '0.85rem' }}>★</span>
                        <strong style={{ color: '#073327' }}>4.9</strong>
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.72rem' }}>(120+ reviews)</span>
                      </div>

                      {/* Size Pill */}
                      <div>
                        <span
                          className="featured-card-unit"
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            color: 'var(--color-text-subtle)',
                            backgroundColor: '#FAF8F4',
                            padding: '0.15rem 0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          {product.unit ?? '1 L Bottle'}
                        </span>
                      </div>

                      {/* Tagline */}
                      <p
                        className="featured-card-tagline"
                        style={{
                          color: 'var(--color-text-subtle)',
                          margin: 0,
                          lineHeight: 1.4,
                          flex: 1,
                        }}
                      >
                        {product.tagline}
                      </p>

                      {/* Pricing and Quick Add */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: '0.5rem',
                          paddingTop: '0.5rem',
                          borderTop: '1px solid var(--color-border)',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem' }}>
                            <span
                              className="featured-card-price"
                              style={{
                                color: '#073327',
                                fontFamily: 'var(--font-family-display)',
                              }}
                            >
                              {formatDualPrice(product.price * 100)}
                            </span>
                            {product.compareAtPrice && product.compareAtPrice > product.price && (
                              <span
                                className="featured-card-mrp"
                                style={{
                                  fontSize: '0.75rem',
                                  color: 'var(--color-text-muted)',
                                  textDecoration: 'line-through',
                                }}
                              >
                                ₹{product.compareAtPrice}
                              </span>
                            )}
                          </div>
                          <div
                            className="featured-card-tax"
                            style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}
                          >
                            Incl. of all taxes
                          </div>
                        </div>

                        {/* Quick Add CTA */}
                        <button
                          type="button"
                          id={ariaHidden ? undefined : `hp-add-${product.slug}`}
                          onClick={() => handleQuickAdd(product)}
                          disabled={isAdding}
                          tabIndex={ariaHidden ? -1 : 0}
                          aria-label={`Add ${product.name} to cart`}
                          className="featured-card-btn"
                          style={{
                            padding: '0.45rem 0.95rem',
                            borderRadius: '9999px',
                            border: '1.5px solid rgba(196, 139, 40, 0.35)',
                            backgroundColor: isAdded ? '#047857' : '#073327',
                            color: '#ffffff',
                            fontWeight: 700,
                            cursor: isAdding ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {isAdded ? '✓ Added' : isAdding ? 'Adding...' : 'ADD +'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
