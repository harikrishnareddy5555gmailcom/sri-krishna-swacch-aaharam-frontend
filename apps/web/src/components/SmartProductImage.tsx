import React, { useState, useEffect } from 'react';

export interface SmartProductImageProps {
  src?: string | null | undefined;
  alt: string;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  aspectRatio?: string | undefined;
  loading?: 'lazy' | 'eager' | undefined;
  fetchPriority?: 'high' | 'low' | 'auto' | undefined;
  objectFit?: 'contain' | 'cover' | undefined;
  category?: string | undefined;
}

// In-memory cache set to make returning / cached images load with 0ms delay and zero shimmer
const cachedImageUrls = new Set<string>();

/**
 * Preloads a product image URL in background and marks it as cached
 * for zero-latency instant rendering without shimmer or layout shifts.
 */
export function preloadProductImage(url: string | null | undefined): void {
  if (!url || typeof url !== 'string' || !url.trim() || cachedImageUrls.has(url)) return;
  const probe = new Image();
  probe.src = url;
  if (probe.complete && probe.naturalWidth > 0) {
    cachedImageUrls.add(url);
  } else {
    probe.onload = () => {
      cachedImageUrls.add(url);
    };
  }
}

/**
 * SmartProductImage
 *
 * High-performance, resilient product image component:
 * - Instant rendering for cached images (0ms latency, zero flicker)
 * - Non-blocking asynchronous decoding (decoding="async")
 * - Dynamic shimmer skeleton animation while image is loading on slow networks
 * - Graceful fallback on broken URLs or missing images
 * - Zero layout shift (CLS = 0)
 * - Fully responsive for all mobile & desktop screen sizes
 */
export function SmartProductImage({
  src,
  alt,
  className = '',
  style = {},
  aspectRatio,
  loading = 'lazy',
  fetchPriority = 'auto',
  objectFit = 'contain',
  category = 'Cold-Pressed Oil',
}: SmartProductImageProps): React.ReactElement {
  const isInitiallyCached = Boolean(src && cachedImageUrls.has(src));
  const [isLoaded, setIsLoaded] = useState<boolean>(isInitiallyCached);
  const [hasError, setHasError] = useState<boolean>(!src || src.trim() === '');

  // Keep state in sync if src changes (e.g. variant switches or filter updates)
  useEffect(() => {
    if (!src || src.trim() === '') {
      setHasError(true);
      setIsLoaded(false);
      return;
    }

    if (cachedImageUrls.has(src)) {
      setHasError(false);
      setIsLoaded(true);
      return;
    }

    setHasError(false);
    setIsLoaded(false);

    // Fast image probe for browser disk/memory cache
    const probe = new Image();
    probe.src = src;
    if (probe.complete && probe.naturalWidth > 0) {
      cachedImageUrls.add(src);
      setIsLoaded(true);
    } else {
      probe.onload = () => {
        cachedImageUrls.add(src);
        setIsLoaded(true);
      };
      probe.onerror = () => {
        setHasError(true);
      };
    }
  }, [src]);

  const showFallback = hasError || !src;

  return (
    <div
      className={`smart-product-img-wrapper ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        maxWidth: '100%',
        maxHeight: '100%',
        boxSizing: 'border-box',
        ...(aspectRatio ? { aspectRatio } : {}),
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FAF7F0',
        borderRadius: 'inherit',
        ...style,
      }}
    >
      {/* 1. Fast Shimmer Skeleton while loading on slow network */}
      {!isLoaded && !showFallback && (
        <div
          className="smart-img-shimmer"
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

      {/* 2. Actual Image with non-blocking async decoding */}
      {!showFallback && (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          {...(fetchPriority !== 'auto' ? { fetchPriority } : {})}
          onLoad={() => {
            if (src) cachedImageUrls.add(src);
            setIsLoaded(true);
          }}
          onError={() => setHasError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit,
            display: 'block',
            opacity: isLoaded ? 1 : 0,
            transition: isInitiallyCached ? 'none' : 'opacity 0.2s ease-in-out',
            zIndex: 2,
          }}
        />
      )}

      {/* 3. Artisanal Oil Bottle Vector Fallback on Missing/Broken URL */}
      {showFallback && (
        <div
          className="smart-img-fallback-art"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
            padding: '0.75rem',
            background: 'radial-gradient(circle at center, #FFFFFF 0%, #F7F1E5 100%)',
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
          title={alt}
        >
          {/* Artisanal Cold-Pressed Bottle Vector */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ filter: 'drop-shadow(0 2px 6px rgba(196, 139, 40, 0.2))' }}
          >
            {/* Wooden Cap */}
            <rect x="26" y="8" width="12" height="6" rx="2" fill="#784C25" />
            <rect x="28" y="14" width="8" height="5" fill="#C48B28" />
            {/* Glass Bottle Body */}
            <path
              d="M24 19H40C43 19 46 22 47 25L49 46C50 51 46 56 40 56H24C18 56 14 51 15 46L17 25C18 22 21 19 24 19Z"
              fill="url(#oilGrad)"
              stroke="#073327"
              strokeWidth="1.5"
            />
            {/* Oil Drop Center */}
            <path
              d="M32 28C32 28 36 34 36 37C36 39.2 34.2 41 32 41C29.8 41 28 39.2 28 37C28 34 32 28 32 28Z"
              fill="#D49F2B"
              stroke="#784C25"
              strokeWidth="1"
            />
            {/* Wood Grain Badge */}
            <rect x="22" y="44" width="20" height="5" rx="1.5" fill="#073327" />
            <circle cx="32" cy="46.5" r="1.2" fill="#FAF6ED" />
            <defs>
              <linearGradient id="oilGrad" x1="16" y1="20" x2="48" y2="56" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFF3D4" />
                <stop offset="0.6" stopColor="#F9DF98" />
                <stop offset="1" stopColor="#E6B84A" />
              </linearGradient>
            </defs>
          </svg>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              color: '#073327',
              marginTop: '0.4rem',
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              lineHeight: 1.15,
              maxWidth: '90%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {category || 'Cold-Pressed Oil'}
          </span>
          <span
            style={{
              fontSize: '0.58rem',
              fontWeight: 600,
              color: '#C48B28',
              letterSpacing: '0.04em',
              marginTop: '0.1rem',
              textTransform: 'uppercase',
            }}
          >
            100% Pure & Natural
          </span>
        </div>
      )}

      <style>{`
        @keyframes sksa-shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}

export default SmartProductImage;
