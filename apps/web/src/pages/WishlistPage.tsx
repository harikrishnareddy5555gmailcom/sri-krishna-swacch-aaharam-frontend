import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../wishlist/WishlistContext.js';
import { useCart } from '../cart/CartContext.js';
import { VishkaraaBrandMark, WishlistHeartIcon } from '../components/BotanicalIcons.js';
import { SmartProductImage } from '../components/SmartProductImage.js';
import { formatPrice } from '../api/catalog.js';

export function WishlistPage(): React.ReactElement {
  const { items, loading, error, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [movingId, setMovingId] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleMoveToCart = async (item: any): Promise<void> => {
    setActionError(null);
    setActionSuccess(null);
    setMovingId(item.id);

    try {
      const productId = item.productId;
      // If variantId is present, use it; otherwise fallback to product.variants[0]?.id if available
      let variantId = item.variantId;
      if (!variantId && item.product?.variants?.length > 0) {
        variantId = item.product.variants[0].id;
      }

      if (!variantId) {
        setActionError('Please select a package size by viewing product details.');
        setMovingId(null);
        return;
      }

      await addToCart(productId, variantId, 1);
      await removeFromWishlist(item.id, productId);
      const itemName = (item.product as any)?.title || (item.product as any)?.name || 'Item';
      setActionSuccess(`Added "${itemName}" to your cart!`);
    } catch (err) {
      setActionError((err as Error).message || 'Failed to move item to cart');
    } finally {
      setMovingId(null);
    }
  };

  return (
    <main
      className="wishlist-page container"
      style={{
        padding: '2.5rem 1rem',
        maxWidth: '1200px',
        margin: '0 auto',
        minHeight: '85vh',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '2.25rem',
          flexWrap: 'wrap',
          gap: '1.25rem',
          paddingBottom: '1.25rem',
          borderBottom: '1.5px solid #E8DFD1',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E8DFD1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(7, 51, 39, 0.05)',
              flexShrink: 0,
            }}
          >
            <VishkaraaBrandMark size={38} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#C48B28' }}>
              Saved Heritage Oils
            </span>
            <h1 style={{ fontFamily: 'serif', fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', margin: '0.2rem 0 0', color: '#073327', fontWeight: 700 }}>
              My Wishlist
            </h1>
            <p style={{ margin: '0.25rem 0 0', color: '#5C6E66', fontSize: '0.9rem' }}>
              Your curated collection of traditional cold-pressed oils &amp; botanicals
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/products')}
            className="wishlist-back-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.55rem 1.15rem',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              color: '#073327',
              fontSize: '0.85rem',
              fontWeight: 700,
              background: '#FFFFFF',
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
              minHeight: '44px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            ← Back
          </button>
          <Link
            to="/products"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1.25rem',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              color: '#073327',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              background: '#FFFFFF',
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
              minHeight: '44px',
              transition: 'all 0.2s ease',
            }}
          >
            Continue Browsing
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div
          role="status"
          style={{
            padding: '0.875rem 1.25rem',
            backgroundColor: '#F0FDF4',
            color: '#166534',
            borderRadius: '12px',
            marginBottom: '1.5rem',
            border: '1.5px solid #BBF7D0',
            boxShadow: '0 2px 8px rgba(22, 101, 52, 0.06)',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          ✓ {actionSuccess}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          style={{
            padding: '0.875rem 1.25rem',
            backgroundColor: '#FFF5F5',
            color: '#C53030',
            borderRadius: '12px',
            marginBottom: '1.5rem',
            border: '1.5px solid #FED7D7',
            boxShadow: '0 2px 8px rgba(197, 48, 48, 0.06)',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          ⚠️ {actionError}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: '0.875rem 1.25rem',
            backgroundColor: '#FFF5F5',
            color: '#C53030',
            borderRadius: '12px',
            marginBottom: '1.5rem',
            border: '1.5px solid #FED7D7',
            boxShadow: '0 2px 8px rgba(197, 48, 48, 0.06)',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          {error}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <div style={{ width: '42px', height: '42px', border: '3px solid #E8DFD1', borderTop: '3px solid #073327', borderRadius: '50%', margin: '0 auto 1.25rem', animation: 'spin 1s linear infinite' }} />
          <p style={{ margin: 0, color: '#5C6E66', fontSize: '1rem', fontWeight: 500 }}>Loading your saved items...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && items.length === 0 && (
        <div
          style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            border: '1.5px dashed #D4C9BA',
            maxWidth: '560px',
            margin: '2rem auto',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.04)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '20px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E8DFD1',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.25rem',
              boxShadow: '0 4px 12px rgba(7, 51, 39, 0.06)',
            }}
          >
            <VishkaraaBrandMark size={46} />
          </div>
          <h2 style={{ fontFamily: 'serif', fontSize: '1.6rem', margin: 0, color: '#073327', fontWeight: 700 }}>
            Your Wishlist is Empty
          </h2>
          <p style={{ color: '#5C6E66', fontSize: '0.95rem', lineHeight: 1.6, margin: '0.75rem auto 1.75rem', maxWidth: '440px' }}>
            Explore our heritage wood-pressed oils and save your preferred varieties to keep track of purity and harvest availability.
          </p>
          <Link
            to="/products"
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              padding: '0.75rem 2rem',
              background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
              color: '#FFFDF9',
              border: '1.5px solid rgba(196, 139, 40, 0.4)',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: '0 4px 14px rgba(7, 51, 39, 0.16)',
              transition: 'all 0.2s ease',
            }}
          >
            Explore Catalog
          </Link>
        </div>
      )}

      {/* Grid of Wishlist Items */}
      {!loading && items.length > 0 && (
        <div
          className="wishlist-cards-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
            gap: '1.5rem',
          }}
        >
          {items.map((item: any) => {
            const product = item.product;
            const itemVariantId = item.variantId;
            const variant = item.variant || (product?.variants?.find((v: any) => v.id === itemVariantId));
            const price = variant?.sellingPrice ?? variant?.price ?? product?.price ?? product?.fromPrice ?? 0;
            const mrp = variant?.mrp ?? variant?.compareAtPrice ?? product?.compareAtPrice ?? product?.fromCompareAtPrice ?? null;
            const currency = variant?.currency || product?.currency || 'INR';
            const hasDiscount = mrp && mrp > price;
            const discountPercent = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;
            const imageUrl = product?.primaryImage?.url || product?.primaryImage || product?.media?.[0]?.url;
            const productTitle = product?.title || product?.name || 'Artisanal Oil';

            return (
              <div
                key={item.id}
                className="wishlist-card"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '20px',
                  border: '1.5px solid #E8DFD1',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                }}
              >
                {/* Image header with remove button */}
                <div className="wishlist-card-img-wrap" style={{ position: 'relative', width: '100%', paddingTop: '100%', backgroundColor: '#FAF8F4' }}>
                  <div style={{ position: 'absolute', inset: 0, padding: '0.5rem' }}>
                    <SmartProductImage
                      src={imageUrl}
                      alt={productTitle}
                      category="Heritage Oil"
                      objectFit="contain"
                    />
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    className="wishlist-remove-btn"
                    onClick={() => removeFromWishlist(item.id, item.productId)}
                    aria-label={`Remove ${productTitle} from wishlist`}
                    title="Remove from wishlist"
                    style={{
                      position: 'absolute',
                      top: '0.75rem',
                      right: '0.75rem',
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255, 253, 249, 0.94)',
                      border: '1.5px solid #E8DFD1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(7, 51, 39, 0.08)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <WishlistHeartIcon size={16} filled={true} />
                  </button>

                  {/* Discount tag */}
                  {hasDiscount && (
                    <span
                      className="wishlist-discount-badge"
                      style={{
                        position: 'absolute',
                        bottom: '0.75rem',
                        left: '0.75rem',
                        background: 'linear-gradient(135deg, #C48B28 0%, #B27A1E 100%)',
                        color: '#ffffff',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.55rem',
                        borderRadius: '9999px',
                        border: '1px solid rgba(255,255,255,0.4)',
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(196, 139, 40, 0.25)',
                      }}
                    >
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                {/* Content body */}
                <div className="wishlist-card-body" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                  <Link
                    to={product?.slug ? `/products/${product.slug}` : '#'}
                    className="wishlist-product-title"
                    style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: '#073327',
                      textDecoration: 'none',
                      marginBottom: '0.35rem',
                      lineHeight: 1.35,
                    }}
                  >
                    {productTitle}
                  </Link>

                  {variant ? (
                    <div style={{ marginBottom: '0.65rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          color: '#0F4D3A',
                          fontWeight: 600,
                          backgroundColor: 'rgba(7, 51, 39, 0.06)',
                          border: '1px solid rgba(7, 51, 39, 0.12)',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '9999px',
                          display: 'inline-block',
                        }}
                      >
                        Size: {variant.name} {variant.packageQuantity ? `(${variant.packageQuantity} ${variant.packageUnit || ''})` : ''}
                      </span>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: '#5C6E66', marginBottom: '0.65rem' }}>
                      Select size on product page
                    </div>
                  )}

                  {/* Price */}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: 'auto', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <span className="wishlist-item-price" style={{ fontSize: '1.2rem', fontWeight: 800, color: '#073327' }}>
                      {formatPrice(price, currency)}
                    </span>
                    {hasDiscount && (
                      <span style={{ fontSize: '0.85rem', color: '#8A9A90', textDecoration: 'line-through' }}>
                        {formatPrice(mrp, currency)}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="wishlist-card-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn-wishlist-cart"
                        disabled={movingId === item.id}
                        onClick={() => handleMoveToCart(item)}
                        style={{
                          padding: '0.65rem',
                          minHeight: '44px',
                          background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                          color: '#FFFDF9',
                          border: '1.5px solid rgba(196, 139, 40, 0.35)',
                          borderRadius: '9999px',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          cursor: movingId === item.id ? 'not-allowed' : 'pointer',
                          opacity: movingId === item.id ? 0.7 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.375rem',
                          boxShadow: '0 4px 12px rgba(7, 51, 39, 0.14)',
                          transition: 'all 0.2s ease',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {movingId === item.id ? 'Moving...' : 'Move to Cart'}
                      </button>

                      <button
                        type="button"
                        className="btn-wishlist-remove"
                        onClick={() => removeFromWishlist(item.id, item.productId)}
                        aria-label={`Remove ${productTitle} item`}
                        title="Remove from wishlist"
                        style={{
                          padding: '0.65rem 0.85rem',
                          minHeight: '44px',
                          background: '#FFF5F5',
                          color: '#C53030',
                          border: '1.5px solid #FED7D7',
                          borderRadius: '9999px',
                          fontSize: '0.825rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                          transition: 'all 0.15s ease',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        <span>Remove</span>
                      </button>
                    </div>

                    {product?.slug && (
                      <Link
                        to={`/products/${product.slug}`}
                        className="btn-wishlist-view"
                        style={{
                          textAlign: 'center',
                          padding: '0.5rem',
                          minHeight: '38px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#073327',
                          backgroundColor: '#FFFDF9',
                          fontSize: '0.8rem',
                          textDecoration: 'none',
                          fontWeight: 600,
                          borderRadius: '9999px',
                          border: '1.5px solid #E8DFD1',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        View Details →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @media (max-width: 600px) {
          .wishlist-cards-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.65rem !important;
          }
          .wishlist-card {
            border-radius: 16px !important;
          }
          .wishlist-card-body {
            padding: 0.65rem 0.5rem 0.75rem !important;
          }
          .wishlist-product-title {
            font-size: 0.88rem !important;
            line-height: 1.25 !important;
          }
          .wishlist-item-price {
            font-size: 0.98rem !important;
          }
          .wishlist-discount-badge {
            font-size: 0.6rem !important;
            padding: 0.12rem 0.4rem !important;
            bottom: 0.4rem !important;
            left: 0.4rem !important;
          }
          .wishlist-remove-btn {
            width: 28px !important;
            height: 28px !important;
            top: 0.4rem !important;
            right: 0.4rem !important;
          }
          .btn-wishlist-cart {
            padding: 0.45rem 0.35rem !important;
            min-height: 40px !important;
            font-size: 0.76rem !important;
          }
          .btn-wishlist-view {
            padding: 0.35rem 0.25rem !important;
            min-height: 36px !important;
            font-size: 0.72rem !important;
          }
        }

        /* ── Dark Mode Overrides for Wishlist Page ── */
        [data-theme='dark'] .wishlist-page h1 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .wishlist-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] .wishlist-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] .wishlist-image-wrap {
          background: #07150E !important;
        }

        [data-theme='dark'] .wishlist-product-title {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .wishlist-item-price {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .wishlist-remove-btn {
          background-color: rgba(13, 34, 24, 0.95) !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .btn-wishlist-view {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        @media (max-width: 640px) {
          .wishlist-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.65rem !important;
          }
          .wishlist-card {
            border-radius: 14px !important;
          }
          .wishlist-product-title {
            font-size: 0.85rem !important;
          }
          .btn-wishlist-view {
            padding: 0.35rem 0.5rem !important;
            font-size: 0.75rem !important;
          }
        }
      `}</style>
    </main>
  );
}

export default WishlistPage;

