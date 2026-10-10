import React, { useState, useEffect } from 'react';
import { quickCreateProduct, uploadProductMediaDirect } from '../../api/catalog.js';

interface QuickVariantState {
  packageSize: string;
  price: string;
  compareAtPrice: string;
  stock: string;
}

export interface QuickAddProductDrawerProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (productId: string) => void;
  categories: Array<{ id: string; name: string }>;
}

export function QuickAddProductDrawer({
  open,
  onClose,
  onSuccess,
  categories,
}: QuickAddProductDrawerProps): React.ReactElement | null {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [variants, setVariants] = useState<QuickVariantState[]>([
    { packageSize: '500ml', price: '', compareAtPrice: '', stock: '25' },
  ]);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when drawer opens
  useEffect(() => {
    if (open) {
      setStep(1);
      setError(null);
      setUploadError(null);
      if (categories.length > 0 && !categoryId) {
        setCategoryId(categories[0]?.id || '');
      }
    }
  }, [open, categories, categoryId]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setUploadError(null);
    try {
      const res = await uploadProductMediaDirect(file);
      setImageUrl(res.publicUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      { packageSize: '', price: '', compareAtPrice: '', stock: '' },
    ]);
  };

  const removeVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: keyof QuickVariantState, value: string) => {
    setVariants((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  };

  const handlePublish = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const validVariants = variants
        .filter((v) => v.packageSize.trim() && parseFloat(v.price) > 0)
        .map((v) => {
          const item: {
            packageSize: string;
            price: number;
            compareAtPrice?: number | undefined;
            stock?: number | undefined;
          } = {
            packageSize: v.packageSize.trim(),
            price: Math.round(parseFloat(v.price) * 100),
          };
          if (v.compareAtPrice && parseFloat(v.compareAtPrice) > 0) {
            item.compareAtPrice = Math.round(parseFloat(v.compareAtPrice) * 100);
          }
          if (v.stock && parseInt(v.stock, 10) >= 0) {
            item.stock = parseInt(v.stock, 10);
          }
          return item;
        });

      if (validVariants.length === 0) {
        throw new Error('Please add at least one variant with a valid package size and price.');
      }

      const payload: {
        name: string;
        categoryId: string;
        imageUrl?: string | undefined;
        variants: typeof validVariants;
      } = {
        name: name.trim(),
        categoryId,
        variants: validVariants,
      };

      if (imageUrl.trim()) {
        payload.imageUrl = imageUrl.trim();
      }

      const result = await quickCreateProduct(payload);

      onSuccess(result.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={submitting ? undefined : onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(7, 51, 39, 0.45)',
          backdropFilter: 'blur(3px)',
          zIndex: 1000,
          transition: 'opacity 0.2s ease',
        }}
        aria-hidden="true"
      />

      {/* Drawer Container */}
      <aside
        id="quick-add-product-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-drawer-title"
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(520px, 100vw)',
          background: '#FAF8F4',
          zIndex: 1001,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(7, 51, 39, 0.22)',
          fontFamily: 'var(--font-family-sans)',
          animation: 'slide-in-right 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
            color: '#FFFDF9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <div>
            <h2
              id="quick-add-drawer-title"
              style={{
                margin: 0,
                fontWeight: 700,
                fontSize: '1.15rem',
                fontFamily: 'serif',
                letterSpacing: '-0.01em',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <span>⚡</span> Quick Add Product
            </h2>
            <div style={{ fontSize: '0.78rem', color: '#D1E5DA', marginTop: '0.2rem' }}>
              Step {step} of 3 — {step === 1 ? 'Product Basics' : step === 2 ? 'Sizes & Pricing' : 'Review & Publish'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close drawer"
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              color: '#FFFDF9',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              transition: 'background 0.15s ease',
            }}
          >
            ✕
          </button>
        </div>

        {/* Step Indicator Progress Bar */}
        <div
          style={{
            display: 'flex',
            padding: '0.65rem 1.5rem 0.85rem 1.5rem',
            gap: '0.5rem',
            background: '#073327',
          }}
        >
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: '4px',
                borderRadius: '9999px',
                background: s <= step ? '#C48B28' : 'rgba(255, 255, 255, 0.2)',
                transition: 'background 0.2s ease',
              }}
            />
          ))}
        </div>

        {/* Scrollable Form Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
          {/* ── STEP 1: BASICS ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label
                  htmlFor="quick-product-name"
                  style={{
                    fontWeight: 700,
                    color: '#073327',
                    fontSize: '0.875rem',
                    display: 'block',
                    marginBottom: '0.4rem',
                  }}
                >
                  Product Name <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  id="quick-product-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wood Pressed Groundnut Oil"
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    border: '1.5px solid #E8DFD1',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box',
                    background: '#FFFFFF',
                    color: '#1C1917',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="quick-product-category"
                  style={{
                    fontWeight: 700,
                    color: '#073327',
                    fontSize: '0.875rem',
                    display: 'block',
                    marginBottom: '0.4rem',
                  }}
                >
                  Category <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  id="quick-product-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    border: '1.5px solid #E8DFD1',
                    fontSize: '0.95rem',
                    background: '#FFFFFF',
                    color: '#1C1917',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                >
                  <option value="">Select a category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  style={{
                    fontWeight: 700,
                    color: '#073327',
                    fontSize: '0.875rem',
                    display: 'block',
                    marginBottom: '0.4rem',
                  }}
                >
                  Product Photo (Optional)
                </label>

                {imageUrl ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      padding: '0.75rem',
                      background: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1.5px solid #E8DFD1',
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt="Product preview"
                      style={{
                        width: '64px',
                        height: '64px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        background: '#FAF7F0',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: '#5C5549',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {imageUrl}
                      </div>
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        style={{
                          marginTop: '0.25rem',
                          background: 'none',
                          border: 'none',
                          color: '#DC2626',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Remove photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1.5px dashed #C48B28',
                      borderRadius: '14px',
                      padding: '1.25rem',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>📷</div>
                    <label
                      htmlFor="quick-photo-upload"
                      style={{
                        display: 'inline-block',
                        padding: '0.45rem 1rem',
                        borderRadius: '9999px',
                        background: '#FAF7F0',
                        border: '1px solid #E8DFD1',
                        color: '#073327',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        cursor: uploadingImage ? 'wait' : 'pointer',
                      }}
                    >
                      {uploadingImage ? 'Uploading image...' : 'Choose File to Upload'}
                    </label>
                    <input
                      id="quick-photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileUpload(e)}
                      disabled={uploadingImage}
                      style={{ display: 'none' }}
                    />
                    <div style={{ margin: '0.5rem 0', fontSize: '0.75rem', color: '#8A8275' }}>
                      — or paste an image URL —
                    </div>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.45rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #E8DFD1',
                        fontSize: '0.82rem',
                        boxSizing: 'border-box',
                      }}
                    />
                    {uploadError && (
                      <div style={{ marginTop: '0.5rem', color: '#DC2626', fontSize: '0.78rem' }}>
                        {uploadError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 2: PRICING & VARIANTS ── */}
          {step === 2 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                }}
              >
                <div style={{ fontWeight: 700, color: '#073327', fontSize: '0.95rem' }}>
                  📦 Sizes & Pricing
                </div>
                <div style={{ fontSize: '0.78rem', color: '#8A8275' }}>
                  Prices in Indian Rupees (₹)
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {variants.map((v, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1.5px solid #E8DFD1',
                      borderRadius: '14px',
                      padding: '1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          color: '#073327',
                          fontSize: '0.85rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <span>Size {idx + 1}</span>
                        {idx === 0 && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              background: '#E8DFD1',
                              color: '#073327',
                              padding: '0.1rem 0.45rem',
                              borderRadius: '9999px',
                            }}
                          >
                            Default
                          </span>
                        )}
                      </span>
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#DC2626',
                            cursor: 'pointer',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#5C5549',
                            display: 'block',
                            marginBottom: '0.25rem',
                          }}
                        >
                          Package Size *
                        </label>
                        <input
                          type="text"
                          value={v.packageSize}
                          onChange={(e) => updateVariant(idx, 'packageSize', e.target.value)}
                          placeholder="e.g. 500ml, 1 Litre"
                          style={{
                            width: '100%',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            border: '1.5px solid #E8DFD1',
                            fontSize: '0.875rem',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#5C5549',
                            display: 'block',
                            marginBottom: '0.25rem',
                          }}
                        >
                          Price (₹) *
                        </label>
                        <input
                          type="number"
                          value={v.price}
                          onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                          placeholder="190"
                          min="1"
                          style={{
                            width: '100%',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            border: '1.5px solid #E8DFD1',
                            fontSize: '0.875rem',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#5C5549',
                            display: 'block',
                            marginBottom: '0.25rem',
                          }}
                        >
                          Original Price (₹)
                        </label>
                        <input
                          type="number"
                          value={v.compareAtPrice}
                          onChange={(e) => updateVariant(idx, 'compareAtPrice', e.target.value)}
                          placeholder="220 (optional)"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            border: '1.5px solid #E8DFD1',
                            fontSize: '0.875rem',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#5C5549',
                            display: 'block',
                            marginBottom: '0.25rem',
                          }}
                        >
                          Initial Stock
                        </label>
                        <input
                          type="number"
                          value={v.stock}
                          onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                          placeholder="25 (units)"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            border: '1.5px solid #E8DFD1',
                            fontSize: '0.875rem',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addVariant}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '12px',
                    border: '1.5px dashed #C48B28',
                    background: 'transparent',
                    color: '#C48B28',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <span>+</span> Add Another Package Size
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: REVIEW & PUBLISH ── */}
          {step === 3 && (
            <div>
              <div style={{ fontWeight: 700, color: '#073327', marginBottom: '1rem', fontSize: '0.95rem' }}>
                ✅ Review Before Publishing
              </div>

              <div
                style={{
                  background: '#FFFFFF',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '16px',
                  padding: '1.25rem',
                  marginBottom: '1rem',
                }}
              >
                {imageUrl && (
                  <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
                    <img
                      src={imageUrl}
                      alt={name}
                      style={{
                        maxWidth: '120px',
                        maxHeight: '120px',
                        objectFit: 'contain',
                        borderRadius: '12px',
                        background: '#FAF7F0',
                        border: '1px solid #E8DFD1',
                      }}
                    />
                  </div>
                )}

                <div
                  style={{
                    fontWeight: 800,
                    fontSize: '1.15rem',
                    color: '#073327',
                    marginBottom: '0.35rem',
                    fontFamily: 'serif',
                  }}
                >
                  {name}
                </div>

                <div style={{ fontSize: '0.82rem', color: '#8A8275', marginBottom: '1rem' }}>
                  Category:{' '}
                  <strong style={{ color: '#073327' }}>
                    {categories.find((c) => c.id === categoryId)?.name || 'General'}
                  </strong>
                </div>

                <div
                  style={{
                    borderTop: '1px solid #F3ECE0',
                    paddingTop: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#8A8275', textTransform: 'uppercase' }}>
                    Package Sizes & Pricing
                  </div>
                  {variants
                    .filter((v) => v.packageSize.trim() && parseFloat(v.price) > 0)
                    .map((v, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.45rem 0',
                          borderBottom: i < variants.length - 1 ? '1px dashed #F3ECE0' : 'none',
                          fontSize: '0.875rem',
                        }}
                      >
                        <span style={{ color: '#1C1917', fontWeight: 600 }}>
                          {v.packageSize}
                          {v.stock ? (
                            <span style={{ color: '#8A8275', fontSize: '0.75rem', marginLeft: '0.4rem' }}>
                              ({v.stock} in stock)
                            </span>
                          ) : null}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {v.compareAtPrice && parseFloat(v.compareAtPrice) > parseFloat(v.price) && (
                            <span style={{ textDecoration: 'line-through', color: '#9CA3AF', fontSize: '0.8rem' }}>
                              ₹{v.compareAtPrice}
                            </span>
                          )}
                          <span style={{ fontWeight: 800, color: '#073327' }}>
                            ₹{v.price}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {error && (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    background: '#FEF2F2',
                    border: '1.5px solid #FECACA',
                    color: '#991B1B',
                    borderRadius: '12px',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                  }}
                >
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div
          style={{
            padding: '1.15rem 1.5rem',
            background: '#FFFFFF',
            borderTop: '1.5px solid #E8DFD1',
            display: 'flex',
            gap: '0.75rem',
          }}
        >
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              disabled={submitting}
              style={{
                flex: 1,
                padding: '0.75rem',
                minHeight: '48px',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                background: '#FFFFFF',
                color: '#073327',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontSize: '0.9rem',
              }}
            >
              ← Back
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={
                step === 1
                  ? !name.trim() || !categoryId
                  : variants.every((v) => !v.packageSize.trim() || !v.price)
              }
              style={{
                flex: 2,
                padding: '0.75rem',
                minHeight: '48px',
                borderRadius: '9999px',
                border: 'none',
                background: '#073327',
                color: '#FFFDF9',
                fontWeight: 800,
                cursor:
                  step === 1
                    ? !name.trim() || !categoryId
                      ? 'not-allowed'
                      : 'pointer'
                    : variants.every((v) => !v.packageSize.trim() || !v.price)
                    ? 'not-allowed'
                    : 'pointer',
                fontSize: '0.9rem',
                opacity:
                  step === 1
                    ? !name.trim() || !categoryId
                      ? 0.5
                      : 1
                    : variants.every((v) => !v.packageSize.trim() || !v.price)
                    ? 0.5
                    : 1,
                transition: 'opacity 0.15s ease',
              }}
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              disabled={submitting}
              style={{
                flex: 2,
                padding: '0.75rem',
                minHeight: '48px',
                borderRadius: '9999px',
                border: 'none',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                fontWeight: 800,
                cursor: submitting ? 'wait' : 'pointer',
                fontSize: '0.9rem',
                boxShadow: '0 4px 12px rgba(7, 51, 39, 0.2)',
              }}
            >
              {submitting ? 'Publishing Product...' : '🚀 Publish Product'}
            </button>
          )}
        </div>
      </aside>

      <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        @media (max-width: 640px) {
          #quick-add-product-drawer {
            width: 100vw !important;
            max-width: 100vw !important;
          }
        }
      `}</style>
    </>
  );
}

export default QuickAddProductDrawer;
