import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getAdminCategories,
  getAdminProducts,
  createCategory,
  updateCategory,
  archiveCategory,
  deleteCategory,
  uploadProductMediaDirect,
  archiveProduct,
  nameToSlug,
} from '../../api/catalog.js';
import { VishkaraaBrandMark } from '../../components/BotanicalIcons.js';
import { QuickAddProductDrawer } from '../../components/admin/QuickAddProductDrawer.js';
import { QuickStockManagerModal } from '../../components/admin/QuickStockManagerModal.js';
import { type Category, CategoryStatus } from '@vishkaraa/types';

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  brand?: string;
  categoryId: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
  _count?: { variants: number; media: number };
  category?: {
    id: string;
    name: string;
    slug?: string;
    parent?: { id: string; name: string; slug?: string } | null;
  };
  media?: Array<{ id: string; url: string; altText?: string }>;
  variants?: Array<{
    id: string;
    name: string;
    price: number;
    compareAtPrice?: number | null;
    inventoryItem?: {
      onHand: number;
      reserved: number;
      committed: number;
      lowStockThreshold: number;
    } | null;
  }>;
};

type TabKey = 'categories' | 'products';

/**
 * Admin Catalog Management Page
 *
 * Protected: ADMIN or SUPER_ADMIN role required.
 * Provides: Category management, Product management, quick-create flows.
 */
export function AdminCatalogPage(): React.ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<TabKey>(
    tabParam === 'categories' ? 'categories' : 'products'
  );

  useEffect(() => {
    if (tabParam === 'categories' || tabParam === 'products') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (newTab: TabKey) => {
    setActiveTab(newTab);
    setSearchParams((prev) => {
      const updated = new URLSearchParams(prev);
      if (newTab === 'products') {
        updated.delete('tab');
      } else {
        updated.set('tab', newTab);
      }
      return updated;
    }, { replace: true });
  };

  return (
    <div className="admin-catalog-page" style={{ padding: '1rem 0', background: '#FAF8F4', minHeight: '85vh' }}>
      <div className="admin-page-header">
        <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <Link
              to="/admin"
              id="catalog-back-to-dashboard"
              aria-label="Return to Admin Dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: '#073327',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.85rem',
                padding: '0.45rem 1rem',
                borderRadius: '9999px',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1.5px solid #E8DFD1',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              }}
            >
              ← Back to Admin Dashboard
            </Link>
          </div>
          <h1 className="admin-page-title" style={{ fontFamily: 'serif', fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)', fontWeight: 700, color: '#073327', margin: '0 0 0.35rem 0', letterSpacing: '-0.02em' }}>
            Catalog Management
          </h1>
          <p className="admin-page-subtitle" style={{ color: '#5C5549', fontSize: '0.875rem', margin: 0 }}>
            Manage your product catalog, categories, and variants.
          </p>
        </div>
      </div>

      <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
        {/* Tabs */}
        <div className="admin-tabs" role="tablist" style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
          <button
            id="tab-products"
            role="tab"
            className={`admin-tab${activeTab === 'products' ? ' admin-tab--active' : ''}`}
            aria-selected={activeTab === 'products'}
            onClick={() => handleTabChange('products')}
            style={{
              padding: '0.55rem 1.25rem',
              minHeight: '44px',
              borderRadius: '9999px',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1.5px solid #E8DFD1',
              background: activeTab === 'products' ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : '#FFFFFF',
              color: activeTab === 'products' ? '#FFFDF9' : '#5C5549',
              boxShadow: activeTab === 'products' ? '0 4px 12px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            📦 Products
          </button>
          <button
            id="tab-categories"
            role="tab"
            className={`admin-tab${activeTab === 'categories' ? ' admin-tab--active' : ''}`}
            aria-selected={activeTab === 'categories'}
            onClick={() => handleTabChange('categories')}
            style={{
              padding: '0.55rem 1.25rem',
              minHeight: '44px',
              borderRadius: '9999px',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1.5px solid #E8DFD1',
              background: activeTab === 'categories' ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : '#FFFFFF',
              color: activeTab === 'categories' ? '#FFFDF9' : '#5C5549',
              boxShadow: activeTab === 'categories' ? '0 4px 12px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            🗂️ Categories
          </button>
        </div>

        {/* Panel */}
        <div
          className="admin-tab-panel"
          role="tabpanel"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '24px',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.06)',
            overflow: 'hidden',
          }}
        >
          {activeTab === 'products' && <ProductsPanel />}
          {activeTab === 'categories' && <CategoriesPanel />}
        </div>
      </div>

      <style>{`
        .admin-catalog-page {
          min-height: 100vh;
          background: #FAF8F4;
          padding-bottom: 3rem;
        }

        .admin-page-header {
          background: transparent;
          border-bottom: none;
          padding: 1rem 0 1.5rem 0;
          margin-bottom: 0.5rem;
        }

        .admin-page-title {
          font-family: serif;
          font-size: clamp(1.75rem, 2.5vw, 2.2rem);
          font-weight: 700;
          color: #073327;
          margin-bottom: 0.35rem;
          letter-spacing: -0.02em;
        }

        .admin-page-subtitle {
          color: #5C5549;
          font-size: 0.875rem;
        }

        .admin-tabs {
          display: flex;
          gap: 0.75rem;
          border-bottom: none;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }

        .admin-tab {
          padding: 0.55rem 1.25rem;
          min-height: 44px;
          border-radius: 9999px;
          font-size: 0.875rem;
          font-weight: 600;
          color: #5C5549;
          border: 1.5px solid #E8DFD1;
          background: #FFFFFF;
          cursor: pointer;
          transition: all 0.2s ease;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }

        .admin-tab:hover {
          color: #073327;
          border-color: #C48B28;
        }

        .admin-tab--active {
          color: #FFFDF9 !important;
          background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%) !important;
          border-color: #073327 !important;
          box-shadow: 0 4px 12px rgba(7, 51, 39, 0.15);
        }

        .admin-tab-panel {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 24px;
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.06);
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}

// ─── Products Panel ────────────────────────────────────────────────────────────

function ProductsPanel(): React.ReactElement {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchParams] = useSearchParams();
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(searchParams.get('quickAdd') === 'true');
  const [stockManagerOpen, setStockManagerOpen] = useState<boolean>(searchParams.get('filter') === 'low_stock' || searchParams.get('manageStock') === 'true');
  const [searchQuery, setSearchQuery] = useState('');
  const initialCategoryFilter = searchParams.get('categoryId') || '';
  const [filterCategoryId, setFilterCategoryId] = useState(initialCategoryFilter);
  const initialStockFilter = searchParams.get('filter') === 'low_stock' ? 'LOW_STOCK' : 'ALL';
  const [filterStockStatus, setFilterStockStatus] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>(initialStockFilter);

  useEffect(() => {
    const catFromUrl = searchParams.get('categoryId');
    if (catFromUrl !== null) {
      setFilterCategoryId(catFromUrl);
    }
    if (searchParams.get('filter') === 'low_stock') {
      setFilterStockStatus('LOW_STOCK');
      setStockManagerOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const handleStockUpdate = () => {
      void loadData();
    };
    window.addEventListener('catalog:stock-updated', handleStockUpdate);
    window.addEventListener('storage', handleStockUpdate);
    return () => {
      window.removeEventListener('catalog:stock-updated', handleStockUpdate);
      window.removeEventListener('storage', handleStockUpdate);
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodsRes, catsRes] = await Promise.all([
        getAdminProducts({ limit: 100 }),
        getAdminCategories(),
      ]);
      setProducts((prodsRes as { data: ProductRow[] }).data ?? []);
      setTotal((prodsRes as { total: number }).total ?? 0);
      setCategories(catsRes as Category[]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const handleArchive = async (id: string, name: string) => {
    if (!window.confirm(`Archive "${name}"? It will be hidden from the customer storefront.`)) return;
    try {
      await archiveProduct(id);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const statusColors: Record<string, string> = {
    ACTIVE: 'status--active',
    DRAFT: 'status--draft',
    INACTIVE: 'status--inactive',
    ARCHIVED: 'status--archived',
  };

  // Filtered products calculation
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesSlug = p.slug.toLowerCase().includes(q);
        const matchesBrand = p.brand?.toLowerCase().includes(q) ?? false;
        if (!matchesName && !matchesSlug && !matchesBrand) return false;
      }

      // Category
      if (filterCategoryId) {
        const isCat = p.categoryId === filterCategoryId || p.category?.id === filterCategoryId || p.category?.parent?.id === filterCategoryId;
        if (!isCat) return false;
      }

      // Stock
      if (filterStockStatus !== 'ALL') {
        const totalOnHand = p.variants?.reduce((sum, v) => sum + (v.inventoryItem?.onHand ?? 0), 0) ?? 0;
        const metaThreshold = typeof p.metadata?.['lowStockThreshold'] === 'number' ? p.metadata['lowStockThreshold'] : undefined;
        const threshold = metaThreshold ?? p.variants?.[0]?.inventoryItem?.lowStockThreshold ?? 10;
        if (filterStockStatus === 'OUT_OF_STOCK' && totalOnHand > 0) return false;
        if (filterStockStatus === 'LOW_STOCK' && (totalOnHand <= 0 || totalOnHand > threshold)) return false;
        if (filterStockStatus === 'IN_STOCK' && totalOnHand <= threshold) return false;
      }

      return true;
    });
  }, [products, searchQuery, filterCategoryId, filterStockStatus]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Products</h2>
          <p className="panel-meta">
            {filteredProducts.length} of {total} products showing
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            id="manage-stock-modal-btn"
            onClick={() => setStockManagerOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#FAF7F0',
              color: '#073327',
              border: '1.5px solid #E8DFD1',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              borderRadius: '9999px',
              padding: '0.6rem 1.25rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.05)',
              transition: 'all 0.18s ease',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <span>Manage Stock &amp; Prices</span>
          </button>
          <button
            type="button"
            id="quick-add-product-btn"
            onClick={() => setQuickAddOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
              color: '#FFFDF9',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.6rem 1.25rem',
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
              transition: 'all 0.18s ease',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span>Quick Add</span>
          </button>
          <Link
            to="/admin/catalog/products/new"
            id="create-product-btn"
            className="btn-create"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#FFFFFF',
              color: '#073327',
              border: '1.5px solid #E8DFD1',
              padding: '0.55rem 1rem',
              borderRadius: '9999px',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            <span>+ Add New Product</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="admin-filters-bar" style={{ padding: '1rem var(--space-6)', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', background: 'var(--color-bg)' }}>
        <div style={{ flex: '1', minWidth: 'min(220px, 100%)' }}>
          <input
            id="product-search-input"
            type="search"
            placeholder="Search products by name or slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: 'var(--font-size-sm)' }}
          />
        </div>

        <div style={{ minWidth: 'min(180px, 45%)', flex: '1' }}>
          <select
            id="product-category-filter"
            value={filterCategoryId}
            onChange={(e) => setFilterCategoryId(e.target.value)}
            style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: 'var(--font-size-sm)' }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: 'min(160px, 45%)', flex: '1' }}>
          <select
            id="product-stock-filter"
            value={filterStockStatus}
            onChange={(e) => setFilterStockStatus(e.target.value as 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK')}
            style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: 'var(--font-size-sm)' }}
          >
            <option value="ALL">All Stock Levels</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock (≤ threshold)</option>
            <option value="OUT_OF_STOCK">Out of Stock (0)</option>
          </select>
        </div>

        {(searchQuery || filterCategoryId || filterStockStatus !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterCategoryId('');
              setFilterStockStatus('ALL');
            }}
            style={{ background: 'none', border: 'none', color: 'var(--color-primary-700)', cursor: 'pointer', fontSize: 'var(--font-size-xs)', fontWeight: 600 }}
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Error/Loading */}
      {error && <div className="panel-error" role="alert">{error}</div>}
      {loading && <div className="panel-loading" aria-busy="true">Loading products...</div>}

      {/* Products Table */}
      {!loading && (
        <div className="table-wrapper">
          <table className="data-table" aria-label="Products list">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price & Discount</th>
                <th>Stock Status</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-row">
                    {searchQuery || filterCategoryId || filterStockStatus !== 'ALL'
                      ? 'No products match your filters.'
                      : 'No products yet. Click "+ Add New Product" above to create your first product.'}
                  </td>
                </tr>
              )}
              {filteredProducts.map((product) => {
                const primaryMedia = product.media?.[0];
                const primaryVariant = product.variants?.[0];
                const sellingPaise = primaryVariant?.price ?? 0;
                const mrpPaise = primaryVariant?.compareAtPrice ?? null;
                const sellingRupees = sellingPaise / 100;
                const mrpRupees = mrpPaise ? mrpPaise / 100 : null;
                const discountPct = mrpRupees && mrpRupees > sellingRupees ? Math.round(((mrpRupees - sellingRupees) / mrpRupees) * 100) : 0;

                const totalOnHand = product.variants?.reduce((sum, v) => sum + (v.inventoryItem?.onHand ?? 0), 0) ?? 0;
                const totalCommitted = product.variants?.reduce((sum, v) => sum + (v.inventoryItem?.committed ?? 0), 0) ?? 0;
                const totalReserved = product.variants?.reduce((sum, v) => sum + (v.inventoryItem?.reserved ?? 0), 0) ?? 0;
                const totalAvailable = Math.max(0, totalOnHand - totalCommitted - totalReserved);
                const threshold = (product.metadata?.['lowStockThreshold'] as number) ?? primaryVariant?.inventoryItem?.lowStockThreshold ?? 5;
                const isOutOfStock = totalAvailable <= 0;
                const isLowStock = !isOutOfStock && totalAvailable <= threshold;

                return (
                  <tr key={product.id} id={`product-row-${product.id}`}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--color-bg-subtle)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--color-border)' }}>
                          {primaryMedia ? (
                            <img src={primaryMedia.url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <VishkaraaBrandMark size={28} />
                          )}
                        </div>
                        <div className="product-name-cell">
                          <strong>{product.name}</strong>
                          <span className="slug-text">/{product.slug}</span>
                          {product.brand && <span style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>{product.brand}</span>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: 600 }}>
                          {product.category?.parent ? `${product.category.parent.name} › ` : ''}
                          {product.category?.name ?? '—'}
                        </span>
                      </div>
                    </td>
                    <td>
                      {primaryVariant ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontWeight: 700, color: 'var(--color-primary-700)' }}>
                            ₹{sellingRupees.toLocaleString('en-IN')}
                          </span>
                          {mrpRupees && mrpRupees > sellingRupees && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span style={{ textDecoration: 'line-through', fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                                ₹{mrpRupees.toLocaleString('en-IN')}
                              </span>
                              <span style={{ fontSize: '0.7rem', color: 'hsl(142, 72%, 29%)', fontWeight: 700 }}>
                                {discountPct}% OFF
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--color-text-subtle)' }}>No pricing</span>
                      )}
                    </td>
                    <td>
                      {isOutOfStock ? (
                        <span style={{ padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600, background: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3' }}>
                          Out of Stock (0)
                        </span>
                      ) : isLowStock ? (
                        <span style={{ padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600, background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' }}>
                          ⚡ Low Stock ({totalAvailable})
                          {totalCommitted > 0 && <small style={{ marginLeft: '4px', opacity: 0.85 }}>({totalCommitted} in orders)</small>}
                        </span>
                      ) : (
                        <span style={{ padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600, background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}>
                          In Stock ({totalAvailable})
                          {totalCommitted > 0 && <small style={{ marginLeft: '4px', opacity: 0.85 }}>({totalCommitted} in orders)</small>}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${statusColors[product.status] ?? ''}`}>
                        {product.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns">
                        <Link
                          to={`/admin/catalog/products/${product.id}`}
                          className="btn-action btn-action--view"
                          id={`manage-product-${product.id}`}
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn-action"
                          id={`quick-stock-btn-${product.id}`}
                          onClick={() => setStockManagerOpen(true)}
                          style={{
                            background: '#FAF7F0',
                            border: '1px solid #E8DFD1',
                            color: '#073327',
                            fontWeight: 700,
                            padding: '0.35rem 0.65rem',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                          }}
                        >
                          ⚡ Stock
                        </button>
                        {product.status !== 'ARCHIVED' && (
                          <button
                            className="btn-action btn-action--danger"
                            id={`archive-product-${product.id}`}
                            onClick={() => void handleArchive(product.id, product.name)}
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick Add Product Drawer (Phase 5) */}
      <QuickAddProductDrawer
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSuccess={async () => {
          await loadData();
        }}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />

      {/* Quick Stock & Price Manager Modal */}
      <QuickStockManagerModal
        isOpen={stockManagerOpen}
        onClose={() => setStockManagerOpen(false)}
        initialFilter={filterStockStatus === 'LOW_STOCK' ? 'LOW_STOCK' : 'ALL'}
        onStockUpdated={() => void loadData()}
      />

      <style>{panelStyles}</style>
    </div>
  );
}

// ─── Categories Panel ──────────────────────────────────────────────────────────

export interface PredefinedCategoryDef {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  subcategories?: Array<{
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    sortOrder: number;
  }>;
}

export const PREDEFINED_MARKETPLACE_CATEGORIES: PredefinedCategoryDef[] = [
  {
    name: 'Cold-Pressed Oils',
    slug: 'cold-pressed-oils',
    description: '100% Traditional wood-pressed oils (Chekku/Ghani), unheated & chemical-free.',
    imageUrl: '/hero-oil.jpg',
    sortOrder: 1,
    subcategories: [
      { name: 'Groundnut Oil', slug: 'ground-nut-oil', description: 'Pure wood-pressed groundnut oil for healthy daily cooking.', imageUrl: '/category-groundnut.jpg', sortOrder: 1 },
      { name: 'Sesame Gingelly Oil', slug: 'sesame-oil', description: 'Traditional cold-pressed sesame oil with authentic aroma.', imageUrl: '/category-sesame.jpg', sortOrder: 2 },
      { name: 'Pure Coconut Oil', slug: 'coconut-oil', description: 'Pure wood-pressed coconut oil extracted from fresh dried copra.', imageUrl: '/hero-oil.jpg', sortOrder: 3 },
      { name: 'Mustard Oil', slug: 'mustard-oil', description: 'Cold-pressed pungent kachi ghani mustard oil for authentic flavor.', imageUrl: '/hero-oil.jpg', sortOrder: 4 },
      { name: 'Safflower & Sunflower Oil', slug: 'safflower-oil', description: 'Unrefined natural wood-pressed safflower and sunflower oil.', imageUrl: '/hero-oil.jpg', sortOrder: 5 },
    ],
  },
  {
    name: 'Natural Foods',
    slug: 'natural-foods',
    description: 'Wholesome natural snacks, homemade dry fruit treats, traditional crisps & seeds.',
    imageUrl: '/category-natural-foods.jpg',
    sortOrder: 2,
    subcategories: [
      { name: 'Healthy Traditional Snacks', slug: 'healthy-snacks', description: 'Wood-pressed oil fried snacks & native crispy treats.', imageUrl: '/category-natural-foods.jpg', sortOrder: 1 },
      { name: 'Natural Jaggery & Sweeteners', slug: 'natural-jaggery', description: 'Unrefined bellam palm jaggery, liquid jaggery & natural sweeteners.', imageUrl: '/category-natural-foods.jpg', sortOrder: 2 },
      { name: 'Dry Fruits & Energy Seeds', slug: 'dry-fruits-nuts', description: 'Sun-dried native almonds, cashews, raisins and chia seeds.', imageUrl: '/category-natural-foods.jpg', sortOrder: 3 },
    ],
  },
  {
    name: 'Raw Honey',
    slug: 'raw-honey',
    description: '100% Unpasteurized wild forest honey and raw tribal apiary honey.',
    imageUrl: '/auth-botanical.jpg',
    sortOrder: 3,
    subcategories: [
      { name: 'Wild Forest Honey', slug: 'wild-forest-honey', description: 'Multi-flora raw forest honey collected by indigenous gatherers.', imageUrl: '/auth-botanical.jpg', sortOrder: 1 },
      { name: 'Raw Honeycomb & Infusions', slug: 'honeycomb-infusions', description: 'Raw ginger honey, tulsi honey, and unheated honeycomb jars.', imageUrl: '/auth-botanical.jpg', sortOrder: 2 },
    ],
  },
  {
    name: 'Traditional Rice & Millets',
    slug: 'traditional-rice-millets',
    description: 'Heritage unpolished rice, medicinal paddy, and native nutritional millets.',
    imageUrl: '/hero-natural-foods.jpg',
    sortOrder: 4,
    subcategories: [
      { name: 'Unpolished Sona Masoori', slug: 'sona-masoori-rice', description: 'Aged single-origin hand-pounded Sona Masoori rice.', imageUrl: '/hero-natural-foods.jpg', sortOrder: 1 },
      { name: 'Brown & Black Heritage Rice', slug: 'black-rice', description: 'Nutrient-dense black kavuni and red matta rice.', imageUrl: '/hero-natural-foods.jpg', sortOrder: 2 },
      { name: 'Siridhanya Native Millets', slug: 'native-millets', description: 'Foxtail, Barnyard, Little and Kodo millets from rainfed farms.', imageUrl: '/hero-natural-foods.jpg', sortOrder: 3 },
    ],
  },
  {
    name: 'Organic Pulses & Dals',
    slug: 'organic-pulses',
    description: 'Pesticide-free unpolished protein pulses, country dals, and whole grains.',
    imageUrl: '/category-groundnut.jpg',
    sortOrder: 5,
    subcategories: [
      { name: 'Country Toor Dal', slug: 'toor-dal', description: 'Traditional unpolished split pigeon peas (Kandi Pappu).', imageUrl: '/category-groundnut.jpg', sortOrder: 1 },
      { name: 'Native Green Moong Dal', slug: 'moong-dal', description: 'Whole and split unpolished green gram (Pesara Pappu).', imageUrl: '/category-groundnut.jpg', sortOrder: 2 },
      { name: 'Unpolished Urad Dal', slug: 'urad-dal', description: 'Whole black and split white urad for traditional batters (Minapa Pappu).', imageUrl: '/category-groundnut.jpg', sortOrder: 3 },
    ],
  },
  {
    name: 'Native Spices & Masalas',
    slug: 'native-spices',
    description: 'Pure sun-dried whole spices, high-curcumin Lakadong turmeric, and stone-ground masalas.',
    imageUrl: '/category-sesame.jpg',
    sortOrder: 6,
    subcategories: [
      { name: 'Lakadong High-Curcumin Turmeric', slug: 'turmeric', description: 'Single-origin 7%+ curcumin stone-ground natural turmeric.', imageUrl: '/category-sesame.jpg', sortOrder: 1 },
      { name: 'Sun-Dried Whole Spices', slug: 'whole-spices', description: 'Guntur red chillies, Malabar black pepper, and green cardamom.', imageUrl: '/category-sesame.jpg', sortOrder: 2 },
      { name: 'Stone-Ground Masala Blends', slug: 'masala-blends', description: 'Handmade sambar powder, rasam powder & garam masala.', imageUrl: '/category-sesame.jpg', sortOrder: 3 },
    ],
  },
];

function CategoriesPanel(): React.ReactElement {
  const [, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSeedingCategories, setIsSeedingCategories] = useState(false);
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  const initialForm = {
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    parentId: '',
    sortOrder: 0,
    status: CategoryStatus.ACTIVE,
  };
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminCategories({ includeArchived: false });
      setCategories(res as Category[]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const handleSeedPredefinedCategories = async () => {
    if (!window.confirm('Initialize all predefined Indian marketplace categories & subcategories?\n\nThis will safely create Cold-Pressed Oils, Natural Foods, Raw Honey, Rice, Pulses, and Spices along with their respective subcategories.')) {
      return;
    }
    setIsSeedingCategories(true);
    setSeedStatus('Seeding categories...');
    try {
      const currentCats = (await getAdminCategories({ includeArchived: false })) as Category[];
      let createdCount = 0;

      for (const mainCat of PREDEFINED_MARKETPLACE_CATEGORIES) {
        let parentId: string | undefined;
        const existingMain = currentCats.find((c) => c.slug === mainCat.slug);
        if (!existingMain) {
          const res = (await createCategory({
            name: mainCat.name,
            slug: mainCat.slug,
            description: mainCat.description,
            imageUrl: mainCat.imageUrl,
            sortOrder: mainCat.sortOrder,
            status: CategoryStatus.ACTIVE,
          })) as { id?: string };
          parentId = res?.id;
          createdCount++;
        } else {
          parentId = existingMain.id;
        }

        if (mainCat.subcategories && parentId) {
          for (const sub of mainCat.subcategories) {
            const existingSub = currentCats.find((c) => c.slug === sub.slug);
            if (!existingSub) {
              await createCategory({
                name: sub.name,
                slug: sub.slug,
                description: sub.description,
                imageUrl: sub.imageUrl,
                parentId,
                sortOrder: sub.sortOrder,
                status: CategoryStatus.ACTIVE,
              });
              createdCount++;
            }
          }
        }
      }

      setSeedStatus(`Successfully initialized ${createdCount} categories & subcategories!`);
      setTimeout(() => setSeedStatus(null), 4000);
      await loadData();
    } catch (err) {
      alert((err as Error).message || 'Failed to seed categories');
    } finally {
      setIsSeedingCategories(false);
    }
  };

  const handleNameChange = (name: string) => {
    setForm((f) => ({ ...f, name, slug: editingId ? f.slug : nameToSlug(name) }));
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(initialForm);
    setSaveError(null);
    setShowForm(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      imageUrl: cat.imageUrl ?? '',
      parentId: cat.parentId ?? '',
      sortOrder: cat.sortOrder ?? 0,
      status: cat.status ?? CategoryStatus.ACTIVE,
    });
    setSaveError(null);
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setSaveError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      if (editingId) {
        await updateCategory(editingId, {
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim() || undefined,
          imageUrl: form.imageUrl.trim() || undefined,
          parentId: form.parentId ? form.parentId : null,
          sortOrder: Number(form.sortOrder) || 0,
          status: form.status,
        });
      } else {
        await createCategory({
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim() || undefined,
          imageUrl: form.imageUrl.trim() || undefined,
          parentId: form.parentId ? form.parentId : undefined,
          sortOrder: Number(form.sortOrder) || 0,
          status: form.status,
        });
      }
      handleCancelForm();
      await loadData();
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const [isUploadingCatImage, setIsUploadingCatImage] = useState(false);

  const handleArchive = async (id: string, name: string) => {
    if (!window.confirm(`Archive category "${name}"?`)) return;
    try {
      await archiveCategory(id);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleDeletePermanent = async (id: string, name: string, productCount?: number) => {
    if (productCount && productCount > 0) {
      const wantToView = window.confirm(
        `Cannot delete category "${name}" because it currently has ${productCount} product(s) assigned to it.\n\nEvery product must belong to a category.\n\nWould you like to view and reassign these products now?`
      );
      if (wantToView) {
        setSearchParams({ categoryId: id });
      }
      return;
    }

    const hasChildren = categories.some((c) => (c as { parentId?: string | null }).parentId === id);
    if (hasChildren) {
      alert(
        `Cannot delete category "${name}" because it has sub-categories under it. Please delete or reassign its sub-categories first.`
      );
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to permanently delete category "${name}"?\n\nThis cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await deleteCategory(id, true);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Categories</h2>
          <p className="panel-meta">{categories.length} active categories</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            id="seed-categories-btn"
            type="button"
            onClick={() => void handleSeedPredefinedCategories()}
            disabled={isSeedingCategories}
            style={{
              padding: '0.55rem 1rem',
              backgroundColor: '#FFFDF9',
              color: '#073327',
              border: '1.5px solid #C48B28',
              borderRadius: '9999px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: isSeedingCategories ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 6px rgba(196, 139, 40, 0.15)',
            }}
          >
            <span>{isSeedingCategories ? '⏳' : '⚡'}</span>
            <span>{isSeedingCategories ? 'Seeding Categories...' : 'Seed Indian Marketplace Categories'}</span>
          </button>
          <button
            id="create-category-btn"
            className="btn-create"
            onClick={showForm ? handleCancelForm : handleOpenCreate}
          >
            {showForm ? '✕ Cancel' : '+ New Category'}
          </button>
        </div>
      </div>

      {seedStatus && (
        <div style={{ padding: '0.75rem 1rem', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '8px', marginBottom: '1rem', fontWeight: 600, fontSize: '0.85rem' }}>
          ✅ {seedStatus}
        </div>
      )}

      {showForm && (
        <form className="create-form" onSubmit={(e) => void handleSave(e)}>
          <h3 className="form-section-title">
            {editingId ? 'Edit Category' : 'Create New Category'}
          </h3>
          {saveError && <div className="form-error" role="alert">{saveError}</div>}

          {/* 1-Tap Category Presets */}
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: '#FAF8F4', borderRadius: '12px', border: '1px solid #E8DFD1' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7A5210', display: 'block', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              ⚡ 1-Tap Predefined Category Presets:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {PREDEFINED_MARKETPLACE_CATEGORIES.map((preset) => (
                <button
                  key={preset.slug}
                  type="button"
                  onClick={() => {
                    setForm({
                      name: preset.name,
                      slug: preset.slug,
                      description: preset.description,
                      imageUrl: preset.imageUrl,
                      parentId: '',
                      status: CategoryStatus.ACTIVE,
                      sortOrder: preset.sortOrder,
                    });
                  }}
                  style={{
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    borderRadius: '9999px',
                    border: '1px solid #D4C8B0',
                    backgroundColor: '#FFFFFF',
                    color: '#073327',
                    cursor: 'pointer',
                  }}
                >
                  📁 {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="cat-name">Category Name *</label>
              <input
                id="cat-name"
                type="text"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                placeholder="e.g. Groundnut Oil"
              />
            </div>
            <div className="form-field">
              <label htmlFor="cat-slug">Slug *</label>
              <input
                id="cat-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="e.g. groundnut-oil"
              />
            </div>
            <div className="form-field">
              <label htmlFor="cat-parent">Parent Category (optional)</label>
              <select
                id="cat-parent"
                value={form.parentId}
                onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
              >
                <option value="">Root category</option>
                {categories
                  .filter((c) => c.id !== editingId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="cat-status">Status</label>
              <select
                id="cat-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as CategoryStatus }))}
              >
                <option value={CategoryStatus.ACTIVE}>Active</option>
                <option value={CategoryStatus.INACTIVE}>Inactive</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="cat-sort">Display Sort Order</label>
              <input
                id="cat-sort"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: parseInt(e.target.value, 10) || 0 }))}
                min={0}
                placeholder="0"
              />
            </div>
            <div className="form-field">
              <label htmlFor="cat-image">Category Image</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  id="cat-image"
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="e.g. /category-groundnut.jpg or https://..."
                  style={{ flex: 1 }}
                />
                <label
                  style={{
                    padding: '0.45rem 0.8rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    borderRadius: '6px',
                    background: '#073327',
                    color: '#fff',
                    cursor: isUploadingCatImage ? 'wait' : 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                  title="Upload image directly to Cloudflare R2 storage"
                >
                  {isUploadingCatImage ? '⏳ Uploading...' : '📁 Upload Photo'}
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    disabled={isUploadingCatImage}
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsUploadingCatImage(true);
                      try {
                        const up = await uploadProductMediaDirect(file);
                        setForm((f) => ({ ...f, imageUrl: up.publicUrl }));
                      } catch (err) {
                        alert(err instanceof Error ? err.message : 'Upload failed');
                      } finally {
                        setIsUploadingCatImage(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Real-time image preview */}
            {form.imageUrl && (
              <div className="form-field form-field--full" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '0.825rem', fontWeight: 600 }}>Image Preview:</span>
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '8px',
                    objectFit: 'cover',
                    border: '1px solid var(--color-border)',
                  }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                  }}
                />
              </div>
            )}

            <div className="form-field form-field--full">
              <label htmlFor="cat-description">Description</label>
              <textarea
                id="cat-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                placeholder="Short simple category description"
              />
            </div>
          </div>
          <div className="form-actions" style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              id="submit-category"
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleCancelForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && <div className="panel-error" role="alert">{error}</div>}
      {loading && <div className="panel-loading" aria-busy="true">Loading categories...</div>}

      {!loading && (
        <div className="table-wrapper">
          <table className="data-table" aria-label="Categories list">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Image</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Parent</th>
                <th>Products</th>
                <th>Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-row">
                    No categories yet. Create your first category above.
                  </td>
                </tr>
              )}
              {categories.map((cat) => {
                const parent = categories.find((c) => c.id === cat.parentId);
                return (
                  <tr key={cat.id} id={`cat-row-${cat.id}`}>
                    <td>
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '6px',
                            objectFit: 'cover',
                            display: 'block',
                            border: '1px solid var(--color-border)',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--color-bg-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            color: 'var(--color-text-subtle)',
                          }}
                        >
                          —
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ paddingLeft: cat.parentId ? '1rem' : '0' }}>
                        {cat.parentId && <span style={{ color: 'var(--color-text-muted)', marginRight: '0.25rem' }}>└</span>}
                        <strong>{cat.name}</strong>
                        {cat.description && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginTop: '2px' }}>
                            {cat.description}
                          </div>
                        )}
                      </div>
                    </td>
                    <td><code className="slug-text">{cat.slug}</code></td>
                    <td>{parent?.name ?? '—'}</td>
                    <td>
                      {cat.productCount && cat.productCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSearchParams({ categoryId: cat.id })}
                          title={`Click to view all ${cat.productCount} product(s) in ${cat.name}`}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#073327',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            fontWeight: 700,
                            padding: 0,
                            fontSize: '0.85rem',
                          }}
                        >
                          {cat.productCount} {cat.productCount === 1 ? 'product' : 'products'} →
                        </button>
                      ) : (
                        <span style={{ color: '#9CA3AF', fontSize: '0.85rem' }}>0</span>
                      )}
                    </td>
                    <td>{cat.sortOrder ?? 0}</td>
                    <td>
                      <span className={`status-badge ${cat.status === CategoryStatus.ACTIVE ? 'status--active' : 'status--inactive'}`}>
                        {cat.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn-action"
                          id={`edit-cat-${cat.id}`}
                          onClick={() => handleOpenEdit(cat)}
                          style={{
                            padding: '0.3rem 0.6rem',
                            fontSize: '0.8rem',
                            borderRadius: '4px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'var(--surface)',
                            cursor: 'pointer',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="btn-action"
                          id={`archive-cat-${cat.id}`}
                          onClick={() => void handleArchive(cat.id, cat.name)}
                          disabled={cat.status === CategoryStatus.ARCHIVED}
                          style={{
                            padding: '0.3rem 0.6rem',
                            fontSize: '0.8rem',
                            borderRadius: '4px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'var(--surface)',
                            cursor: 'pointer',
                          }}
                        >
                          Archive
                        </button>
                        <button
                          className="btn-action btn-action--danger"
                          id={`delete-cat-${cat.id}`}
                          onClick={() => void handleDeletePermanent(cat.id, cat.name, cat.productCount)}
                          title={
                            cat.productCount && cat.productCount > 0
                              ? `Cannot delete: ${cat.productCount} product(s) assigned. Click to view products.`
                              : 'Permanently delete category'
                          }
                          style={{
                            padding: '0.3rem 0.6rem',
                            fontSize: '0.8rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            opacity: cat.productCount && cat.productCount > 0 ? 0.65 : 1,
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <style>{panelStyles}</style>
    </div>
  );
}

// ─── Shared Panel Styles ──────────────────────────────────────────────────────

const panelStyles = `
  .panel {
    padding: var(--space-6);
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-6);
    flex-wrap: wrap;
    gap: 1rem;
  }

  .panel-title {
    font-family: serif;
    font-size: 1.5rem;
    font-weight: 700;
    color: #073327;
    margin-bottom: 0.25rem;
    letter-spacing: -0.01em;
  }

  .panel-meta {
    font-size: 0.875rem;
    color: #5C5549;
  }

  .btn-create {
    padding: 0.55rem 1.25rem;
    min-height: 44px;
    background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%);
    color: #FFFDF9;
    border-radius: 9999px;
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid rgba(196, 139, 40, 0.35);
    box-shadow: 0 4px 14px rgba(7, 51, 39, 0.18);
    transition: opacity var(--transition-fast);
  }

  .btn-create:hover { opacity: 0.92; }

  .create-form {
    background: #FAF8F4;
    border: 1.5px solid #E8DFD1;
    border-radius: 20px;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
  }

  .form-section-title {
    font-family: serif;
    font-size: 1.15rem;
    font-weight: 700;
    margin-bottom: var(--space-5);
    color: #073327;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-4);
  }

  @media (max-width: 640px) {
    .panel { padding: 1rem 0.75rem !important; }
    .panel-header {
      flex-direction: column !important;
      align-items: flex-start !important;
      gap: 0.75rem !important;
    }
    .panel-header > div:last-child {
      width: 100% !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 0.5rem !important;
    }
    .panel-header button,
    .panel-header a {
      width: 100% !important;
      justify-content: center !important;
      box-sizing: border-box !important;
      text-align: center !important;
    }
    .admin-filters-bar { padding: 0.75rem !important; }
    .table-wrapper {
      width: 100% !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch !important;
    }
    .form-grid { grid-template-columns: 1fr; }
  }

  .form-field { display: flex; flex-direction: column; gap: var(--space-2); }
  .form-field--full { grid-column: 1 / -1; }

  .form-field label {
    font-size: 0.875rem;
    font-weight: 600;
    color: #5C5549;
  }

  .form-field input,
  .form-field select,
  .form-field textarea {
    padding: 0.65rem 1rem;
    border: 1.5px solid #E8DFD1;
    border-radius: 12px;
    font-size: 0.875rem;
    background: #FFFFFF;
    color: #1C1917;
    transition: border-color var(--transition-fast);
    font-family: inherit;
  }

  .form-field input:focus,
  .form-field select:focus,
  .form-field textarea:focus {
    border-color: #073327;
    outline: none;
    box-shadow: 0 0 0 3px rgba(7, 51, 39, 0.12);
  }

  .form-error {
    background: #FEF2F2;
    color: #991B1B;
    border: 1.5px solid #FECACA;
    border-radius: 12px;
    padding: var(--space-3) var(--space-4);
    font-size: 0.875rem;
    margin-bottom: var(--space-4);
  }

  .form-actions {
    margin-top: var(--space-5);
    display: flex;
    justify-content: flex-end;
  }

  .btn-primary {
    padding: 0.55rem 1.25rem;
    min-height: 44px;
    background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%);
    color: #FFFDF9;
    border-radius: 9999px;
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid rgba(196, 139, 40, 0.35);
    box-shadow: 0 4px 14px rgba(7, 51, 39, 0.18);
    transition: opacity var(--transition-fast);
  }

  .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-primary:hover:not(:disabled) { opacity: 0.92; }

  .table-wrapper { overflow-x: auto; }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  .data-table th {
    text-align: left;
    padding: 0.85rem 1.15rem;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #5C5549;
    font-weight: 700;
    background: #FAF8F4;
    border-bottom: 1.5px solid #E8DFD1;
  }

  .data-table td {
    padding: 0.85rem 1.15rem;
    border-bottom: 1px solid #E8DFD1;
    color: #1C1917;
    vertical-align: middle;
  }

  .data-table tr:last-child td { border-bottom: none; }

  .data-table tbody tr:hover { background: #FBF9F5; }

  .product-name-cell { display: flex; flex-direction: column; gap: 2px; }

  .slug-text {
    font-family: var(--font-family-mono);
    font-size: 0.75rem;
    color: #8A8275;
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.2rem 0.65rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .status--active { background: #EAF4EE; color: #0A4A38; border: 1px solid #D1E5DA; }
  .status--draft { background: #FEF9EE; color: #9A6700; border: 1px solid #F6E2B3; }
  .status--inactive { background: #F5F3ED; color: #8A8275; border: 1px solid #E8DFD1; }
  .status--archived { background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }

  .action-btns { display: flex; gap: 0.5rem; align-items: center; }

  .btn-action {
    padding: 0.35rem 0.85rem;
    min-height: 36px;
    border-radius: 9999px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }

  .btn-action--view {
    border-color: #D1E5DA;
    color: #073327;
    background: #F4F8F5;
  }

  .btn-action--danger {
    border-color: #FECACA;
    color: #991B1B;
    background: #FEF2F2;
  }

  .btn-action--danger:hover:not(:disabled) { opacity: 0.85; }
  .btn-action--danger:disabled { opacity: 0.4; cursor: not-allowed; }

  .empty-row {
    text-align: center;
    color: #8A8275;
    padding: 3.5rem !important;
  }

  .panel-loading {
    padding: 3rem;
    text-align: center;
    color: #8A8275;
  }

  .panel-error {
    background: #FEF2F2;
    color: #991B1B;
    border: 1.5px solid #FECACA;
    border-radius: 16px;
    padding: 1rem 1.25rem;
    margin: 1rem 0;
    font-size: 0.875rem;
  }
`;

export default AdminCatalogPage;
