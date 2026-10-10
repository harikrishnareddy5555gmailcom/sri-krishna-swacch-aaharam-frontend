import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getAdminProducts,
  setVariantStock,
  updateVariant,
  broadcastStockUpdate,
  formatPrice,
} from '../../api/catalog.js';
import { SmartProductImage } from '../SmartProductImage.js';

export interface QuickStockManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilter?: 'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'IN_STOCK';
  onStockUpdated?: () => void;
}

interface VariantItem {
  id: string;
  name: string;
  sku: string;
  price: number; // in paise
  compareAtPrice?: number | null;
  status: string;
  inventoryItem?: {
    onHand: number;
    reserved: number;
    committed: number;
    lowStockThreshold: number;
  } | null;
}

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  category?: {
    id: string;
    name: string;
  };
  media?: Array<{ id: string; url: string; altText?: string }>;
  variants: VariantItem[];
}

interface DraftItem {
  stock: number;
  priceRupees: string;
  isSaving: boolean;
  feedback?: { type: 'success' | 'error'; text: string } | null | undefined;
}

export function QuickStockManagerModal({
  isOpen,
  onClose,
  initialFilter = 'ALL',
  onStockUpdated,
}: QuickStockManagerModalProps): React.ReactElement | null {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'IN_STOCK'>(
    initialFilter,
  );

  // Local draft states for each variant: { [variantId]: DraftItem }
  const [drafts, setDrafts] = useState<Record<string, DraftItem>>({});

  // Sync initialFilter when opened
  useEffect(() => {
    if (isOpen) {
      setFilterTab(initialFilter);
    }
  }, [isOpen, initialFilter]);

  // Load products data
  const loadCatalogData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await getAdminProducts({ limit: 100 })) as { data: ProductItem[] };
      const items = res.data || [];
      setProducts(items);

      // Initialize drafts from authoritative data
      const newDrafts: typeof drafts = {};
      items.forEach((p) => {
        p.variants?.forEach((v) => {
          const currentOnHand = v.inventoryItem?.onHand ?? 0;
          newDrafts[v.id] = {
            stock: currentOnHand,
            priceRupees: (v.price / 100).toFixed(0),
            isSaving: false,
          };
        });
      });
      setDrafts(newDrafts);
    } catch (err) {
      setError((err as Error).message || 'Failed to load product catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadCatalogData();
    }
  }, [isOpen, loadCatalogData]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Update a single draft property
  const updateDraft = (variantId: string, updates: Partial<(typeof drafts)[string]>) => {
    setDrafts((prev) => ({
      ...prev,
      [variantId]: {
        ...(prev[variantId] || { stock: 0, priceRupees: '0', isSaving: false }),
        ...updates,
      },
    }));
  };

  // Execute quick stock update
  const handleSaveStock = async (
    productId: string,
    variantId: string,
    targetStock: number,
    targetPriceRupees?: string,
  ) => {
    const draft = drafts[variantId];
    if (draft?.isSaving) return;

    updateDraft(variantId, { isSaving: true, feedback: undefined });

    try {
      // 1. Update stock level
      await setVariantStock(
        variantId,
        Math.max(0, targetStock),
        targetStock === 0 ? 'Admin marked Out of Stock' : `Admin updated stock to ${targetStock}`,
      );

      // 2. If price was also changed and is valid, update price in paise
      let updatedPricePaise: number | undefined;
      if (targetPriceRupees !== undefined) {
        const numPrice = parseFloat(targetPriceRupees);
        if (!isNaN(numPrice) && numPrice >= 0) {
          updatedPricePaise = Math.round(numPrice * 100);
          await updateVariant(productId, variantId, { price: updatedPricePaise });
        }
      }

      // 3. Broadcast real-time event to storefront & all open pages
      broadcastStockUpdate(variantId, targetStock, updatedPricePaise);

      // 4. Update local product state immutably
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          return {
            ...p,
            variants: p.variants.map((v) => {
              if (v.id !== variantId) return v;
              return {
                ...v,
                price: updatedPricePaise ?? v.price,
                inventoryItem: {
                  onHand: targetStock,
                  reserved: v.inventoryItem?.reserved ?? 0,
                  committed: v.inventoryItem?.committed ?? 0,
                  lowStockThreshold: v.inventoryItem?.lowStockThreshold ?? 5,
                },
              };
            }),
          };
        }),
      );

      updateDraft(variantId, {
        stock: targetStock,
        priceRupees: targetPriceRupees ?? draft?.priceRupees ?? '0',
        isSaving: false,
        feedback: {
          type: 'success',
          text: targetStock === 0 ? 'Marked Out of Stock ✓' : `Stock updated to ${targetStock} ✓`,
        },
      });

      // Clear feedback after 3s
      setTimeout(() => {
        updateDraft(variantId, { feedback: undefined });
      }, 3000);

      // Notify parent to refresh low-stock card count
      onStockUpdated?.();
    } catch (err) {
      updateDraft(variantId, {
        isSaving: false,
        feedback: {
          type: 'error',
          text: (err as Error).message || 'Failed to update stock',
        },
      });
    }
  };

  // Filter products based on search and tab
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesCat = p.category?.name.toLowerCase().includes(q) ?? false;
        const matchesSku = p.variants?.some((v) => v.sku.toLowerCase().includes(q)) ?? false;
        if (!matchesName && !matchesCat && !matchesSku) return false;
      }

      // Tab filter: available stock = onHand - reserved - committed
      const totalStock = p.variants?.reduce((sum, v) => {
        const onHand = v.inventoryItem?.onHand ?? 0;
        const res = v.inventoryItem?.reserved ?? 0;
        const com = v.inventoryItem?.committed ?? 0;
        return sum + Math.max(0, onHand - res - com);
      }, 0) ?? 0;
      const minThreshold = Math.min(...(p.variants?.map((v) => v.inventoryItem?.lowStockThreshold ?? 5) || [5]));

      if (filterTab === 'OUT_OF_STOCK') {
        return totalStock === 0;
      }
      if (filterTab === 'LOW_STOCK') {
        return totalStock > 0 && totalStock <= minThreshold;
      }
      if (filterTab === 'IN_STOCK') {
        return totalStock > minThreshold;
      }

      return true;
    });
  }, [products, search, filterTab]);

  // Overall counts for tabs
  const tabCounts = useMemo(() => {
    let outOfStock = 0;
    let lowStock = 0;
    let inStock = 0;

    products.forEach((p) => {
      const totalStock = p.variants?.reduce((sum, v) => {
        const onHand = v.inventoryItem?.onHand ?? 0;
        const res = v.inventoryItem?.reserved ?? 0;
        const com = v.inventoryItem?.committed ?? 0;
        return sum + Math.max(0, onHand - res - com);
      }, 0) ?? 0;
      const minThreshold = Math.min(...(p.variants?.map((v) => v.inventoryItem?.lowStockThreshold ?? 5) || [5]));

      if (totalStock === 0) outOfStock++;
      else if (totalStock <= minThreshold) lowStock++;
      else inStock++;
    });

    return { total: products.length, outOfStock, lowStock, inStock };
  }, [products]);

  if (!isOpen) return null;

  return (
    <div
      id="quick-stock-manager-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Stock and Price Manager"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(7, 26, 20, 0.65)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease-out',
      }}
    >
      <div
        className="stock-manager-card"
        style={{
          background: '#FAF8F4',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '920px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          border: '1.5px solid #E8DFD1',
          overflow: 'hidden',
          animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
            color: '#FFFDF9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span style={{ fontSize: '1.75rem' }}>⚡</span>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  fontFamily: 'serif',
                  letterSpacing: '0.02em',
                }}
              >
                Quick Stock & Price Manager
              </h2>
              <p
                style={{
                  margin: '0.2rem 0 0',
                  fontSize: '0.78rem',
                  color: 'rgba(255, 253, 249, 0.75)',
                }}
              >
                Instantly adjust inventory & prices. Changes reflect live on the user storefront.
              </p>
            </div>
          </div>

          <button
            id="close-stock-manager-btn"
            type="button"
            onClick={onClose}
            aria-label="Close stock manager"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#FFFDF9',
              fontSize: '1.2rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s',
            }}
          >
            ✕
          </button>
        </div>

        {/* Filter Bar & Search */}
        <div
          style={{
            padding: '1rem 1.75rem',
            background: '#FFFFFF',
            borderBottom: '1.5px solid #E8DFD1',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          {/* Quick Filter Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              id="filter-all-stock"
              type="button"
              onClick={() => setFilterTab('ALL')}
              style={{
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                border: filterTab === 'ALL' ? '2px solid #073327' : '1.5px solid #E8DFD1',
                background: filterTab === 'ALL' ? '#073327' : '#FAF7F0',
                color: filterTab === 'ALL' ? '#FFFDF9' : '#073327',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              📦 All Products ({tabCounts.total})
            </button>
            <button
              id="filter-low-stock"
              type="button"
              onClick={() => setFilterTab('LOW_STOCK')}
              style={{
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                border: filterTab === 'LOW_STOCK' ? '2px solid #D97706' : '1.5px solid #FDE68A',
                background: filterTab === 'LOW_STOCK' ? '#D97706' : '#FEF3C7',
                color: filterTab === 'LOW_STOCK' ? '#FFFDF9' : '#92400E',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              ⚠️ Low Stock ({tabCounts.lowStock})
            </button>
            <button
              id="filter-out-of-stock"
              type="button"
              onClick={() => setFilterTab('OUT_OF_STOCK')}
              style={{
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                border: filterTab === 'OUT_OF_STOCK' ? '2px solid #DC2626' : '1.5px solid #FECACA',
                background: filterTab === 'OUT_OF_STOCK' ? '#DC2626' : '#FEE2E2',
                color: filterTab === 'OUT_OF_STOCK' ? '#FFFDF9' : '#991B1B',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              🛑 Out of Stock ({tabCounts.outOfStock})
            </button>
            <button
              id="filter-in-stock"
              type="button"
              onClick={() => setFilterTab('IN_STOCK')}
              style={{
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                border: filterTab === 'IN_STOCK' ? '2px solid #059669' : '1.5px solid #A7F3D0',
                background: filterTab === 'IN_STOCK' ? '#059669' : '#D1FAE5',
                color: filterTab === 'IN_STOCK' ? '#FFFDF9' : '#065F46',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              ✓ In Stock ({tabCounts.inStock})
            </button>
          </div>

          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <span
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '0.9rem',
                color: '#8A8275',
              }}
            >
              🔍
            </span>
            <input
              id="stock-manager-search"
              type="search"
              placeholder="Search product by name, category, or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 1rem 0.65rem 2.4rem',
                borderRadius: '12px',
                border: '1.5px solid #E8DFD1',
                background: '#FAF7F0',
                fontSize: '0.88rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Product List Content Area */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem 1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {loading && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#6B7280' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem', animation: 'spin 1s infinite linear' }}>
                ⏳
              </div>
              <p style={{ fontWeight: 600 }}>Loading inventory items...</p>
            </div>
          )}

          {error && (
            <div
              style={{
                background: '#FEE2E2',
                border: '1.5px solid #FCA5A5',
                color: '#991B1B',
                padding: '1rem',
                borderRadius: '12px',
                fontSize: '0.88rem',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <div
              style={{
                textAlign: 'center',
                padding: '3rem 1rem',
                background: '#FFFFFF',
                borderRadius: '16px',
                border: '1.5px dashed #E8DFD1',
              }}
            >
              <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>📭</span>
              <h3 style={{ margin: '0 0 0.35rem 0', color: '#073327', fontSize: '1.1rem' }}>
                No matching products found
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#8A8275' }}>
                Try clearing your search or switching to another filter tab.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            filteredProducts.map((product) => {
              const primaryImage = product.media?.[0]?.url;

              return (
                <div
                  key={product.id}
                  className="stock-product-card"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '18px',
                    border: '1.5px solid #E8DFD1',
                    padding: '1.25rem',
                    boxShadow: '0 2px 10px rgba(7, 51, 39, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                  }}
                >
                  {/* Product Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        background: '#FAF7F0',
                        border: '1px solid #E8DFD1',
                        overflow: 'hidden',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {primaryImage ? (
                        <SmartProductImage
                          src={primaryImage}
                          alt={product.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={{ fontSize: '1.5rem' }}>🫒</span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: '1rem',
                            fontWeight: 800,
                            color: '#073327',
                            letterSpacing: '0.01em',
                          }}
                        >
                          {product.name}
                        </h4>
                        {product.category && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: '#F3E8CE',
                              color: '#7A5210',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '9999px',
                            }}
                          >
                            {product.category.name}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#8A8275' }}>
                        Slug: {product.slug} • {product.variants.length} packaging size(s)
                      </span>
                    </div>
                  </div>

                  {/* Variants Grid */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      background: '#FAF8F4',
                      padding: '0.85rem',
                      borderRadius: '14px',
                      border: '1px solid #E8DFD1',
                    }}
                  >
                    {product.variants.map((variant) => {
                      const currentOnHand = variant.inventoryItem?.onHand ?? 0;
                      const currentReserved = variant.inventoryItem?.reserved ?? 0;
                      const currentCommitted = variant.inventoryItem?.committed ?? 0;
                      const currentAvailable = Math.max(0, currentOnHand - currentReserved - currentCommitted);
                      const threshold = variant.inventoryItem?.lowStockThreshold ?? 5;
                      const isOutOfStock = currentAvailable <= 0;
                      const isLow = currentAvailable > 0 && currentAvailable <= threshold;

                      const draft = drafts[variant.id] || {
                        stock: currentOnHand,
                        priceRupees: (variant.price / 100).toFixed(0),
                        isSaving: false,
                      };

                      return (
                        <div
                          key={variant.id}
                          id={`stock-variant-row-${variant.id}`}
                          style={{
                            background: '#FFFFFF',
                            borderRadius: '12px',
                            padding: '0.85rem 1rem',
                            border: isOutOfStock
                              ? '1.5px solid #FECACA'
                              : isLow
                                ? '1.5px solid #FDE68A'
                                : '1.5px solid #E8DFD1',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.85rem',
                          }}
                        >
                          {/* Variant Info */}
                          <div style={{ minWidth: '160px', flex: '1' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#073327' }}>
                                {variant.name}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  color: '#6B7280',
                                  background: '#F3F4F6',
                                  padding: '0.1rem 0.4rem',
                                  borderRadius: '6px',
                                  fontFamily: 'monospace',
                                }}
                              >
                                {variant.sku}
                              </span>
                            </div>

                            {/* Stock Badge & Breakdown */}
                            <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {isOutOfStock ? (
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    color: '#DC2626',
                                    background: '#FEE2E2',
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '9999px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                  }}
                                >
                                  🛑 Out of Stock (0)
                                </span>
                              ) : isLow ? (
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    color: '#B45309',
                                    background: '#FEF3C7',
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '9999px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                  }}
                                >
                                  ⚠️ Low Stock ({currentAvailable} available)
                                </span>
                              ) : (
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    color: '#065F46',
                                    background: '#D1FAE5',
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '9999px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                  }}
                                >
                                  ✓ In Stock ({currentAvailable} available)
                                </span>
                              )}
                              {currentCommitted > 0 && (
                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    color: '#92400E',
                                    background: '#FEF3C7',
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '6px',
                                  }}
                                >
                                  📦 {currentCommitted} in packing/orders
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Price Input Block */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <label
                              htmlFor={`price-input-${variant.id}`}
                              style={{ fontSize: '0.72rem', fontWeight: 700, color: '#7A5210' }}
                            >
                              Price (₹)
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#073327' }}>₹</span>
                              <input
                                id={`price-input-${variant.id}`}
                                type="number"
                                min="0"
                                step="1"
                                value={draft.priceRupees}
                                onChange={(e) => updateDraft(variant.id, { priceRupees: e.target.value })}
                                style={{
                                  width: '80px',
                                  padding: '0.35rem 0.5rem',
                                  borderRadius: '8px',
                                  border: '1.5px solid #E8DFD1',
                                  fontSize: '0.85rem',
                                  fontWeight: 700,
                                  color: '#073327',
                                  background: '#FAF7F0',
                                  textAlign: 'right',
                                }}
                              />
                            </div>
                          </div>

                          {/* Stock Controls Block */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <label
                              htmlFor={`stock-input-${variant.id}`}
                              style={{ fontSize: '0.72rem', fontWeight: 700, color: '#073327' }}
                            >
                              Stock Units
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <button
                                type="button"
                                aria-label="Subtract 1 unit"
                                onClick={() =>
                                  updateDraft(variant.id, {
                                    stock: Math.max(0, draft.stock - 1),
                                  })
                                }
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '6px',
                                  border: '1px solid #E8DFD1',
                                  background: '#FAF7F0',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                −
                              </button>

                              <input
                                id={`stock-input-${variant.id}`}
                                type="number"
                                min="0"
                                value={draft.stock}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  updateDraft(variant.id, {
                                    stock: isNaN(val) ? 0 : Math.max(0, val),
                                  });
                                }}
                                style={{
                                  width: '65px',
                                  padding: '0.35rem 0.4rem',
                                  borderRadius: '8px',
                                  border: '1.5px solid #E8DFD1',
                                  fontSize: '0.88rem',
                                  fontWeight: 800,
                                  textAlign: 'center',
                                  color: draft.stock === 0 ? '#DC2626' : '#073327',
                                  background: '#FAF7F0',
                                }}
                              />

                              <button
                                type="button"
                                aria-label="Add 1 unit"
                                onClick={() =>
                                  updateDraft(variant.id, {
                                    stock: draft.stock + 1,
                                  })
                                }
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '6px',
                                  border: '1px solid #E8DFD1',
                                  background: '#FAF7F0',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {/* Quick Action Presets & Save */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            {/* Instant Out of Stock Button */}
                            <button
                              id={`btn-out-of-stock-${variant.id}`}
                              type="button"
                              onClick={() => {
                                updateDraft(variant.id, { stock: 0 });
                                void handleSaveStock(product.id, variant.id, 0, draft.priceRupees);
                              }}
                              disabled={draft.isSaving}
                              title="Set stock immediately to 0"
                              style={{
                                padding: '0.35rem 0.65rem',
                                borderRadius: '8px',
                                border: '1px solid #FECACA',
                                background: '#FEF2F2',
                                color: '#DC2626',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              🛑 Out of Stock
                            </button>

                            {/* +10 Restock preset */}
                            <button
                              type="button"
                              onClick={() => {
                                const newQty = (currentOnHand || 0) + 10;
                                updateDraft(variant.id, { stock: newQty });
                                void handleSaveStock(product.id, variant.id, newQty, draft.priceRupees);
                              }}
                              disabled={draft.isSaving}
                              title="Add 10 units"
                              style={{
                                padding: '0.35rem 0.6rem',
                                borderRadius: '8px',
                                border: '1px solid #BBF7D0',
                                background: '#F0FDF4',
                                color: '#166534',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              +10
                            </button>

                            {/* Save Button */}
                            <button
                              id={`save-stock-btn-${variant.id}`}
                              type="button"
                              onClick={() => void handleSaveStock(product.id, variant.id, draft.stock, draft.priceRupees)}
                              disabled={draft.isSaving}
                              style={{
                                padding: '0.45rem 1rem',
                                borderRadius: '9999px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                                color: '#FFFDF9',
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                cursor: draft.isSaving ? 'not-allowed' : 'pointer',
                                boxShadow: '0 2px 6px rgba(7, 51, 39, 0.2)',
                                transition: 'all 0.15s ease',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                            >
                              {draft.isSaving ? 'Saving...' : '✓ Save'}
                            </button>
                          </div>

                          {/* Inline Feedback Toast */}
                          {draft.feedback && (
                            <div
                              style={{
                                width: '100%',
                                padding: '0.35rem 0.65rem',
                                borderRadius: '8px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                background: draft.feedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                                color: draft.feedback.type === 'success' ? '#065F46' : '#991B1B',
                                border:
                                  draft.feedback.type === 'success' ? '1px solid #A7F3D0' : '1px solid #FECACA',
                              }}
                            >
                              {draft.feedback.text}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '1rem 1.75rem',
            background: '#FFFFFF',
            borderTop: '1.5px solid #E8DFD1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
          }}
        >
          <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>
            Showing {filteredProducts.length} of {products.length} products
          </span>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.55rem 1.4rem',
              borderRadius: '9999px',
              border: '1.5px solid #E8DFD1',
              background: '#FAF7F0',
              color: '#073327',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
