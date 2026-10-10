import React, { useState, useEffect, useRef } from 'react';
import {
  getAdminContent,
  saveAdminDraft,
  publishAdminDraft,
  revertAdminDraft,
} from '../../api/content.js';
import type {
  StorefrontContentDto,
  StorefrontDraftDto,
  CategoryCardContent,
  FaqItem,
  PolicyDocument,
  StorefrontPolicies,
  TrustItem,
} from '@vishkaraa/types';

// ─── Types ────────────────────────────────────────────────────────────────────
type SectionKey =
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

// ─── Styles helpers ───────────────────────────────────────────────────────────
const G = '#073327';
const GOLD = '#C48B28';
const BORDER = '#E2D9C9';
const BG = '#FAF7F2';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: '0.45rem',
  border: `1px solid ${BORDER}`,
  fontSize: '0.875rem',
  color: '#1A1713',
  background: '#FFFFFF',
  boxSizing: 'border-box',
  outline: 'none',
  fontFamily: 'inherit',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontWeight: 600,
  fontSize: '0.8rem',
  color: '#4A4540',
  marginBottom: '0.3rem',
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.2rem',
};

// ─── Image Uploader ───────────────────────────────────────────────────────────
const IMAGE_PRESETS = [
  { label: 'Golden Oil', url: '/hero-oil.jpg', icon: '🌟' },
  { label: 'Natural Foods', url: '/category-natural-foods.jpg', icon: '🍯' },
  { label: 'Native Spices', url: '/category-spices.jpg', icon: '🌶️' },
  { label: 'Raw Wild Honey', url: '/category-honey.jpg', icon: '🐝' },
  { label: 'Rice & Millets', url: '/category-rice-millets.jpg', icon: '🌾' },
  { label: 'Organic Pulses', url: '/category-pulses.jpg', icon: '🥣' },
  { label: 'Groundnut', url: '/category-groundnut.jpg', icon: '🥜' },
  { label: 'Sesame', url: '/category-sesame.jpg', icon: '🌿' },
  { label: 'Botanical', url: '/auth-botanical.jpg', icon: '🍃' },
];

function ImageUploader({
  label,
  value,
  onChange,
  altValue,
  onAltChange,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (v: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span style={labelStyle}>{label}</span>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          style={{
            padding: '0.35rem 0.85rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            backgroundColor: G,
            color: '#FFF',
            border: 'none',
            borderRadius: '0.4rem',
            cursor: 'pointer',
          }}
        >
          📁 Upload from Device
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const r = new FileReader();
            r.onload = () => { if (typeof r.result === 'string') onChange(r.result); };
            r.readAsDataURL(file);
          }}
        />
      </div>

      {/* Presets */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
        {IMAGE_PRESETS.map((p) => (
          <button key={p.url} type="button" onClick={() => onChange(p.url)}
            style={{
              padding: '0.25rem 0.6rem',
              fontSize: '0.72rem',
              borderRadius: '9999px',
              border: value === p.url ? `1.5px solid ${G}` : `1px solid ${BORDER}`,
              backgroundColor: value === p.url ? '#EBF5EE' : '#FFFFFF',
              color: value === p.url ? G : '#5C554D',
              cursor: 'pointer',
              fontWeight: value === p.url ? 700 : 400,
            }}
          >
            {p.icon} {p.label}
          </button>
        ))}
      </div>

      {/* Preview + URL */}
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{
          height: '80px', borderRadius: '0.4rem', border: `1px solid ${BORDER}`,
          overflow: 'hidden', backgroundColor: '#F5EFE6',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {value
            ? <img src={value} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            : <span style={{ fontSize: '0.7rem', color: '#9A9080' }}>No image</span>
          }
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
            placeholder="/image.jpg or https://..." style={inputStyle} />
          {onAltChange && (
            <input type="text" value={altValue || ''} onChange={(e) => onAltChange(e.target.value)}
              placeholder="Alt text for accessibility" style={{ ...inputStyle, fontSize: '0.78rem' }} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Section Definitions ──────────────────────────────────────────────────────
const SECTIONS: { key: SectionKey; icon: string; label: string; desc: string }[] = [
  { key: 'hero', icon: '🌟', label: 'Hero Banner', desc: 'Main homepage banner' },
  { key: 'announcement', icon: '📢', label: 'Announcement Bar', desc: 'Top scrolling notice' },
  { key: 'categories', icon: '📦', label: 'Categories', desc: 'Product category grid' },
  { key: 'featured', icon: '🔥', label: 'Bestsellers', desc: 'Featured products section' },
  { key: 'process', icon: '🪵', label: 'Chekku Process', desc: 'Traditional extraction story' },
  { key: 'story', icon: '🌱', label: 'Brand Philosophy', desc: 'Heritage & values' },
  { key: 'faqs', icon: '❓', label: 'FAQs', desc: 'Customer questions' },
  { key: 'trust', icon: '🛡️', label: 'Trust Badges', desc: 'Quality guarantees' },
  { key: 'policies', icon: '📜', label: 'Policies', desc: 'Terms, returns, shipping' },
  { key: 'media', icon: '🖼️', label: 'Media Assets', desc: 'Upload photos & images' },
];

// ─── Field Helpers ────────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={fieldStyle}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

function Toggle({
  label, checked, onChange,
}: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{
      display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer',
      padding: '0.6rem 0.85rem', borderRadius: '0.5rem',
      backgroundColor: checked ? '#EBF5EE' : '#F5F0EA',
      border: `1px solid ${checked ? '#A5D4BB' : BORDER}`,
    }}>
      <div style={{
        width: '36px', height: '20px', borderRadius: '10px',
        backgroundColor: checked ? G : '#C8C0B5',
        position: 'relative', transition: 'background 0.2s',
        flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: '3px',
          left: checked ? '19px' : '3px',
          width: '14px', height: '14px', borderRadius: '50%',
          backgroundColor: '#FFFFFF', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }} />
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }} />
      </div>
      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: checked ? G : '#6B6358' }}>
        {label}
      </span>
    </label>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminContentPage(): React.ReactElement {
  const [data, setData] = useState<StorefrontDraftDto | null>(null);
  const [draft, setDraft] = useState<StorefrontContentDto | null>(null);
  const [activeSection, setActiveSection] = useState<SectionKey>('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const showToast = (text: string, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await getAdminContent();
        setData(res);
        setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      } catch {
        showToast('Failed to load content settings.', false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    if (!draft) return;
    try {
      setSaving(true);
      const res = await saveAdminDraft(draft);
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      showToast('✅ Draft saved. Storefront unchanged until you Publish.');
    } catch {
      showToast('❌ Failed to save draft.', false);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm('Publish this draft to the live storefront? Customers will see changes immediately.')) return;
    try {
      setPublishing(true);
      const res = await publishAdminDraft();
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      showToast(`🚀 Published successfully! (v${res.published.version})`);
    } catch {
      showToast('❌ Failed to publish.', false);
    } finally {
      setPublishing(false);
    }
  };

  const handleRevert = async () => {
    if (!window.confirm('Revert all unsaved changes to the last published version?')) return;
    try {
      setSaving(true);
      const res = await revertAdminDraft();
      setData(res);
      setDraft(JSON.parse(JSON.stringify(res.draft)) as StorefrontContentDto);
      showToast('↺ Draft reverted to published version.');
    } catch {
      showToast('❌ Failed to revert.', false);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !draft) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 1rem', gap: '1rem' }}>
        <div style={{ fontSize: '2.5rem' }}>⚙️</div>
        <p style={{ color: '#7C7267', fontWeight: 600 }}>Loading content settings…</p>
      </div>
    );
  }

  return (
    <div id="admin-content-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'var(--font-family-sans, system-ui, sans-serif)' }}>

      {/* ─── Toast ─── */}
      {toast && (
        <div style={{
          position: 'fixed', top: '1rem', right: '1rem', zIndex: 9999,
          padding: '0.75rem 1.25rem',
          borderRadius: '0.65rem',
          backgroundColor: toast.ok ? '#EBF5EE' : '#FBECEB',
          color: toast.ok ? '#0F5132' : '#8A2525',
          border: `1px solid ${toast.ok ? '#B8DEC8' : '#F1BCB9'}`,
          fontWeight: 600, fontSize: '0.875rem',
          boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
          maxWidth: '380px',
        }}>
          {toast.text}
        </div>
      )}

      {/* ─── Page Header ─── */}
      <div style={{
        padding: '1rem 1.25rem 0.85rem',
        borderBottom: `1px solid ${BORDER}`,
        backgroundColor: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              display: 'none',
              padding: '0.4rem 0.6rem',
              fontSize: '1rem',
              background: 'none',
              border: `1px solid ${BORDER}`,
              borderRadius: '0.4rem',
              cursor: 'pointer',
              color: G,
            }}
            className="content-mobile-menu-btn"
          >
            ☰
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: G }}>
              Storefront Content Management
            </h1>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#8A8275' }}>
              Editing: <strong style={{ color: G }}>
                {SECTIONS.find(s => s.key === activeSection)?.icon}{' '}
                {SECTIONS.find(s => s.key === activeSection)?.label}
              </strong>
            </p>
          </div>
          {/* Publish status badge */}
          <span style={{
            fontSize: '0.72rem', fontWeight: 700,
            padding: '0.2rem 0.65rem', borderRadius: '9999px',
            backgroundColor: data?.hasUnpublishedChanges ? '#FBF5E8' : '#EBF5EE',
            color: data?.hasUnpublishedChanges ? '#9A6A15' : '#0F5132',
            border: `1px solid ${data?.hasUnpublishedChanges ? '#F1E3CD' : '#B8DEC8'}`,
          }}>
            {data?.hasUnpublishedChanges ? '● Unpublished Changes' : '✓ Live & Published'} · v{data?.published.version ?? '—'}
          </span>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {data?.hasUnpublishedChanges && (
            <button type="button" onClick={() => void handleRevert()} disabled={saving || publishing}
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem', fontWeight: 600, backgroundColor: '#F5F0EA', color: '#6B6358', border: `1px solid ${BORDER}`, borderRadius: '0.4rem', cursor: 'pointer' }}>
              ↺ Revert
            </button>
          )}
          <button type="button" onClick={() => void handleSave()} disabled={saving || publishing}
            style={{ padding: '0.45rem 1rem', fontSize: '0.8rem', fontWeight: 700, backgroundColor: '#FFFFFF', color: G, border: `1.5px solid ${G}`, borderRadius: '0.4rem', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Saving…' : '💾 Save Draft'}
          </button>
          <button type="button" onClick={() => void handlePublish()} disabled={saving || publishing}
            style={{ padding: '0.45rem 1rem', fontSize: '0.8rem', fontWeight: 700, backgroundColor: G, color: '#FFFFFF', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', opacity: publishing ? 0.6 : 1, boxShadow: '0 2px 8px rgba(7,51,39,0.25)' }}>
            {publishing ? 'Publishing…' : '🚀 Publish Live'}
          </button>
        </div>
      </div>

      {/* ─── Body: Sidebar + Editor ─── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>

        {/* Sidebar Navigation */}
        <nav
          style={{
            width: '220px',
            minWidth: '220px',
            backgroundColor: '#FFFFFF',
            borderRight: `1px solid ${BORDER}`,
            overflowY: 'auto',
            padding: '0.75rem 0',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.15rem',
          }}
          className="content-sidebar"
        >
          {SECTIONS.map((s) => {
            const isActive = activeSection === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => { setActiveSection(s.key); setSidebarOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.65rem',
                  padding: '0.65rem 1rem',
                  background: isActive ? `linear-gradient(135deg, ${G}, #0D4E3A)` : 'transparent',
                  color: isActive ? '#FFFFFF' : '#4A4540',
                  border: 'none', cursor: 'pointer', textAlign: 'left',
                  borderRadius: '0', fontFamily: 'inherit',
                  borderLeft: isActive ? `3px solid ${GOLD}` : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{s.icon}</span>
                <div>
                  <div style={{ fontWeight: isActive ? 700 : 600, fontSize: '0.825rem', lineHeight: 1.2 }}>{s.label}</div>
                  <div style={{ fontSize: '0.7rem', opacity: 0.7, lineHeight: 1.2 }}>{s.desc}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Mobile overlay sidebar */}
        {sidebarOpen && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 500, backgroundColor: 'rgba(0,0,0,0.4)' }}
            onClick={() => setSidebarOpen(false)}
          >
            <nav
              style={{
                width: '260px', height: '100%', backgroundColor: '#FFFFFF',
                overflowY: 'auto', padding: '0.75rem 0',
                display: 'flex', flexDirection: 'column', gap: '0.15rem',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '0.5rem 1rem 0.75rem', borderBottom: `1px solid ${BORDER}`, fontSize: '0.8rem', fontWeight: 700, color: G }}>
                📄 Select Section
              </div>
              {SECTIONS.map((s) => {
                const isActive = activeSection === s.key;
                return (
                  <button key={s.key} type="button"
                    onClick={() => { setActiveSection(s.key); setSidebarOpen(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.65rem',
                      padding: '0.7rem 1rem',
                      background: isActive ? `linear-gradient(135deg, ${G}, #0D4E3A)` : 'transparent',
                      color: isActive ? '#FFFFFF' : '#4A4540',
                      border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                      borderLeft: isActive ? `3px solid ${GOLD}` : '3px solid transparent',
                    }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>{s.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{s.label}</div>
                      <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>{s.desc}</div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* ─── Editor Panel ─── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', backgroundColor: BG }}>
          <SectionEditor
            section={activeSection}
            draft={draft}
            setDraft={setDraft}
          />
        </div>
      </div>

      {/* ─── Mobile CSS ─── */}
      <style>{`
        @media (max-width: 680px) {
          .content-sidebar { display: none !important; }
          .content-mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  );
}

// ─── Section Editor ───────────────────────────────────────────────────────────
function SectionEditor({
  section,
  draft,
  setDraft,
}: {
  section: SectionKey;
  draft: StorefrontContentDto;
  setDraft: React.Dispatch<React.SetStateAction<StorefrontContentDto | null>>;
}) {
  const upd = (patch: Partial<StorefrontContentDto>) =>
    setDraft((prev) => prev ? { ...prev, ...patch } : prev);

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#FFFFFF',
    borderRadius: '0.85rem',
    border: `1px solid ${BORDER}`,
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
    boxShadow: '0 2px 8px rgba(7,51,39,0.04)',
  };

  const sectionHeader = (title: string, subtitle?: string) => (
    <div style={{ borderBottom: `1px solid ${BORDER}`, paddingBottom: '0.85rem' }}>
      <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: G }}>{title}</h2>
      {subtitle && <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#8A8275' }}>{subtitle}</p>}
    </div>
  );

  // ── 1. Hero Banner ──
  if (section === 'hero') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🌟 Hero Banner', 'Main homepage banner — first thing customers see')}
          <Toggle label="Show Hero Banner on storefront" checked={draft.hero.enabled}
            onChange={(v) => upd({ hero: { ...draft.hero, enabled: v } })} />
          <Field label="Badge Text (small pill above heading)">
            <input style={inputStyle} type="text" value={draft.hero.badgeText}
              onChange={(e) => upd({ hero: { ...draft.hero, badgeText: e.target.value } })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Main Heading">
              <input style={inputStyle} type="text" value={draft.hero.heading}
                onChange={(e) => upd({ hero: { ...draft.hero, heading: e.target.value } })} />
            </Field>
            <Field label="Highlight Accent (shown in gold)">
              <input style={inputStyle} type="text" value={draft.hero.highlightText}
                onChange={(e) => upd({ hero: { ...draft.hero, highlightText: e.target.value } })} />
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={3} style={{ ...inputStyle, resize: 'vertical' }} value={draft.hero.description}
              onChange={(e) => upd({ hero: { ...draft.hero, description: e.target.value } })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Button Text">
              <input style={inputStyle} type="text" value={draft.hero.ctaText}
                onChange={(e) => upd({ hero: { ...draft.hero, ctaText: e.target.value } })} />
            </Field>
            <Field label="Button Link">
              <input style={inputStyle} type="text" value={draft.hero.ctaLink}
                onChange={(e) => upd({ hero: { ...draft.hero, ctaLink: e.target.value } })} />
            </Field>
          </div>
          <ImageUploader label="Hero Banner Image"
            value={draft.hero.imageUrl}
            onChange={(url) => upd({ hero: { ...draft.hero, imageUrl: url } })}
            altValue={draft.hero.imageAlt}
            onAltChange={(alt) => upd({ hero: { ...draft.hero, imageAlt: alt } })}
          />
        </div>

        {/* Live Preview */}
        <LivePreview label="Hero Section Preview">
          <div style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #FFF 0%, #FAF6ED 100%)', borderRadius: '0.65rem', display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0F5132', background: '#EBF5EE', padding: '0.15rem 0.6rem', borderRadius: '9999px' }}>{draft.hero.badgeText}</span>
              <h2 style={{ margin: '0.65rem 0 0.5rem', fontSize: '1.5rem', color: G, fontFamily: 'serif', lineHeight: 1.2 }}>
                {draft.hero.heading} <span style={{ color: GOLD }}>{draft.hero.highlightText}</span>
              </h2>
              <p style={{ margin: '0 0 1rem', color: '#5C554D', fontSize: '0.85rem', lineHeight: 1.6 }}>{draft.hero.description}</p>
              <button type="button" style={{ padding: '0.55rem 1.25rem', background: G, color: '#FFF', border: 'none', borderRadius: '9999px', fontWeight: 700, fontSize: '0.85rem', cursor: 'default' }}>{draft.hero.ctaText}</button>
            </div>
            {draft.hero.imageUrl && (
              <div style={{ width: '160px', height: '120px', borderRadius: '0.5rem', overflow: 'hidden', border: `1px solid ${BORDER}` }}>
                <img src={draft.hero.imageUrl} alt={draft.hero.imageAlt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
              </div>
            )}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 2. Announcement Bar ──
  if (section === 'announcement') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('📢 Announcement Bar', 'Top banner strip shown to all visitors')}
          <Toggle label="Show Announcement Bar" checked={draft.announcement.enabled}
            onChange={(v) => upd({ announcement: { ...draft.announcement, enabled: v } })} />
          <Field label="Announcement Message">
            <input style={inputStyle} type="text" value={draft.announcement.text}
              onChange={(e) => upd({ announcement: { ...draft.announcement, text: e.target.value } })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Link Text (optional, e.g. Shop Now →)">
              <input style={inputStyle} type="text" value={draft.announcement.linkText ?? ''}
                onChange={(e) => upd({ announcement: { ...draft.announcement, linkText: e.target.value } })} />
            </Field>
            <Field label="Link URL (optional, e.g. /catalog)">
              <input style={inputStyle} type="text" value={draft.announcement.linkUrl ?? ''}
                onChange={(e) => upd({ announcement: { ...draft.announcement, linkUrl: e.target.value } })} />
            </Field>
          </div>
        </div>

        <LivePreview label="Announcement Bar Preview">
          <div style={{ background: G, color: '#FAF6ED', padding: '0.6rem 1rem', borderRadius: '0.4rem', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span>{draft.announcement.text}</span>
            {draft.announcement.linkText && <span style={{ color: '#F4D389', textDecoration: 'underline' }}>{draft.announcement.linkText}</span>}
          </div>
          {!draft.announcement.enabled && (
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: '#B07000', textAlign: 'center' }}>⚠️ Currently hidden from customers (disabled)</p>
          )}
        </LivePreview>
      </div>
    );
  }

  // ── 3. Categories ──
  if (section === 'categories') {
    const categoryItems: CategoryCardContent[] =
      draft.categories.items && draft.categories.items.length > 0
        ? draft.categories.items
        : [
            {
              id: 'cat-cold-pressed-oils',
              name: 'Cold-Pressed Oils',
              teluguName: 'సాంప్రదాయ చెక్క నూనెలు',
              slug: 'cold-pressed-oils',
              badge: 'Mara Chekku',
              description: 'Wood-pressed groundnut, sesame & coconut oils.',
              imageUrl: '/hero-oil.jpg',
            },
            {
              id: 'cat-natural-foods',
              name: 'Natural Foods',
              teluguName: 'సేంద్రియ ఆహారాలు',
              slug: 'natural-foods',
              badge: 'Farm Harvest',
              description: 'Crispy snacks, palm jaggery, healthy seeds.',
              imageUrl: '/category-natural-foods.jpg',
            },
            {
              id: 'cat-native-spices',
              name: 'Native Spices',
              teluguName: 'దేశవాళీ మసాలాలు & సుగంధ ద్రవ్యాలు',
              slug: 'native-spices',
              badge: 'Stone-Ground',
              description: 'Lakadong turmeric, whole spices, country blends.',
              imageUrl: '/category-spices.jpg',
            },
            {
              id: 'cat-raw-honey',
              name: 'Raw Wild Honey',
              teluguName: 'స్వచ్ఛమైన అటవీ తేనె',
              slug: 'raw-honey',
              badge: 'Forest Apiary',
              description: 'Pure unprocessed multi-flora forest honey.',
              imageUrl: '/category-honey.jpg',
            },
            {
              id: 'cat-traditional-rice',
              name: 'Rice & Millets',
              teluguName: 'సాంప్రదాయ బియ్యం & చిరుధాన్యాలు',
              slug: 'traditional-rice-millets',
              badge: 'Heritage Paddy',
              description: 'Unpolished Sona Masoori & rainfed millets.',
              imageUrl: '/category-rice-millets.jpg',
            },
            {
              id: 'cat-organic-pulses',
              name: 'Organic Pulses',
              teluguName: 'సేంద్రియ దేశవాళీ పప్పులు',
              slug: 'organic-pulses',
              badge: 'Country Dals',
              description: 'Pesticide-free unpolished Toor & Moong dal.',
              imageUrl: '/category-pulses.jpg',
            },
          ];

    const updateCategoriesList = (newItems: CategoryCardContent[]) => {
      upd({
        categories: {
          ...draft.categories,
          items: newItems,
        },
      });
    };

    const handleCategoryFieldChange = (index: number, field: keyof CategoryCardContent, val: string) => {
      const updated = [...categoryItems];
      updated[index] = { ...updated[index]!, [field]: val };
      updateCategoriesList(updated);
    };

    const handleAddCategory = () => {
      const newCat: CategoryCardContent = {
        id: `cat-${Date.now()}`,
        name: 'New Natural Category',
        teluguName: 'నూతన విభాగం',
        slug: `category-${Date.now()}`,
        badge: 'Pure Harvest',
        description: 'Fresh farm harvested natural foods.',
        imageUrl: '/category-natural-foods.jpg',
      };
      updateCategoriesList([...categoryItems, newCat]);
    };

    const handleRemoveCategory = (index: number) => {
      if (categoryItems.length <= 1) {
        alert('You must have at least one category card.');
        return;
      }
      if (!window.confirm(`Remove category "${categoryItems[index]?.name}"?`)) return;
      const updated = categoryItems.filter((_, i) => i !== index);
      updateCategoriesList(updated);
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('📦 Browse by Category Section', 'Homepage category showcase with background images & Telugu titles')}
          
          <Toggle label="Show Browse by Category section on storefront"
            checked={draft.categories.enabled}
            onChange={(v) => upd({ categories: { ...draft.categories, enabled: v } })} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Section Main Heading">
              <input style={inputStyle} type="text" value={draft.categories.heading}
                onChange={(e) => upd({ categories: { ...draft.categories, heading: e.target.value } })} />
            </Field>
            <Field label="Section Subheading">
              <input style={inputStyle} type="text" value={draft.categories.subheading}
                onChange={(e) => upd({ categories: { ...draft.categories, subheading: e.target.value } })} />
            </Field>
          </div>
        </div>

        {/* ── Category Cards Editor ── */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${BORDER}`, paddingBottom: '0.85rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: G }}>
                Category Cards ({categoryItems.length})
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#8A8275' }}>
                Customize titles, badges, and background banner images for each card
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddCategory}
              style={{
                padding: '0.45rem 1rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                backgroundColor: G,
                color: '#FFF',
                border: 'none',
                borderRadius: '0.4rem',
                cursor: 'pointer',
              }}
            >
              + Add Category
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {categoryItems.map((cat, idx) => (
              <div
                key={cat.id || idx}
                style={{
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: '0.65rem',
                  padding: '1.1rem',
                  backgroundColor: '#FAF8F5',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: G }}>
                    #{idx + 1} {cat.name} {cat.teluguName ? `(${cat.teluguName})` : ''}
                  </span>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const updated = [...categoryItems];
                        const temp = updated[idx - 1]!;
                        updated[idx - 1] = updated[idx]!;
                        updated[idx] = temp;
                        updateCategoriesList(updated);
                      }}
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '0.3rem', border: `1px solid ${BORDER}`, cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.4 : 1 }}
                    >
                      ▲ Up
                    </button>
                    <button
                      type="button"
                      disabled={idx === categoryItems.length - 1}
                      onClick={() => {
                        const updated = [...categoryItems];
                        const temp = updated[idx + 1]!;
                        updated[idx + 1] = updated[idx]!;
                        updated[idx] = temp;
                        updateCategoriesList(updated);
                      }}
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '0.3rem', border: `1px solid ${BORDER}`, cursor: idx === categoryItems.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === categoryItems.length - 1 ? 0.4 : 1 }}
                    >
                      ▼ Down
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(idx)}
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', color: '#B91C1C', backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '0.3rem', cursor: 'pointer', fontWeight: 600 }}
                    >
                      ✕ Remove
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <Field label="Category Name (English)">
                    <input
                      style={inputStyle}
                      type="text"
                      value={cat.name}
                      onChange={(e) => handleCategoryFieldChange(idx, 'name', e.target.value)}
                    />
                  </Field>
                  <Field label="Telugu Name (తెలుగు)">
                    <input
                      style={inputStyle}
                      type="text"
                      value={cat.teluguName ?? ''}
                      placeholder="ఉదా: దేశవాళీ మసాలాలు"
                      onChange={(e) => handleCategoryFieldChange(idx, 'teluguName', e.target.value)}
                    />
                  </Field>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <Field label="Top Badge Pill (e.g. Stone-Ground, Mara Chekku)">
                    <input
                      style={inputStyle}
                      type="text"
                      value={cat.badge ?? ''}
                      onChange={(e) => handleCategoryFieldChange(idx, 'badge', e.target.value)}
                    />
                  </Field>
                  <Field label="Catalog Link / Slug">
                    <input
                      style={inputStyle}
                      type="text"
                      value={cat.slug}
                      placeholder="e.g. native-spices"
                      onChange={(e) => handleCategoryFieldChange(idx, 'slug', e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Short Description">
                  <input
                    style={inputStyle}
                    type="text"
                    value={cat.description ?? ''}
                    placeholder="Short summary under card"
                    onChange={(e) => handleCategoryFieldChange(idx, 'description', e.target.value)}
                  />
                </Field>

                {/* Background Image Picker & Uploader */}
                <div>
                  <ImageUploader
                    label="Background Banner Image (shown behind card top visual)"
                    value={cat.imageUrl ?? ''}
                    onChange={(url) => handleCategoryFieldChange(idx, 'imageUrl', url)}
                  />
                  {/* Quick Preset Selector Chips */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.72rem', color: '#7C7267', fontWeight: 600 }}>Quick Presets:</span>
                    {IMAGE_PRESETS.map((p) => (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => handleCategoryFieldChange(idx, 'imageUrl', p.url)}
                        style={{
                          fontSize: '0.72rem',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          border: cat.imageUrl === p.url ? `1.5px solid ${GOLD}` : `1px solid ${BORDER}`,
                          backgroundColor: cat.imageUrl === p.url ? '#FAF5E8' : '#FFFFFF',
                          color: cat.imageUrl === p.url ? '#8C5E0E' : '#4A4540',
                          cursor: 'pointer',
                          fontWeight: cat.imageUrl === p.url ? 700 : 500,
                        }}
                      >
                        {p.icon} {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Preview */}
        <LivePreview label="Live Storefront Category Showcase Preview">
          <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.3rem', color: G, fontFamily: 'serif' }}>{draft.categories.heading}</h3>
            <p style={{ margin: '0.35rem 0 0', color: '#5C554D', fontSize: '0.85rem' }}>{draft.categories.subheading}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.75rem' }}>
            {categoryItems.map((c) => (
              <div
                key={c.id || c.slug}
                style={{
                  backgroundColor: '#FFF',
                  borderRadius: '14px',
                  border: `1.5px solid ${BORDER}`,
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(7,51,39,0.04)',
                }}
              >
                <div style={{ height: '80px', position: 'relative', overflow: 'hidden', background: '#F5EFEB' }}>
                  {c.imageUrl && (
                    <img
                      src={c.imageUrl}
                      alt={c.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  {c.badge && (
                    <span style={{ position: 'absolute', bottom: '6px', left: '6px', fontSize: '0.62rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.92)', color: G, padding: '0.1rem 0.45rem', borderRadius: '9999px' }}>
                      ✦ {c.badge}
                    </span>
                  )}
                </div>
                <div style={{ padding: '0.65rem 0.5rem', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.8rem', color: G }}>{c.name}</div>
                  {c.teluguName && <div style={{ fontSize: '0.7rem', color: '#8C5E0E', marginTop: '1px' }}>{c.teluguName}</div>}
                  {c.description && <div style={{ fontSize: '0.65rem', color: '#6B6358', marginTop: '3px', lineHeight: 1.2 }}>{c.description}</div>}
                </div>
              </div>
            ))}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 4. Bestsellers / Featured ──
  if (section === 'featured') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🔥 Bestsellers Section', 'Featured products showcased on the homepage')}
          <Toggle label="Show Bestsellers Section" checked={draft.featured.enabled}
            onChange={(v) => upd({ featured: { ...draft.featured, enabled: v } })} />
          <Field label="Badge Text (shown above heading)">
            <input style={inputStyle} type="text" value={draft.featured.badgeText}
              onChange={(e) => upd({ featured: { ...draft.featured, badgeText: e.target.value } })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Section Heading">
              <input style={inputStyle} type="text" value={draft.featured.heading}
                onChange={(e) => upd({ featured: { ...draft.featured, heading: e.target.value } })} />
            </Field>
            <Field label="Subheading">
              <input style={inputStyle} type="text" value={draft.featured.subheading}
                onChange={(e) => upd({ featured: { ...draft.featured, subheading: e.target.value } })} />
            </Field>
          </div>
          <div style={{ padding: '0.75rem', background: '#F5F0EA', borderRadius: '0.5rem', border: `1px solid ${BORDER}`, fontSize: '0.8rem', color: '#6B6358' }}>
            🛍️ Products shown here are pulled from <strong>actual product data</strong>. Mark products as "Featured" in the Products section.
          </div>
        </div>

        <LivePreview label="Bestsellers Preview">
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: GOLD, textTransform: 'uppercase' }}>{draft.featured.badgeText}</span>
            <h3 style={{ margin: '0.2rem 0', fontSize: '1.1rem', color: G, fontFamily: 'serif' }}>{draft.featured.heading}</h3>
            <p style={{ margin: 0, color: '#7C7267', fontSize: '0.8rem' }}>{draft.featured.subheading}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            {[
              { name: 'Wood-Pressed Groundnut Oil 1L', price: '₹340', icon: '🥜' },
              { name: 'Cold-Pressed Sesame Oil 1L', price: '₹480', icon: '🌾' },
              { name: 'Traditional Coconut Oil 1L', price: '₹420', icon: '🥥' },
            ].map((p) => (
              <div key={p.name} style={{ backgroundColor: '#FFF', borderRadius: '0.6rem', border: `1px solid ${BORDER}`, padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.75rem', marginBottom: '0.35rem' }}>{p.icon}</div>
                <div style={{ fontWeight: 700, fontSize: '0.75rem', color: G, lineHeight: 1.3 }}>{p.name}</div>
                <div style={{ fontWeight: 800, color: '#0F5132', margin: '0.25rem 0', fontSize: '0.9rem' }}>{p.price}</div>
              </div>
            ))}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 5. Chekku Process ──
  if (section === 'process') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🪵 Traditional Chekku Process', 'Explain the artisanal cold-press oil extraction to customers')}
          <Toggle label="Show Process Section" checked={draft.process.enabled}
            onChange={(v) => upd({ process: { ...draft.process, enabled: v } })} />
          <Field label="Badge Text">
            <input style={inputStyle} type="text" value={draft.process.badgeText}
              onChange={(e) => upd({ process: { ...draft.process, badgeText: e.target.value } })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Section Heading">
              <input style={inputStyle} type="text" value={draft.process.heading}
                onChange={(e) => upd({ process: { ...draft.process, heading: e.target.value } })} />
            </Field>
            <Field label="Temperature Note (safety claim)">
              <input style={inputStyle} type="text" value={draft.process.temperatureNote}
                onChange={(e) => upd({ process: { ...draft.process, temperatureNote: e.target.value } })} />
            </Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Card Title">
              <input style={inputStyle} type="text" value={draft.process.cardTitle}
                onChange={(e) => upd({ process: { ...draft.process, cardTitle: e.target.value } })} />
            </Field>
            <Field label="Card Description">
              <textarea rows={3} style={{ ...inputStyle, resize: 'vertical' }} value={draft.process.cardDescription}
                onChange={(e) => upd({ process: { ...draft.process, cardDescription: e.target.value } })} />
            </Field>
          </div>
          <ImageUploader label="Chekku Press Process Photo"
            value={draft.process.imageUrl ?? '/hero-oil.jpg'}
            onChange={(url) => upd({ process: { ...draft.process, imageUrl: url } })}
          />
        </div>

        <LivePreview label="Process Section Preview">
          <div style={{ textAlign: 'center', marginBottom: '0.85rem' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0F5132', background: '#EBF5EE', padding: '0.15rem 0.6rem', borderRadius: '9999px' }}>{draft.process.badgeText}</span>
            <h3 style={{ margin: '0.35rem 0 0.15rem', fontSize: '1.1rem', color: G, fontFamily: 'serif' }}>{draft.process.heading}</h3>
            <div style={{ fontSize: '0.75rem', color: '#8A2525', fontWeight: 700 }}>🌡️ {draft.process.temperatureNote}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'center' }}>
            <div style={{ height: '130px', borderRadius: '0.5rem', overflow: 'hidden', border: `1px solid ${BORDER}` }}>
              <img src={draft.process.imageUrl ?? '/hero-oil.jpg'} alt="Chekku process" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.4rem', color: G, fontSize: '0.9rem' }}>{draft.process.cardTitle}</h4>
              <p style={{ margin: '0 0 0.65rem', color: '#5C554D', fontSize: '0.78rem', lineHeight: 1.5 }}>{draft.process.cardDescription}</p>
            </div>
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 6. Brand Philosophy / Story ──
  if (section === 'story') {
    const paras = draft.story.paragraphs ?? [''];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🌱 Brand Philosophy & Heritage', 'Tell the story of Sri Krishna Swacch Aaharam')}
          <Toggle label="Show Brand Philosophy Section" checked={draft.story.enabled}
            onChange={(v) => upd({ story: { ...draft.story, enabled: v } })} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Tag / Badge Label">
              <input style={inputStyle} type="text" value={draft.story.tag}
                onChange={(e) => upd({ story: { ...draft.story, tag: e.target.value } })} />
            </Field>
            <Field label="Section Heading">
              <input style={inputStyle} type="text" value={draft.story.heading}
                onChange={(e) => upd({ story: { ...draft.story, heading: e.target.value } })} />
            </Field>
          </div>

          {/* Paragraphs editor */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label style={labelStyle}>Story Paragraphs</label>
              <button type="button"
                onClick={() => upd({ story: { ...draft.story, paragraphs: [...paras, ''] } })}
                style={{ fontSize: '0.75rem', fontWeight: 700, color: G, background: 'none', border: `1px solid ${G}`, borderRadius: '0.35rem', padding: '0.2rem 0.65rem', cursor: 'pointer' }}>
                + Add Paragraph
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {paras.map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#8A8275', paddingTop: '0.5rem', minWidth: '20px' }}>{i + 1}.</span>
                  <textarea rows={2} style={{ ...inputStyle, flex: 1, resize: 'vertical' }} value={p}
                    onChange={(e) => {
                      const updated = [...paras];
                      updated[i] = e.target.value;
                      upd({ story: { ...draft.story, paragraphs: updated } });
                    }} />
                  {paras.length > 1 && (
                    <button type="button"
                      onClick={() => upd({ story: { ...draft.story, paragraphs: paras.filter((_, j) => j !== i) } })}
                      style={{ fontSize: '0.75rem', color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', paddingTop: '0.4rem' }}>✕</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <ImageUploader label="Heritage / Story Image"
            value={draft.story.imageUrl}
            onChange={(url) => upd({ story: { ...draft.story, imageUrl: url } })}
          />
        </div>

        <LivePreview label="Philosophy Section Preview">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1.25rem', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: GOLD }}>{draft.story.tag}</span>
              <h3 style={{ margin: '0.2rem 0 0.65rem', fontSize: '1.1rem', color: G, fontFamily: 'serif' }}>{draft.story.heading}</h3>
              {paras.slice(0, 2).map((p, i) => (
                <p key={i} style={{ margin: i > 0 ? '0.5rem 0 0' : 0, color: '#5C554D', fontSize: '0.82rem', lineHeight: 1.6 }}>{p}</p>
              ))}
            </div>
            {draft.story.imageUrl && (
              <div style={{ width: '150px', height: '110px', borderRadius: '0.5rem', overflow: 'hidden', border: `1px solid ${BORDER}`, flexShrink: 0 }}>
                <img src={draft.story.imageUrl} alt="Heritage" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 7. FAQs ──
  if (section === 'faqs') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('❓ Customer FAQs', 'Frequently asked questions displayed on the homepage')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Badge Text">
              <input style={inputStyle} type="text" value={draft.faqs.badgeText}
                onChange={(e) => upd({ faqs: { ...draft.faqs, badgeText: e.target.value } })} />
            </Field>
            <Field label="Section Heading">
              <input style={inputStyle} type="text" value={draft.faqs.heading}
                onChange={(e) => upd({ faqs: { ...draft.faqs, heading: e.target.value } })} />
            </Field>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: G }}>Questions ({draft.faqs.faqs.length})</span>
            <button type="button"
              onClick={() => upd({ faqs: { ...draft.faqs, faqs: [...draft.faqs.faqs, { q: 'New question?', a: 'Write the answer here.' }] } })}
              style={{ fontSize: '0.78rem', fontWeight: 700, color: G, background: '#EBF5EE', border: `1px solid #A5D4BB`, borderRadius: '0.4rem', padding: '0.3rem 0.75rem', cursor: 'pointer' }}>
              + Add Question
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {draft.faqs.faqs.map((faq: FaqItem, idx: number) => (
              <div key={idx} style={{ padding: '1rem', borderRadius: '0.5rem', border: `1px solid ${BORDER}`, background: '#FAF8F4', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#8A8275' }}>Q{idx + 1}</span>
                  <button type="button"
                    onClick={() => upd({ faqs: { ...draft.faqs, faqs: draft.faqs.faqs.filter((_, i) => i !== idx) } })}
                    style={{ fontSize: '0.72rem', color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                    Remove
                  </button>
                </div>
                <input type="text" value={faq.q} placeholder="Question"
                  style={{ ...inputStyle, fontWeight: 600 }}
                  onChange={(e) => {
                    const updated = [...draft.faqs.faqs];
                    updated[idx] = { ...updated[idx]!, q: e.target.value };
                    upd({ faqs: { ...draft.faqs, faqs: updated } });
                  }} />
                <textarea rows={2} value={faq.a} placeholder="Answer"
                  style={{ ...inputStyle, resize: 'vertical', color: '#5C554D' }}
                  onChange={(e) => {
                    const updated = [...draft.faqs.faqs];
                    updated[idx] = { ...updated[idx]!, a: e.target.value };
                    upd({ faqs: { ...draft.faqs, faqs: updated } });
                  }} />
              </div>
            ))}
          </div>
        </div>

        <LivePreview label="FAQ Section Preview">
          <div style={{ textAlign: 'center', marginBottom: '0.85rem' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0F5132' }}>{draft.faqs.badgeText}</span>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.05rem', color: G, fontFamily: 'serif' }}>{draft.faqs.heading}</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {draft.faqs.faqs.slice(0, 4).map((faq, i) => (
              <div key={i} style={{ padding: '0.7rem 0.9rem', backgroundColor: '#FFF', borderRadius: '0.45rem', border: `1px solid ${BORDER}` }}>
                <div style={{ fontWeight: 700, fontSize: '0.8rem', color: G }}>❓ {faq.q}</div>
                <div style={{ fontSize: '0.75rem', color: '#5C554D', marginTop: '0.25rem', lineHeight: 1.5 }}>{faq.a}</div>
              </div>
            ))}
            {draft.faqs.faqs.length > 4 && (
              <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#8A8275' }}>+{draft.faqs.faqs.length - 4} more FAQs on the storefront…</div>
            )}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 8. Trust Badges ──
  if (section === 'trust') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🛡️ Trust & Quality Guarantees', 'The trust badges strip shown on the storefront')}
          <Toggle label="Show Trust Badges Section" checked={draft.trust.enabled}
            onChange={(v) => upd({ trust: { ...draft.trust, enabled: v } })} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {draft.trust.items.map((item: TrustItem, idx: number) => (
              <div key={idx} style={{ padding: '0.85rem', borderRadius: '0.5rem', border: `1px solid ${BORDER}`, background: '#FAF8F4', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#8A8275' }}>Badge {idx + 1}</span>
                  <span style={{ fontSize: '1.1rem' }}>{['🪵', '🧪', '📜', '🚜'][idx % 4]}</span>
                </div>
                <input type="text" value={item.title} placeholder="Title"
                  style={{ ...inputStyle, fontWeight: 600 }}
                  onChange={(e) => {
                    const updated = [...draft.trust.items];
                    updated[idx] = { ...updated[idx]!, title: e.target.value };
                    upd({ trust: { ...draft.trust, items: updated } });
                  }} />
                <input type="text" value={item.sub} placeholder="Subtitle / description"
                  style={{ ...inputStyle, fontSize: '0.8rem' }}
                  onChange={(e) => {
                    const updated = [...draft.trust.items];
                    updated[idx] = { ...updated[idx]!, sub: e.target.value };
                    upd({ trust: { ...draft.trust, items: updated } });
                  }} />
              </div>
            ))}
          </div>
        </div>

        <LivePreview label="Trust Badges Preview">
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(draft.trust.items.length, 4)}, 1fr)`, gap: '0.75rem' }}>
            {draft.trust.items.map((tr, i) => (
              <div key={i} style={{ padding: '0.85rem', backgroundColor: '#FFF', borderRadius: '0.5rem', border: `1px solid ${BORDER}`, textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>{['🪵', '🧪', '📜', '🚜'][i % 4]}</div>
                <div style={{ fontWeight: 700, fontSize: '0.78rem', color: G }}>{tr.title}</div>
                <div style={{ fontSize: '0.68rem', color: '#7C7267', marginTop: '0.15rem' }}>{tr.sub}</div>
              </div>
            ))}
          </div>
        </LivePreview>
      </div>
    );
  }

  // ── 9. Policies ──
  if (section === 'policies') {
    const policyKeys = Object.keys(draft.policies) as (keyof StorefrontPolicies)[];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={cardStyle}>
          {sectionHeader('📜 Customer Policy Documents', 'Manage shipping, returns, privacy, and terms documents')}
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#6B6358' }}>
            Each policy can be published or kept as draft. Draft policies are not shown to customers.
          </p>
        </div>

        {policyKeys.map((polKey) => {
          const policy: PolicyDocument = draft.policies[polKey];
          return (
            <div key={polKey} style={{ ...cardStyle, gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: G }}>{policy.title}</span>
                <Toggle
                  label={policy.isPublished ? '● Published — visible to customers' : '○ Draft — hidden from customers'}
                  checked={policy.isPublished}
                  onChange={(v) => upd({ policies: { ...draft.policies, [polKey]: { ...policy, isPublished: v } } })}
                />
              </div>
              <textarea rows={5} value={policy.content}
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                onChange={(e) => upd({
                  policies: { ...draft.policies, [polKey]: { ...policy, content: e.target.value, lastUpdated: new Date().toISOString() } },
                })} />
            </div>
          );
        })}
      </div>
    );
  }

  // ── 10. Media Assets ──
  if (section === 'media') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={cardStyle}>
          {sectionHeader('🖼️ Media Assets', 'Upload or update photos used across the storefront')}
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#6B6358' }}>
            Changes here update the same images used in Hero, Process and Story sections. Save Draft → Publish to go live.
          </p>
        </div>

        <div style={cardStyle}>
          <ImageUploader label="1. Hero Banner Image"
            value={draft.hero.imageUrl}
            onChange={(url) => upd({ hero: { ...draft.hero, imageUrl: url } })}
            altValue={draft.hero.imageAlt}
            onAltChange={(alt) => upd({ hero: { ...draft.hero, imageAlt: alt } })}
          />
        </div>
        <div style={cardStyle}>
          <ImageUploader label="2. Traditional Chekku Press Image"
            value={draft.process.imageUrl ?? '/hero-oil.jpg'}
            onChange={(url) => upd({ process: { ...draft.process, imageUrl: url } })}
          />
        </div>
        <div style={cardStyle}>
          <ImageUploader label="3. Brand Heritage / Story Image"
            value={draft.story.imageUrl}
            onChange={(url) => upd({ story: { ...draft.story, imageUrl: url } })}
          />
        </div>

        {/* Quick Gallery */}
        <LivePreview label="Current Media Gallery">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
            {[
              { title: 'Hero Banner', src: draft.hero.imageUrl },
              { title: 'Chekku Process', src: draft.process.imageUrl ?? '/hero-oil.jpg' },
              { title: 'Brand Story', src: draft.story.imageUrl },
            ].map((m) => (
              <div key={m.title} style={{ backgroundColor: '#FFF', borderRadius: '0.5rem', border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
                <div style={{ height: '110px' }}>
                  <img src={m.src} alt={m.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0'; }} />
                </div>
                <div style={{ padding: '0.45rem', textAlign: 'center', fontSize: '0.72rem', fontWeight: 700, color: G }}>{m.title}</div>
              </div>
            ))}
          </div>
        </LivePreview>
      </div>
    );
  }

  return null;
}

// ─── Live Preview Wrapper ─────────────────────────────────────────────────────
function LivePreview({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{
      borderRadius: '0.85rem',
      border: `1.5px dashed ${BORDER}`,
      backgroundColor: '#FDFCF9',
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '0.5rem 1rem',
        backgroundColor: '#F5EFE6',
        borderBottom: `1px solid ${BORDER}`,
        display: 'flex', alignItems: 'center', gap: '0.5rem',
      }}>
        <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#8A7050', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          👁️ Live Preview — {label}
        </span>
      </div>
      <div style={{ padding: '1.25rem' }}>
        {children}
      </div>
    </div>
  );
}
