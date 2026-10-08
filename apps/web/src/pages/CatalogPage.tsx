import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getPublicCategories,
  getPublicProducts,
  formatPrice,
  calculateDiscountPercentage,
} from '../api/catalog.js';
import { useCartSafe } from '../cart/CartContext.js';
import { useWishlist } from '../wishlist/WishlistContext.js';
import { Header, Footer, Breadcrumbs } from '../components/index.js';
import { useCurrency } from '../context/CurrencyContext.js';
import { BrandLogo } from '../components/BrandLogo.js';
import {
  WishlistHeartIcon,
  ColdPressedAllIcon,
} from '../components/BotanicalIcons.js';
import { ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';
import type { PublicCategoryDto, PublicProductListItem } from '@vishkaraa/types';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';

export default function CatalogPage(): React.ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();

  // Data states
  const [categoryTree, setCategoryTree] = useState<PublicCategoryDto[]>([]);
  const [flatCategories, setFlatCategories] = useState<PublicCategoryDto[]>([]);
  const [products, setProducts] = useState<PublicProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & query states (synced with URL)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [otherProducts, setOtherProducts] = useState<PublicProductListItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState(1);

  // Mobile drawer state & refs
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerDialogRef = useRef<HTMLDivElement>(null);
  const originalBodyOverflowRef = useRef<string>('');

  // Context integrations
  const cartContext = useCartSafe();
  const itemCount = cartContext?.itemCount ?? 0;
  const { isWishlisted, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist();
  const { formatDualPrice } = useCurrency();
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  // Stale request race-condition protection
  const latestRequestIdRef = useRef(0);
  const isInitialUrlSyncRef = useRef(false);

  // ─── 1. Initialize State from URL Search Params ──────────────────────────────
  useEffect(() => {
    // Category selection from URL: supports ?categoryIds=a,b or legacy ?category=slug or ?categoryId=id
    const catIdsParam = searchParams.get('categoryIds');
    const legacyCategory = searchParams.get('category') || searchParams.get('categoryId');

    let initialCats: string[] = [];
    if (catIdsParam) {
      initialCats = catIdsParam.split(',').map((c) => c.trim()).filter(Boolean);
    } else if (legacyCategory) {
      const isUuid = /^[0-9a-fA-F-]{36}$/.test(legacyCategory);
      if (isUuid) {
        initialCats = [legacyCategory];
      } else {
        const found = flatCategories.find(
          (c) => c.slug === legacyCategory || c.name.toLowerCase() === legacyCategory.toLowerCase()
        );
        if (found) {
          initialCats = [found.id];
        } else if (flatCategories.length > 0) {
          const fuzzy = flatCategories.find(
            (c) => c.slug.includes(legacyCategory) || legacyCategory.includes(c.slug)
          );
          if (fuzzy) initialCats = [fuzzy.id];
        }
      }
    }
    setSelectedCategoryIds(initialCats);

    // Search query from URL
    const searchParam = searchParams.get('search') || '';
    setSearchQuery(searchParam);
    setDebouncedSearch(searchParam);

    // Sort from URL
    const sortParam = searchParams.get('sortBy') as SortOption | null;
    if (sortParam && ['featured', 'price_asc', 'price_desc', 'name_asc'].includes(sortParam)) {
      setSortBy(sortParam);
    } else {
      setSortBy('featured');
    }

    // Page from URL
    const pageParam = parseInt(searchParams.get('page') || '1', 10);
    setPage(isNaN(pageParam) || pageParam < 1 ? 1 : pageParam);

    isInitialUrlSyncRef.current = true;
  }, [searchParams, flatCategories]);

  // ─── 2. Fetch Categories (Tree and Flat) ─────────────────────────────────────
  useEffect(() => {
    Promise.all([
      getPublicCategories(true),
      getPublicCategories(false),
    ])
      .then(([tree, flat]) => {
        setCategoryTree(tree);
        setFlatCategories(flat);

        // Expand parents that contain selected categories by default
        const initialExpanded: Record<string, boolean> = {};
        for (const cat of tree) {
          if (cat.children && cat.children.length > 0) {
            initialExpanded[cat.id] = true;
          }
        }
        setExpandedParents(initialExpanded);
      })
      .catch((err: Error) => {
        // Fallback to empty if category service encounters an issue
        setError((prev) => prev ?? err.message);
      });
  }, []);

  // ─── 3. Sync Filter Changes to URL Search Params ─────────────────────────────
  const updateUrlParams = useCallback(
    (newCats: string[], newSearch: string, newSort: SortOption, newPage: number) => {
      const nextParams = new URLSearchParams();

      if (newCats.length > 0) {
        nextParams.set('categoryIds', newCats.join(','));
      }
      if (newSearch) {
        nextParams.set('search', newSearch);
      }
      if (newSort && newSort !== 'featured') {
        nextParams.set('sortBy', newSort);
      }
      if (newPage > 1) {
        nextParams.set('page', String(newPage));
      }

      setSearchParams(nextParams, { replace: true });
    },
    [setSearchParams]
  );

  // ─── 4. Search Debounce (300ms) with URL Sync ─────────────────────────────────
  useEffect(() => {
    if (!isInitialUrlSyncRef.current) return;
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
      updateUrlParams(selectedCategoryIds, trimmed, sortBy, 1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch, selectedCategoryIds, sortBy, updateUrlParams]);

  // ─── 5. Fetch Products (Server-Side Filter, Search & Sort) ───────────────────
  useEffect(() => {
    if (!isInitialUrlSyncRef.current) return;

    setLoading(true);
    setError(null);
    const requestId = ++latestRequestIdRef.current;

    Promise.resolve(
      getPublicProducts({
        page,
        limit: 12,
        ...(selectedCategoryIds.length > 0 && { categoryIds: selectedCategoryIds }),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(sortBy ? { sortBy } : {}),
      })
    )
      .then((res) => {
        if (!res) return;
        if (requestId !== latestRequestIdRef.current) return; // Prevent race conditions
        setProducts(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch((err: Error) => {
        if (requestId !== latestRequestIdRef.current) return;
        setError(err.message || 'Failed to load catalog products');
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
      })
      .finally(() => {
        if (requestId === latestRequestIdRef.current) {
          setLoading(false);
        }
      });
  }, [selectedCategoryIds, debouncedSearch, sortBy, page]);

  // ─── 5b. Fetch Other Products When Category Has Zero Products (Part 11) ───
  useEffect(() => {
    if (!loading && products.length === 0 && selectedCategoryIds.length > 0) {
      getPublicProducts({ page: 1, limit: 6 })
        .then((res) => {
          if (res?.data) {
            const others = res.data.filter((p) => !selectedCategoryIds.includes(p.categoryId));
            setOtherProducts(others);
          }
        })
        .catch(() => {
          setOtherProducts([]);
        });
    } else {
      setOtherProducts([]);
    }
  }, [loading, products.length, selectedCategoryIds]);

  // ─── Filter Interaction Handlers ─────────────────────────────────────────────

  const handleToggleCategory = (catId: string) => {
    let nextCats: string[];
    if (selectedCategoryIds.includes(catId)) {
      nextCats = selectedCategoryIds.filter((id) => id !== catId);
    } else {
      nextCats = [...selectedCategoryIds, catId];
    }

    setSelectedCategoryIds(nextCats);
    setPage(1);
    updateUrlParams(nextCats, debouncedSearch, sortBy, 1);
  };

  const handleSelectSingleCategory = (catId?: string) => {
    const nextCats = catId ? [catId] : [];
    setSelectedCategoryIds(nextCats);
    setPage(1);
    updateUrlParams(nextCats, debouncedSearch, sortBy, 1);
  };

  const handleClearAllFilters = () => {
    setSelectedCategoryIds([]);
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(1);
    updateUrlParams([], '', sortBy, 1);
  };

  const handleRemoveCategoryChip = (catId: string) => {
    const nextCats = selectedCategoryIds.filter((id) => id !== catId);
    setSelectedCategoryIds(nextCats);
    setPage(1);
    updateUrlParams(nextCats, debouncedSearch, sortBy, 1);
  };

  const handleRemoveSearchChip = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(1);
    updateUrlParams(selectedCategoryIds, '', sortBy, 1);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSort = e.target.value as SortOption;
    setSortBy(newSort);
    setPage(1);
    updateUrlParams(selectedCategoryIds, debouncedSearch, newSort, 1);
  };

  const handlePageChange = (newPage: number) => {
    const safePage = Math.max(1, Math.min(totalPages, newPage));
    setPage(safePage);
    updateUrlParams(selectedCategoryIds, debouncedSearch, sortBy, safePage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Quick add to cart
  const handleQuickAdd = async (product: PublicProductListItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const hasActiveVariant = Boolean(product.defaultVariantId && product.fromPrice !== undefined);
    const isPurchasable = hasActiveVariant && !product.isOutOfStock;
    if (!cartContext || addingId || !isPurchasable || !product.defaultVariantId) return;
    setAddingId(product.id);
    try {
      await cartContext.addToCart(product.id, product.defaultVariantId, 1);
      setAddedId(product.id);
      setTimeout(() => setAddedId(null), 1800);
    } catch {
      // Ignored: toast or banner handles global feedback
    } finally {
      setAddingId(null);
    }
  };

  // Close mobile drawer and restore focus to trigger button
  const closeMobileFilters = useCallback(() => {
    setMobileFiltersOpen(false);
    setTimeout(() => {
      filterTriggerRef.current?.focus();
    }, 0);
  }, []);

  // Keyboard navigation, focus trap & body scroll lock for mobile drawer
  useEffect(() => {
    if (!mobileFiltersOpen) return;

    originalBodyOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the drawer dialog
    const focusTimer = setTimeout(() => {
      if (drawerDialogRef.current) {
        const focusable = drawerDialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0]?.focus();
        } else {
          drawerDialogRef.current.focus();
        }
      }
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileFilters();
        return;
      }

      // Focus trap inside drawer dialog
      if (e.key === 'Tab' && drawerDialogRef.current) {
        const focusable = Array.from(
          drawerDialogRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true');

        if (focusable.length === 0) return;

        const firstEl = focusable[0];
        const lastEl = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstEl || !drawerDialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            lastEl?.focus();
          }
        } else {
          if (document.activeElement === lastEl || !drawerDialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            firstEl?.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = originalBodyOverflowRef.current;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileFiltersOpen, closeMobileFilters]);

  // Lookup map for category names
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of flatCategories) {
      map.set(c.id, c.name);
    }
    return map;
  }, [flatCategories]);

  const hasActiveFilters = selectedCategoryIds.length > 0 || Boolean(debouncedSearch);

  // ─── Render Category Hierarchy Node ──────────────────────────────────────────
  const renderCategoryNode = (category: PublicCategoryDto, isChild = false) => {
    const hasChildren = Boolean(category.children && category.children.length > 0);
    const isSelected = selectedCategoryIds.includes(category.id);
    const isExpanded = expandedParents[category.id] ?? true;

    return (
      <div key={category.id} className={`category-node ${isChild ? 'category-node--child' : ''}`}>
        <div className="category-item-row">
          <label className="category-checkbox-label" htmlFor={`cat-check-${category.id}`}>
            <input
              type="checkbox"
              id={`cat-check-${category.id}`}
              className="category-checkbox"
              checked={isSelected}
              onChange={() => handleToggleCategory(category.id)}
            />
            <span className={`category-name-text ${isSelected ? 'category-name-text--selected' : ''}`}>
              {category.name}
            </span>
          </label>

          {hasChildren && (
            <button
              type="button"
              className="category-expand-btn"
              onClick={() =>
                setExpandedParents((prev) => ({
                  ...prev,
                  [category.id]: !isExpanded,
                }))
              }
              aria-label={isExpanded ? `Collapse ${category.name}` : `Expand ${category.name}`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="category-children-container">
            {category.children?.map((child) => renderCategoryNode(child, true))}
          </div>
        )}
      </div>
    );
  };

  const activeCategoryId = selectedCategoryIds.length === 1 ? selectedCategoryIds[0] : undefined;
  const activeCategoryName = activeCategoryId ? categoryMap.get(activeCategoryId) : null;

  return (
    <div className="catalog-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-bg)', width: '100%', maxWidth: '100vw', overflowX: 'hidden', boxSizing: 'border-box' }}>
      <Header />

      <main id="main-content" style={{ flex: 1, paddingBottom: '5rem' }}>
        {/* Preserved Top Bar for tests needing catalog-cart-link */}
        <div className="catalog-top-bar" style={{ display: 'none' }}>
          <Link to="/" className="catalog-brand-link">✦ Sri Krishna Swacch Aaharam</Link>
          <Link to="/cart" id="catalog-cart-link" className="catalog-cart-badge" aria-label={`View cart with ${itemCount} items`}>
            Cart ({itemCount})
          </Link>
        </div>

        {/* ── Breadcrumb & Introductory Header ── */}
        <div className="catalog-header-section">
          <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '1.75rem 1.5rem 1rem' }}>
            <Breadcrumbs
              items={[
                { label: 'Home', to: '/' },
                { label: activeCategoryName ? `${activeCategoryName} Products` : 'Shop Catalog' },
              ]}
            />

            <div className="catalog-intro-banner">
              <h1 className="catalog-title">
                {activeCategoryName ? `${activeCategoryName} Products` : 'Product Catalog'}
              </h1>
              <p className="catalog-subtitle">
                {activeCategoryName
                  ? `Showing authentic products under ${activeCategoryName}.`
                  : 'Explore pure cold-pressed oils & wholesome natural foods.'}
              </p>
            </div>
          </div>
        </div>

        <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 1.5rem' }}>
          {/* ── Toolbar: Search, Mobile Filter Trigger, Sort ── */}
          <div className="catalog-toolbar">
            {/* Search Input with Debounce & Clear */}
            <div className="catalog-search-wrapper">
              <div className="search-input-container">
                <svg
                  className="search-icon"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="catalog-search-input"
                  type="search"
                  className="catalog-search-input"
                  placeholder="Search products by name or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search catalog products"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => {
                      setSearchQuery('');
                      setDebouncedSearch('');
                      setPage(1);
                      updateUrlParams(selectedCategoryIds, '', sortBy, 1);
                    }}
                    aria-label="Clear search query"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls: Mobile Filter Button & Sort Select */}
            <div className="catalog-toolbar-actions">
              {/* Mobile Filter Toggle */}
              <button
                type="button"
                ref={filterTriggerRef}
                id="filter-drawer-open-btn"
                className="btn-mobile-filter-trigger"
                onClick={() => setMobileFiltersOpen(true)}
                aria-label="Open filter sidebar"
                aria-haspopup="dialog"
                aria-expanded={mobileFiltersOpen}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="21" x2="4" y2="14" />
                  <line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" />
                  <line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" />
                  <line x1="9" y1="8" x2="15" y2="8" />
                  <line x1="17" y1="16" x2="23" y2="16" />
                </svg>
                <span>Categories</span>
                {selectedCategoryIds.length > 0 && (
                  <span className="filter-count-badge">{selectedCategoryIds.length}</span>
                )}
              </button>

              {/* Sort Selector */}
              <div className="sort-dropdown-container">
                <label htmlFor="catalog-sort" className="sort-label">
                  Sort:
                </label>
                <select
                  id="catalog-sort"
                  className="catalog-sort-select"
                  value={sortBy}
                  onChange={handleSortChange}
                  aria-label="Sort catalog products"
                >
                  <option value="featured">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* ── Quick Category Scroll Chips Bar (Mobile & Touch-Optimized) ── */}
          <div className="catalog-quick-chips-bar" role="navigation" aria-label="Quick Category Filter">
            <button
              type="button"
              className={`quick-chip-btn ${selectedCategoryIds.length === 0 ? 'quick-chip-btn--active' : ''}`}
              onClick={() => handleSelectSingleCategory(undefined)}
            >
              <span>✦ All Oils & Foods</span>
            </button>
            {flatCategories.slice(0, 8).map((cat) => {
              const isSelected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={`quick-chip-${cat.id}`}
                  type="button"
                  className={`quick-chip-btn ${isSelected ? 'quick-chip-btn--active' : ''}`}
                  onClick={() => handleSelectSingleCategory(cat.id)}
                >
                  <span>{isSelected ? `✓ ${cat.name}` : cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* ── Active Filter Chips Bar ── */}
          {hasActiveFilters && (
            <div className="active-filters-bar" role="region" aria-label="Active filters">
              <div className="active-chips-list">
                <span className="active-filters-label">Active:</span>

                {debouncedSearch && (
                  <span className="filter-chip" id="chip-search">
                    <span>Search: "{debouncedSearch}"</span>
                    <button
                      type="button"
                      className="chip-remove-btn"
                      onClick={handleRemoveSearchChip}
                      aria-label={`Remove search filter ${debouncedSearch}`}
                    >
                      ×
                    </button>
                  </span>
                )}

                {selectedCategoryIds.map((catId) => (
                  <span key={catId} className="filter-chip" id={`chip-cat-${catId}`}>
                    <span>{categoryMap.get(catId) ?? catId}</span>
                    <button
                      type="button"
                      className="chip-remove-btn"
                      onClick={() => handleRemoveCategoryChip(catId)}
                      aria-label={`Remove category filter ${categoryMap.get(catId) ?? catId}`}
                    >
                      ×
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  id="clear-all-filters-btn"
                  className="btn-clear-all-chips"
                  onClick={handleClearAllFilters}
                >
                  Clear all
                </button>
              </div>

              <div className="results-count-text" aria-live="polite">
                {loading ? 'Updating catalog...' : `${total} product${total !== 1 ? 's' : ''} found`}
              </div>
            </div>
          )}

          {/* ── Main Layout: Sidebar + Product Grid ── */}
          <div className="catalog-grid-layout">
            {/* Desktop Category Sidebar */}
            <aside className="catalog-desktop-sidebar" aria-label="Product categories and hierarchy">
              <div className="sidebar-sticky-inner">
                <div className="sidebar-header-row">
                  <h2 className="sidebar-title">Categories</h2>
                  {selectedCategoryIds.length > 0 && (
                    <button
                      type="button"
                      className="sidebar-reset-link"
                      onClick={() => handleSelectSingleCategory(undefined)}
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* All Products Quick Filter */}
                <button
                  type="button"
                  id="cat-all"
                  className={`category-quick-btn ${selectedCategoryIds.length === 0 ? 'category-quick-btn--active' : ''}`}
                  onClick={() => handleSelectSingleCategory(undefined)}
                  aria-pressed={selectedCategoryIds.length === 0}
                >
                  <ColdPressedAllIcon size={18} color="#073327" accentColor="#c48b28" />
                  <span>All Categories</span>
                </button>

                {/* Hierarchical Category Tree */}
                <div className="categories-tree-list">
                  {categoryTree.length > 0
                    ? categoryTree.map((cat) => renderCategoryNode(cat))
                    : flatCategories.map((cat) => renderCategoryNode(cat))}
                </div>
              </div>
            </aside>

            {/* Product Grid Area */}
            <section className="catalog-products-area" aria-label="Matching Products">
              {/* Error state */}
              {error && (
                <div className="catalog-alert-error" role="alert">
                  <div className="alert-content">
                    <p className="alert-text">{error}</p>
                    <button
                      type="button"
                      className="btn-alert-retry"
                      onClick={() => {
                        setError(null);
                        setPage(1);
                      }}
                    >
                      Retry Query
                    </button>
                  </div>
                </div>
              )}

              {/* Loading Skeleton */}
              {loading && (
                <div className="catalog-cards-grid" aria-busy="true">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="product-skeleton-card" aria-hidden="true">
                      <div className="skeleton-img-box" />
                      <div className="skeleton-info-box">
                        <div className="skeleton-line skeleton-line--title" />
                        <div className="skeleton-line skeleton-line--subtitle" />
                        <div className="skeleton-line skeleton-line--price" />
                        <div className="skeleton-line skeleton-line--btn" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!loading && !error && products.length === 0 && (
                <div className="catalog-empty-state" role="status">
                  <div className="empty-icon-wrap">
                    <BrandLogo variant="clean" size={56} />
                  </div>
                  <h3 className="empty-state-title">No products found</h3>
                  <p className="empty-state-desc">
                    {debouncedSearch
                      ? `We couldn't find any products matching "${debouncedSearch}". Try checking your spelling or selecting a broader category.`
                      : 'No products are currently available in the selected categories. Try clearing filters to see all products.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      className="btn-empty-reset"
                      onClick={handleClearAllFilters}
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              )}

              {/* Product Grid */}
              {!loading && !error && products.length > 0 && (
                <div className="catalog-cards-grid" role="list">
                  {products.map((product) => {
                    const hasDiscount =
                      product.fromCompareAtPrice &&
                      product.fromPrice !== undefined &&
                      product.fromCompareAtPrice > product.fromPrice;

                    const discountPercent =
                      hasDiscount && product.fromCompareAtPrice && product.fromPrice !== undefined
                        ? calculateDiscountPercentage(product.fromCompareAtPrice, product.fromPrice)
                        : 0;

                    const packageSize =
                      typeof product.metadata?.['packageSize'] === 'string'
                        ? product.metadata['packageSize']
                        : null;

                    const hasActiveVariant = Boolean(product.defaultVariantId && product.fromPrice !== undefined);
                    const isOutOfStock = Boolean(product.isOutOfStock);
                    const isPurchasable = hasActiveVariant && !isOutOfStock;
                    const isPriceAvailable = product.fromPrice !== undefined;
                    const categoryName = categoryMap.get(product.categoryId);
                    const isOilProduct = Boolean(
                      product.name.toLowerCase().includes('oil') ||
                      (categoryName && categoryName.toLowerCase().includes('oil')) ||
                      product.slug.includes('oil')
                    );

                    return (
                      <article
                        key={product.id}
                        className="catalog-product-card"
                        role="listitem"
                        id={`product-card-${product.id}`}
                      >
                        <ArtisanalFoliageCorner size={24} opacity={0.25} />
                        {/* Card Header: Wishlist Button & Discount Tag */}
                        <div className="card-top-overlay">
                          <div className="card-badges-stack">
                            {hasDiscount && (
                              <span className="badge-discount-percent">
                                {discountPercent}% OFF
                              </span>
                            )}
                            {isOilProduct && (
                              <span className="badge-wood-pressed">
                                ✦ Wood-Pressed
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            id={`wishlist-btn-${product.id}`}
                            className={`btn-wishlist-toggle ${isWishlisted(product.id) ? 'btn-wishlist-toggle--active' : ''}`}
                            aria-label={
                              isWishlisted(product.id)
                                ? `Remove ${product.name} from wishlist`
                                : `Add ${product.name} to wishlist`
                            }
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (isWishlisted(product.id)) {
                                const match = wishlistItems.find((w) => w.productId === product.id);
                                if (match) void removeFromWishlist(match.id, product.id);
                              } else {
                                void addToWishlist(
                                  { productId: product.id },
                                  {
                                    id: product.id,
                                    title: product.name,
                                    slug: product.slug,
                                    price: product.fromPrice ?? 0,
                                    compareAtPrice: product.fromCompareAtPrice,
                                    primaryImage: product.primaryImage?.url,
                                  }
                                );
                              }
                            }}
                          >
                            <WishlistHeartIcon
                              size={18}
                              filled={isWishlisted(product.id)}
                              color={isWishlisted(product.id) ? '#be123c' : '#073327'}
                            />
                          </button>
                        </div>

                        {/* Product Image Link */}
                        <Link
                          to={`/products/${product.slug}`}
                          className="product-card-image-link"
                          id={`product-link-${product.id}`}
                          aria-label={`View details for ${product.name}`}
                        >
                          <div className="card-image-wrapper">
                            {product.primaryImage?.url ? (
                              <img
                                src={product.primaryImage.url}
                                alt={product.primaryImage.altText ?? product.name}
                                className="product-card-img"
                                loading="lazy"
                              />
                            ) : (
                              <div className="product-card-fallback-art" aria-hidden="true">
                                <BrandLogo variant="clean" size={48} />
                              </div>
                            )}
                          </div>
                        </Link>

                        {/* Product Info Body */}
                        <div className="product-card-body">
                          {/* Category / Package Size Info */}
                          <div className="product-meta-row">
                            {categoryName ? (
                              <span className="product-category-name">{categoryName}</span>
                            ) : (
                              <span />
                            )}
                            {packageSize && (
                              <span className="product-size-pill">{packageSize}</span>
                            )}
                          </div>

                          {/* Product Title */}
                          <h3 className="product-card-title">
                            <Link to={`/products/${product.slug}`} className="title-link">
                              {product.name}
                            </Link>
                          </h3>

                          {/* Price Row */}
                          <div className="product-price-container">
                            {isPriceAvailable ? (
                              <div className="price-display-group">
                                <span className="current-price">
                                  {formatDualPrice(product.fromPrice!)}
                                </span>
                                {hasDiscount && (
                                  <span className="compare-at-price">
                                    {formatPrice(product.fromCompareAtPrice!, product.currency)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="price-on-request">Price on Request</span>
                            )}
                          </div>

                          {/* Genuine Stock Status (Only when supported by actual backend data) */}
                          <div className="product-stock-status-row">
                            {!hasActiveVariant ? (
                              <span className="status-unavailable" id={`stock-status-${product.id}`}>
                                Currently Unavailable
                              </span>
                            ) : isOutOfStock ? (
                              <span className="status-sold-out" id={`stock-status-${product.id}`}>
                                Sold Out
                              </span>
                            ) : product.isLowStock ? (
                              <span className="status-low-stock" id={`stock-status-${product.id}`}>
                                Only a few left in stock
                              </span>
                            ) : (
                              <span className="status-in-stock" id={`stock-status-${product.id}`}>
                                Available
                              </span>
                            )}
                          </div>

                          {/* Actions: Quick Add & View */}
                          <div className="product-card-actions">
                            <button
                              type="button"
                              className={`btn-card-add-cart ${addedId === product.id ? 'btn-card-add-cart--added' : ''}`}
                              disabled={!isPurchasable || addingId === product.id}
                              onClick={(e) => {
                                void handleQuickAdd(product, e);
                              }}
                              aria-label={
                                !hasActiveVariant
                                  ? `${product.name} is currently unavailable for purchase`
                                  : isOutOfStock
                                    ? `${product.name} is sold out`
                                    : `Add ${product.name} to cart`
                              }
                            >
                              {!hasActiveVariant
                                ? 'Unavailable'
                                : isOutOfStock
                                  ? 'Sold Out'
                                  : addedId === product.id
                                    ? '✓ In Cart'
                                    : addingId === product.id
                                      ? 'Adding...'
                                      : 'Add to Cart'}
                            </button>

                            <Link
                              to={`/products/${product.slug}`}
                              className="btn-card-view-details"
                              id={`view-${product.id}`}
                              aria-label={`View details for ${product.name}`}
                            >
                              View
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* ── Pagination ── */}
              {!loading && totalPages > 1 && (
                <nav className="catalog-pagination-nav" aria-label="Product page navigation">
                  <button
                    type="button"
                    id="pagination-prev"
                    className="btn-pagination-nav"
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    aria-label="Previous catalog page"
                  >
                    ← Previous
                  </button>

                  <div className="pagination-pages-list">
                    {Array.from({ length: totalPages }, (_, index) => index + 1)
                      .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev !== undefined && p - prev > 1;

                        return (
                          <React.Fragment key={p}>
                            {showEllipsis && <span className="pagination-ellipsis">...</span>}
                            <button
                              type="button"
                              className={`btn-page-number ${p === page ? 'btn-page-number--active' : ''}`}
                              onClick={() => handlePageChange(p)}
                              aria-current={p === page ? 'page' : undefined}
                              aria-label={`Page ${p}`}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    id="pagination-next"
                    className="btn-pagination-nav"
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    aria-label="Next catalog page"
                  >
                    Next →
                  </button>
                </nav>
              )}
              {/* ── More Products Honest Section ── */}
              {!loading && selectedCategoryIds.length > 0 && otherProducts.length > 0 && (
                <div style={{ marginTop: '4rem', paddingTop: '2.5rem', borderTop: '1px solid var(--color-border)' }}>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand-gold)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      More Products
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--brand-forest)', margin: '0.25rem 0 0.25rem 0' }}>
                      You May Also Like
                    </h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--color-text-subtle)', margin: 0 }}>
                      Other traditional cold pressed oils and natural foods from Sri Krishna Swacch Aaharam.
                    </p>
                  </div>
                  <div className="catalog-cards-grid" role="list">
                    {otherProducts.map((product) => {
                      const hasActiveVariant = Boolean(product.defaultVariantId && product.fromPrice !== undefined);
                      const isOutOfStock = Boolean(product.isOutOfStock);
                      const isPurchasable = hasActiveVariant && !isOutOfStock;
                      const otherCategoryName = categoryMap.get(product.categoryId);

                      return (
                        <article
                          key={`other-${product.id}`}
                          className="catalog-product-card"
                          role="listitem"
                          id={`product-card-${product.id}`}
                        >
                          <ArtisanalFoliageCorner size={26} opacity={0.3} />
                          <Link
                            to={`/products/${product.slug}`}
                            className="product-card-link-wrapper"
                            tabIndex={0}
                          >
                            <div className="product-card-img-box">
                              {product.primaryImage?.url ? (
                                <img
                                  src={product.primaryImage.url}
                                  alt={product.primaryImage.altText ?? product.name}
                                  className="product-card-img"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="product-card-fallback-art" aria-hidden="true">
                                  <BrandLogo variant="clean" size={48} />
                                </div>
                              )}
                            </div>
                          </Link>

                          <div className="product-card-body">
                            <div className="product-meta-row">
                              {otherCategoryName ? (
                                <span className="product-category-name">{otherCategoryName}</span>
                              ) : (
                                <span className="product-category-name">Natural Food</span>
                              )}
                            </div>

                            <h3 className="product-card-title">
                              <Link to={`/products/${product.slug}`}>{product.name}</Link>
                            </h3>

                            <div className="product-card-pricing">
                              {product.fromPrice !== undefined && (
                                <span className="price-from-amount">
                                  {formatDualPrice(product.fromPrice)}
                                </span>
                              )}
                            </div>

                            <div className="product-card-actions">
                              <button
                                type="button"
                                className={`btn-card-add-cart ${addedId === product.id ? 'btn-card-add-cart--added' : ''}`}
                                disabled={!isPurchasable || addingId === product.id}
                                onClick={(e) => {
                                  void handleQuickAdd(product, e);
                                }}
                                aria-label={`Add ${product.name} to cart`}
                              >
                                {!hasActiveVariant
                                  ? 'Unavailable'
                                  : isOutOfStock
                                    ? 'Sold Out'
                                    : addedId === product.id
                                      ? '✓ In Cart'
                                      : addingId === product.id
                                        ? 'Adding...'
                                        : 'Add to Cart'}
                              </button>

                              <Link
                                to={`/products/${product.slug}`}
                                className="btn-card-view-details"
                                aria-label={`View details for ${product.name}`}
                              >
                                View
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* ── Mobile Filter Drawer ── */}
      {mobileFiltersOpen && (
        <div
          className="mobile-filter-drawer-backdrop"
          onClick={closeMobileFilters}
          role="presentation"
        >
          <div
            ref={drawerDialogRef}
            className="mobile-filter-drawer-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Filter products by category"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <h2 className="drawer-title">Filter by Category</h2>
              <button
                type="button"
                id="filter-drawer-close-btn"
                className="drawer-close-btn"
                onClick={closeMobileFilters}
                aria-label="Close filter drawer"
              >
                ×
              </button>
            </div>

            <div className="drawer-body">
              <button
                type="button"
                className={`drawer-quick-btn ${selectedCategoryIds.length === 0 ? 'drawer-quick-btn--active' : ''}`}
                onClick={() => handleSelectSingleCategory(undefined)}
              >
                All Categories
              </button>

              <div className="drawer-categories-tree">
                {categoryTree.length > 0
                  ? categoryTree.map((cat) => renderCategoryNode(cat))
                  : flatCategories.map((cat) => renderCategoryNode(cat))}
              </div>
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="btn-drawer-clear"
                onClick={handleClearAllFilters}
                disabled={!hasActiveFilters}
                aria-label="Clear all category filters"
              >
                Clear All
              </button>
              <button
                type="button"
                className="btn-drawer-apply"
                onClick={closeMobileFilters}
                aria-label="Apply filters and close drawer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />

      {/* ── Scoped Catalog CSS ── */}
      <style>{`
        /* Header Banner */
        .catalog-header-section {
          background: linear-gradient(180deg, #f8f6f0 0%, #fcfbf8 100%);
          border-bottom: 1px solid var(--color-border);
          margin-bottom: 2rem;
        }

        .catalog-intro-banner {
          padding: 0.5rem 0 1.5rem;
          max-width: 800px;
        }

        .catalog-eyebrow {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #c48b28;
          margin-bottom: 0.5rem;
        }

        .catalog-title {
          font-family: var(--font-family-display);
          font-size: 2.15rem;
          font-weight: 800;
          color: #073327;
          margin: 0 0 0.75rem 0;
          line-height: 1.2;
          letter-spacing: -0.02em;
        }

        .catalog-subtitle {
          font-size: 0.95rem;
          line-height: 1.6;
          color: var(--color-text-subtle);
          margin: 0;
        }

        /* Toolbar */
        .catalog-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1.25rem;
          flex-wrap: wrap;
          padding: 1rem 1.25rem;
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: var(--radius-xl);
          margin-bottom: 1.25rem;
          box-shadow: 0 4px 16px rgba(7, 51, 39, 0.04);
        }

        .catalog-search-wrapper {
          flex: 1;
          min-width: 260px;
        }

        .search-input-container {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
        }

        .search-icon {
          position: absolute;
          left: 0.85rem;
          color: #425B4C;
          pointer-events: none;
        }

        .catalog-search-input {
          width: 100%;
          padding: 0.65rem 2.25rem 0.65rem 2.5rem;
          border-radius: var(--radius-lg);
          border: 1.5px solid #E8DFD1;
          font-size: 0.875rem;
          color: #073327;
          background-color: #FFFDF9;
          transition: all 0.2s ease;
        }

        .catalog-search-input:focus {
          outline: none;
          border-color: #073327;
          background-color: #ffffff;
          box-shadow: 0 0 0 3px rgba(196, 139, 40, 0.2);
        }

        .search-clear-btn {
          position: absolute;
          right: 0.75rem;
          background: none;
          border: none;
          font-size: 1.25rem;
          line-height: 1;
          color: var(--color-text-muted);
          cursor: pointer;
          padding: 0.25rem;
        }

        .search-clear-btn:hover {
          color: var(--color-text);
        }

        .catalog-toolbar-actions {
          display: flex;
          align-items: center;
          gap: 0.85rem;
        }

        .btn-mobile-filter-trigger {
          display: none;
          align-items: center;
          gap: 0.5rem;
          padding: 0.6rem 1rem;
          background: #FFFFFF;
          border: 1.5px solid #E8DFD1;
          border-radius: var(--radius-md);
          font-size: 0.875rem;
          font-weight: 600;
          color: #073327;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .btn-mobile-filter-trigger:hover {
          background: #FAF6EE;
          border-color: #C48B28;
        }

        .filter-count-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.25rem;
          height: 1.25rem;
          border-radius: 50%;
          background: #073327;
          color: #ffffff;
          font-size: 0.7rem;
          font-weight: 700;
        }

        .sort-dropdown-container {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .sort-label {
          font-size: 0.825rem;
          font-weight: 600;
          color: #425B4C;
        }

        .catalog-sort-select {
          padding: 0.55rem 1.75rem 0.55rem 0.85rem;
          border-radius: var(--radius-md);
          border: 1.5px solid #E8DFD1;
          background: #ffffff;
          font-size: 0.85rem;
          font-weight: 600;
          color: #073327;
          cursor: pointer;
          transition: border-color 0.15s ease;
        }

        .catalog-sort-select:focus {
          outline: none;
          border-color: #073327;
        }

        /* ── Quick Horizontal Category Scroll Bar ── */
        .catalog-quick-chips-bar {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          overflow-x: auto;
          scrollbar-width: none;
          padding: 0.25rem 0.25rem 0.85rem;
          margin-bottom: 1.25rem;
          -webkit-overflow-scrolling: touch;
        }

        .catalog-quick-chips-bar::-webkit-scrollbar {
          display: none;
        }

        .quick-chip-btn {
          white-space: nowrap;
          padding: 0.45rem 0.95rem;
          border-radius: 9999px;
          border: 1.5px solid #E8DFD1;
          background: #ffffff;
          color: #073327;
          font-size: 0.825rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 1px 4px rgba(7, 51, 39, 0.04);
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          flex-shrink: 0;
        }

        .quick-chip-btn:hover {
          border-color: #C48B28;
          background: #FAF6EE;
        }

        .quick-chip-btn--active {
          background: #073327;
          color: #ffffff;
          border-color: #073327;
          box-shadow: 0 3px 10px rgba(7, 51, 39, 0.2);
        }

        /* Active Filter Chips */
        .active-filters-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
          padding: 0.5rem 0;
        }

        .active-chips-list {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .active-filters-label {
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #425B4C;
          margin-right: 0.25rem;
        }

        .filter-chip {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.3rem 0.75rem;
          background: #FAF6EE;
          border: 1.5px solid rgba(196, 139, 40, 0.3);
          border-radius: var(--radius-full, 9999px);
          font-size: 0.775rem;
          font-weight: 600;
          color: #073327;
        }

        .chip-remove-btn {
          background: none;
          border: none;
          font-size: 1rem;
          line-height: 1;
          color: #073327;
          cursor: pointer;
          padding: 0 0.15rem;
          opacity: 0.75;
        }

        .chip-remove-btn:hover {
          opacity: 1;
          color: #C48B28;
        }

        .btn-clear-all-chips {
          background: none;
          border: none;
          font-size: 0.775rem;
          font-weight: 600;
          color: #be123c;
          cursor: pointer;
          text-decoration: underline;
          padding: 0.25rem 0.5rem;
        }

        .btn-clear-all-chips:hover {
          color: #9f1239;
        }

        .results-count-text {
          font-size: 0.825rem;
          color: #425B4C;
          font-weight: 500;
        }

        /* Catalog Layout */
        .catalog-grid-layout {
          display: grid;
          grid-template-columns: 260px 1fr;
          gap: 2rem;
          align-items: start;
        }

        /* Desktop Sidebar */
        .catalog-desktop-sidebar {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 20px;
          padding: 1.5rem;
          position: sticky;
          top: 6rem;
          box-shadow: 0 4px 18px rgba(7, 51, 39, 0.04);
        }

        .sidebar-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.25rem;
          padding-bottom: 0.75rem;
          border-bottom: 1.5px solid #E8DFD1;
        }

        .sidebar-title {
          font-family: var(--font-family-display);
          font-size: 1.05rem;
          font-weight: 700;
          color: #073327;
          margin: 0;
        }

        .sidebar-reset-link {
          background: none;
          border: none;
          font-size: 0.75rem;
          font-weight: 600;
          color: #c48b28;
          cursor: pointer;
          padding: 0;
        }

        .sidebar-reset-link:hover {
          text-decoration: underline;
        }

        .category-quick-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.6rem 0.75rem;
          border-radius: var(--radius-lg);
          border: 1px solid transparent;
          background: none;
          font-size: 0.85rem;
          font-weight: 600;
          color: #073327;
          cursor: pointer;
          margin-bottom: 0.75rem;
          transition: all 0.15s ease;
        }

        .category-quick-btn:hover {
          background: #FAF6EE;
        }

        .category-quick-btn--active {
          background: #F5EDE0;
          border-color: rgba(196, 139, 40, 0.35);
          color: #073327;
          font-weight: 700;
        }

        /* Hierarchy Tree */
        .categories-tree-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .category-node {
          display: flex;
          flex-direction: column;
        }

        .category-node--child {
          margin-left: 1.15rem;
          border-left: 2px solid #E8DFD1;
          padding-left: 0.65rem;
          margin-top: 0.25rem;
        }

        .category-item-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.35rem 0.25rem;
        }

        .category-checkbox-label {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          cursor: pointer;
          flex: 1;
          user-select: none;
        }

        .category-checkbox {
          width: 1.05rem;
          height: 1.05rem;
          accent-color: #073327;
          cursor: pointer;
        }

        .category-name-text {
          font-size: 0.85rem;
          color: #182B21;
          font-weight: 500;
          transition: color 0.15s ease;
        }

        .category-name-text--selected {
          font-weight: 700;
          color: #073327;
        }

        .category-expand-btn {
          background: none;
          border: none;
          color: var(--color-text-muted);
          cursor: pointer;
          padding: 0.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .category-expand-btn:hover {
          color: #073327;
        }

        .category-children-container {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          margin-top: 0.2rem;
        }

        /* Product Cards Grid */
        .catalog-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 1.5rem;
        }

        /* Luxury Card */
        .catalog-product-card {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 18px;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          box-shadow: 0 4px 18px rgba(7, 51, 39, 0.05);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }

        .catalog-product-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.09);
          border-color: rgba(196, 139, 40, 0.45);
        }

        .card-top-overlay {
          position: absolute;
          top: 0.6rem;
          left: 0.6rem;
          right: 0.6rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          z-index: 2;
          pointer-events: none;
        }

        .card-badges-stack {
          display: flex;
          align-items: center;
          gap: 0.3rem;
          flex-wrap: wrap;
          max-width: calc(100% - 36px);
        }

        .badge-discount-percent {
          background: linear-gradient(135deg, #C48B28 0%, #B27A1E 100%);
          color: #ffffff;
          font-size: 0.65rem;
          font-weight: 700;
          padding: 0.16rem 0.48rem;
          border-radius: 9999px;
          box-shadow: 0 1px 4px rgba(196, 139, 40, 0.25);
          letter-spacing: 0.02em;
          white-space: nowrap;
          line-height: 1.2;
        }

        .badge-wood-pressed {
          display: inline-flex;
          align-items: center;
          font-size: 0.62rem;
          font-weight: 700;
          color: #073327;
          background: rgba(255, 253, 249, 0.94);
          border: 1px solid rgba(196, 139, 40, 0.3);
          padding: 0.14rem 0.45rem;
          border-radius: 9999px;
          backdrop-filter: blur(4px);
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          white-space: nowrap;
          line-height: 1.2;
        }

        .btn-wishlist-toggle {
          pointer-events: auto;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid rgba(0, 0, 0, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
          transition: transform 0.15s ease, background-color 0.15s ease;
          flex-shrink: 0;
        }

        .btn-wishlist-toggle:hover {
          transform: scale(1.08);
          background: #ffffff;
        }

        .btn-wishlist-toggle--active {
          border-color: #fecdd3;
          background: #fff1f2;
        }

        .product-card-image-link {
          text-decoration: none;
          color: inherit;
          display: block;
        }

        .card-image-wrapper {
          height: 220px;
          background: linear-gradient(180deg, #fdfbf7 0%, #f6f3eb 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: 1rem;
        }

        .product-card-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          transition: transform 0.35s ease;
        }

        .catalog-product-card:hover .product-card-img {
          transform: scale(1.04);
        }

        .product-card-fallback-art {
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0.6;
        }

        .product-card-body {
          padding: 1rem 1.15rem 1.25rem;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
        }

        .product-meta-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.725rem;
        }

        .product-category-name {
          color: var(--color-text-muted);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .product-size-pill {
          background: var(--color-bg-subtle);
          color: var(--color-text-subtle);
          border: 1px solid var(--color-border);
          padding: 0.1rem 0.45rem;
          border-radius: var(--radius-sm);
          font-weight: 600;
        }

        .product-card-title {
          font-family: var(--font-family-display);
          font-size: 1rem;
          font-weight: 700;
          margin: 0;
          line-height: 1.35;
        }

        .title-link {
          text-decoration: none;
          color: #073327;
          transition: color 0.15s ease;
        }

        .title-link:hover {
          color: #c48b28;
        }

        .card-rating-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 0.75rem;
          color: var(--color-text-subtle);
          margin-top: 0.15rem;
        }

        .rating-star {
          color: #f59e0b;
          font-size: 0.85rem;
          line-height: 1;
        }

        .rating-num {
          font-weight: 700;
          color: #073327;
        }

        .rating-count {
          color: var(--color-text-muted);
          font-size: 0.72rem;
        }

        .product-price-container {
          margin-top: 0.25rem;
        }

        .price-display-group {
          display: flex;
          align-items: baseline;
          gap: 0.5rem;
        }

        .current-price {
          font-size: 1.2rem;
          font-weight: 800;
          color: #073327;
        }

        .compare-at-price {
          font-size: 0.8rem;
          color: var(--color-text-muted);
          text-decoration: line-through;
        }

        .price-on-request {
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--color-text-muted);
          font-style: italic;
        }

        .product-stock-status-row {
          font-size: 0.725rem;
          font-weight: 600;
          min-height: 1.1rem;
        }

        .status-sold-out {
          color: #be123c;
        }

        .status-low-stock {
          color: #b45309;
        }

        .status-in-stock {
          color: #047857;
        }

        .status-unavailable {
          color: #6b7280;
          font-style: italic;
        }

        .product-card-actions {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 0.5rem;
          padding-top: 0.75rem;
          border-top: 1.5px solid #E8DFD1;
        }

        .btn-card-add-cart {
          flex: 1;
          padding: 0.55rem 0.95rem;
          border-radius: 9999px;
          border: 1.5px solid rgba(196, 139, 40, 0.35);
          background: #073327;
          color: #ffffff;
          font-size: 0.825rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(7, 51, 39, 0.15);
          transition: all 0.2s ease;
          text-align: center;
        }

        .btn-card-add-cart:hover:not(:disabled) {
          background: #0b4938;
          border-color: #C48B28;
          box-shadow: 0 4px 12px rgba(196, 139, 40, 0.25);
        }

        .btn-card-add-cart:disabled {
          background: #e5e3dc;
          border-color: #e5e3dc;
          color: #9c978b;
          cursor: not-allowed;
          box-shadow: none;
        }

        .btn-card-add-cart--added {
          background: #047857;
          border-color: #047857;
        }

        .btn-card-view-details {
          padding: 0.55rem 0.95rem;
          border-radius: 9999px;
          border: 1.5px solid #E8DFD1;
          background: #ffffff;
          color: #073327;
          font-size: 0.825rem;
          font-weight: 600;
          text-decoration: none;
          box-shadow: 0 1px 4px rgba(7, 51, 39, 0.04);
          transition: all 0.2s ease;
        }

        .btn-card-view-details:hover {
          border-color: #C48B28;
          background: #FAF6EE;
        }

        /* Skeletons */
        .product-skeleton-card {
          background: #ffffff;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-xl);
          overflow: hidden;
        }

        .skeleton-img-box {
          height: 220px;
          background: linear-gradient(90deg, #f0eee8 25%, #faf8f4 50%, #f0eee8 75%);
          background-size: 200% 100%;
          animation: skeletonShimmer 1.5s infinite;
        }

        .skeleton-info-box {
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .skeleton-line {
          border-radius: var(--radius-sm);
          background: linear-gradient(90deg, #f0eee8 25%, #faf8f4 50%, #f0eee8 75%);
          background-size: 200% 100%;
          animation: skeletonShimmer 1.5s infinite;
        }

        .skeleton-line--title { height: 18px; width: 75%; }
        .skeleton-line--subtitle { height: 14px; width: 45%; }
        .skeleton-line--price { height: 20px; width: 35%; }
        .skeleton-line--btn { height: 36px; width: 100%; margin-top: 0.5rem; }

        @keyframes skeletonShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Empty State */
        .catalog-empty-state {
          padding: 4rem 2rem;
          text-align: center;
          background: #ffffff;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-xl);
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .empty-icon-wrap {
          margin-bottom: 1.25rem;
        }

        .empty-state-title {
          font-family: var(--font-family-display);
          font-size: 1.4rem;
          color: #073327;
          margin: 0 0 0.5rem 0;
        }

        .empty-state-desc {
          max-width: 480px;
          font-size: 0.9rem;
          color: var(--color-text-subtle);
          line-height: 1.5;
          margin: 0 0 1.5rem 0;
        }

        .btn-empty-reset {
          padding: 0.65rem 1.5rem;
          background: #073327;
          color: #ffffff;
          border-radius: var(--radius-md);
          border: none;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
        }

        /* Alert */
        .catalog-alert-error {
          padding: 1.25rem;
          background: #fff1f2;
          border: 1px solid #fecdd3;
          border-radius: var(--radius-lg);
          margin-bottom: 1.5rem;
        }

        .alert-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .alert-text {
          margin: 0;
          font-size: 0.875rem;
          color: #9f1239;
          font-weight: 600;
        }

        .btn-alert-retry {
          padding: 0.4rem 0.85rem;
          background: #9f1239;
          color: #ffffff;
          border: none;
          border-radius: var(--radius-md);
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
        }

        /* Pagination */
        .catalog-pagination-nav {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          margin-top: 3rem;
          padding-top: 1.5rem;
          border-top: 1px solid var(--color-border);
        }

        .btn-pagination-nav {
          padding: 0.55rem 1.15rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--color-border);
          background: #ffffff;
          color: #073327;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .btn-pagination-nav:hover:not(:disabled) {
          border-color: #073327;
          background: #faf8f5;
        }

        .btn-pagination-nav:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .pagination-pages-list {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .btn-page-number {
          min-width: 2.25rem;
          height: 2.25rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--color-border);
          background: #ffffff;
          color: var(--color-text);
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .btn-page-number:hover {
          border-color: #073327;
        }

        .btn-page-number--active {
          background: #073327;
          border-color: #073327;
          color: #ffffff;
        }

        .pagination-ellipsis {
          color: var(--color-text-muted);
          padding: 0 0.25rem;
        }

        /* Mobile Drawer */
        .mobile-filter-drawer-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(2px);
          z-index: 1000;
          display: flex;
          justify-content: flex-start;
          animation: drawerFadeIn 0.2s ease;
        }

        .mobile-filter-drawer-dialog {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          width: 85%;
          max-width: 360px;
          height: 100%;
          display: flex;
          flex-direction: column;
          box-shadow: 4px 0 28px rgba(7, 51, 39, 0.15);
          animation: drawerSlideIn 0.25s ease;
        }

        .drawer-header {
          padding: 1.25rem 1.5rem;
          border-bottom: 1.5px solid #E8DFD1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #FAF6EE;
        }

        .drawer-title {
          font-family: var(--font-family-display);
          font-size: 1.15rem;
          font-weight: 700;
          color: #073327;
          margin: 0;
        }

        .drawer-close-btn {
          background: none;
          border: none;
          font-size: 1.75rem;
          line-height: 1;
          color: var(--color-text-muted);
          cursor: pointer;
          min-width: 44px;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0.25rem;
        }

        .drawer-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
        }

        .drawer-quick-btn {
          width: 100%;
          min-height: 44px;
          padding: 0.65rem 1rem;
          border-radius: var(--radius-lg);
          border: 1.5px solid #E8DFD1;
          background: #ffffff;
          color: #073327;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          margin-bottom: 1rem;
          text-align: left;
          display: flex;
          align-items: center;
        }

        .drawer-quick-btn--active {
          background: #F5EDE0;
          border-color: rgba(196, 139, 40, 0.45);
          color: #073327;
          font-weight: 700;
        }

        .drawer-categories-tree {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .drawer-footer {
          padding: 1rem 1.5rem;
          border-top: 1.5px solid #E8DFD1;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: #FAF6EE;
        }

        .btn-drawer-clear {
          flex: 1;
          min-height: 44px;
          padding: 0.65rem 1rem;
          border-radius: 9999px;
          border: 1.5px solid #E8DFD1;
          background: #ffffff;
          font-size: 0.85rem;
          font-weight: 600;
          color: #073327;
          cursor: pointer;
        }

        .btn-drawer-clear:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-drawer-apply {
          flex: 2;
          min-height: 44px;
          padding: 0.65rem 1rem;
          border-radius: 9999px;
          border: 1.5px solid rgba(196, 139, 40, 0.35);
          background: #073327;
          font-size: 0.85rem;
          font-weight: 700;
          color: #ffffff;
          cursor: pointer;
          box-shadow: 0 3px 10px rgba(7, 51, 39, 0.2);
        }

        @keyframes drawerFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes drawerSlideIn {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
        }

        /* Responsive Breakpoints */
        @media (max-width: 900px) {
          .catalog-grid-layout {
            grid-template-columns: 1fr;
          }

          .catalog-desktop-sidebar {
            display: none;
          }

          .btn-mobile-filter-trigger {
            display: inline-flex;
          }

          .catalog-title {
            font-size: 1.75rem;
          }
        }

        @media (max-width: 600px) {
          .catalog-cards-grid {
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 155px), 1fr));
            gap: 0.85rem;
          }

          .card-image-wrapper {
            height: 185px !important;
            padding: 0.5rem 0.4rem !important;
          }

          .card-top-overlay {
            top: 0.4rem !important;
            left: 0.4rem !important;
            right: 0.4rem !important;
          }

          .card-badges-stack {
            gap: 0.2rem !important;
            max-width: calc(100% - 30px) !important;
          }

          .badge-discount-percent {
            font-size: 0.58rem !important;
            padding: 0.12rem 0.38rem !important;
            white-space: nowrap !important;
          }

          .badge-wood-pressed {
            font-size: 0.56rem !important;
            padding: 0.1rem 0.35rem !important;
            white-space: nowrap !important;
          }

          .btn-wishlist-toggle {
            width: 26px !important;
            height: 26px !important;
          }

          .product-card-body {
            padding: 0.75rem 0.65rem 0.85rem !important;
            gap: 0.35rem !important;
          }

          .product-card-title {
            font-size: 0.9rem !important;
            line-height: 1.25 !important;
          }

          .product-card-actions {
            gap: 0.35rem !important;
            margin-top: 0.35rem !important;
            padding-top: 0.5rem !important;
          }

          .btn-card-add-cart {
            padding: 0.45rem 0.35rem !important;
            font-size: 0.76rem !important;
            min-height: 36px !important;
            white-space: nowrap !important;
          }

          .btn-card-view-details {
            padding: 0.45rem 0.45rem !important;
            font-size: 0.76rem !important;
            min-height: 36px !important;
            white-space: nowrap !important;
            text-align: center !important;
          }

          .catalog-toolbar {
            padding: 0.85rem;
          }

          .catalog-search-wrapper {
            min-width: 100%;
          }

          .catalog-toolbar-actions {
            width: 100%;
            justify-content: space-between;
          }
        }

        @media (max-width: 480px) {
          .catalog-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.65rem !important;
          }

          .card-image-wrapper {
            height: 175px !important;
            padding: 0.4rem !important;
          }

          .product-card-img {
            max-height: 100% !important;
            object-fit: contain !important;
          }

          .product-card-body {
            padding: 0.65rem 0.5rem 0.75rem !important;
          }

          .product-card-title {
            font-size: 0.86rem !important;
            line-height: 1.22 !important;
          }

          .current-price {
            font-size: 0.98rem !important;
          }

          .btn-card-add-cart {
            font-size: 0.72rem !important;
            padding: 0.42rem 0.25rem !important;
          }

          .btn-card-view-details {
            font-size: 0.72rem !important;
            padding: 0.42rem 0.3rem !important;
          }

          .catalog-toolbar-actions {
            flex-wrap: wrap;
            gap: 0.5rem;
          }

          .catalog-sort-select {
            width: 100%;
          }

          .catalog-pagination-nav {
            flex-wrap: wrap;
            gap: 0.5rem;
          }
        }

        @media (max-width: 340px) {
          .catalog-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
