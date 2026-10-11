import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  getPublicProductBySlug,
  getPublicProducts,
  formatPrice,
  calculateDiscountPercentage,
  calculateDiscountAmount,
  subscribeToStockUpdates,
} from '../api/catalog.js';

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (match && match[1]) {
    return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1`;
  }
  return null;
}

function triggerFlyToCartAnimation(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const mainImg = document.getElementById('pdp-main-image') as HTMLImageElement | null;
    if (!mainImg) return;

    const cartTarget =
      document.querySelector('#header-cart-icon') ||
      document.querySelector('[data-testid="header-cart"]') ||
      document.querySelector('a[href="/cart"]') ||
      document.querySelector('.header-cart-btn');

    const startRect = mainImg.getBoundingClientRect();
    const endX = cartTarget ? cartTarget.getBoundingClientRect().left + 15 : window.innerWidth - 45;
    const endY = cartTarget ? cartTarget.getBoundingClientRect().top + 15 : 25;

    const flyer = document.createElement('img');
    flyer.src = mainImg.src;
    flyer.style.position = 'fixed';
    flyer.style.left = `${startRect.left}px`;
    flyer.style.top = `${startRect.top}px`;
    flyer.style.width = `${startRect.width}px`;
    flyer.style.height = `${startRect.height}px`;
    flyer.style.objectFit = 'contain';
    flyer.style.borderRadius = '16px';
    flyer.style.zIndex = '99999';
    flyer.style.pointerEvents = 'none';
    flyer.style.transition = 'all 0.65s cubic-bezier(0.2, 0.8, 0.2, 1)';
    flyer.style.boxShadow = '0 12px 28px rgba(196, 139, 40, 0.45)';
    flyer.style.border = '2px solid #C48B28';
    flyer.style.backgroundColor = '#FFFFFF';

    document.body.appendChild(flyer);
    void flyer.offsetWidth;

    requestAnimationFrame(() => {
      flyer.style.left = `${endX - 20}px`;
      flyer.style.top = `${endY - 20}px`;
      flyer.style.width = '36px';
      flyer.style.height = '36px';
      flyer.style.opacity = '0.2';
      flyer.style.transform = 'scale(0.2) rotate(15deg)';
    });

    setTimeout(() => {
      if (flyer.parentNode) {
        flyer.parentNode.removeChild(flyer);
      }
      if (cartTarget) {
        (cartTarget as HTMLElement).style.transition = 'transform 0.15s ease';
        (cartTarget as HTMLElement).style.transform = 'scale(1.25)';
        setTimeout(() => {
          (cartTarget as HTMLElement).style.transform = 'scale(1)';
        }, 160);
      }
    }, 660);
  } catch {
    // Graceful fallback
  }
}
import { useCartSafe } from '../cart/CartContext.js';
import { useWishlist } from '../wishlist/WishlistContext.js';
import { Header, Footer } from '../components/index.js';
import { VishkaraaBrandMark, WishlistHeartIcon } from '../components/BotanicalIcons.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import { buildBuyNowQuery } from '../api/checkout.js';
import DeliveryEstimatorWidget from '../components/DeliveryEstimatorWidget.js';
import { ColdPressedAdvisoryWidget } from '../components/ColdPressedAdvisoryWidget.js';
import { useCurrency } from '../context/CurrencyContext.js';
import { SmartProductImage } from '../components/SmartProductImage.js';
import { ProductVariantStatus } from '@vishkaraa/types';
import type { PublicProductDetailDto, PublicVariantDto, PublicProductListItem } from '@vishkaraa/types';
import { ProductImageLightbox } from '../components/ProductImageLightbox.js';


/**
 * Product Detail Page — Anveshan-inspired Luxury Experience (Phase 20D.2)
 *
 * Displays multi-image gallery with thumbnails and arrow navigation,
 * clear pricing, authoritative discount calculation, variant cards,
 * discreet stock indicators, Uses & Features points, and sticky bottom bar.
 */
export default function ProductDetailPage(): React.ReactElement {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<PublicProductDetailDto | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<PublicVariantDto | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<PublicProductListItem[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cartContext = useCartSafe();
  const { isWishlisted, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist();
  const { formatDualPrice } = useCurrency();
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [addSuccessMessage, setAddSuccessMessage] = useState<string | null>(null);
  const [addErrorMessage, setAddErrorMessage] = useState<string | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isMainImgLoaded, setIsMainImgLoaded] = useState(false);

  const isVariantOutOfStock = Boolean(
    product?.isOutOfStock ||
    selectedVariant?.isOutOfStock ||
    ((selectedVariant as any)?.availableStock !== undefined && (selectedVariant as any).availableStock <= 0)
  );
  const productVideoUrl = typeof product?.metadata?.['videoUrl'] === 'string' ? product.metadata['videoUrl'].trim() : '';

  // Reset main image loaded status when switching images for smooth shimmer
  useEffect(() => {
    setIsMainImgLoaded(false);
  }, [activeImageIndex, selectedVariant?.id]);

  // Monitor scroll to display bottom sticky purchase bar
  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 450);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // When customer selects a size (e.g. 5 L):
  // 1. If 5 L variant has specific imageUrl, automatically swap hero to that 5 L container photo (slot 0)
  // 2. That variant image is first slot in thumbnails carousel, followed by shared images
  // 3. Smooth CSS transition without layout shifts
  const handleSelectVariant = (v: PublicVariantDto) => {
    setSelectedVariant(v);
    if (v.imageUrl) {
      setActiveImageIndex(0);
    } else if (product?.media) {
      const idx = product.media.findIndex((m) => (m as { variantId?: string }).variantId === v.id);
      if (idx !== -1) {
        setActiveImageIndex(idx);
      }
    }
  };

  const handleAddToCart = async (goToCart = false): Promise<void> => {
    if (!product || !cartContext) return;
    const variantToUse = selectedVariant ?? product.variants.find((v) => v.status === ProductVariantStatus.ACTIVE) ?? product.variants[0];
    if (!variantToUse) {
      setAddErrorMessage('No active variant available for this product');
      return;
    }
    setIsAdding(true);
    setAddSuccessMessage(null);
    setAddErrorMessage(null);
    try {
      await cartContext.addToCart(product.id, variantToUse.id, quantity);
      triggerFlyToCartAnimation();
      if (goToCart) {
        void navigate('/cart');
      } else {
        setAddSuccessMessage(`Added ${quantity} × ${product.name} to cart!`);
        setTimeout(() => setAddSuccessMessage(null), 3000);
      }
    } catch (err) {
      setAddErrorMessage((err as Error).message || 'Failed to add item to cart');
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = (): void => {
    if (!product) return;
    if (product.isOutOfStock) {
      setAddErrorMessage('This product is currently sold out.');
      return;
    }
    const variantToUse =
      selectedVariant ??
      product.variants.find((v) => v.isDefault) ??
      product.variants.find((v) => v.status === ProductVariantStatus.ACTIVE) ??
      product.variants[0];

    if (!variantToUse) {
      setAddErrorMessage('No package option available for this product');
      return;
    }
    if (variantToUse.status !== ProductVariantStatus.ACTIVE) {
      setAddErrorMessage('The selected package option is no longer available');
      return;
    }

    const buyNowQty = Math.max(1, Math.min(quantity, 20));
    const buyNowQuery = buildBuyNowQuery(product.id, variantToUse.id, buyNowQty);

    void navigate({
      pathname: '/checkout',
      search: buyNowQuery,
    });
  };

  // ─── Real-Time Stock & Price Sync ──────────────────────────────────────────
  const [stockSyncVersion, setStockSyncVersion] = useState(0);

  useEffect(() => {
    const handleStockUpdate = () => {
      setStockSyncVersion((v) => v + 1);
    };

    const unsubscribe = subscribeToStockUpdates((payload) => {
      // 1. Immediately update variant and product in memory with 0ms latency
      setProduct((prevProduct) => {
        if (!prevProduct) return prevProduct;
        const updatedVariants = prevProduct.variants.map((v) => {
          if (v.id === payload.variantId) {
            const isOutOfStock = payload.quantity !== undefined ? payload.quantity <= 0 : Boolean(v.isOutOfStock);
            return {
              ...v,
              isOutOfStock,
              availableStock: payload.quantity !== undefined ? payload.quantity : (v as any).availableStock,
              price: payload.price !== undefined ? payload.price : v.price,
            };
          }
          return v;
        });

        const anyInStock = updatedVariants.some(
          (v) => !v.isOutOfStock && ((v as any).availableStock === undefined || (v as any).availableStock > 0),
        );

        return {
          ...prevProduct,
          variants: updatedVariants,
          isOutOfStock: !anyInStock,
        };
      });

      setSelectedVariant((prevVariant) => {
        if (!prevVariant || prevVariant.id !== payload.variantId) return prevVariant;
        const isOutOfStock = payload.quantity !== undefined ? payload.quantity <= 0 : Boolean(prevVariant.isOutOfStock);
        return {
          ...prevVariant,
          isOutOfStock,
          availableStock: payload.quantity !== undefined ? payload.quantity : (prevVariant as any).availableStock,
          price: payload.price !== undefined ? payload.price : prevVariant.price,
        };
      });

      // 2. Also increment stockSyncVersion to trigger background verification fetch
      setStockSyncVersion((v) => v + 1);
    });

    window.addEventListener('catalog:stock-updated', handleStockUpdate);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'sksa_stock_last_updated') {
        handleStockUpdate();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('catalog:stock-updated', handleStockUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    getPublicProductBySlug(slug)
      .then((p) => {
        setProduct(p);
        // Preserve currently selected variant id if already picked, otherwise default
        setSelectedVariant((prev) => {
          if (prev) {
            const matched = p.variants.find((v) => v.id === prev.id);
            if (matched) return matched;
          }
          return p.variants.find((v) => v.isDefault) ?? p.variants[0] ?? null;
        });
        setActiveImageIndex(0);

        // Fetch similar / related products in category
        if (p.categoryId) {
          getPublicProducts({ categoryId: p.categoryId, limit: 6 })
            .then((res) => {
              const others = (res.data || []).filter(
                (item) => item.id !== p.id && item.slug !== p.slug,
              );
              setRelatedProducts(others);
            })
            .catch(() => {
              getPublicProducts({ limit: 6 })
                .then((res) => {
                  const others = (res.data || []).filter(
                    (item) => item.id !== p.id && item.slug !== p.slug,
                  );
                  setRelatedProducts(others);
                })
                .catch(() => {});
            });
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug, stockSyncVersion]);

  // Dynamic multi-size gallery:
  // Slot 0: Selected variant container photo (if provided)
  // Subsequent slots: Variant-specific secondary media, then shared product images & certificates
  const galleryMedia = useMemo(() => {
    if (!product) return [];
    const items: Array<{ id: string; url: string; altText?: string }> = [];
    const seenUrls = new Set<string>();

    // 1. Variant container hero image
    if (selectedVariant?.imageUrl) {
      items.push({
        id: `var-hero-${selectedVariant.id}`,
        url: selectedVariant.imageUrl,
        altText: `${product.name} - ${selectedVariant.packageSize || selectedVariant.name}`,
      });
      seenUrls.add(selectedVariant.imageUrl);

      // Any variant secondary media
      if (Array.isArray(selectedVariant.mediaUrls)) {
        selectedVariant.mediaUrls.forEach((u, i) => {
          if (!seenUrls.has(u)) {
            seenUrls.add(u);
            items.push({
              id: `var-media-${selectedVariant.id}-${i}`,
              url: u,
              altText: `${product.name} - ${selectedVariant.packageSize || selectedVariant.name} view ${i + 1}`,
            });
          }
        });
      }
    }

    // 2. Shared product images (infographics, certifications, etc.)
    if (Array.isArray(product.images)) {
      product.images.forEach((u, idx) => {
        if (!seenUrls.has(u)) {
          seenUrls.add(u);
          items.push({
            id: `shared-img-${idx}`,
            url: u,
            altText: `${product.name} shared photo ${idx + 1}`,
          });
        }
      });
    }

    // 3. Legacy media entries
    if (Array.isArray(product.media)) {
      product.media.forEach((m) => {
        if (!seenUrls.has(m.url)) {
          seenUrls.add(m.url);
          items.push({
            id: m.id || `media-${m.url}`,
            url: m.url,
            altText: m.altText || `${product.name} gallery image`,
          });
        }
      });
    }

    return items;
  }, [product, selectedVariant]);

  const allMedia = galleryMedia;
  const currentImage = allMedia[activeImageIndex] ?? allMedia[0];

  const handlePrevImage = useCallback(() => {
    if (allMedia.length <= 1) return;
    setActiveImageIndex((prev) => (prev === 0 ? allMedia.length - 1 : prev - 1));
  }, [allMedia.length]);

  const handleNextImage = useCallback(() => {
    if (allMedia.length <= 1) return;
    setActiveImageIndex((prev) => (prev === allMedia.length - 1 ? 0 : prev + 1));
  }, [allMedia.length]);

  // Touch & Swipe state for main product image
  const [isControlsVisible, setIsControlsVisible] = useState(false);
  const controlsTimeoutRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isSwipingRef = useRef(false);
  const justSwipedRef = useRef(false);

  const showControlsTemporarily = useCallback(() => {
    setIsControlsVisible(true);
    if (controlsTimeoutRef.current) {
      window.clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = window.setTimeout(() => {
      setIsControlsVisible(false);
    }, 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        window.clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    showControlsTemporarily();
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };
      isSwipingRef.current = false;
      justSwipedRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touchStartRef.current || !touch) return;
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    if (Math.abs(deltaX) > 12 && Math.abs(deltaX) > Math.abs(deltaY)) {
      isSwipingRef.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    if (!touchStartRef.current || !touch) return;
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;

    // Swipe: moved > 35px horizontally and mostly horizontal
    if (allMedia.length > 1 && Math.abs(deltaX) > 35 && Math.abs(deltaX) > Math.abs(deltaY) * 1.1) {
      justSwipedRef.current = true;
      if (deltaX < 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
      window.setTimeout(() => {
        justSwipedRef.current = false;
      }, 350);
    } else if (Math.abs(deltaX) < 15 && Math.abs(deltaY) < 15 && deltaTime < 500) {
      // Tap on image -> open full view directly
      setIsLightboxOpen(true);
    }

    touchStartRef.current = null;
    isSwipingRef.current = false;
  };

  const handleImageClick = () => {
    if (justSwipedRef.current) return;
    setIsLightboxOpen(true);
  };

  if (loading) {
    return (
      <div className="product-detail-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff' }}>
        <Header />
        <div className="container" style={{ flex: 1, padding: '4rem 1rem' }}>
          <div className="skeleton-shimmer" style={{ height: '400px', borderRadius: 'var(--radius-2xl)', maxWidth: '900px', margin: '0 auto' }} aria-label="Loading product..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-detail-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff' }}>
        <Header />
        <div className="container" style={{ flex: 1, padding: '4rem 1rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <VishkaraaBrandMark size={56} />
          </div>
          <h1 style={{ marginTop: '0.5rem', color: '#073327' }}>Product Not Found</h1>
          <p style={{ color: 'var(--color-text-subtle)', marginBottom: '2rem' }}>{error ?? 'This product is no longer available.'}</p>
          <Link to="/products" id="back-to-catalog" style={{ textDecoration: 'none' }}>
            <button type="button" className="btn-add-quick" style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}>
              ← Back to Catalog
            </button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="product-detail-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', width: '100%', maxWidth: '100vw', overflowX: 'hidden', boxSizing: 'border-box' }}>
      <Header />

      <main id="main-content" style={{ flex: 1, paddingBottom: '5rem' }}>
        <div className="container pdp-content-container">
          {/* Breadcrumb & Cart Badge Bar */}
          <div className="breadcrumb-cart-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/products')}
                className="btn-pdp-back"
                aria-label="Back to products"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  background: '#FAF7F0',
                  color: '#073327',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
                <span>Back</span>
              </button>
              <nav className="breadcrumb" aria-label="Breadcrumb">
              <ol style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-text-subtle)' }}>
                <li><Link to="/" id="bc-home" style={{ color: 'var(--color-primary-700)', textDecoration: 'none' }}>Home</Link></li>
                <li aria-hidden="true">›</li>
                <li><Link to="/products" id="bc-catalog" style={{ color: 'var(--color-primary-700)', textDecoration: 'none' }}>Products</Link></li>
                <li aria-hidden="true">›</li>
                <li aria-current="page" style={{ fontWeight: 600, color: 'var(--color-text)' }}>{product.name}</li>
              </ol>
            </nav></div>

            {/* Top Right: Wishlist Button */}
            <button
              id="pdp-btn-wishlist"
              type="button"
              aria-label={isWishlisted(product.id, selectedVariant?.id) ? 'Remove from wishlist' : 'Save to wishlist'}
              title={isWishlisted(product.id, selectedVariant?.id) ? 'Saved in Wishlist' : 'Save to Wishlist'}
              onClick={() => {
                const wishlisted = isWishlisted(product.id, selectedVariant?.id);
                if (wishlisted) {
                  const match = wishlistItems.find(
                    (w) => w.productId === product.id && (selectedVariant ? w.variantId === selectedVariant.id : true),
                  );
                  if (match) void removeFromWishlist(match.id, product.id);
                } else {
                  void addToWishlist(
                    { productId: product.id, variantId: selectedVariant?.id },
                    {
                      id: product.id,
                      title: product.name,
                      slug: product.slug,
                      price: selectedVariant?.price ?? 0,
                      compareAtPrice: selectedVariant?.compareAtPrice,
                      primaryImage: currentImage?.url,
                    },
                  );
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                backgroundColor: isWishlisted(product.id, selectedVariant?.id) ? '#fef2f2' : '#ffffff',
                color: '#073327',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'all 0.15s ease',
              }}
            >
              <WishlistHeartIcon
                size={18}
                filled={isWishlisted(product.id, selectedVariant?.id)}
                color="#073327"
              />
              <span>{isWishlisted(product.id, selectedVariant?.id) ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          {/* ── Main Two-Column Product Layout ── */}
          <div className="pdp-grid">
            {/* ── Left Column: Multi-Image Gallery ── */}
            <section className="pdp-gallery-section" aria-label="Product Media Gallery" style={{ position: 'sticky', top: '5rem' }}>
              <div
                className={`pdp-main-image-wrap ${isControlsVisible ? 'is-touch-active' : ''}`}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseEnter={showControlsTemporarily}
                onClick={handleImageClick}
                style={{
                  position: 'relative',
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF6EE 100%)',
                  borderRadius: 'var(--radius-2xl)',
                  border: '1.5px solid #E8DFD1',
                  overflow: 'hidden',
                  height: '520px',
                  minHeight: '480px',
                  maxHeight: '580px',
                  aspectRatio: '4 / 5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 18px rgba(7, 51, 39, 0.05)',
                  cursor: currentImage ? 'zoom-in' : 'default',
                  touchAction: 'pan-y pinch-zoom',
                  userSelect: 'none',
                }}
              >
                {currentImage ? (
                  <>
                    {!isMainImgLoaded && (
                      <div
                        className="pdp-img-shimmer"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(90deg, #F3ECE0 0%, #FFFDF9 50%, #F3ECE0 100%)',
                          backgroundSize: '200% 100%',
                          animation: 'sksa-shimmer 1.2s infinite ease-in-out',
                          zIndex: 1,
                        }}
                        aria-hidden="true"
                      />
                    )}
                    <img
                      id="pdp-main-image"
                      src={currentImage.url}
                      alt={currentImage.altText ?? product.name}
                      loading="eager"
                      decoding="async"
                      {...({ fetchPriority: 'high' } as any)}
                      onLoad={() => setIsMainImgLoaded(true)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        padding: '0.85rem',
                        opacity: isMainImgLoaded ? 1 : 0,
                        transition: 'opacity 0.2s ease, transform 0.2s ease',
                        cursor: 'zoom-in',
                        position: 'relative',
                        zIndex: 2,
                      }}
                      title="Tap to view full screen & zoom photo"
                    />

                    {/* Pagination Indicator Dots */}
                    {allMedia.length > 1 && (
                      <div
                        className="pdp-gallery-dots"
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          bottom: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          zIndex: 2,
                          background: 'rgba(7, 51, 39, 0.45)',
                          backdropFilter: 'blur(4px)',
                          padding: '0.22rem 0.6rem',
                          borderRadius: '9999px',
                          pointerEvents: 'none',
                        }}
                      >
                        {allMedia.map((_, idx) => (
                          <span
                            key={idx}
                            style={{
                              width: idx === activeImageIndex ? '16px' : '6px',
                              height: '6px',
                              borderRadius: '9999px',
                              backgroundColor: idx === activeImageIndex ? '#FAF6EE' : 'rgba(255, 255, 255, 0.45)',
                              transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    <span style={{ fontSize: '4rem' }}>🫒</span>
                  </div>
                )}

                {/* Left/Right Floating Arrows (Invisible until touched or hovered) */}
                {allMedia.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevImage();
                      }}
                      className={`pdp-nav-arrow pdp-nav-arrow--prev ${isControlsVisible ? 'is-visible' : ''}`}
                      aria-label="Previous image"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextImage();
                      }}
                      className={`pdp-nav-arrow pdp-nav-arrow--next ${isControlsVisible ? 'is-visible' : ''}`}
                      aria-label="Next image"
                    >
                      ›
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails Carousel */}
              {allMedia.length > 1 && (
                <div
                  className="gallery-thumbnails"
                  role="tablist"
                  aria-label="Product thumbnails"
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    marginTop: '0.65rem',
                    overflowX: 'auto',
                    paddingBottom: '0.35rem',
                  }}
                >
                  {allMedia.map((media, index) => (
                    <button
                      key={media.id}
                      id={`thumb-${media.id}`}
                      className={`gallery-thumb${index === activeImageIndex ? ' gallery-thumb--active' : ''}`}
                      onClick={() => setActiveImageIndex(index)}
                      role="tab"
                      aria-selected={index === activeImageIndex}
                      aria-label={`View image ${index + 1}`}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '10px',
                        border: index === activeImageIndex ? '2px solid #C48B28' : '1.5px solid #E8DFD1',
                        padding: '2px',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        flexShrink: 0,
                        overflow: 'hidden',
                        boxShadow: index === activeImageIndex ? '0 2px 8px rgba(196, 139, 40, 0.25)' : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <SmartProductImage
                        src={media.url}
                        alt={media.altText ?? `${product.name} thumbnail ${index + 1}`}
                        objectFit="cover"
                        style={{ width: '100%', height: '100%' }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* ── Right Column: Purchase & Details ── */}
            <section className="product-info-section">
              {/* Botanical highlights subtitle */}
              {/* Product Brand badge (if supplied by backend) */}
              {product.brand && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: 'var(--color-primary-800)',
                    backgroundColor: 'var(--color-primary-50)',
                    border: '1px solid var(--color-primary-200)',
                    padding: '0.2rem 0.65rem',
                    borderRadius: 'var(--radius-full)',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    marginBottom: '0.75rem',
                  }}
                >
                  <span>✦</span>
                  <span>{product.brand}</span>
                </div>
              )}

              {/* Title */}
              <h1
                className="detail-name"
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: 'clamp(1.75rem, 3vw, 2.35rem)',
                  fontWeight: 800,
                  color: '#073327',
                  margin: '0 0 0.5rem 0',
                  lineHeight: 1.2,
                }}
              >
                {product.name}
              </h1>

              {/* Customer Reviews Status (Truthful state when no verified reviews exist) */}
              <div
                id="pdp-reviews-status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem',
                  color: 'var(--color-text-muted)',
                }}
              >
                <span>No customer reviews yet.</span>
              </div>

              {/* Pricing Section (Compact & Sleek) */}
              {selectedVariant ? (
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderRadius: '12px',
                    padding: '0.75rem 1rem',
                    border: '1.5px solid #E8DFD1',
                    marginBottom: '0.85rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div
                      id="pdp-selling-price"
                      style={{
                        fontSize: '1.75rem',
                        fontWeight: 900,
                        color: '#073327',
                        fontFamily: 'var(--font-family-display)',
                      }}
                    >
                      {formatDualPrice(selectedVariant.price)}
                    </div>
                    {Boolean(selectedVariant.compareAtPrice && selectedVariant.compareAtPrice > selectedVariant.price) && (
                      <div
                        id="pdp-mrp"
                        style={{
                          textDecoration: 'line-through',
                          color: '#7C8A82',
                          fontSize: '0.95rem',
                        }}
                      >
                        MRP: {formatPrice(selectedVariant.compareAtPrice!, selectedVariant.currency)}
                      </div>
                    )}
                    {Boolean(selectedVariant.compareAtPrice && selectedVariant.compareAtPrice > selectedVariant.price) && (
                      <span
                        id="pdp-discount-badge"
                        className="badge-discount-tag"
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          background: 'linear-gradient(135deg, #C48B28 0%, #9B6717 100%)',
                          color: '#FFFFFF',
                          borderRadius: '9999px',
                          boxShadow: '0 2px 6px rgba(196,139,40,0.25)',
                        }}
                      >
                        {calculateDiscountPercentage(selectedVariant.compareAtPrice!, selectedVariant.price)}% OFF
                      </span>
                    )}
                  </div>

                  {Boolean(selectedVariant.compareAtPrice && selectedVariant.compareAtPrice > selectedVariant.price) && (
                    <div id="pdp-savings-note" style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700, marginTop: '0.25rem' }}>
                      You save: {formatPrice(calculateDiscountAmount(selectedVariant.compareAtPrice!, selectedVariant.price), selectedVariant.currency)} ({calculateDiscountPercentage(selectedVariant.compareAtPrice!, selectedVariant.price)}%)
                    </div>
                  )}

                  <div style={{ fontSize: '0.7rem', color: '#6B7280', marginTop: '0.25rem' }}>
                    Inclusive of all taxes • Free Shipping above ₹999
                  </div>
                </div>
              ) : null}

              {/* Package size and stock bar */}
              {Boolean(selectedVariant) && (
                <div key="pkg-size-stock" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div className="detail-package-size-badge" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#7A5210', background: 'rgba(196, 139, 40, 0.08)', padding: '0.25rem 0.75rem', borderRadius: '9999px', border: '1px solid rgba(196, 139, 40, 0.25)' }}>
                    Package Size: {selectedVariant?.packageSize || selectedVariant?.name || 'Standard'}
                  </div>
                  <div id="pdp-stock-status" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: isVariantOutOfStock ? '#fff1f2' : product.isLowStock ? '#fef3c7' : 'rgba(4, 120, 87, 0.08)', color: isVariantOutOfStock ? '#be123c' : product.isLowStock ? '#b45309' : '#047857', border: isVariantOutOfStock ? '1px solid #fecdd3' : product.isLowStock ? '1px solid #fde68a' : '1px solid rgba(4, 120, 87, 0.22)', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 700 }}>
                    {isVariantOutOfStock ? '✕ Out of Stock' : product.isLowStock ? '⚡ Only a few left in stock — order soon' : '✓ In Stock & Ready to Dispatch'}
                  </div>
                </div>
              )}

              {/* Variant Selector Cards (Amazon & Flipkart style) */}
              {product.variants.length > 1 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#073327', marginBottom: '0.5rem' }}>
                    Select Size &amp; Packaging:
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
                    {product.variants.map((v) => {
                      const isSelected = selectedVariant?.id === v.id;
                      const discount = calculateDiscountPercentage(v.compareAtPrice, v.price);
                      const isVarOutOfStock = Boolean(v.isOutOfStock);
                      const sizeLabel = v.packageSize || v.name;
                      return (
                        <button
                          key={v.id}
                          id={`variant-${v.id}`}
                          type="button"
                          onClick={() => handleSelectVariant(v)}
                          style={{
                            textAlign: 'left',
                            padding: '0.75rem 0.85rem',
                            borderRadius: '12px',
                            border: isSelected ? '2px solid #C48B28' : '1.5px solid #E8DFD1',
                            background: isSelected ? 'linear-gradient(180deg, #FFFFFF 0%, #FAF6EE 100%)' : '#FFFFFF',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            opacity: isVarOutOfStock ? 0.65 : 1,
                            boxShadow: isSelected ? '0 2px 8px rgba(196, 139, 40, 0.16)' : '0 1px 3px rgba(0,0,0,0.02)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              style={{
                                fontSize: '0.9rem',
                                fontWeight: 800,
                                color: isSelected ? '#073327' : 'var(--color-text)',
                                textDecoration: isVarOutOfStock ? 'line-through' : 'none',
                              }}
                            >
                              {sizeLabel}
                            </span>
                            {isSelected && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  color: '#7A5210',
                                  fontWeight: 700,
                                  background: 'rgba(196, 139, 40, 0.12)',
                                  border: '1px solid rgba(196, 139, 40, 0.3)',
                                  padding: '0.08rem 0.45rem',
                                  borderRadius: '9999px',
                                }}
                              >
                                ✓ Selected
                              </span>
                            )}
                            {isVarOutOfStock && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  color: '#be123c',
                                  fontWeight: 700,
                                  background: '#ffe4e6',
                                  padding: '0.08rem 0.4rem',
                                  borderRadius: '9999px',
                                }}
                              >
                                Out of Stock
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                fontSize: '1rem',
                                fontWeight: 900,
                                color: isSelected ? '#073327' : '#1C3B2B',
                                textDecoration: isVarOutOfStock ? 'line-through' : 'none',
                              }}
                            >
                              {formatPrice(v.price, v.currency)}
                            </span>
                            {discount > 0 && !isVarOutOfStock && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  color: '#9B6717',
                                  fontWeight: 700,
                                  background: 'rgba(196, 139, 40, 0.1)',
                                  border: '1px solid rgba(196, 139, 40, 0.2)',
                                  padding: '0.05rem 0.35rem',
                                  borderRadius: '6px',
                                }}
                              >
                                Save {discount}%
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity Stepper & Dual Actions (Side-by-Side on Mobile and Desktop) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div
                  className="pdp-actions-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%',
                    flexWrap: 'nowrap',
                  }}
                >
                  {/* Quantity Stepper */}
                  <div
                    className="pdp-qty-stepper-wrap"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      border: '1.5px solid #E8DFD1',
                      borderRadius: '9999px',
                      backgroundColor: '#ffffff',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                      flexShrink: 0,
                      height: '42px',
                    }}
                  >
                    <button
                      id="btn-qty-decrease"
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || isAdding}
                      aria-label="Decrease quantity"
                      style={{
                        width: '32px',
                        height: '100%',
                        border: 'none',
                        background: 'none',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        color: '#073327',
                        fontWeight: 700,
                      }}
                    >
                      −
                    </button>
                    <span id="pdp-qty-value" style={{ minWidth: '26px', textAlign: 'center', fontWeight: 800, fontSize: '0.9rem', color: '#073327' }}>
                      {quantity}
                    </span>
                    <button
                      id="btn-qty-increase"
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      disabled={quantity >= 20 || isAdding}
                      aria-label="Increase quantity"
                      style={{
                        width: '32px',
                        height: '100%',
                        border: 'none',
                        background: 'none',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        color: '#073327',
                        fontWeight: 700,
                      }}
                    >
                      +
                    </button>
                  </div>

                  {/* Add to Cart Button */}
                  <button
                    id="btn-add-to-cart"
                    type="button"
                    className="btn-add-to-cart"
                    disabled={(!selectedVariant && product.variants.length === 0) || isAdding || isVariantOutOfStock}
                    onClick={() => { void handleAddToCart(false); }}
                    aria-label={isVariantOutOfStock ? 'Sold Out' : 'Add to cart'}
                    style={{
                      flex: 1,
                      height: '42px',
                      backgroundColor: isVariantOutOfStock ? '#9CA3AF' : '#073327',
                      color: '#ffffff',
                      border: '1.5px solid rgba(196, 139, 40, 0.35)',
                      padding: '0 0.85rem',
                      borderRadius: '9999px',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      cursor: isVariantOutOfStock ? 'not-allowed' : 'pointer',
                      boxShadow: isVariantOutOfStock ? 'none' : '0 3px 12px rgba(7, 51, 39, 0.18)',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    {isAdding ? 'Adding...' : isVariantOutOfStock ? 'Sold Out' : '🛒 Add to Cart'}
                  </button>

                  {/* Buy Now Button (Hidden on screen when out of stock) */}
                  <button
                    id="btn-buy-now"
                    type="button"
                    disabled={(!selectedVariant && product.variants.length === 0) || isAdding || isVariantOutOfStock}
                    onClick={handleBuyNow}
                    style={{
                      flex: 1,
                      height: '42px',
                      background: 'linear-gradient(135deg, #C48B28 0%, #B27A1E 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '0 0.85rem',
                      borderRadius: '9999px',
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      cursor: isVariantOutOfStock ? 'not-allowed' : 'pointer',
                      boxShadow: '0 3px 12px rgba(196, 139, 40, 0.25)',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap',
                      display: isVariantOutOfStock ? 'none' : 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    Buy Now
                  </button>
                </div>

                {/* Toast feedback */}
                {addSuccessMessage && (
                  <div id="add-success-toast" style={{ padding: '0.75rem 1rem', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>✅ {addSuccessMessage}</span>
                    <Link to="/cart" style={{ fontWeight: 700, color: '#047857', textDecoration: 'underline' }}>
                      View Cart →
                    </Link>
                  </div>
                )}
                {addErrorMessage && (
                  <div id="add-error-toast" style={{ padding: '0.75rem 1rem', background: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3', borderRadius: 'var(--radius-md)' }}>
                    <span>⚠️ {addErrorMessage}</span>
                  </div>
                )}
              </div>

              {/* Multi-Carrier Delivery Estimator & Prepaid-Only Routing Widget (Phase 20D.9) */}
              {/* 1. About this product Section (Top) */}
              {product.description && (
                <div
                  id="pdp-about-product-section"
                  style={{
                    marginBottom: '1rem',
                    padding: '1rem 1.25rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '14px',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 1px 3px rgba(7, 51, 39, 0.02)',
                  }}
                >
                  <h2
                    style={{
                      fontSize: '0.95rem',
                      fontWeight: 800,
                      color: '#073327',
                      margin: '0 0 0.4rem 0',
                      letterSpacing: '0.01em',
                    }}
                  >
                    About this product
                  </h2>
                  <p
                    style={{
                      color: '#4A5550',
                      lineHeight: 1.6,
                      margin: 0,
                      fontSize: '0.85rem',
                    }}
                  >
                    {product.description}
                  </p>
                </div>
              )}

              {/* 2. Uses & Features Section */}
              {Array.isArray(product.metadata?.['usesAndFeatures']) &&
                (product.metadata['usesAndFeatures'] as string[]).length > 0 && (
                  <div
                    className="detail-uses-features"
                    id="pdp-uses-features-section"
                    style={{
                      marginBottom: '1rem',
                      padding: '1rem 1.25rem',
                      background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF8F4 100%)',
                      borderRadius: '14px',
                      border: '1px solid #E8DFD1',
                      boxShadow: '0 1px 3px rgba(7, 51, 39, 0.02)',
                    }}
                  >
                    <h2
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 800,
                        color: '#073327',
                        margin: '0 0 0.55rem 0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                      }}
                    >
                      <VishkaraaBrandMark size={18} /> Uses &amp; Features
                    </h2>
                    <ul
                      style={{
                        margin: 0,
                        padding: 0,
                        listStyle: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      {(product.metadata['usesAndFeatures'] as string[]).map((point, idx) => (
                        <li
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.5rem',
                            color: '#2C3E35',
                            fontSize: '0.85rem',
                            lineHeight: '1.45',
                          }}
                        >
                          <span style={{ color: '#C48B28', fontWeight: 'bold' }}>✓</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* 3. Product Video Section (YouTube / Direct Video) */}
              {Boolean(productVideoUrl) ? (
                <div
                  id="pdp-video-section"
                  style={{
                    marginBottom: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '14px',
                    border: '1px solid #E8DFD1',
                    padding: '0.85rem 1rem',
                    boxShadow: '0 1px 3px rgba(7, 51, 39, 0.02)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.65rem' }}>
                    <span style={{ color: '#C48B28', fontWeight: 800, fontSize: '0.9rem' }}>▶</span>
                    <h2 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#073327', margin: 0 }}>
                      Watch Pure Making &amp; Demonstration
                    </h2>
                  </div>

                  {getYouTubeEmbedUrl(productVideoUrl) ? (
                    <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#000000' }}>
                      <iframe
                        src={getYouTubeEmbedUrl(productVideoUrl)!}
                        title={`${product.name} Video`}
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div style={{ position: 'relative', width: '100%', borderRadius: '10px', overflow: 'hidden' }}>
                      <video
                        src={productVideoUrl}
                        controls
                        style={{ width: '100%', maxHeight: '280px', borderRadius: '10px', backgroundColor: '#000' }}
                      >
                        Your browser does not support video playback.
                      </video>
                    </div>
                  )}
                </div>
              ) : null}

              {/* 4. Multi-Carrier Delivery Estimator & Prepaid-Only Routing Widget (Moved Down) */}
              <DeliveryEstimatorWidget
                weightGrams={
                  ((selectedVariant as { weightGrams?: number })?.weightGrams ?? 1000) * quantity
                }
                isBulk={
                  (((selectedVariant as { weightGrams?: number })?.weightGrams ?? 1000) * quantity >= 5000) ||
                  Boolean(selectedVariant?.name?.toLowerCase().includes('5 l')) ||
                  Boolean(selectedVariant?.name?.toLowerCase().includes('5l'))
                }
              />

              {/* 4. Ambient Weather & Purity Storage Advisory (Moved Down) */}
              <ColdPressedAdvisoryWidget productName={product.name} />
            </section>
          </div>

          {/* ── Related / Similar Products Section (Amazon & Flipkart style) ── */}
          {relatedProducts.length > 0 && (
            <section
              className="pdp-related-products-section"
              aria-label="Similar Products"
              style={{
                marginTop: '4rem',
                paddingTop: '2.5rem',
                borderTop: '1.5px solid #E8DFD1',
              }}
            >
              <div style={{ marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#7A5210', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: 'rgba(196, 139, 40, 0.08)', border: '1px solid rgba(196, 139, 40, 0.2)', padding: '0.2rem 0.65rem', borderRadius: '9999px', marginBottom: '0.4rem' }}>
                    <span>✦</span>
                    <span>More Pure Essentials</span>
                  </div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'var(--font-family-display)' }}>
                    Similar Products &amp; Recommended For You
                  </h2>
                </div>
                <Link
                  to="/products"
                  style={{
                    color: '#073327',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  Explore All Products <span>→</span>
                </Link>
              </div>

              <div
                className="pdp-related-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '1.25rem',
                }}
              >
                {relatedProducts.slice(0, 4).map((rel) => {
                  const discount = calculateDiscountPercentage(rel.fromCompareAtPrice, rel.fromPrice);
                  return (
                    <div
                      key={rel.id}
                      style={{
                        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF8F4 100%)',
                        borderRadius: '16px',
                        border: '1.5px solid #E8DFD1',
                        padding: '1.1rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <ArtisanalFoliageCorner size={32} color="#C48B28" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
                      <Link to={`/products/${rel.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div
                          className="pdp-related-img-wrap"
                          style={{
                            height: '180px',
                            backgroundColor: '#F5F0E6',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '0.85rem',
                            overflow: 'hidden',
                          }}
                        >
                          {rel.primaryImage?.url ? (
                            <img
                              src={rel.primaryImage.url}
                              alt={rel.primaryImage.altText || rel.name}
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = 'none';
                              }}
                              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '0.5rem' }}
                            />
                          ) : (
                            <span style={{ fontSize: '3rem' }}>🫒</span>
                          )}
                        </div>

                        <div style={{ fontSize: '0.725rem', color: '#7A5210', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>
                          {rel.brand || 'Sri Krishna Swacch Aaharam'}
                        </div>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#073327', margin: '0 0 0.5rem 0', lineHeight: 1.35 }}>
                          {rel.name}
                        </h3>
                      </Link>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#073327' }}>
                            {formatPrice(rel.fromPrice ?? 0, rel.currency)}
                          </span>
                          {rel.fromCompareAtPrice && rel.fromCompareAtPrice > (rel.fromPrice ?? 0) && (
                            <span style={{ fontSize: '0.85rem', color: '#7C8A82', textDecoration: 'line-through' }}>
                              {formatPrice(rel.fromCompareAtPrice, rel.currency)}
                            </span>
                          )}
                          {discount > 0 && (
                            <span style={{ fontSize: '0.7rem', color: '#FFFFFF', fontWeight: 700, background: 'linear-gradient(135deg, #C48B28 0%, #9B6717 100%)', padding: '0.15rem 0.5rem', borderRadius: '9999px' }}>
                              {discount}% OFF
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="btn-add-quick"
                          style={{
                            width: '100%',
                            padding: '0.65rem',
                            fontSize: '0.85rem',
                            borderRadius: '9999px',
                            background: '#073327',
                            color: '#FFFFFF',
                            border: '1px solid rgba(196, 139, 40, 0.35)',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(7, 51, 39, 0.15)',
                          }}
                          onClick={() => {
                            void (async () => {
                              if (cartContext && rel.defaultVariantId) {
                                await cartContext.addToCart(rel.id, rel.defaultVariantId, 1);
                                setAddSuccessMessage(`Added ${rel.name} to cart!`);
                                setTimeout(() => setAddSuccessMessage(null), 3000);
                              }
                            })();
                          }}
                        >
                          🛒 Quick Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* ── Sticky Bottom Purchase Bar (Anveshan style on scroll) ── */}
        {showStickyBar && selectedVariant && (
          <div
            className="sticky-pdp-bar"
            role="region"
            aria-label="Quick Purchase"
            style={{
              background: 'rgba(255, 253, 249, 0.96)',
              backdropFilter: 'blur(12px)',
              borderTop: '1.5px solid #E8DFD1',
              boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1, overflow: 'hidden' }}>
              {currentImage && (
                <img
                  src={currentImage.url}
                  alt=""
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                  style={{ width: '40px', height: '40px', objectFit: 'contain', borderRadius: '8px', border: '1.5px solid #E8DFD1', flexShrink: 0, backgroundColor: '#FAF7F0' }}
                />
              )}
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#073327', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {product.name}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#073327', fontWeight: 800 }}>
                  {formatDualPrice(selectedVariant.price)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              <button
                type="button"
                className="btn-add-quick"
                disabled={isVariantOutOfStock || isAdding}
                onClick={() => { void handleAddToCart(false); }}
                style={{
                  padding: '0.6rem 1.1rem',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap',
                  borderRadius: '9999px',
                  backgroundColor: isVariantOutOfStock ? '#9CA3AF' : '#073327',
                  color: '#ffffff',
                  border: '1px solid rgba(196, 139, 40, 0.35)',
                  fontWeight: 700,
                  cursor: isVariantOutOfStock ? 'not-allowed' : 'pointer',
                }}
              >
                {isVariantOutOfStock ? 'Sold Out' : '🛒 Add'}
              </button>
              <button
                id="mobile-btn-buy-now"
                type="button"
                disabled={isVariantOutOfStock || isAdding}
                onClick={handleBuyNow}
                style={{
                  background: 'linear-gradient(135deg, #C48B28 0%, #B27A1E 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.6rem 1.1rem',
                  borderRadius: '9999px',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: isVariantOutOfStock ? 'not-allowed' : 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(196, 139, 40, 0.2)',
                  display: isVariantOutOfStock ? 'none' : 'inline-block',
                }}
              >
                Buy Now
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />

      <style>{`
        .pdp-content-container {
          padding-top: 1.25rem;
        }
        .breadcrumb-cart-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.25rem;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .pdp-grid {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: 3rem;
          align-items: start;
        }
        .pdp-actions-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .pdp-actions-top-group {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .pdp-actions-cta-group {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex: 1;
        }

        .pdp-main-image-wrap {
          user-select: none;
          -webkit-user-select: none;
          touch-action: pan-y pinch-zoom;
        }

        .pdp-nav-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background-color: rgba(250, 246, 238, 0.94);
          backdrop-filter: blur(4px);
          border: 1.5px solid rgba(196, 139, 40, 0.35);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.35rem;
          font-weight: 700;
          color: #073327;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s ease, transform 0.2s ease, background-color 0.2s ease;
          z-index: 3;
        }

        .pdp-nav-arrow--prev {
          left: 0.75rem;
        }

        .pdp-nav-arrow--next {
          right: 0.75rem;
        }

        .pdp-main-image-wrap:hover .pdp-nav-arrow,
        .pdp-main-image-wrap.is-touch-active .pdp-nav-arrow,
        .pdp-nav-arrow.is-visible {
          opacity: 1;
          pointer-events: auto;
        }

        .pdp-nav-arrow:hover {
          background-color: #ffffff;
          transform: translateY(-50%) scale(1.08);
          border-color: #C48B28;
        }

        .pdp-nav-arrow:active {
          transform: translateY(-50%) scale(0.95);
        }

        @media (max-width: 840px) {
          .pdp-content-container {
            padding-top: 0.75rem !important;
          }
          .breadcrumb-cart-row {
            margin-bottom: 0.75rem !important;
          }
          .pdp-grid {
            grid-template-columns: 1fr !important;
            gap: 1.75rem !important;
          }
          .pdp-gallery-section {
            position: static !important;
          }
          .pdp-main-image-wrap {
            height: clamp(380px, 105vw, 490px) !important;
            min-height: 380px !important;
            aspect-ratio: 4 / 5 !important;
          }
          .sticky-pdp-bar {
            bottom: calc(56px + env(safe-area-inset-bottom, 0px)) !important;
            padding: 0.65rem 0.85rem !important;
          }
        }

        @media (max-width: 640px) {
          .pdp-content-container {
            padding-top: 0.5rem !important;
          }
          .breadcrumb-cart-row {
            margin-bottom: 0.55rem !important;
            gap: 0.5rem !important;
          }
          .btn-pdp-back {
            padding: 0.25rem 0.55rem !important;
            font-size: 0.75rem !important;
          }
          .pdp-grid {
            gap: 1.25rem !important;
          }
          .pdp-actions-row {
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            align-items: center !important;
            gap: 0.4rem !important;
            width: 100% !important;
          }
          .pdp-qty-stepper-wrap {
            height: 40px !important;
            min-width: 86px !important;
            flex-shrink: 0 !important;
          }
          .btn-add-to-cart,
          #btn-buy-now {
            height: 40px !important;
            padding: 0 0.5rem !important;
            font-size: 0.82rem !important;
            min-width: 0 !important;
            flex: 1 !important;
            justify-content: center !important;
            white-space: nowrap !important;
          }
          .pdp-related-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.65rem !important;
          }
          .pdp-related-img-wrap {
            height: 135px !important;
          }
          .gallery-thumb {
            width: 50px !important;
            height: 50px !important;
          }
        }

        @media (max-width: 480px) {
          .pdp-content-container {
            padding-top: 0.35rem !important;
          }
          .breadcrumb-cart-row {
            margin-bottom: 0.45rem !important;
          }
          .pdp-actions-row {
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            gap: 0.3rem !important;
          }
          .pdp-qty-stepper-wrap {
            height: 38px !important;
            min-width: 80px !important;
          }
          .btn-add-to-cart,
          #btn-buy-now {
            height: 38px !important;
            padding: 0 0.4rem !important;
            font-size: 0.76rem !important;
            width: auto !important;
          }
        }

        @media (max-width: 340px) {
          .pdp-related-grid {
            grid-template-columns: 1fr !important;
          }
        }

        /* ── Dark Mode Overrides for Product Detail Page ── */
        [data-theme='dark'] .detail-name {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .pdp-main-image-wrap {
          background-color: #07150E !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .pdp-nav-arrow {
          background-color: rgba(13, 34, 24, 0.94) !important;
          border-color: rgba(196, 139, 40, 0.45) !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .gallery-thumb {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .gallery-thumb--active {
          border-color: #C48B28 !important;
        }

        [data-theme='dark'] button[id^="variant-"] {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] button[id^="variant-"] span {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .pdp-qty-stepper-wrap {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .pdp-qty-stepper-wrap button,
        [data-theme='dark'] #pdp-qty-value {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #pdp-btn-wishlist {
          background-color: #0D2218 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .sticky-pdp-bar {
          background: rgba(13, 34, 24, 0.96) !important;
          border-top-color: #1B3C2D !important;
        }

        [data-theme='dark'] .sticky-pdp-bar div {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .pdp-related-grid > div {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] .pdp-related-img-wrap {
          background-color: #07150E !important;
        }

        [data-theme='dark'] .pdp-related-grid h3 {
          color: #FAF6ED !important;
        }
      `}</style>

      {product && (
        <ProductImageLightbox
          isOpen={isLightboxOpen}
          images={allMedia.map((m) => ({ url: m.url, altText: m.altText ?? product.name }))}
          initialIndex={activeImageIndex}
          onClose={() => setIsLightboxOpen(false)}
          productName={product.name}
        />
      )}
    </div>
  );
}

