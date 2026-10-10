import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../cart/CartContext.js';
import { formatPrice } from '../api/catalog.js';
import { Header, Footer } from '../components/index.js';
import { VishkaraaBrandMark } from '../components/BotanicalIcons.js';
import { ArtisanalTruckIcon, ArtisanalShieldIcon, ArtisanalBottlesIcon, ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import DeliveryEstimatorWidget from '../components/DeliveryEstimatorWidget.js';

interface CartQuantityStepperProps {
  itemId: string;
  productName: string;
  quantity: number;
  isBusy: boolean;
  onUpdate: (itemId: string, newQty: number) => Promise<void>;
  onError: (msg: string) => void;
}

function CartQuantityStepper({
  itemId,
  productName,
  quantity,
  isBusy,
  onUpdate,
  onError,
}: CartQuantityStepperProps): React.ReactElement {
  const [inputValue, setInputValue] = useState<string>(String(quantity));

  useEffect(() => {
    setInputValue(String(quantity));
  }, [quantity]);

  const commitValue = async (rawVal: string): Promise<void> => {
    const trimmed = rawVal.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      onError('Quantity must be a valid whole number between 1 and 20');
      setInputValue(String(quantity));
      return;
    }

    const parsed = parseInt(trimmed, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 20) {
      onError('Quantity must be between 1 and 20');
      setInputValue(String(quantity));
      return;
    }

    if (parsed === quantity) {
      setInputValue(String(quantity));
      return;
    }

    try {
      await onUpdate(itemId, parsed);
    } catch {
      setInputValue(String(quantity));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const raw = e.target.value;
    // Disallow negative, decimal, or non-numeric characters immediately
    if (!/^\d*$/.test(raw)) {
      return;
    }
    setInputValue(raw);
  };

  const handleBlur = (): void => {
    void commitValue(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void commitValue(inputValue);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setInputValue(String(quantity));
      e.currentTarget.blur();
    }
  };

  const handleStep = async (step: number): Promise<void> => {
    const nextQty = quantity + step;
    if (nextQty < 1 || nextQty > 20) return;
    try {
      await onUpdate(itemId, nextQty);
    } catch {
      setInputValue(String(quantity));
    }
  };

  return (
    <div className="quantity-stepper">
      <button
        id={`qty-decrease-${itemId}`}
        type="button"
        className="qty-btn"
        onClick={() => { void handleStep(-1); }}
        disabled={isBusy || quantity <= 1}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <input
        id={`qty-input-${itemId}`}
        data-testid={`qty-display-${itemId}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        className="qty-input"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        disabled={isBusy}
        aria-label={`Quantity for ${productName}`}
      />
      <button
        id={`qty-increase-${itemId}`}
        type="button"
        className="qty-btn"
        onClick={() => { void handleStep(1); }}
        disabled={isBusy || quantity >= 20}
        aria-label="Increase quantity"
      >
        +
      </button>
      {isBusy && (
        <span
          className="qty-loading-spinner"
          role="status"
          aria-label={`Updating quantity for ${productName}...`}
        >
          <span className="spinner-dot" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

export default function CartPage(): React.ReactElement {
  const navigate = useNavigate();
  const { cart, itemCount, loading, error, updateQuantity, removeItem, clearCart, refreshCart } =
    useCart();
  const [updatingItemIds, setUpdatingItemIds] = useState<Set<string>>(new Set());
  const [isClearing, setIsClearing] = useState(false);
  const [isRemovingUnavailable, setIsRemovingUnavailable] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const isGlobalBusy = isClearing || isRemovingUnavailable;

  const handleUpdate = async (itemId: string, newQty: number): Promise<void> => {
    if (updatingItemIds.has(itemId) || isGlobalBusy) return;
    if (newQty < 1 || newQty > 20) return;

    const item = cart?.items.find((i) => i.id === itemId);
    const itemName = item?.product.name ?? 'item';

    try {
      setUpdatingItemIds((prev) => new Set(prev).add(itemId));
      setActionError(null);
      setLiveAnnouncement(`Updating quantity for ${itemName}...`);
      await updateQuantity(itemId, newQty);
      setLiveAnnouncement(`Updated quantity for ${itemName} to ${newQty}.`);
    } catch (err) {
      const msg = (err as Error).message || 'Failed to update quantity';
      setActionError(msg);
      setLiveAnnouncement(`Failed to update quantity for ${itemName}.`);
      throw err;
    } finally {
      setUpdatingItemIds((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const handleRemove = async (itemId: string): Promise<void> => {
    if (updatingItemIds.has(itemId) || isGlobalBusy) return;
    const item = cart?.items.find((i) => i.id === itemId);
    const itemName = item?.product.name ?? 'item';

    try {
      setUpdatingItemIds((prev) => new Set(prev).add(itemId));
      setActionError(null);
      setLiveAnnouncement(`Removing ${itemName} from cart...`);
      await removeItem(itemId);
      setLiveAnnouncement(`Removed ${itemName} from cart.`);
    } catch (err) {
      const msg = (err as Error).message || 'Failed to remove item';
      setActionError(msg);
      setLiveAnnouncement(`Failed to remove ${itemName}.`);
    } finally {
      setUpdatingItemIds((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const handleClear = async (): Promise<void> => {
    if (updatingItemIds.size > 0 || isGlobalBusy) return;
    try {
      setIsClearing(true);
      setActionError(null);
      setLiveAnnouncement('Clearing entire cart...');
      await clearCart();
      setShowClearConfirm(false);
      setLiveAnnouncement('Your cart is now empty.');
    } catch (err) {
      const msg = (err as Error).message || 'Failed to clear cart';
      setActionError(msg);
      setLiveAnnouncement('Failed to clear cart.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleRemoveUnavailable = async (): Promise<void> => {
    if (updatingItemIds.size > 0 || isGlobalBusy) return;
    const unavailableItems = cart?.items.filter((item) => !item.isAvailable) ?? [];
    if (unavailableItems.length === 0) return;

    setIsRemovingUnavailable(true);
    setActionError(null);
    setLiveAnnouncement(`Removing ${unavailableItems.length} unavailable item(s) from cart...`);
    let failedCount = 0;
    let removedCount = 0;

    try {
      for (const item of unavailableItems) {
        try {
          await removeItem(item.id);
          removedCount++;
        } catch {
          failedCount++;
        }
      }
    } finally {
      try {
        await refreshCart();
      } catch {
        // Suppress secondary refresh errors
      }
      setIsRemovingUnavailable(false);
    }

    if (failedCount > 0) {
      const errorMsg = `Removed ${removedCount} unavailable item(s), but ${failedCount} item(s) could not be removed. Please try again.`;
      setActionError(errorMsg);
      setLiveAnnouncement(errorMsg);
    } else {
      setLiveAnnouncement(`All ${removedCount} unavailable items removed from cart.`);
    }
  };

  const hasUnavailableItems = cart?.items.some((item) => !item.isAvailable) ?? false;
  const hasItems = !!(cart && cart.items.length > 0);

  return (
    <div id="cart-page" className="cart-page">
      <Header />

      {/* Accessible live region for status announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <main className={`cart-main ${hasItems ? 'cart-main--has-sticky-bar' : ''}`}>
        <div className="cart-container">
          <div className="cart-title-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 id="cart-heading" className="cart-heading" style={{ margin: 0 }}>
                Shopping Cart
              </h1>
              <span id="cart-item-count" className="cart-count-badge">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/products')}
                className="cart-back-btn"
                style={{
                  color: '#073327',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  transition: 'all 0.15s ease',
                }}
              >
                ← Back
              </button>
              <Link
                to="/products"
                id="cart-continue-shopping-link"
                style={{
                  color: 'var(--color-primary-700, #073327)',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--color-border, #e5e7eb)',
                  backgroundColor: '#ffffff',
                  transition: 'all 0.15s ease',
                }}
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {actionError && (
            <div id="cart-action-error" className="cart-alert cart-alert--error" role="alert">
              <span>⚠️ {actionError}</span>
              <button
                className="cart-alert-dismiss"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          {/* ── Loading State ── */}
          {loading && !cart && (
            <div id="cart-loading" className="cart-loading-state" aria-label="Loading your cart...">
              <div className="cart-skeleton-row" />
              <div className="cart-skeleton-row" />
              <div className="cart-skeleton-row" />
            </div>
          )}

          {/* ── Error State ── */}
          {error && !cart && (
            <div id="cart-error-state" className="cart-empty-state" role="alert">
              <div className="empty-icon">⚠️</div>
              <h2>Unable to load your cart</h2>
              <p>{error}</p>
              <button id="cart-retry-btn" className="btn-primary" onClick={() => { void refreshCart(); }}>
                Try Again
              </button>
            </div>
          )}

          {/* ── Empty Cart State ── */}
          {!loading && cart && cart.items.length === 0 && (
            <div id="cart-empty-state" className="cart-empty-state">
              <div className="empty-icon" style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                <ArtisanalBottlesIcon size={64} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-family-display)', color: '#073327', fontWeight: 800 }}>Your cart is empty</h2>
              <p>Explore our cold-pressed oils and wholesome farm-fresh natural foods.</p>
              <Link id="empty-shop-now-btn" to="/products" className="btn-primary" style={{ borderRadius: '9999px', background: '#073327', border: '1.5px solid rgba(196, 139, 40, 0.35)', boxShadow: '0 3px 12px rgba(7, 51, 39, 0.18)' }}>
                Browse Products
              </Link>
            </div>
          )}

          {/* ── Cart Items List & Summary ── */}
          {cart && cart.items.length > 0 && (
            <div className="cart-layout">
              {/* Left Column: Items */}
              <section className="cart-items-section" aria-label="Cart items">
                {hasUnavailableItems && (
                  <div id="unavailable-warning" className="cart-alert cart-alert--warning" role="alert">
                    <div className="cart-alert-content">
                      <span>
                        ⚠️ Some items in your cart are currently unavailable. Please remove them before checkout.
                      </span>
                      <button
                        id="btn-remove-unavailable"
                        className="btn-remove-unavailable"
                        type="button"
                        disabled={isRemovingUnavailable || isClearing || updatingItemIds.size > 0}
                        onClick={() => { void handleRemoveUnavailable(); }}
                        aria-label="Remove all unavailable items from cart"
                      >
                        {isRemovingUnavailable ? 'Removing unavailable items...' : 'Remove unavailable items'}
                      </button>
                    </div>
                  </div>
                )}

                {/* ── Truthful Neutral Delivery Notice Banner ── */}
                <div className="cart-delivery-banner">
                  <div className="cart-delivery-banner-inner">
                    <ArtisanalTruckIcon size={32} style={{ flexShrink: 0 }} />
                    <div className="cart-delivery-info">
                      <strong className="cart-delivery-title">Delivery &amp; Shipping</strong>
                      <span className="cart-delivery-text">
                        Standard shipping rates and delivery timelines are calculated at checkout based on your delivery address.
                      </span>
                    </div>
                  </div>
                </div>

                <ul className="cart-items-list" role="list">
                  {cart.items.map((item) => {
                    const isBusy = updatingItemIds.has(item.id) || isGlobalBusy;

                    return (
                      <li
                        key={item.id}
                        id={`cart-item-${item.id}`}
                        className={`cart-item-row ${!item.isAvailable ? 'cart-item-row--unavailable' : ''}`}
                      >
                        {/* Thumbnail */}
                        <div className="item-thumbnail">
                          {item.product.primaryImage ? (
                            <img
                              src={item.product.primaryImage.url}
                              alt={item.product.primaryImage.altText ?? item.product.name}
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="item-thumb-placeholder">
                              <VishkaraaBrandMark size={24} />
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="item-details">
                          <Link to={`/products/${item.product.slug}`} className="item-name">
                            {item.product.name}
                          </Link>
                          <div className="item-variant-info">
                            <span className="item-variant-name">{item.variant.name}</span>
                            <span className="item-sku">SKU: {item.variant.sku}</span>
                          </div>

                          {!item.isAvailable && (
                            <span className="badge-unavailable" id={`badge-unavailable-${item.id}`}>
                              Unavailable
                            </span>
                          )}

                          <div className="item-unit-price">
                            {formatPrice(item.unitPrice, item.currency)} each
                          </div>
                        </div>

                        {/* Quantity Controls */}
                        <div className="item-quantity-section">
                          <CartQuantityStepper
                            itemId={item.id}
                            productName={item.product.name}
                            quantity={item.quantity}
                            isBusy={isBusy}
                            onUpdate={handleUpdate}
                            onError={(msg) => setActionError(msg)}
                          />
                        </div>

                        {/* Line Total & Remove */}
                        <div className="item-total-section">
                          <div id={`line-total-${item.id}`} className="item-line-total">
                            {formatPrice(item.lineTotal, item.currency)}
                          </div>
                          <button
                            id={`remove-item-${item.id}`}
                            className="btn-remove-item"
                            onClick={() => { void handleRemove(item.id); }}
                            disabled={isBusy}
                            aria-label={`Remove ${item.product.name} from cart`}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Clear Cart Action */}
                <div className="cart-footer-actions">
                  {!showClearConfirm ? (
                    <button
                      id="btn-clear-cart"
                      className="btn-text-danger"
                      disabled={isGlobalBusy || updatingItemIds.size > 0}
                      onClick={() => setShowClearConfirm(true)}
                    >
                      Clear entire cart
                    </button>
                  ) : (
                    <div className="clear-confirm-bar" role="dialog" aria-label="Confirm clear cart">
                      <span>Are you sure you want to remove all items?</span>
                      <button
                        id="btn-confirm-clear"
                        className="btn-danger-sm"
                        disabled={isGlobalBusy}
                        onClick={() => { void handleClear(); }}
                      >
                        {isClearing ? 'Clearing Cart...' : 'Yes, Clear Cart'}
                      </button>
                      <button
                        id="btn-cancel-clear"
                        className="btn-secondary-sm"
                        disabled={isGlobalBusy}
                        onClick={() => setShowClearConfirm(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Right Column: Order Summary */}
              <aside className="cart-summary-sidebar" aria-label="Order summary">
                <div className="summary-card" style={{ position: 'relative', overflow: 'hidden' }}>
                  <ArtisanalFoliageCorner size={36} color="#C48B28" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
                  <h2 className="summary-title" style={{ fontFamily: 'var(--font-family-display)', color: '#073327', fontWeight: 800 }}>Order Summary</h2>

                  <div className="summary-line">
                    <span className="summary-label" style={{ color: '#4A5B52', fontWeight: 600 }}>Items Subtotal</span>
                    <span id="cart-subtotal" className="summary-value" style={{ color: '#073327', fontWeight: 800, fontSize: '1.25rem' }}>
                      {formatPrice(cart.subtotal, cart.currency)}
                    </span>
                  </div>

                  <p className="summary-note">
                    Taxes, discounts, and delivery charges will be calculated during checkout.
                  </p>

                  <div className="summary-actions">
                    <button
                      id="btn-proceed-checkout"
                      className="btn-checkout"
                      disabled={cart.items.length === 0 || loading || hasUnavailableItems || isGlobalBusy}
                      onClick={() => {
                        void navigate('/checkout');
                      }}
                      aria-label="Proceed to checkout"
                    >
                      <span>Proceed to Buy ({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
                      <span aria-hidden="true">→</span>
                    </button>

                    <div className="checkout-perks">
                      <div className="perk-row">
                        <span style={{ color: '#C48B28', fontWeight: 700 }}>✦</span>
                        <span>Delivery address entered on next step</span>
                      </div>
                      <div className="perk-row">
                        <ArtisanalTruckIcon size={18} style={{ flexShrink: 0 }} />
                        <span>Delivery charges confirmed at checkout</span>
                      </div>
                      <div className="perk-row">
                        <ArtisanalShieldIcon size={18} style={{ flexShrink: 0 }} />
                        <span>100% Secure Checkout via Razorpay</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Logistics Multi-Carrier Estimator (Phase 20D.9) */}
                <DeliveryEstimatorWidget
                  weightGrams={
                    cart.items.reduce((acc, it) => acc + (1000 * it.quantity), 0)
                  }
                  isBulk={
                    cart.items.reduce((acc, it) => acc + (1000 * it.quantity), 0) >= 5000
                  }
                />
              </aside>
            </div>
          )}

          {/* Bottom Mobile/Inline Checkout Bar */}
          {cart && cart.items.length > 0 && (
            <div className="cart-mobile-sticky-bar">
              <div className="mobile-bar-info">
                <span className="mobile-bar-label">Total Amount:</span>
                <span className="mobile-bar-total">{formatPrice(cart.subtotal, cart.currency)}</span>
              </div>
              <button
                className="btn-checkout-mobile"
                disabled={cart.items.length === 0 || loading || hasUnavailableItems || isGlobalBusy}
                onClick={() => { void navigate('/checkout'); }}
              >
                Proceed to Buy →
              </button>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .cart-page {
          min-height: 100vh;
          background: var(--color-bg);
          color: var(--color-text);
          font-family: var(--font-family-sans);
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 100vw;
          overflow-x: hidden;
          box-sizing: border-box;
        }

        .cart-main {
          flex: 1;
          padding: 2.5rem 1.5rem;
          width: 100%;
          box-sizing: border-box;
        }

        .cart-container {
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .cart-title-section {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .cart-heading {
          font-family: var(--font-family-display);
          font-size: clamp(1.75rem, 3vw, 2.25rem);
          font-weight: 800;
          margin: 0;
          color: #073327;
        }

        .cart-count-badge {
          background: rgba(196, 139, 40, 0.1);
          color: #7A5210;
          border: 1px solid rgba(196, 139, 40, 0.25);
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.85rem;
          font-weight: 700;
        }

        .cart-alert {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.875rem 1.25rem;
          border-radius: 14px;
          margin-bottom: 1.5rem;
          font-size: 0.95rem;
        }

        .cart-alert-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          width: 100%;
          flex-wrap: wrap;
        }

        .cart-alert--error {
          background: #fff1f2;
          color: #be123c;
          border: 1px solid #fecdd3;
        }

        .cart-alert--warning {
          background: #fffbeb;
          color: #b45309;
          border: 1px solid #fde68a;
        }

        .btn-remove-unavailable {
          background: #b45309;
          color: #ffffff;
          border: none;
          padding: 0.45rem 0.9rem;
          border-radius: 9999px;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: opacity var(--transition-fast), background var(--transition-fast);
        }

        .btn-remove-unavailable:hover:not(:disabled) {
          background: #92400e;
        }

        .btn-remove-unavailable:focus-visible {
          outline: 2px solid #073327;
          outline-offset: 2px;
        }

        .btn-remove-unavailable:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .cart-alert-dismiss {
          background: none;
          border: none;
          font-size: 1.1rem;
          cursor: pointer;
          color: inherit;
        }

        /* ── Delivery Info Banner ── */
        .cart-delivery-banner {
          background: linear-gradient(135deg, #FAF7F0 0%, #F5EDE0 100%);
          border-radius: 16px;
          border: 1.5px solid #E8DFD1;
          padding: 1.1rem 1.35rem;
          margin-bottom: 1.35rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.02);
        }

        .cart-delivery-banner-inner {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .cart-delivery-info {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }

        .cart-delivery-title {
          font-size: 0.95rem;
          font-weight: 700;
          color: #073327;
        }

        .cart-delivery-text {
          font-size: 0.825rem;
          color: #4A5B52;
          line-height: 1.45;
        }

        .cart-layout {
          display: grid;
          grid-template-columns: 1fr 360px;
          gap: 2.5rem;
          align-items: start;
        }

        @media (max-width: 900px) {
          .cart-layout {
            grid-template-columns: 1fr;
          }
        }

        .cart-items-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .cart-item-row {
          display: grid;
          grid-template-columns: 90px 1fr auto auto;
          gap: 1.5rem;
          align-items: center;
          padding: 1.35rem;
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF8F4 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 16px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.03);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        @media (max-width: 640px) {
          .cart-item-row {
            grid-template-columns: 76px 1fr;
            grid-template-areas:
              "thumb details"
              "qty total";
            gap: 0.85rem;
            padding: 1rem;
            align-items: center;
          }

          .item-thumbnail {
            grid-area: thumb;
            width: 76px;
            height: 76px;
          }

          .item-details {
            grid-area: details;
            min-width: 0;
          }

          .item-quantity-section {
            grid-area: qty;
            justify-self: start;
          }

          .item-total-section {
            grid-area: total;
            justify-self: end;
            align-items: flex-end;
            min-width: 0;
          }
        }

        @media (max-width: 400px) {
          .cart-item-row {
            padding: 0.75rem;
            gap: 0.65rem;
          }

          .quantity-stepper .qty-btn {
            width: 38px;
            height: 38px;
            min-width: 38px;
            min-height: 38px;
          }

          .quantity-stepper .qty-input {
            width: 38px;
            height: 38px;
            min-height: 38px;
          }
        }

        .cart-item-row:hover {
          border-color: #C48B28;
          box-shadow: 0 4px 14px rgba(196, 139, 40, 0.08);
        }

        .cart-item-row--unavailable {
          border-left: 4px solid var(--color-error-500);
          background: var(--color-error-50);
        }

        .item-thumbnail {
          width: 90px;
          height: 90px;
          border-radius: 12px;
          overflow: hidden;
          background: #F5F0E6;
          border: 1px solid #E8DFD1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .item-thumbnail img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .item-thumb-placeholder {
          font-size: 2rem;
        }

        .item-details {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .item-name {
          font-weight: 700;
          color: #073327;
          text-decoration: none;
          font-size: 1.05rem;
          transition: color 0.15s ease;
        }

        .item-name:hover {
          color: #C48B28;
        }

        .item-variant-info {
          display: flex;
          gap: 0.75rem;
          font-size: 0.85rem;
          color: #5C6E64;
        }

        .badge-unavailable {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--color-error-600);
          background: var(--color-error-50);
          border: 1px solid var(--color-error-200);
          padding: 0.15rem 0.5rem;
          border-radius: var(--radius-xs);
          width: fit-content;
          margin-top: 0.25rem;
        }

        .item-unit-price {
          font-size: 0.875rem;
          color: #5C6E64;
          margin-top: 0.25rem;
        }

        /* ── Quantity Stepper with 44px Touch Targets ── */
        .quantity-stepper {
          display: inline-flex;
          align-items: center;
          border: 1.5px solid #E8DFD1;
          border-radius: 9999px;
          background: #FFFFFF;
          overflow: hidden;
          position: relative;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
        }

        .qty-btn {
          width: 44px;
          height: 44px;
          min-width: 44px;
          min-height: 44px;
          border: none;
          background: transparent;
          font-size: 1.25rem;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #073327;
          transition: background var(--transition-fast), color var(--transition-fast);
        }

        .qty-btn:hover:not(:disabled) {
          background: #FAF6EE;
          color: #C48B28;
        }

        .qty-btn:focus-visible {
          outline: 2px solid #073327;
          outline-offset: -2px;
          z-index: 1;
        }

        .qty-btn:active:not(:disabled) {
          background: #F2E8D8;
        }

        .qty-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .qty-input {
          width: 48px;
          height: 44px;
          min-height: 44px;
          text-align: center;
          font-weight: 800;
          font-size: 1rem;
          font-family: inherit;
          border: none;
          border-left: 1px solid #E8DFD1;
          border-right: 1px solid #E8DFD1;
          background: #FFFFFF;
          color: #073327;
          padding: 0;
          margin: 0;
          -moz-appearance: textfield;
        }

        .qty-input::-webkit-outer-spin-button,
        .qty-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .qty-input:focus-visible {
          outline: 2px solid #073327;
          outline-offset: -2px;
          z-index: 1;
        }

        .qty-input:disabled {
          background: #FAF8F4;
          color: #9CA3AF;
          cursor: not-allowed;
        }

        .qty-loading-spinner {
          position: absolute;
          inset: 0;
          background: rgba(255, 255, 255, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-lg);
          z-index: 2;
        }

        .spinner-dot {
          width: 18px;
          height: 18px;
          border: 2px solid #E8DFD1;
          border-top-color: #073327;
          border-radius: 50%;
          animation: qtySpin 0.7s linear infinite;
        }

        @keyframes qtySpin {
          to { transform: rotate(360deg); }
        }

        .item-total-section {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.5rem;
          min-width: 90px;
        }

        .item-line-total {
          font-weight: 800;
          font-size: 1.15rem;
          color: #073327;
          font-family: var(--font-family-display);
        }

        .btn-remove-item {
          background: none;
          border: none;
          color: #BE123C;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0.4rem 0.5rem;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          transition: color var(--transition-fast), text-decoration var(--transition-fast);
        }

        .btn-remove-item:hover:not(:disabled) {
          text-decoration: underline;
          color: #9F1239;
        }

        .btn-remove-item:focus-visible {
          outline: 2px solid #073327;
          outline-offset: 2px;
          border-radius: var(--radius-sm);
        }

        .btn-remove-item:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .cart-footer-actions {
          margin-top: 1.5rem;
          display: flex;
          justify-content: flex-end;
        }

        .btn-text-danger {
          background: none;
          border: none;
          color: #BE123C;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0.5rem;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
        }

        .btn-text-danger:hover:not(:disabled) {
          text-decoration: underline;
        }

        .btn-text-danger:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .clear-confirm-bar {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: #FFF1F2;
          border: 1px solid #FECDD3;
          padding: 0.5rem 1rem;
          border-radius: 12px;
          font-size: 0.875rem;
          color: #BE123C;
        }

        .btn-danger-sm {
          background: #BE123C;
          color: #ffffff;
          border: none;
          padding: 0.35rem 0.75rem;
          border-radius: 9999px;
          cursor: pointer;
          font-weight: 700;
        }

        .btn-secondary-sm {
          background: #ffffff;
          border: 1px solid #E8DFD1;
          padding: 0.35rem 0.75rem;
          border-radius: 9999px;
          cursor: pointer;
          font-weight: 600;
        }

        .summary-card {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 18px;
          padding: 1.75rem;
          position: sticky;
          top: 5rem;
          box-shadow: 0 4px 16px rgba(0,0,0,0.03);
        }

        .summary-title {
          font-size: 1.25rem;
          font-weight: 800;
          margin: 0 0 1.25rem 0;
          padding-bottom: 1rem;
          border-bottom: 1.5px solid #E8DFD1;
        }

        .summary-line {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 1.1rem;
          font-weight: 700;
          margin-bottom: 1rem;
        }

        .summary-note {
          font-size: 0.85rem;
          color: #5C6E64;
          margin-bottom: 1.5rem;
          line-height: 1.45;
        }

        .summary-actions {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          width: 100%;
        }

        .btn-checkout {
          width: 100%;
          padding: 1.1rem 1.5rem;
          border-radius: 9999px !important;
          background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%) !important;
          color: #ffffff !important;
          border: 1.5px solid rgba(196, 139, 40, 0.4);
          font-weight: 700;
          font-size: 1.05rem;
          cursor: pointer !important;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          text-align: center;
          box-shadow: 0 4px 14px rgba(7, 51, 39, 0.25);
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          letter-spacing: 0.01em;
        }

        .btn-checkout:hover:not(:disabled) {
          background: linear-gradient(135deg, #05261D 0%, #073327 100%) !important;
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(7, 51, 39, 0.35);
        }

        .btn-checkout:active:not(:disabled) {
          transform: translateY(0);
          box-shadow: 0 2px 8px rgba(7, 51, 39, 0.2);
        }

        .btn-checkout:disabled {
          background: #9CA3AF !important;
          opacity: 0.6;
          cursor: not-allowed !important;
          box-shadow: none;
          transform: none;
        }

        .checkout-perks {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          background: rgba(250, 247, 240, 0.8);
          border: 1.5px dashed #E8DFD1;
          border-radius: 14px;
          padding: 0.85rem 1rem;
          margin-top: 0.25rem;
        }

        .perk-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.825rem;
          color: #4A5B52;
          font-weight: 500;
        }

        .cart-mobile-sticky-bar {
          display: none;
        }

        @media (max-width: 840px) {
          .cart-main {
            padding: 1.25rem 0.85rem !important;
          }

          .cart-main--has-sticky-bar {
            padding-bottom: calc(9rem + env(safe-area-inset-bottom, 0px));
          }

          .cart-mobile-sticky-bar {
            display: flex;
            position: fixed;
            bottom: calc(56px + env(safe-area-inset-bottom, 0px));
            left: 0;
            right: 0;
            background: rgba(255, 253, 249, 0.96);
            backdrop-filter: blur(12px);
            border-top: 1.5px solid #E8DFD1;
            padding: 0.85rem 1.25rem;
            box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.05);
            z-index: 50;
            justify-content: space-between;
            align-items: center;
          }

          .mobile-bar-info {
            display: flex;
            flex-direction: column;
          }

          .mobile-bar-label {
            font-size: 0.75rem;
            color: #5C6E64;
          }

          .mobile-bar-total {
            font-size: 1.15rem;
            font-weight: 800;
            color: #073327;
          }

          .btn-checkout-mobile {
            padding: 0.75rem 1.5rem;
            border-radius: 9999px;
            background: #073327;
            color: #ffffff;
            border: 1px solid rgba(196, 139, 40, 0.35);
            font-weight: 700;
            font-size: 0.95rem;
            cursor: pointer;
            box-shadow: 0 3px 10px rgba(7, 51, 39, 0.2);
          }

          .btn-checkout-mobile:disabled {
            background: #9CA3AF;
            opacity: 0.6;
            cursor: not-allowed;
          }
        }

        @media (max-width: 380px) {
          .cart-mobile-sticky-bar {
            padding: 0.65rem 0.75rem !important;
          }

          .btn-checkout-mobile {
            padding: 0.6rem 1rem !important;
            font-size: 0.85rem !important;
          }
        }

        .cart-empty-state {
          text-align: center;
          padding: 4rem 1.5rem;
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 20px;
          max-width: 520px;
          margin: 2rem auto;
          box-shadow: 0 4px 16px rgba(0,0,0,0.03);
        }

        .empty-icon {
          font-size: 3.5rem;
          margin-bottom: 1rem;
        }

        .cart-empty-state h2 {
          font-size: 1.5rem;
          margin: 0 0 0.5rem 0;
        }

        .cart-empty-state p {
          color: #5C6E64;
          margin: 0 0 1.5rem 0;
        }

        .btn-primary {
          display: inline-block;
          background: #073327;
          color: white;
          text-decoration: none;
          padding: 0.75rem 1.5rem;
          border-radius: 9999px;
          font-weight: 700;
          border: 1.5px solid rgba(196, 139, 40, 0.35);
          cursor: pointer;
          box-shadow: 0 3px 12px rgba(7, 51, 39, 0.18);
        }

        .cart-skeleton-row {
          height: 100px;
          background: var(--color-neutral-100);
          border-radius: var(--radius-xl);
          margin-bottom: 1rem;
          animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }

        /* ── Dark Mode Overrides for Cart Page ── */
        [data-theme='dark'] .cart-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] .cart-delivery-title {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .cart-delivery-text {
          color: #A3B899 !important;
        }

        [data-theme='dark'] .cart-item-row {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] .item-thumbnail {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .item-name {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .item-variant-info,
        [data-theme='dark'] .item-unit-price {
          color: #CAD6CF !important;
        }

        [data-theme='dark'] .item-line-total {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .quantity-stepper {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .quantity-stepper .qty-btn {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .quantity-stepper .qty-btn:hover {
          background: #143525 !important;
          color: #F3C55C !important;
        }

        [data-theme='dark'] .quantity-stepper .qty-input {
          background: #0A1C14 !important;
          border-left-color: #1B3C2D !important;
          border-right-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .summary-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4) !important;
        }

        [data-theme='dark'] .summary-title {
          color: #FAF6ED !important;
          border-bottom-color: #1B3C2D !important;
        }

        [data-theme='dark'] .summary-line {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .summary-note {
          color: #A3B899 !important;
        }

        [data-theme='dark'] .checkout-perks {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .perk-row {
          color: #CAD6CF !important;
        }

        [data-theme='dark'] .cart-mobile-sticky-bar {
          background: rgba(13, 34, 24, 0.96) !important;
          border-top-color: #1B3C2D !important;
        }

        [data-theme='dark'] .mobile-bar-label {
          color: #A3B899 !important;
        }

        [data-theme='dark'] .mobile-bar-total {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .cart-empty-state {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .cart-empty-state h2 {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .cart-empty-state p {
          color: #A3B899 !important;
        }
      `}</style>

      <Footer />
    </div>
  );
}
