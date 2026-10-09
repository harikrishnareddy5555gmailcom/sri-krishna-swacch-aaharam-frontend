import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../../components/Button.js';
import {
  getAdminContent,
  saveAdminDraft,
  publishAdminDraft,
  revertAdminDraft,
} from '../../api/content.js';
import type {
  StorefrontContentDto,
  StorefrontDraftDto,
  FaqItem,
  PolicyDocument,
  StorefrontPolicies,
  TrustItem,
  ProcessStep,
} from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

type TabKey =
  | 'announcement'
  | 'hero'
  | 'categories'
  | 'featured'
  | 'process'
  | 'story'
  | 'faqs'
  | 'trust'
  | 'policies'
  | 'media';

// ─── Curated Authentic Brand Image Presets ────────────────────────────────────
interface ImagePreset {
  name: string;
  url: string;
  icon: string;
}

const ARTISANAL_IMAGE_PRESETS: ImagePreset[] = [
  { name: 'Cold-Pressed Golden Oil', url: '/hero-oil.jpg', icon: '🌟' },
  { name: 'Natural Harvest Seeds', url: '/hero-natural-foods.jpg', icon: '🌾' },
  { name: 'Groundnut Oil Pure', url: '/category-groundnut.jpg', icon: '🥜' },
  { name: 'Sesame Gingelly Pure', url: '/category-sesame.jpg', icon: '🌿' },
  { name: 'Botanical Cold Extraction', url: '/auth-botanical.jpg', icon: '🍃' },
  { name: 'Natural Whole Foods', url: '/category-natural-foods.jpg', icon: '🍯' },
  { name: 'Chekku Wooden Press', url: '/chekku-press.jpg', icon: '🪵' },
];

// ─── Reusable Fast Image Uploader & Selector ──────────────────────────────────
function ImageUploaderControl({
  id,
  label,
  value,
  onChange,
  altValue,
  onAltChange,
  helperText,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (alt: string) => void;
  helperText?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      style={{
        padding: '1.25rem',
        borderRadius: '0.75rem',
        border: '1.5px solid #E8DFD1',
        background: '#FAF8F4',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <label style={{ fontWeight: 700, fontSize: '0.9rem', color: '#073327' }}>
            {label}
          </label>
          {helperText && (
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#7C7267' }}>
              {helperText}
            </p>
          )}
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            id={`file-upload-${id}`}
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              padding: '0.45rem 0.9rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              backgroundColor: '#073327',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.15)',
            }}
          >
            <span>📁</span>
            <span>Upload Photo from Device</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 160px) 1fr', gap: '1rem', alignItems: 'center' }}>
        <div
          style={{
            height: '110px',
            borderRadius: '0.5rem',
            border: '1px solid #D4C8B0',
            overflow: 'hidden',
            backgroundColor: '#F5EFE6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {value ? (
            <img
              src={value}
              alt={altValue || 'Preview'}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <span style={{ fontSize: '0.8rem', color: '#8A8275' }}>No image chosen</span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5C554D', display: 'block', marginBottom: '0.25rem' }}>
              ⚡ 1-Tap Brand Presets:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {ARTISANAL_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  style={{
                    padding: '0.25rem 0.55rem',
                    fontSize: '0.72rem',
                    borderRadius: '9999px',
                    border: value === preset.url ? '1.5px solid #073327' : '1px solid #D4C8B0',
                    backgroundColor: value === preset.url ? '#EBF5EE' : '#FFFFFF',
                    color: value === preset.url ? '#073327' : '#5C554D',
                    cursor: 'pointer',
                    fontWeight: value === preset.url ? 700 : 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  <span>{preset.icon}</span>
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5C554D', display: 'block', marginBottom: '0.2rem' }}>
              Direct URL / CDN Link:
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="e.g. /hero-oil.jpg or https://..."
              style={{
                width: '100%',
                padding: '0.45rem 0.65rem',
                borderRadius: '0.375rem',
                border: '1px solid #D4C8B0',
                fontSize: '0.8rem',
                color: '#2A2521',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {onAltChange && (
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5C554D', display: 'block', marginBottom: '0.2rem' }}>
                Image Alt Text:
              </label>
              <input
                type="text"
                value={altValue || ''}
                onChange={(e) => onAltChange(e.target.value)}
                placeholder="Accessibility description"
                style={{
                  width: '100%',
                  padding: '0.45rem 0.65rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #D4C8B0',
                  fontSize: '0.8rem',
                  color: '#2A2521',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminContentPage(): React.ReactElement {
  const [data, setData] = useState<StorefrontDraftDto | null>(null);
  const [draft, setDraft] = useState<StorefrontContentDto | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<TabKey | 'full'>('hero');
  const [policyPreviewKey, setPolicyPreviewKey] = useState<keyof StorefrontPolicies>('shippingDelivery');

  const fetchContent = async () => {
    try {
      setLoading(true);
      const res = await getAdminContent();
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
    } catch {
      setStatusMessage({ text: 'Failed to load content configuration.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchContent();
  }, []);

  const handleSaveDraft = async () => {
    if (!draft) return;
    try {
      setSaving(true);
      const res = await saveAdminDraft(draft);
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      setStatusMessage({ text: 'Draft saved successfully. Live storefront remains unchanged until published.', type: 'success' });
      setTimeout(() => setStatusMessage(null), 4000);
    } catch {
      setStatusMessage({ text: 'Failed to save draft.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm('Are you sure you want to publish this draft to the live storefront? Customers will see the new content immediately.')) {
      return;
    }
    try {
      setPublishing(true);
      const res = await publishAdminDraft();
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      setStatusMessage({
        text: `Version ${res.published.version} successfully published to production storefront!`,
        type: 'success',
      });
      setTimeout(() => setStatusMessage(null), 5000);
    } catch {
      setStatusMessage({ text: 'Failed to publish draft to production.', type: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  const handleRevert = async () => {
    if (!window.confirm('Revert all unsaved and unreleased changes to match the current published version?')) {
      return;
    }
    try {
      setSaving(true);
      const res = await revertAdminDraft();
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      setStatusMessage({ text: 'Draft successfully reverted to published version.', type: 'success' });
      setTimeout(() => setStatusMessage(null), 4000);
    } catch {
      setStatusMessage({ text: 'Failed to revert draft.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openPreview = (tab: TabKey | 'full' = activeTab) => {
    setPreviewTab(tab);
    setPreviewOpen(true);
  };

  if (loading || !draft) {
    return (
      <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <h2>Loading Storefront Content Management...</h2>
      </div>
    );
  }

  const tabLabels: Record<TabKey, string> = {
    hero: '1. Hero Section',
    announcement: '2. Announcement Bar',
    categories: '3. Categories',
    featured: '4. Bestsellers',
    process: '5. Chekku Process',
    story: '6. Brand Philosophy',
    faqs: '7. Customer FAQs',
    trust: '8. Trust Guarantees',
    policies: '9. Customer Policies',
    media: '10. Media Manager',
  };

  return (
    <div
      id="admin-content-page"
      style={{
        maxWidth: '1100px',
        margin: '0 auto',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      <div className="container" style={{ maxWidth: '1100px', padding: 0 }}>
        {/* Header & Status Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  color: '#073327',
                  margin: 0,
                }}
              >
                Storefront Content Management
              </h1>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.7rem',
                  borderRadius: '9999px',
                  backgroundColor: data?.hasUnpublishedChanges ? '#FBF5E8' : '#EBF5EE',
                  color: data?.hasUnpublishedChanges ? '#9A6A15' : '#0F5132',
                  border: `1px solid ${data?.hasUnpublishedChanges ? '#F1E3CD' : '#B8DEC8'}`,
                }}
              >
                {data?.hasUnpublishedChanges ? '● Unpublished Draft Changes' : '✓ Live & Published'} (v{data?.published.version})
              </span>
            </div>
            <p style={{ margin: '0.25rem 0 0', color: '#7C7267', fontSize: '0.85rem' }}>
              Configure homepage copy, authentic process storytelling, verified categories, and customer policy documents.
            </p>
          </div>

          {/* Top Actions */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button variant="ghost" size="sm" onClick={() => openPreview(activeTab)}>
              👁️ Preview Current Section
            </Button>
            <Button variant="ghost" size="sm" onClick={() => openPreview('full')}>
              🌐 Full Storefront
            </Button>
            {data?.hasUnpublishedChanges && (
              <Button variant="outline" size="sm" onClick={() => void handleRevert()} disabled={saving || publishing}>
                ↺ Revert
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => void handleSaveDraft()} disabled={saving || publishing}>
              {saving ? 'Saving...' : '💾 Save Draft'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handlePublish()} disabled={saving || publishing}>
              {publishing ? 'Publishing...' : '🚀 Publish'}
            </Button>
          </div>
        </div>

        {/* Feedback message banner */}
        {statusMessage && (
          <div
            style={{
              padding: '0.85rem 1.25rem',
              borderRadius: '0.625rem',
              marginBottom: '1.5rem',
              fontSize: '0.9rem',
              fontWeight: 600,
              backgroundColor: statusMessage.type === 'success' ? '#EBF5EE' : '#FBECEB',
              color: statusMessage.type === 'success' ? '#0F5132' : '#8A2525',
              border: `1px solid ${statusMessage.type === 'success' ? '#B8DEC8' : '#F1BCB9'}`,
            }}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            overflowX: 'auto',
            borderBottom: '1px solid #E8DFD1',
            paddingBottom: '0.75rem',
            marginBottom: '2rem',
          }}
        >
          {(Object.keys(tabLabels) as TabKey[]).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '0.5rem',
                border: activeTab === tabKey ? 'none' : '1px solid #E8DFD1',
                background: activeTab === tabKey ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                color: activeTab === tabKey ? '#ffffff' : '#5C554D',
                fontWeight: activeTab === tabKey ? 700 : 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: activeTab === tabKey ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              {tabLabels[tabKey]}
            </button>
          ))}
        </div>

        {/* Form Panel */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            border: '1px solid #E8DFD1',
            padding: '2rem',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
            overflow: 'hidden',
          }}
        >
          <ArtisanalFoliageCorner size={28} opacity={0.2} />

          {/* ── 1. Hero Tab ──────────────────────────────────────────────── */}
          {activeTab === 'hero' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Hero Banner Configuration</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('hero')}>
                    👁️ Preview Hero Section
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.hero.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, hero: { ...draft.hero, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Hero Section</span>
                  </label>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  Badge Tagline
                </label>
                <input
                  type="text"
                  value={draft.hero.badgeText}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, badgeText: e.target.value } })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Primary Heading
                  </label>
                  <input
                    type="text"
                    value={draft.hero.heading}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, heading: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Highlight Accent Phrase
                  </label>
                  <input
                    type="text"
                    value={draft.hero.highlightText}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, highlightText: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  Description
                </label>
                <textarea
                  rows={3}
                  value={draft.hero.description}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, description: e.target.value } })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Primary CTA Text
                  </label>
                  <input
                    type="text"
                    value={draft.hero.ctaText}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaText: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Primary CTA Link
                  </label>
                  <input
                    type="text"
                    value={draft.hero.ctaLink}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaLink: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>

              {/* Fast Hero Image Uploader & Presets */}
              <ImageUploaderControl
                id="hero-image"
                label="Hero Banner Image Asset"
                value={draft.hero.imageUrl}
                onChange={(url) => setDraft({ ...draft, hero: { ...draft.hero, imageUrl: url } })}
                altValue={draft.hero.imageAlt}
                onAltChange={(alt) => setDraft({ ...draft, hero: { ...draft.hero, imageAlt: alt } })}
                helperText="Upload any high-res banner photo from your device, pick an authentic brand preset, or enter a direct URL."
              />
            </div>
          )}

          {/* ── 2. Announcement Bar Tab ──────────────────────────────────── */}
          {activeTab === 'announcement' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Top Announcement Bar</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('announcement')}>
                    👁️ Preview Announcement Bar
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.announcement.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, announcement: { ...draft.announcement, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Announcement Bar</span>
                  </label>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  Banner Message Text
                </label>
                <input
                  type="text"
                  value={draft.announcement.text}
                  onChange={(e) =>
                    setDraft({ ...draft, announcement: { ...draft.announcement, text: e.target.value } })
                  }
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Action Link Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={draft.announcement.linkText ?? ''}
                    onChange={(e) =>
                      setDraft({ ...draft, announcement: { ...draft.announcement, linkText: e.target.value } })
                    }
                    placeholder="e.g. Shop Now →"
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Action Target Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={draft.announcement.linkUrl ?? ''}
                    onChange={(e) =>
                      setDraft({ ...draft, announcement: { ...draft.announcement, linkUrl: e.target.value } })
                    }
                    placeholder="e.g. /catalog"
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 3. Categories Tab ────────────────────────────────────────── */}
          {activeTab === 'categories' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Product Categories &amp; Availability</h3>
                <Button variant="outline" size="sm" onClick={() => openPreview('categories')}>
                  👁️ Preview Categories
                </Button>
              </div>

              <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                Only available cold-pressed oil categories are enabled initially. Future categories (e.g. Raw Honey, Natural Foods) are addable without code edits.
              </p>

              <div
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={draft.categories.onlyAvailableOils}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        categories: { ...draft.categories, onlyAvailableOils: e.target.checked },
                      })
                    }
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Restrict Storefront to Available Oils</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      Hides empty categories until actual products are seeded in the database.
                    </div>
                  </div>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={draft.categories.heading}
                    onChange={(e) =>
                      setDraft({ ...draft, categories: { ...draft.categories, heading: e.target.value } })
                    }
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Subheading
                  </label>
                  <input
                    type="text"
                    value={draft.categories.subheading}
                    onChange={(e) =>
                      setDraft({ ...draft, categories: { ...draft.categories, subheading: e.target.value } })
                    }
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 4. Featured / Bestsellers Tab ────────────────────────────── */}
          {activeTab === 'featured' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Artisanal Bestsellers Section</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('featured')}>
                    👁️ Preview Bestsellers
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.featured.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, featured: { ...draft.featured, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Section</span>
                  </label>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  Badge Text
                </label>
                <input
                  type="text"
                  value={draft.featured.badgeText}
                  onChange={(e) => setDraft({ ...draft, featured: { ...draft.featured, badgeText: e.target.value } })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Heading
                  </label>
                  <input
                    type="text"
                    value={draft.featured.heading}
                    onChange={(e) => setDraft({ ...draft, featured: { ...draft.featured, heading: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Subheading
                  </label>
                  <input
                    type="text"
                    value={draft.featured.subheading}
                    onChange={(e) => setDraft({ ...draft, featured: { ...draft.featured, subheading: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 5. Process & Storytelling Tab ────────────────────────────── */}
          {activeTab === 'process' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Traditional Chekku Process Storytelling</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('process')}>
                    👁️ Preview Process
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.process.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, process: { ...draft.process, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Section</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={draft.process.heading}
                    onChange={(e) =>
                      setDraft({ ...draft, process: { ...draft.process, heading: e.target.value } })
                    }
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Temperature Process Note
                  </label>
                  <input
                    type="text"
                    value={draft.process.temperatureNote}
                    onChange={(e) =>
                      setDraft({ ...draft, process: { ...draft.process, temperatureNote: e.target.value } })
                    }
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  Process Description
                </label>
                <textarea
                  rows={3}
                  value={draft.process.cardDescription}
                  onChange={(e) =>
                    setDraft({ ...draft, process: { ...draft.process, cardDescription: e.target.value } })
                  }
                  style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontFamily: 'inherit' }}
                />
              </div>

              <ImageUploaderControl
                id="process-image"
                label="Chekku Process Production Image"
                value={draft.process.imageUrl ?? '/chekku-press.jpg'}
                onChange={(url) => setDraft({ ...draft, process: { ...draft.process, imageUrl: url } })}
                helperText="Authentic image of wood cold-press mortar & pestle extraction."
              />
            </div>
          )}

          {/* ── 6. Brand Philosophy / Story Tab ──────────────────────────── */}
          {activeTab === 'story' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Brand Philosophy &amp; Heritage</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('story')}>
                    👁️ Preview Philosophy
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.story.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, story: { ...draft.story, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Section</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Tag / Badge
                  </label>
                  <input
                    type="text"
                    value={draft.story.tag}
                    onChange={(e) => setDraft({ ...draft, story: { ...draft.story, tag: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Heading
                  </label>
                  <input
                    type="text"
                    value={draft.story.heading}
                    onChange={(e) => setDraft({ ...draft, story: { ...draft.story, heading: e.target.value } })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>

              <ImageUploaderControl
                id="story-image"
                label="Story Heritage Image"
                value={draft.story.imageUrl}
                onChange={(url) => setDraft({ ...draft, story: { ...draft.story, imageUrl: url } })}
                helperText="Visual showing the artisanal heritage and natural farm purity."
              />
            </div>
          )}

          {/* ── 7. Customer FAQs Tab ─────────────────────────────────────── */}
          {activeTab === 'faqs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Frequently Asked Questions</h3>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('faqs')}>
                    👁️ Preview FAQs
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const updatedFaqs = [...draft.faqs.faqs, { q: 'New question', a: 'Detailed answer' }];
                      setDraft({ ...draft, faqs: { ...draft.faqs, faqs: updatedFaqs } });
                    }}
                  >
                    + Add Question
                  </Button>
                </div>
              </div>

              {draft.faqs.faqs.map((faq: FaqItem, idx: number) => (
                <div
                  key={idx}
                  style={{
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    background: '#faf8f4',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#073327' }}>Question #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updatedFaqs = draft.faqs.faqs.filter((_, i) => i !== idx);
                        setDraft({ ...draft, faqs: { ...draft.faqs, faqs: updatedFaqs } });
                      }}
                      style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                    >
                      Delete
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => {
                      const updated = [...draft.faqs.faqs];
                      updated[idx] = { ...updated[idx]!, q: e.target.value };
                      setDraft({ ...draft, faqs: { ...draft.faqs, faqs: updated } });
                    }}
                    placeholder="Question"
                    style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}
                  />
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => {
                      const updated = [...draft.faqs.faqs];
                      updated[idx] = { ...updated[idx]!, a: e.target.value };
                      setDraft({ ...draft, faqs: { ...draft.faqs, faqs: updated } });
                    }}
                    placeholder="Answer"
                    style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontFamily: 'inherit' }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* ── 8. Trust Guarantees Tab ──────────────────────────────────── */}
          {activeTab === 'trust' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Trust &amp; Quality Guarantees</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Button variant="outline" size="sm" onClick={() => openPreview('trust')}>
                    👁️ Preview Trust Badges
                  </Button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.trust.enabled}
                      onChange={(e) =>
                        setDraft({ ...draft, trust: { ...draft.trust, enabled: e.target.checked } })
                      }
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Enable Section</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                {draft.trust.items.map((item: TrustItem, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      padding: '1rem',
                      borderRadius: '0.75rem',
                      border: '1px solid #E8DFD1',
                      background: '#FAF8F4',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                    }}
                  >
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#073327' }}>Badge #{idx + 1}</span>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const updated = [...draft.trust.items];
                        updated[idx] = { ...updated[idx]!, title: e.target.value };
                        setDraft({ ...draft, trust: { ...draft.trust, items: updated } });
                      }}
                      placeholder="Title"
                      style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #D4C8B0', fontSize: '0.85rem' }}
                    />
                    <input
                      type="text"
                      value={item.sub}
                      onChange={(e) => {
                        const updated = [...draft.trust.items];
                        updated[idx] = { ...updated[idx]!, sub: e.target.value };
                        setDraft({ ...draft, trust: { ...draft.trust, items: updated } });
                      }}
                      placeholder="Subtitle"
                      style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #D4C8B0', fontSize: '0.8rem' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── 9. Policies Tab ──────────────────────────────────────────── */}
          {activeTab === 'policies' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Customer Policy Documents</h3>
                <Button variant="outline" size="sm" onClick={() => openPreview('policies')}>
                  👁️ Preview Policies
                </Button>
              </div>

              <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                Manage delivery, returns, refunds, cancellations, and terms.
              </p>

              {(Object.keys(draft.policies) as (keyof StorefrontPolicies)[]).map((polKey) => {
                const policy: PolicyDocument = draft.policies[polKey];
                return (
                  <div
                    key={polKey}
                    style={{
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-lg)',
                      background: '#faf8f4',
                      border: '1px solid var(--color-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 700, fontSize: '1rem', color: '#073327' }}>{policy.title}</span>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={policy.isPublished}
                          onChange={(e) => {
                            const updatedPolicies = {
                              ...draft.policies,
                              [polKey]: { ...policy, isPublished: e.target.checked },
                            };
                            setDraft({ ...draft, policies: updatedPolicies });
                          }}
                        />
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: policy.isPublished ? '#047857' : '#b45309',
                          }}
                        >
                          {policy.isPublished ? '● Published' : '○ Draft'}
                        </span>
                      </label>
                    </div>

                    <textarea
                      rows={4}
                      value={policy.content}
                      onChange={(e) => {
                        const updatedPolicies = {
                          ...draft.policies,
                          [polKey]: { ...policy, content: e.target.value, lastUpdated: new Date().toISOString() },
                        };
                        setDraft({ ...draft, policies: updatedPolicies });
                      }}
                      style={{
                        width: '100%',
                        padding: '0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--color-border)',
                        fontFamily: 'inherit',
                        fontSize: '0.9rem',
                        lineHeight: 1.5,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* ── 10. Media Manager Tab ────────────────────────────────────── */}
          {activeTab === 'media' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Storefront Media &amp; Visual Assets</h3>
                <Button variant="outline" size="sm" onClick={() => openPreview('media')}>
                  👁️ Preview Media Gallery
                </Button>
              </div>

              <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                Update and upload photography directly from your computer or phone. Changes immediately reflect in draft and can be previewed.
              </p>

              <ImageUploaderControl
                id="media-hero"
                label="1. Hero Banner Main Image"
                value={draft.hero.imageUrl}
                onChange={(url) => setDraft({ ...draft, hero: { ...draft.hero, imageUrl: url } })}
                altValue={draft.hero.imageAlt}
                onAltChange={(alt) => setDraft({ ...draft, hero: { ...draft.hero, imageAlt: alt } })}
                helperText="Primary showcase banner image on the homepage."
              />

              <ImageUploaderControl
                id="media-process"
                label="2. Traditional Chekku Press Image"
                value={draft.process.imageUrl ?? '/chekku-press.jpg'}
                onChange={(url) => setDraft({ ...draft, process: { ...draft.process, imageUrl: url } })}
                helperText="Authentic process photo showing cold-pressed oil extraction."
              />

              <ImageUploaderControl
                id="media-story"
                label="3. Heritage Philosophy Image"
                value={draft.story.imageUrl}
                onChange={(url) => setDraft({ ...draft, story: { ...draft.story, imageUrl: url } })}
                helperText="Brand story photo representing traditional Telugu oil-pressing purity."
              />
            </div>
          )}
        </div>
      </div>

      {/* ── High-Fidelity Comprehensive Live Preview Modal ── */}
      {previewOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(7, 51, 39, 0.55)',
            backdropFilter: 'blur(5px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E8DFD1',
              borderRadius: '1.25rem',
              maxWidth: '920px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '1.75rem',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#C48B28', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Live Section Visualizer
                </span>
                <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#073327', fontFamily: 'serif' }}>
                  Preview: {previewTab === 'full' ? 'Complete Storefront Homepage' : tabLabels[previewTab as TabKey]}
                </h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setPreviewOpen(false)}>
                ✕ Close Preview
              </Button>
            </div>

            {/* Section Switcher Tabs */}
            <div
              style={{
                display: 'flex',
                gap: '0.35rem',
                overflowX: 'auto',
                paddingBottom: '0.5rem',
                borderBottom: '1px solid #E8DFD1',
              }}
            >
              {[
                { key: 'announcement', label: '📢 Announcement' },
                { key: 'hero', label: '🌟 Hero Banner' },
                { key: 'categories', label: '📦 Categories' },
                { key: 'featured', label: '🔥 Bestsellers' },
                { key: 'process', label: '🪵 Process' },
                { key: 'story', label: '🌱 Philosophy' },
                { key: 'faqs', label: '❓ FAQs' },
                { key: 'trust', label: '🛡️ Trust Badges' },
                { key: 'policies', label: '📜 Policies' },
                { key: 'media', label: '🖼️ Media' },
                { key: 'full', label: '🌐 Full Storefront' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setPreviewTab(item.key as any)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '0.5rem',
                    border: previewTab === item.key ? 'none' : '1px solid #D4C8B0',
                    backgroundColor: previewTab === item.key ? '#073327' : '#FAF8F4',
                    color: previewTab === item.key ? '#FFFFFF' : '#5C554D',
                    fontWeight: previewTab === item.key ? 700 : 500,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: previewTab === item.key ? '0 2px 6px rgba(7, 51, 39, 0.2)' : 'none',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* PREVIEW CONTAINER */}
            <div
              style={{
                border: '1px solid #E8DFD1',
                borderRadius: '0.85rem',
                padding: '1.25rem',
                backgroundColor: '#FAF8F4',
                overflow: 'hidden',
              }}
            >
              {/* 1. ANNOUNCEMENT BAR PREVIEW */}
              {(previewTab === 'announcement' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1rem' : '0' }}>
                  <div
                    style={{
                      background: '#073327',
                      color: '#FAF6ED',
                      padding: '0.65rem 1rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.825rem',
                      textAlign: 'center',
                      fontWeight: 600,
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '0.65rem',
                      flexWrap: 'wrap',
                      boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
                    }}
                  >
                    <span>{draft.announcement.text}</span>
                    {draft.announcement.linkText && (
                      <span
                        style={{
                          color: '#F4D389',
                          textDecoration: 'underline',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {draft.announcement.linkText}
                      </span>
                    )}
                  </div>
                  {previewTab === 'announcement' && (
                    <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#7C7267', textAlign: 'center' }}>
                      Status: {draft.announcement.enabled ? '✅ Active on top of Storefront' : '⚠️ Disabled (Hidden from customers)'}
                    </div>
                  )}
                </div>
              )}

              {/* 2. HERO SECTION PREVIEW */}
              {(previewTab === 'hero' || previewTab === 'full') && (
                <div
                  style={{
                    padding: '2rem 1.5rem',
                    background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF6ED 100%)',
                    borderRadius: '0.75rem',
                    border: '1px solid #E8DFD1',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '1.5rem',
                    alignItems: 'center',
                    marginBottom: previewTab === 'full' ? '1.5rem' : '0',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: '#0F5132',
                        background: '#EBF5EE',
                        border: '1px solid #B8DEC8',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '9999px',
                        display: 'inline-block',
                        marginBottom: '0.75rem',
                      }}
                    >
                      {draft.hero.badgeText}
                    </span>
                    <h1
                      style={{
                        fontFamily: 'serif',
                        fontSize: 'clamp(1.5rem, 3vw, 2.2rem)',
                        color: '#073327',
                        margin: '0 0 0.75rem',
                        lineHeight: 1.25,
                      }}
                    >
                      {draft.hero.heading}{' '}
                      <span style={{ color: '#C48B28' }}>{draft.hero.highlightText}</span>
                    </h1>
                    <p style={{ color: '#5C554D', fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 1.25rem' }}>
                      {draft.hero.description}
                    </p>
                    <button
                      type="button"
                      style={{
                        background: 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.65rem 1.5rem',
                        borderRadius: '9999px',
                        fontWeight: 700,
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        boxShadow: '0 3px 8px rgba(7, 51, 39, 0.25)',
                      }}
                    >
                      {draft.hero.ctaText}
                    </button>
                  </div>

                  <div
                    style={{
                      borderRadius: '0.75rem',
                      overflow: 'hidden',
                      height: '240px',
                      border: '2px solid #E8DFD1',
                      boxShadow: '0 8px 24px rgba(7, 51, 39, 0.1)',
                    }}
                  >
                    <img
                      src={draft.hero.imageUrl}
                      alt={draft.hero.imageAlt}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/hero-oil.jpg';
                      }}
                    />
                  </div>
                </div>
              )}

              {/* 3. CATEGORIES PREVIEW */}
              {(previewTab === 'categories' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#073327', fontFamily: 'serif' }}>
                      {draft.categories.heading}
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', color: '#7C7267', fontSize: '0.85rem' }}>
                      {draft.categories.subheading}
                    </p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                    {[
                      { name: 'Groundnut Oil', telugu: 'వేరుశనగ నూనె', img: '/category-groundnut.jpg' },
                      { name: 'Sesame Gingelly', telugu: 'నువ్వుల నూనె', img: '/category-sesame.jpg' },
                      { name: 'Pure Coconut Oil', telugu: 'కొబ్బరి నూనె', img: '/hero-oil.jpg' },
                      { name: 'Whole Natural Foods', telugu: 'సేంద్రియ ఆహారాలు', img: '/category-natural-foods.jpg' },
                    ].map((cat) => (
                      <div
                        key={cat.name}
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '0.75rem',
                          border: '1px solid #E8DFD1',
                          overflow: 'hidden',
                          boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
                        }}
                      >
                        <div style={{ height: '95px', overflow: 'hidden' }}>
                          <img src={cat.img} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div style={{ padding: '0.65rem', textAlign: 'center' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.825rem', color: '#073327' }}>{cat.name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#8A7050' }}>{cat.telugu}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. BESTSELLERS PREVIEW */}
              {(previewTab === 'featured' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#C48B28', textTransform: 'uppercase' }}>
                      {draft.featured.badgeText}
                    </span>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1.3rem', color: '#073327', fontFamily: 'serif' }}>
                      {draft.featured.heading}
                    </h3>
                    <p style={{ margin: 0, color: '#7C7267', fontSize: '0.85rem' }}>
                      {draft.featured.subheading}
                    </p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    {[
                      { name: 'Wood-Pressed Groundnut Oil 1L', price: '₹340.00', icon: '🥜' },
                      { name: 'Cold-Pressed Sesame Oil 1L', price: '₹480.00', icon: '🌾' },
                      { name: 'Traditional Coconut Oil 1L', price: '₹420.00', icon: '🥥' },
                    ].map((item) => (
                      <div
                        key={item.name}
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '0.75rem',
                          border: '1px solid #E8DFD1',
                          padding: '1rem',
                          boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
                        }}
                      >
                        <div style={{ fontSize: '2rem', textAlign: 'center', marginBottom: '0.5rem' }}>{item.icon}</div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#073327' }}>{item.name}</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F5132', margin: '0.4rem 0' }}>{item.price}</div>
                        <button
                          type="button"
                          style={{
                            width: '100%',
                            padding: '0.45rem',
                            borderRadius: '0.4rem',
                            border: '1px solid #073327',
                            backgroundColor: '#F4FBF7',
                            color: '#073327',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                          }}
                        >
                          Add to Cart
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. CHEKKU PROCESS PREVIEW */}
              {(previewTab === 'process' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F5132', background: '#EBF5EE', padding: '0.2rem 0.6rem', borderRadius: '9999px' }}>
                      {draft.process.badgeText}
                    </span>
                    <h3 style={{ margin: '0.35rem 0', fontSize: '1.3rem', color: '#073327', fontFamily: 'serif' }}>
                      {draft.process.heading}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: '#8A2525', fontWeight: 700, marginTop: '0.25rem' }}>
                      🌡️ {draft.process.temperatureNote}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
                    <div style={{ height: '200px', borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid #E8DFD1' }}>
                      <img
                        src={draft.process.imageUrl ?? '/chekku-press.jpg'}
                        alt="Chekku process"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 0.5rem', color: '#073327', fontSize: '1rem' }}>
                        {draft.process.cardTitle}
                      </h4>
                      <p style={{ color: '#5C554D', fontSize: '0.85rem', lineHeight: 1.6, margin: '0 0 1rem' }}>
                        {draft.process.cardDescription}
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        {[
                          '1. Handpicked Native Seeds',
                          '2. Vaagai Wood Chekku Press',
                          '3. Zero Chemical / Low Temp',
                          '4. Sun Sedimentation & Filter',
                        ].map((st, i) => (
                          <div key={i} style={{ padding: '0.45rem', backgroundColor: '#FFFFFF', borderRadius: '0.35rem', border: '1px solid #E8DFD1', fontSize: '0.72rem', fontWeight: 600, color: '#073327' }}>
                            ✓ {st}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. BRAND PHILOSOPHY PREVIEW */}
              {(previewTab === 'story' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ padding: '1.5rem', backgroundColor: '#FFFFFF', borderRadius: '0.75rem', border: '1px solid #E8DFD1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#C48B28' }}>
                        {draft.story.tag}
                      </span>
                      <h3 style={{ margin: '0.25rem 0 0.75rem', fontSize: '1.25rem', color: '#073327', fontFamily: 'serif' }}>
                        {draft.story.heading}
                      </h3>
                      <p style={{ color: '#5C554D', fontSize: '0.85rem', lineHeight: 1.6, margin: 0 }}>
                        {draft.story.paragraphs?.[0] || 'At Sri Krishna Swacch Aaharam, our sacred mission is preserving the pristine wisdom of ancestral culinary health.'}
                      </p>
                    </div>
                    <div style={{ height: '170px', borderRadius: '0.65rem', overflow: 'hidden', border: '1px solid #E8DFD1' }}>
                      <img src={draft.story.imageUrl} alt="Heritage" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  </div>
                </div>
              )}

              {/* 7. CUSTOMER FAQS PREVIEW */}
              {(previewTab === 'faqs' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F5132' }}>
                      {draft.faqs.badgeText}
                    </span>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1.25rem', color: '#073327', fontFamily: 'serif' }}>
                      {draft.faqs.heading}
                    </h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {draft.faqs.faqs.map((faq, i) => (
                      <div key={i} style={{ padding: '0.85rem 1rem', backgroundColor: '#FFFFFF', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#073327' }}>
                          ❓ {faq.q}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#5C554D', marginTop: '0.35rem', lineHeight: 1.5 }}>
                          {faq.a}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. TRUST GUARANTEES PREVIEW */}
              {(previewTab === 'trust' || previewTab === 'full') && (
                <div style={{ marginBottom: previewTab === 'full' ? '1.5rem' : '0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                    {draft.trust.items.map((tr, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '1rem',
                          backgroundColor: '#FFFFFF',
                          borderRadius: '0.65rem',
                          border: '1px solid #E8DFD1',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>
                          {['🪵', '🧪', '📜', '🚜'][i % 4]}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.825rem', color: '#073327' }}>
                          {tr.title}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#7C7267', marginTop: '0.2rem' }}>
                          {tr.sub}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. POLICIES PREVIEW */}
              {previewTab === 'policies' && (
                <div>
                  <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', marginBottom: '1rem', paddingBottom: '0.35rem' }}>
                    {(Object.keys(draft.policies) as (keyof StorefrontPolicies)[]).map((polKey) => (
                      <button
                        key={polKey}
                        type="button"
                        onClick={() => setPolicyPreviewKey(polKey)}
                        style={{
                          padding: '0.35rem 0.65rem',
                          borderRadius: '0.35rem',
                          border: policyPreviewKey === polKey ? 'none' : '1px solid #D4C8B0',
                          backgroundColor: policyPreviewKey === polKey ? '#073327' : '#FFFFFF',
                          color: policyPreviewKey === polKey ? '#FFFFFF' : '#5C554D',
                          fontSize: '0.75rem',
                          fontWeight: policyPreviewKey === polKey ? 700 : 500,
                          cursor: 'pointer',
                        }}
                      >
                        {draft.policies[polKey].title}
                      </button>
                    ))}
                  </div>

                  <div style={{ backgroundColor: '#FFFFFF', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid #E8DFD1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <h4 style={{ margin: 0, color: '#073327', fontSize: '1.1rem', fontFamily: 'serif' }}>
                        {draft.policies[policyPreviewKey].title}
                      </h4>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: draft.policies[policyPreviewKey].isPublished ? '#0F5132' : '#B07000',
                          backgroundColor: draft.policies[policyPreviewKey].isPublished ? '#EBF5EE' : '#FFF3CD',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '9999px',
                        }}
                      >
                        {draft.policies[policyPreviewKey].isPublished ? '● Published' : '○ Draft'}
                      </span>
                    </div>
                    <p style={{ color: '#5C554D', fontSize: '0.85rem', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-wrap' }}>
                      {draft.policies[policyPreviewKey].content}
                    </p>
                  </div>
                </div>
              )}

              {/* 10. MEDIA ASSETS PREVIEW */}
              {previewTab === 'media' && (
                <div>
                  <h4 style={{ margin: '0 0 1rem', color: '#073327' }}>Active Storefront Visual Media Assets</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    {[
                      { title: 'Hero Banner Image', src: draft.hero.imageUrl },
                      { title: 'Chekku Process Image', src: draft.process.imageUrl ?? '/chekku-press.jpg' },
                      { title: 'Brand Story Image', src: draft.story.imageUrl },
                    ].map((m) => (
                      <div key={m.title} style={{ backgroundColor: '#FFFFFF', borderRadius: '0.5rem', border: '1px solid #E8DFD1', padding: '0.75rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#073327', marginBottom: '0.5rem' }}>{m.title}</div>
                        <div style={{ height: '140px', borderRadius: '0.35rem', overflow: 'hidden', border: '1px solid #D4C8B0' }}>
                          <img src={m.src} alt={m.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
