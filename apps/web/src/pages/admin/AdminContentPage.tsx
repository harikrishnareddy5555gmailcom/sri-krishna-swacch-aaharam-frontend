import React, { useState, useEffect } from 'react';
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

export default function AdminContentPage(): React.ReactElement {
  const [data, setData] = useState<StorefrontDraftDto | null>(null);
  const [draft, setDraft] = useState<StorefrontContentDto | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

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

  if (loading || !draft) {
    return (
      <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <h2>Loading Storefront Content Management...</h2>
      </div>
    );
  }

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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button variant="ghost" size="sm" onClick={() => setPreviewOpen(true)}>
                👁️ Preview
              </Button>
              {data?.hasUnpublishedChanges && (
                <Button variant="outline" size="sm" onClick={() => void handleRevert()} disabled={saving || publishing}>
                  ↺ Revert Draft
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => void handleSaveDraft()} disabled={saving || publishing}>
                {saving ? 'Saving...' : '💾 Save Draft'}
              </Button>
              <Button variant="primary" size="sm" onClick={() => void handlePublish()} disabled={saving || publishing}>
                {publishing ? 'Publishing...' : '🚀 Publish to Storefront'}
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
            {[
              { key: 'hero', label: '1. Hero Section' },
              { key: 'announcement', label: '2. Announcement Bar' },
              { key: 'categories', label: '3. Categories' },
              { key: 'featured', label: '4. Bestsellers' },
              { key: 'process', label: '5. Chekku Process' },
              { key: 'story', label: '6. Brand Philosophy' },
              { key: 'faqs', label: '7. Customer FAQs' },
              { key: 'trust', label: '8. Trust Guarantees' },
              { key: 'policies', label: '9. Customer Policies' },
              { key: 'media', label: '10. Media Manager' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as TabKey)}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '0.5rem',
                  border: activeTab === tab.key ? 'none' : '1px solid #E8DFD1',
                  background: activeTab === tab.key ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                  color: activeTab === tab.key ? '#ffffff' : '#5C554D',
                  fontWeight: activeTab === tab.key ? 700 : 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: activeTab === tab.key ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Hero Banner Configuration</h3>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                      Hero Image Asset URL
                    </label>
                    <input
                      type="text"
                      value={draft.hero.imageUrl}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, imageUrl: e.target.value } })}
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                      Image Accessibility Alt Text
                    </label>
                    <input
                      type="text"
                      value={draft.hero.imageAlt}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, imageAlt: e.target.value } })}
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── 2. Announcement Bar Tab ──────────────────────────────────── */}
            {activeTab === 'announcement' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Top Announcement Bar</h3>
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

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    Banner Text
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
                      Optional Action Text
                    </label>
                    <input
                      type="text"
                      value={draft.announcement.linkText ?? ''}
                      onChange={(e) =>
                        setDraft({ ...draft, announcement: { ...draft.announcement, linkText: e.target.value } })
                      }
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                      Action Target Link
                    </label>
                    <input
                      type="text"
                      value={draft.announcement.linkUrl ?? ''}
                      onChange={(e) =>
                        setDraft({ ...draft, announcement: { ...draft.announcement, linkUrl: e.target.value } })
                      }
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── 3. Categories Tab ────────────────────────────────────────── */}
            {activeTab === 'categories' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Product Categories &amp; Availability</h3>
                <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                  Phase 20D.3 Requirement: Only available cold-pressed oil categories are enabled initially. Future categories (e.g. Raw Honey, Natural Foods) are addable without code edits.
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
                        Hides empty categories (Raw Honey, Combos) until actual products are seeded in the database.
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

            {/* ── 5. Process & Storytelling Tab ────────────────────────────── */}
            {activeTab === 'process' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Traditional Chekku Process Storytelling</h3>
                <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                  Factual process narrative replacing unverified digital thermometer readings.
                </p>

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
              </div>
            )}

            {/* ── 7. Customer FAQs Tab ─────────────────────────────────────── */}
            {activeTab === 'faqs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Frequently Asked Questions</h3>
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

            {/* ── 9. Policies Tab ──────────────────────────────────────────── */}
            {activeTab === 'policies' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Customer Policy Documents</h3>
                <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                  Manage delivery, returns, refunds, cancellations, and terms. Mark policies as unpublished until verified by business management.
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
                            {policy.isPublished ? '● Published' : '○ Draft / Awaiting Approval'}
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#073327' }}>Storefront Media &amp; Visual Assets</h3>
                <p style={{ margin: 0, color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                  Replace imagery without editing code components. Verified assets ensure high resolution on all devices.
                </p>

                <div
                  style={{
                    padding: '1rem 1.25rem',
                    background: '#f8fafc',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.85rem',
                    lineHeight: 1.6,
                  }}
                >
                  <strong>Asset Upload &amp; R2 Integration Verification:</strong>
                  <br />
                  Direct binary upload to Cloudflare R2 requires backend S3 presigned URL configuration. In the interim, administrators enter public CDN or hosted media asset URLs. All URLs are validated against SSRF protection policies.
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ padding: '1rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>Hero Banner Image</h4>
                    <img
                      src={draft.hero.imageUrl}
                      alt="Hero preview"
                      style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', marginBottom: '0.5rem' }}
                    />
                    <input
                      type="text"
                      value={draft.hero.imageUrl}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, imageUrl: e.target.value } })}
                      style={{ width: '100%', padding: '0.5rem', fontSize: '0.85rem', border: '1px solid var(--color-border)' }}
                    />
                  </div>

                  <div style={{ padding: '1rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>Chekku Production Image</h4>
                    <img
                      src={draft.process.imageUrl ?? '/chekku-press.jpg'}
                      alt="Chekku process preview"
                      style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', marginBottom: '0.5rem' }}
                    />
                    <input
                      type="text"
                      value={draft.process.imageUrl ?? ''}
                      onChange={(e) => setDraft({ ...draft, process: { ...draft.process, imageUrl: e.target.value } })}
                      style={{ width: '100%', padding: '0.5rem', fontSize: '0.85rem', border: '1px solid var(--color-border)' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1px solid #E8DFD1',
              borderRadius: '1rem',
              maxWidth: '850px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#C48B28', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Live Draft Preview
                </span>
                <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#073327', fontFamily: 'serif' }}>Storefront Visualizer</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setPreviewOpen(false)}>
                ✕ Close
              </Button>
            </div>

            <div style={{ border: '1px solid #E8DFD1', borderRadius: '0.75rem', padding: '1.5rem', background: '#FAF8F4' }}>
              <div style={{ background: '#073327', color: '#ffffff', padding: '0.55rem 1rem', borderRadius: '0.5rem', fontSize: '0.8rem', textAlign: 'center', marginBottom: '1rem', fontWeight: 600 }}>
                {draft.announcement.text}
              </div>
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0F5132', background: '#EBF5EE', border: '1px solid #B8DEC8', padding: '0.2rem 0.6rem', borderRadius: '9999px' }}>
                  {draft.hero.badgeText}
                </span>
                <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: '2rem', color: '#073327', margin: '0.75rem 0 0.5rem' }}>
                  {draft.hero.heading} <span style={{ color: '#C48B28' }}>{draft.hero.highlightText}</span>
                </h1>
                <p style={{ color: '#7C7267', maxWidth: '500px', margin: '0 auto 1.25rem', lineHeight: '1.5' }}>
                  {draft.hero.description}
                </p>
                <button type="button" style={{ background: 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)', color: '#ffffff', border: 'none', padding: '0.65rem 1.5rem', borderRadius: '9999px', fontWeight: 700, boxShadow: '0 2px 6px rgba(7, 51, 39, 0.2)' }}>
                  {draft.hero.ctaText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
