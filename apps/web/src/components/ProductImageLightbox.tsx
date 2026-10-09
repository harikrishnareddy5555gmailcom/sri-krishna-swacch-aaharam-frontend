import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

export interface LightboxImage {
  url: string;
  altText?: string;
}

export interface ProductImageLightboxProps {
  isOpen: boolean;
  images: LightboxImage[];
  initialIndex?: number;
  onClose: () => void;
  productName?: string;
}

export function ProductImageLightbox({
  isOpen,
  images,
  initialIndex = 0,
  onClose,
  productName = 'Product image',
}: ProductImageLightboxProps): React.ReactElement | null {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Drag & Touch tracking refs
  const dragStartRef = useRef({ x: 0, y: 0 });
  const posStartRef = useRef({ x: 0, y: 0 });
  const initialPinchDistRef = useRef<number | null>(null);
  const initialScaleRef = useRef(1);
  const lastTapRef = useRef<number>(0);
  const swipeTouchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Sync index when initialIndex changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, images.length - 1)));
      setScale(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, initialIndex, images.length]);

  // Lock document scroll while lightbox is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  }, [images.length, resetZoom]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  }, [images.length, resetZoom]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight, + / -)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(4, Math.round((s + 0.3) * 10) / 10));
      } else if (e.key === '-') {
        setScale((s) => {
          const next = Math.max(1, Math.round((s - 0.3) * 10) / 10);
          if (next === 1) setPosition({ x: 0, y: 0 });
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext]);

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setScale((prev) => {
      const next = Math.max(1, Math.min(4, Math.round((prev + delta) * 100) / 100));
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  // Double click / tap toggle
  const handleDoubleAction = () => {
    if (scale > 1) {
      resetZoom();
    } else {
      setScale(2.5);
    }
  };

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    posStartRef.current = { ...position };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPosition({
      x: posStartRef.current.x + dx,
      y: posStartRef.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch gesture handlers (Pinch-to-zoom + Pan + Swipe)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // 2 fingers: pinch zoom
      const t1 = e.touches[0]!;
      const t2 = e.touches[1]!;
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      initialPinchDistRef.current = dist;
      initialScaleRef.current = scale;
    } else if (e.touches.length === 1) {
      // 1 finger
      const touch = e.touches[0]!;
      const now = Date.now();
      // Double tap check (< 300ms)
      if (now - lastTapRef.current < 300) {
        handleDoubleAction();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        // Pan
        setIsDragging(true);
        dragStartRef.current = { x: touch.clientX, y: touch.clientY };
        posStartRef.current = { ...position };
      } else {
        // Swipe to next/prev
        swipeTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialPinchDistRef.current !== null) {
      // Pinching
      const t1 = e.touches[0]!;
      const t2 = e.touches[1]!;
      const currentDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const ratio = currentDist / initialPinchDistRef.current;
      const newScale = Math.max(1, Math.min(4, Math.round(initialScaleRef.current * ratio * 100) / 100));
      setScale(newScale);
      if (newScale === 1) setPosition({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && scale > 1 && isDragging) {
      // Panning
      const touch = e.touches[0]!;
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;
      setPosition({
        x: posStartRef.current.x + dx,
        y: posStartRef.current.y + dy,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      initialPinchDistRef.current = null;
    }
    if (e.touches.length === 0) {
      setIsDragging(false);

      // Check horizontal swipe if not zoomed
      if (scale === 1 && swipeTouchStartRef.current) {
        const touch = e.changedTouches[0];
        if (touch) {
          const dx = touch.clientX - swipeTouchStartRef.current.x;
          const dy = touch.clientY - swipeTouchStartRef.current.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) {
              handleNext();
            } else {
              handlePrev();
            }
          }
        }
        swipeTouchStartRef.current = null;
      }
    }
  };

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex] || images[0]!;

  const content = (
    <div
      className="pdp-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Full screen image preview"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(5, 12, 10, 0.94)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        touchAction: scale > 1 ? 'none' : 'pan-y',
      }}
      onClick={(e) => {
        // Close if clicking outside the image and not zoomed
        if (scale === 1 && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* ── Top Bar ── */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1.25rem',
          color: '#FFFDF9',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#F3E8CE' }}>
            {productName}
          </span>
          <span
            style={{
              fontSize: '0.8rem',
              color: 'rgba(255,255,255,0.7)',
              background: 'rgba(255,255,255,0.1)',
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
            }}
          >
            {currentIndex + 1} / {images.length}
          </span>
        </div>

        {/* Zoom & Close controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(1, Math.round((s - 0.5) * 10) / 10))}
            disabled={scale <= 1}
            title="Zoom Out (-)"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.1)',
              color: '#FFFDF9',
              fontSize: '1.2rem',
              cursor: scale <= 1 ? 'not-allowed' : 'pointer',
              opacity: scale <= 1 ? 0.4 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            −
          </button>

          <span
            onClick={resetZoom}
            title="Click to reset zoom"
            style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#C48B28',
              padding: '0.25rem 0.6rem',
              background: 'rgba(0,0,0,0.4)',
              borderRadius: '4px',
              cursor: 'pointer',
              minWidth: '50px',
              textAlign: 'center',
            }}
          >
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={() => setScale((s) => Math.min(4, Math.round((s + 0.5) * 10) / 10))}
            disabled={scale >= 4}
            title="Zoom In (+)"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.1)',
              color: '#FFFDF9',
              fontSize: '1.2rem',
              cursor: scale >= 4 ? 'not-allowed' : 'pointer',
              opacity: scale >= 4 ? 0.4 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            +
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(196, 139, 40, 0.25)',
              color: '#FFFDF9',
              fontSize: '1.2rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: '0.5rem',
            }}
          >
            ✕
          </button>
        </div>
      </header>

      {/* ── Main Viewport (Image Area) ── */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
        }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            maxWidth: '90vw',
            maxHeight: '75vh',
            willChange: 'transform',
          }}
          onDoubleClick={handleDoubleAction}
        >
          <img
            src={currentImage.url}
            alt={currentImage.altText || productName}
            draggable={false}
            style={{
              maxWidth: '90vw',
              maxHeight: '75vh',
              objectFit: 'contain',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              borderRadius: '8px',
              pointerEvents: 'none',
            }}
          />
        </div>

        {/* Previous Image Arrow */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous photo"
            style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(0, 0, 0, 0.65)',
              border: '1.5px solid rgba(255, 255, 255, 0.25)',
              color: '#FFFDF9',
              fontSize: '1.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 5,
              transition: 'background 0.2s',
            }}
          >
            ‹
          </button>
        )}

        {/* Next Image Arrow */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next photo"
            style={{
              position: 'absolute',
              right: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(0, 0, 0, 0.65)',
              border: '1.5px solid rgba(255, 255, 255, 0.25)',
              color: '#FFFDF9',
              fontSize: '1.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 5,
              transition: 'background 0.2s',
            }}
          >
            ›
          </button>
        )}
      </div>

      {/* ── Bottom Thumbnail Strip & Touch Instructions ── */}
      <footer
        style={{
          padding: '0.75rem 1rem',
          background: 'linear-gradient(0deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.5rem',
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontSize: '0.75rem',
            color: 'rgba(255,255,255,0.6)',
            textAlign: 'center',
          }}
        >
          Pinch with fingers or double-click to zoom • Scroll or click arrows to view more photos
        </div>

        {images.length > 1 && (
          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              overflowX: 'auto',
              maxWidth: '90vw',
              padding: '0.25rem',
              scrollbarWidth: 'none',
            }}
          >
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  resetZoom();
                  setCurrentIndex(idx);
                }}
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '6px',
                  padding: 0,
                  overflow: 'hidden',
                  border: idx === currentIndex ? '2px solid #C48B28' : '1px solid rgba(255,255,255,0.3)',
                  background: '#000',
                  opacity: idx === currentIndex ? 1 : 0.6,
                  cursor: 'pointer',
                  flexShrink: 0,
                  transform: idx === currentIndex ? 'scale(1.05)' : 'scale(1)',
                  transition: 'all 0.15s ease',
                }}
              >
                <img
                  src={img.url}
                  alt={img.altText || `Thumb ${idx + 1}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              </button>
            ))}
          </div>
        )}
      </footer>
    </div>
  );

  return createPortal(content, document.body);
}
