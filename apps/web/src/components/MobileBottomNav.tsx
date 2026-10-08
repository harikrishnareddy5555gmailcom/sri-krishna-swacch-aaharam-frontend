import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCartSafe } from '../cart/CartContext.js';
import { useWishlist } from '../wishlist/WishlistContext.js';

export function MobileBottomNav(): React.ReactElement {
  const location = useLocation();
  const cartContext = useCartSafe();
  const itemCount = cartContext?.itemCount ?? 0;
  const { count: wishlistCount } = useWishlist();

  const isHome = location.pathname === '/';
  const isProducts = location.pathname.startsWith('/products');
  const isWishlist = location.pathname === '/wishlist';
  const isCart = location.pathname === '/cart';

  // Do not show bottom nav inside checkout or admin governance routes
  if (
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/admin') ||
    location.pathname === '/permissions'
  ) {
    return <></>;
  }

  return (
    <>
      <nav
        id="mobile-bottom-nav"
        aria-label="Mobile quick navigation"
        className="mobile-bottom-nav"
      >
        <div className="mobile-bottom-nav-inner">
          {/* Home */}
          <Link
            to="/"
            className={`mobile-nav-tab ${isHome ? 'mobile-nav-tab--active' : ''}`}
            aria-label="Home"
          >
            <div className="mobile-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill={isHome ? '#073327' : 'none'} stroke="currentColor" strokeWidth={isHome ? '2.2' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5L12 3l9 7.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20.5v-10z" />
                <path d="M9 22V12h6v10" />
              </svg>
            </div>
            <span className="mobile-nav-label">Home</span>
            {isHome && <span className="mobile-nav-active-dot" aria-hidden="true" />}
          </Link>

          {/* Shop */}
          <Link
            to="/products"
            className={`mobile-nav-tab ${isProducts ? 'mobile-nav-tab--active' : ''}`}
            aria-label="Shop Products"
          >
            <div className="mobile-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill={isProducts ? 'rgba(7,51,39,0.12)' : 'none'} stroke="currentColor" strokeWidth={isProducts ? '2.2' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
                {/* Bottle with natural oil drop */}
                <path d="M10 2h4M12 2v3M8 8a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8z" />
                <path d="M12 11c0 1.5-1 2-1 3a1 1 0 0 0 2 0c0-1-1-1.5-1-3z" fill={isProducts ? '#C48B28' : 'none'} stroke={isProducts ? '#C48B28' : 'currentColor'} />
              </svg>
            </div>
            <span className="mobile-nav-label">Shop</span>
            {isProducts && <span className="mobile-nav-active-dot" aria-hidden="true" />}
          </Link>

          {/* Categories */}
          <a
            href="/#category-showcase"
            className="mobile-nav-tab"
            aria-label="Categories"
          >
            <div className="mobile-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </div>
            <span className="mobile-nav-label">Categories</span>
          </a>

          {/* Wishlist */}
          <Link
            to="/wishlist"
            className={`mobile-nav-tab ${isWishlist ? 'mobile-nav-tab--active' : ''}`}
            aria-label={`Wishlist with ${wishlistCount} items`}
          >
            <div className="mobile-nav-icon mobile-nav-icon--badge">
              <svg width="20" height="20" viewBox="0 0 24 24" fill={isWishlist ? '#b83232' : 'none'} stroke={isWishlist ? '#b83232' : 'currentColor'} strokeWidth={isWishlist ? '2.2' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {wishlistCount > 0 && (
                <span className="mobile-nav-counter mobile-nav-counter--wishlist">
                  {wishlistCount}
                </span>
              )}
            </div>
            <span className="mobile-nav-label">Wishlist</span>
            {isWishlist && <span className="mobile-nav-active-dot" aria-hidden="true" />}
          </Link>

          {/* Cart */}
          <Link
            to="/cart"
            className={`mobile-nav-tab ${isCart ? 'mobile-nav-tab--active' : ''}`}
            aria-label={`Cart with ${itemCount} items`}
          >
            <div className="mobile-nav-icon mobile-nav-icon--badge">
              <svg width="20" height="20" viewBox="0 0 24 24" fill={isCart ? 'rgba(7,51,39,0.12)' : 'none'} stroke="currentColor" strokeWidth={isCart ? '2.2' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {itemCount > 0 && (
                <span className="mobile-nav-counter mobile-nav-counter--cart">
                  {itemCount}
                </span>
              )}
            </div>
            <span className="mobile-nav-label">Cart</span>
            {isCart && <span className="mobile-nav-active-dot" aria-hidden="true" />}
          </Link>
        </div>
      </nav>

      <style>{`
        .mobile-bottom-nav {
          display: none;
        }

        @media (max-width: 768px) {
          .mobile-bottom-nav {
            display: block;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 990;
            background: rgba(253, 251, 247, 0.96);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-top: 1.5px solid #E8DFD1;
            box-shadow: 0 -4px 20px rgba(180, 150, 100, 0.12);
            padding-bottom: max(0.4rem, env(safe-area-inset-bottom, 0px));
          }

          html[data-theme="dark"] .mobile-bottom-nav {
            background: rgba(7, 21, 14, 0.96);
            border-top: 1px solid rgba(196, 139, 40, 0.25);
            box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.5);
          }

          html[data-theme="dark"] .mobile-nav-tab {
            color: #8E9F95;
          }

          html[data-theme="dark"] .mobile-nav-tab:hover {
            color: #CAD6CF;
          }

          .mobile-bottom-nav-inner {
            display: flex;
            align-items: center;
            justify-content: space-around;
            height: 56px;
            max-width: 480px;
            margin: 0 auto;
            padding: 0 0.5rem;
          }

          .mobile-nav-tab {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-decoration: none;
            color: #616F66;
            font-size: 0.68rem;
            font-weight: 600;
            flex: 1;
            padding: 0.35rem 0;
            transition: color 0.18s ease, transform 0.18s ease;
            -webkit-tap-highlight-color: transparent;
          }

          .mobile-nav-tab:active {
            transform: scale(0.92);
          }

          .mobile-nav-tab--active {
            color: var(--brand-forest, #073327) !important;
            font-weight: 700;
          }

          html[data-theme="dark"] .mobile-nav-tab--active {
            color: #F3C55C !important;
          }

          .mobile-nav-active-dot {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background-color: var(--brand-gold, #C48B28);
            margin-top: 2px;
          }

          html[data-theme="dark"] .mobile-nav-active-dot {
            background-color: #F3C55C !important;
            box-shadow: 0 0 6px rgba(243, 197, 92, 0.6);
          }

          .mobile-nav-icon {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            margin-bottom: 2px;
          }

          .mobile-nav-label {
            letter-spacing: 0.01em;
            line-height: 1;
          }

          .mobile-nav-counter {
            position: absolute;
            top: -5px;
            right: -8px;
            min-width: 16px;
            height: 16px;
            padding: 0 4px;
            border-radius: 9999px;
            font-size: 0.6rem;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
          }

          .mobile-nav-counter--cart {
            background-color: var(--brand-gold, #C48B28);
          }

          .mobile-nav-counter--wishlist {
            background-color: #b83232;
          }

          /* Ensure pages don't get covered by the bottom bar */
          body {
            padding-bottom: calc(68px + env(safe-area-inset-bottom, 0px));
          }
        }
      `}</style>
    </>
  );
}

export default MobileBottomNav;
