import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { useCartSafe } from '../cart/CartContext.js';
import { useWishlist } from '../wishlist/WishlistContext.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { WishlistHeartIcon } from './BotanicalIcons.js';
import { BrandLogo } from './BrandLogo.js';
import { useTheme } from '../context/ThemeContext.js';
import { UserRole } from '@vishkaraa/types';

export interface HeaderProps {
  /** Target HTML ID for keyboard skip-to-content link (defaults to 'main-content') */
  skipTargetId?: string;
}

export function Header({ skipTargetId = 'main-content' }: HeaderProps = {}): React.ReactElement {
  const { user, logout } = useAuth();
  const cartContext = useCartSafe();
  const itemCount = cartContext?.itemCount ?? 0;
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [showAnnouncement, setShowAnnouncement] = useState(() => {
    try {
      return localStorage.getItem('sksa_announcement_dismissed') !== 'true';
    } catch {
      return true;
    }
  });

  const { theme, toggleTheme } = useTheme();

  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  const isHomeActive = location.pathname === '/';
  const isProductsActive = location.pathname.startsWith('/products');
  const isWishlistActive = location.pathname === '/wishlist';
  const isDashboardActive = location.pathname === '/dashboard';
  const isAdminActive = location.pathname.startsWith('/admin');

  // Handle Escape key for mobile menu & account dropdown
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          toggleButtonRef.current?.focus();
        }
        if (accountDropdownOpen) {
          setAccountDropdownOpen(false);
        }
        if (searchOpen) {
          setSearchOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, accountDropdownOpen, searchOpen]);

  // Click outside to close account dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountDropdownOpen(false);
      }
    };
    if (accountDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [accountDropdownOpen]);

  const handleLogout = async (): Promise<void> => {
    setMobileMenuOpen(false);
    setAccountDropdownOpen(false);
    try {
      await logout();
    } finally {
      navigate('/', { replace: true });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      void navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 'var(--z-sticky, 100)',
        backgroundColor: theme === 'dark' ? 'rgba(7, 21, 14, 0.95)' : 'rgba(253, 251, 247, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: theme === 'dark' ? '1.5px solid #1B3C2D' : '1.5px solid #E8DFD1',
        boxShadow: theme === 'dark' ? '0 2px 14px rgba(0, 0, 0, 0.45)' : '0 2px 14px rgba(180, 150, 100, 0.08)',
        transition: 'background-color 0.25s ease, border-color 0.25s ease',
      }}
    >
      {/* ── 1. Approved Announcement Bar ── */}
      {showAnnouncement && (
        <div
          className="announcement-bar animate-fade-in"
          role="region"
          aria-label="Store Announcement"
          style={{
            backgroundColor: 'var(--brand-forest, #073327)',
            color: '#ffffff',
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.03em',
            padding: '0.45rem 2.25rem 0.45rem 1rem',
            textAlign: 'center',
            position: 'relative',
            width: '100%',
            boxSizing: 'border-box',
            overflow: 'hidden',
            lineHeight: 1.35,
          }}
        >
          <span className="announcement-mobile-text">
            ✦ Pure Cold Pressed Oils &amp; Natural Foods • Macherla ✦
          </span>
          <span className="announcement-desktop-text">
            ✦ Pure Cold Pressed Oils &amp; Natural Foods • Trusted Quality Since 2019 • Opp to ICICI Bank, Macherla ✦
          </span>
          <button
            type="button"
            onClick={() => {
              setShowAnnouncement(false);
              try {
                localStorage.setItem('sksa_announcement_dismissed', 'true');
              } catch {}
            }}
            aria-label="Dismiss announcement"
            title="Dismiss announcement"
            style={{
              position: 'absolute',
              right: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'rgba(255, 255, 255, 0.85)',
              fontSize: '0.85rem',
              cursor: 'pointer',
              padding: '0.2rem 0.4rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-sm, 4px)',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Skip to Main Content Link for Keyboard Accessibility */}
      <a
        href={`#${skipTargetId}`}
        id="skip-to-content-link"
        className="skip-to-content-link"
      >
        Skip to main content
      </a>

      {/* ── 2. Primary Desktop & Mobile Header Bar ── */}
      <div
        className="container header-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '68px',
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '0 1rem',
          gap: 'clamp(0.5rem, 1.2vw, 1.25rem)',
          width: '100%',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Brand Logo & Name */}
        <Link
          to="/"
          id="nav-brand-logo"
          aria-label="Sri Krishna Swacch Aaharam - Home"
          style={{
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
            flexShrink: 1,
            minWidth: 0,
            maxWidth: 'calc(100vw - 155px)',
          }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <BrandLogo size={42} showText={true} />
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Primary desktop navigation"
          className="desktop-nav"
          style={{
            display: 'none',
            alignItems: 'center',
            gap: 'clamp(0.35rem, 0.9vw, 1rem)',
            flexShrink: 0,
          }}
        >
          <Link
            id="nav-home"
            to="/"
            aria-current={isHomeActive ? 'page' : undefined}
            className={`nav-link-pill ${isHomeActive ? 'nav-link-pill--active' : ''}`}
            style={{
              fontSize: '0.875rem',
              fontWeight: isHomeActive ? 700 : 500,
              color: isHomeActive ? '#073327' : 'var(--color-text)',
              textDecoration: 'none',
              padding: '0.4rem 0.85rem',
              borderRadius: '9999px',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap',
            }}
          >
            Home
          </Link>

          <Link
            id="nav-products"
            to="/products"
            aria-current={isProductsActive ? 'page' : undefined}
            className={`nav-link-pill ${isProductsActive ? 'nav-link-pill--active' : ''}`}
            style={{
              fontSize: '0.875rem',
              fontWeight: isProductsActive ? 700 : 500,
              color: isProductsActive ? '#073327' : 'var(--color-text)',
              textDecoration: 'none',
              padding: '0.4rem 0.85rem',
              borderRadius: '9999px',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap',
            }}
          >
            Shop Products
          </Link>

          <a
            id="nav-story"
            href="/#about-story"
            className="nav-link-pill"
            style={{
              fontSize: '0.875rem',
              fontWeight: 500,
              color: 'var(--color-text)',
              textDecoration: 'none',
              padding: '0.4rem 0.85rem',
              borderRadius: '9999px',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap',
            }}
          >
            Our Story
          </a>

          {isAdmin && (
            <Link
              id="nav-admin"
              to="/admin"
              aria-current={isAdminActive ? 'page' : undefined}
              className="nav-link-pill nav-admin-btn"
              style={{
                fontSize: '0.825rem',
                fontWeight: 700,
                color: '#ffffff',
                textDecoration: 'none',
                backgroundColor: '#073327',
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                letterSpacing: '0.02em',
                transition: 'all 0.2s ease',
                boxShadow: '0 2px 6px rgba(7, 51, 39, 0.2)',
              }}
            >
              Admin Portal
            </Link>
          )}
        </nav>

        {/* Full Header Search Overlay for Mobile Screens */}
        {searchOpen && (
          <div className="mobile-search-overlay-bar">
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <input
                type="search"
                autoFocus
                placeholder="Search oils, millets, natural foods..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="mobile-search-overlay-input"
              />
            </form>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="mobile-search-cancel-btn"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Right Actions: Search, Wishlist, Notifications, Cart, Account */}
        <div className="header-actions-group" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
          {/* Search Trigger (Desktop opens inline, Mobile opens overlay) */}
          <div style={{ position: 'relative' }} className="header-search-wrap">
            {searchOpen ? (
              <div className="search-form-desktop-only">
                <form onSubmit={handleSearchSubmit} style={{ display: 'flex', alignItems: 'center' }}>
                  <input
                    type="search"
                    autoFocus
                    placeholder="Search oils..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid #C48B28',
                      fontSize: '0.85rem',
                      width: '180px',
                      outline: 'none',
                      backgroundColor: '#FAF8F4',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    style={{
                      background: 'none',
                      border: 'none',
                      marginLeft: '0.25rem',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      color: '#073327',
                    }}
                  >
                    ✕
                  </button>
                </form>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search storefront"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--surface, #ffffff)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--color-text, #073327)',
                  transition: 'background-color 0.2s ease',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            )}
          </div>

          {/* Theme Toggle Button */}
          <button
            type="button"
            id="nav-theme-toggle"
            className="header-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--brand-forest, #073327)',
              transition: 'background-color 0.2s ease, transform 0.2s ease',
              flexShrink: 0,
            }}
          >
            {theme === 'dark' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          {/* Wishlist Link with Badge */}
          <Link
            id="nav-wishlist"
            to="/wishlist"
            className="header-wishlist-link hide-on-mobile-sm"
            aria-label={`View wishlist with ${wishlistCount} items`}
            aria-current={isWishlistActive ? 'page' : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: isWishlistActive ? 'rgba(239, 68, 68, 0.15)' : 'var(--surface, #ffffff)',
              color: isWishlistActive ? '#ef4444' : 'var(--color-text, #073327)',
              fontSize: '0.875rem',
              fontWeight: 500,
              textDecoration: 'none',
              border: isWishlistActive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--color-border)',
              transition: 'all 0.2s ease',
              flexShrink: 0,
            }}
          >
            <WishlistHeartIcon size={18} filled={wishlistCount > 0} color="currentColor" />
            <span className="wishlist-label hide-on-mobile">Wishlist</span>
            {wishlistCount > 0 && (
              <span
                id="nav-wishlist-count"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '18px',
                  height: '18px',
                  padding: '0 5px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: '#b83232',
                  color: '#ffffff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Notifications (if authenticated) */}
          {user && <NotificationBell />}

          {/* Cart Link with Bag SVG */}
          <Link
            id="nav-cart"
            to="/cart"
            aria-label={`View cart with ${itemCount} items`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: '#073327',
              color: '#ffffff',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              transition: 'opacity 0.2s ease',
              flexShrink: 0,
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="cart-label hide-on-mobile">Cart</span>
            <span
              id="nav-cart-count"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '20px',
                height: '20px',
                padding: '0 6px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#C48B28',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 800,
              }}
            >
              {itemCount}
            </span>
          </Link>

          {/* Account Dropdown Menu */}
          <div ref={accountMenuRef} style={{ position: 'relative' }} className="hide-on-mobile">
            {user ? (
              <div>
                <button
                  type="button"
                  id="nav-account-btn"
                  onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                  aria-expanded={accountDropdownOpen}
                  aria-label="Account Menu"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.45rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--surface, #ffffff)',
                    color: 'var(--color-text, #073327)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>{user.firstName || 'Account'}</span>
                  <span style={{ fontSize: '0.65rem', transform: accountDropdownOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
                </button>

                {accountDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: '210px',
                      backgroundColor: 'var(--surface, #ffffff)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px solid var(--color-border)',
                      boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
                      padding: '0.5rem 0',
                      zIndex: 100,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div style={{ padding: '0.5rem 1rem', borderBottom: '1px solid var(--color-border)', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      Signed in as <strong>{user.email}</strong>
                    </div>

                    <Link
                      id="nav-dashboard"
                      to="/dashboard"
                      onClick={() => setAccountDropdownOpen(false)}
                      style={{
                        padding: '0.6rem 1rem',
                        fontSize: '0.85rem',
                        color: isDashboardActive ? 'var(--brand-forest, #073327)' : 'var(--color-text)',
                        fontWeight: isDashboardActive ? 700 : 500,
                        textDecoration: 'none',
                      }}
                    >
                      Customer Dashboard
                    </Link>

                    <Link
                      to="/orders"
                      onClick={() => setAccountDropdownOpen(false)}
                      style={{
                        padding: '0.6rem 1rem',
                        fontSize: '0.85rem',
                        color: 'var(--color-text)',
                        textDecoration: 'none',
                      }}
                    >
                      My Orders
                    </Link>

                    <Link
                      to="/profile"
                      onClick={() => setAccountDropdownOpen(false)}
                      style={{
                        padding: '0.6rem 1rem',
                        fontSize: '0.85rem',
                        color: 'var(--color-text)',
                        textDecoration: 'none',
                      }}
                    >
                      Profile &amp; Security
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountDropdownOpen(false)}
                        style={{
                          padding: '0.6rem 1rem',
                          fontSize: '0.85rem',
                          color: 'var(--brand-forest, #073327)',
                          fontWeight: 700,
                          textDecoration: 'none',
                          borderTop: '1px solid var(--color-border)',
                        }}
                      >
                        Admin Portal →
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      style={{
                        textAlign: 'left',
                        padding: '0.6rem 1rem',
                        fontSize: '0.85rem',
                        color: '#dc2626',
                        background: 'none',
                        border: 'none',
                        borderTop: '1px solid var(--color-border)',
                        cursor: 'pointer',
                        fontWeight: 500,
                      }}
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Link
                  id="header-nav-login"
                  to="/login"
                  style={{
                    padding: '0.45rem 0.95rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: 'var(--color-text, #073327)',
                    textDecoration: 'none',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--surface, #ffffff)',
                  }}
                >
                  Login
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            ref={toggleButtonRef}
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-drawer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              border: theme === 'dark' ? '1px solid #1B3C2D' : '1px solid var(--color-border)',
              backgroundColor: theme === 'dark' ? '#0D2218' : '#ffffff',
              fontSize: '1.25rem',
              cursor: 'pointer',
              color: theme === 'dark' ? '#FAF6ED' : '#073327',
            }}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* ── 3. Mobile Navigation Drawer ── */}
      {mobileMenuOpen && (
        <nav
          id="mobile-drawer"
          aria-label="Mobile navigation"
          style={{
            borderTop: theme === 'dark' ? '1.5px solid #1B3C2D' : '1.5px solid #E8DFD1',
            background: theme === 'dark'
              ? 'linear-gradient(180deg, #07150E 0%, #0D2218 100%)'
              : 'linear-gradient(180deg, #FFFDF9 0%, #FAF6EE 100%)',
            padding: '1.25rem 1.25rem 2.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            boxShadow: theme === 'dark' ? '0 16px 36px rgba(0, 0, 0, 0.6)' : '0 16px 36px rgba(180, 150, 100, 0.16)',
            maxHeight: 'calc(100vh - 110px)',
            overflowY: 'auto',
          }}
        >
          {/* Section: Main Explore */}
          <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8F5E15', padding: '0.25rem 0.5rem 0.15rem' }}>
            Explore
          </span>

          <Link
            id="mobile-nav-home"
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: isHomeActive ? 700 : 500,
              color: isHomeActive ? 'var(--brand-forest, #073327)' : 'var(--color-text, #1F2923)',
              backgroundColor: isHomeActive ? 'rgba(7, 51, 39, 0.15)' : 'transparent',
              borderLeft: isHomeActive ? '3px solid #C48B28' : '3px solid transparent',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill={isHomeActive ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 10.5L12 3l9 7.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20.5v-10z" />
              <path d="M9 22V12h6v10" />
            </svg>
            <span>Home</span>
          </Link>

          <Link
            id="mobile-nav-products"
            to="/products"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: isProductsActive ? 700 : 500,
              color: isProductsActive ? 'var(--brand-forest, #073327)' : 'var(--color-text, #1F2923)',
              backgroundColor: isProductsActive ? 'rgba(7, 51, 39, 0.15)' : 'transparent',
              borderLeft: isProductsActive ? '3px solid #C48B28' : '3px solid transparent',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 2h4M12 2v3M8 8a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8z" />
              <circle cx="12" cy="14" r="1.5" fill="#C48B28" />
            </svg>
            <span>Shop Products</span>
          </Link>

          <a
            id="mobile-nav-story"
            href="/#about-story"
            onClick={() => setMobileMenuOpen(false)}
            className="mobile-nav-link"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: 500,
              color: 'var(--color-text, #1F2923)',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span>Our Story</span>
          </a>

          <div style={{ height: '1px', backgroundColor: 'var(--color-border, #EBE2D5)', margin: '0.4rem 0' }} />

          {/* Section: Saved & Orders */}
          <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8F5E15', padding: '0.25rem 0.5rem 0.15rem' }}>
            Customer Services
          </span>

          <Link
            to="/wishlist"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: isWishlistActive ? 700 : 500,
              color: isWishlistActive ? '#b83232' : 'var(--color-text, #1F2923)',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <WishlistHeartIcon size={18} filled={wishlistCount > 0} color="currentColor" />
              <span>My Wishlist</span>
            </div>
            {wishlistCount > 0 && (
              <span
                style={{
                  backgroundColor: '#b83232',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontWeight: 'bold',
                }}
              >
                {wishlistCount}
              </span>
            )}
          </Link>

          {user && (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  fontWeight: isDashboardActive ? 700 : 500,
                  color: isDashboardActive ? 'var(--brand-forest, #073327)' : 'var(--color-text, #1F2923)',
                  backgroundColor: isDashboardActive ? 'rgba(7, 51, 39, 0.15)' : 'transparent',
                  textDecoration: 'none',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span>Customer Dashboard</span>
              </Link>

              <Link
                to="/orders"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  fontWeight: 500,
                  color: 'var(--color-text, #1F2923)',
                  textDecoration: 'none',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span>My Orders</span>
              </Link>

              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  fontWeight: 500,
                  color: 'var(--color-text, #1F2923)',
                  textDecoration: 'none',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Profile &amp; Security</span>
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                fontSize: '0.95rem',
                fontWeight: 700,
                color: 'var(--brand-forest, #073327)',
                backgroundColor: 'rgba(196, 139, 40, 0.12)',
                border: '1px solid rgba(196, 139, 40, 0.3)',
                textDecoration: 'none',
              }}
            >
              <span>🛡️</span>
              <span>Admin Portal</span>
            </Link>
          )}

          <div style={{ height: '1px', backgroundColor: 'var(--color-border, #EBE2D5)', margin: '0.4rem 0' }} />

          {/* Mobile Theme Toggle */}
          <button
            type="button"
            id="mobile-nav-theme-toggle"
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              fontSize: '0.95rem',
              fontWeight: 500,
              color: 'var(--color-text, #1F2923)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
            }}
          >
            <span>Appearance</span>
            <span style={{ fontSize: '0.85rem', color: '#8F5E15', fontWeight: 700 }}>
              {theme === 'dark' ? '🌙 Dark' : '☀️ Warm Ivory'}
            </span>
          </button>

          {/* Authentication Actions */}
          <div style={{ marginTop: '0.5rem' }}>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  textAlign: 'center',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#dc2626',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  padding: '0.65rem 1rem',
                  transition: 'all 0.15s ease',
                }}
              >
                Sign Out
              </button>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    color: '#ffffff',
                    background: 'linear-gradient(145deg, #073327 0%, #0E4836 100%)',
                    borderRadius: '10px',
                    padding: '0.65rem 1rem',
                    textDecoration: 'none',
                    boxShadow: '0 2px 6px rgba(7, 51, 39, 0.25)',
                  }}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    color: '#073327',
                    backgroundColor: '#FFFDF9',
                    border: '1.5px solid #C48B28',
                    borderRadius: '10px',
                    padding: '0.65rem 1rem',
                    textDecoration: 'none',
                  }}
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}

      <style>{`
        .announcement-mobile-text {
          display: none;
        }
        .announcement-desktop-text {
          display: inline;
        }
        @media (max-width: 680px) {
          .announcement-mobile-text {
            display: inline;
            font-size: 0.725rem;
          }
          .announcement-desktop-text {
            display: none;
          }
        }
        .nav-link-pill {
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          border: 1.5px solid transparent !important;
          position: relative;
        }
        .nav-link-pill:hover {
          background-color: #F4ECE1 !important;
          color: #073327 !important;
          border-color: #C48B28 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(196, 139, 40, 0.2) !important;
        }
        .nav-link-pill--active {
          background: linear-gradient(135deg, #073327 0%, #0E4836 100%) !important;
          color: #FFFDF9 !important;
          font-weight: 700 !important;
          border-color: #C48B28 !important;
          box-shadow: 0 4px 14px rgba(7, 51, 39, 0.25) !important;
        }
        .nav-admin-btn:hover {
          background: linear-gradient(135deg, #0E4836 0%, #165E47 100%) !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 14px rgba(7, 51, 39, 0.3) !important;
        }
        .mobile-nav-link:hover {
          background-color: #F4ECE1 !important;
          color: #073327 !important;
          transform: translateX(3px);
        }
        @media (min-width: 1024px) {
          .desktop-nav {
            display: flex !important;
            gap: clamp(0.35rem, 0.9vw, 1.15rem) !important;
          }
          .mobile-menu-btn {
            display: none !important;
          }
        }
        @media (max-width: 1240px) {
          .nav-admin-btn {
            display: none !important;
          }
        }
        @media (max-width: 1200px) {
          .wishlist-label {
            display: none !important;
          }
        }
        @media (max-width: 1100px) {
          .cart-label {
            display: none !important;
          }
        }
        @media (max-width: 1023px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-btn {
            display: flex !important;
          }
          .hide-on-mobile {
            display: none !important;
          }
        }
        @media (max-width: 820px) {
          .hide-on-mobile-sm {
            display: none !important;
          }
        }
        .mobile-search-overlay-bar {
          display: none;
        }
        @media (max-width: 768px) {
          .header-container {
            padding: 0 0.5rem !important;
            height: 58px !important;
            gap: 0.25rem !important;
            max-width: 100vw !important;
            box-sizing: border-box !important;
            overflow-x: hidden !important;
          }
          .search-form-desktop-only {
            display: none !important;
          }
          .mobile-search-overlay-bar {
            display: flex !important;
            position: absolute !important;
            inset: 0 !important;
            background: var(--surface, #FFFFFF) !important;
            z-index: 100 !important;
            align-items: center !important;
            padding: 0 0.75rem !important;
            gap: 0.5rem !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08) !important;
          }
          .mobile-search-overlay-input {
            width: 100% !important;
            padding: 0.45rem 0.85rem !important;
            border-radius: 9999px !important;
            border: 1.5px solid #C48B28 !important;
            font-size: 0.85rem !important;
            outline: none !important;
            background-color: var(--color-bg, #FAF8F4) !important;
            color: var(--color-text, #073327) !important;
            box-sizing: border-box !important;
          }
          .mobile-search-cancel-btn {
            background: none !important;
            border: none !important;
            padding: 0.35rem 0.6rem !important;
            cursor: pointer !important;
            font-size: 0.825rem !important;
            font-weight: 700 !important;
            color: var(--color-text, #073327) !important;
            white-space: nowrap !important;
          }
          .header-actions-group {
            gap: 0.3rem !important;
            flex-shrink: 0 !important;
          }
          #nav-theme-toggle {
            display: none !important;
          }
          .mobile-menu-btn {
            width: 36px !important;
            height: 36px !important;
            min-width: 36px !important;
            min-height: 36px !important;
            font-size: 1.15rem !important;
            flex-shrink: 0 !important;
            margin-left: 2px !important;
          }
          #nav-cart {
            padding: 0.38rem 0.55rem !important;
            gap: 0.25rem !important;
          }
        }
      `}</style>
    </header>
  );
}
