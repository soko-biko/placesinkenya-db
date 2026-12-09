import React, { useState, useEffect } from 'react';
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  SiteStatItem
} from '../types';
import { mergeSiteSettings } from '../firebase/services';
import { MediaPicker } from './MediaPicker';
import { WebsiteCmsPreview } from './WebsiteCmsPreview';
import {
  Palette,
  Navigation as NavIcon,
  Layout,
  FileText,
  Globe,
  Phone,
  Eye,
  Save,
  RotateCcw,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X
} from 'lucide-react';

interface WebsiteCmsEditorProps {
  liveSettings: SiteSettings;
  onPublish: (nextSettings: SiteSettings) => Promise<void>;
}

type CmsSectionTab = 'brand' | 'navigation' | 'home' | 'subpages' | 'footer' | 'contact';
type MediaFieldTarget = 'logoUrl' | 'heroBgImage' | 'eventsBgImage' | 'partnerBgImage';

export const WebsiteCmsEditor: React.FC<WebsiteCmsEditorProps> = ({
  liveSettings,
  onPublish
}) => {
  const [draft, setDraft] = useState<SiteSettings>(() => mergeSiteSettings(liveSettings));
  const [activeSection, setActiveSection] = useState<CmsSectionTab>('brand');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<MediaFieldTarget | null>(null);

  useEffect(() => {
    setDraft(mergeSiteSettings(liveSettings));
  }, [liveSettings]);

  const hasUnsavedChanges = JSON.stringify(draft) !== JSON.stringify(mergeSiteSettings(liveSettings));

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSaveSuccess(null);
    setSaveError(null);
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const updateNav = (key: keyof NonNullable<SiteSettings['navigation']>, value: string) => {
    setSaveSuccess(null);
    setSaveError(null);
    setDraft(prev => ({
      ...prev,
      navigation: {
        ...(prev.navigation || DEFAULT_SITE_SETTINGS.navigation!),
        [key]: value
      }
    }));
  };

  const updateFooter = (key: keyof NonNullable<SiteSettings['footer']>, value: any) => {
    setSaveSuccess(null);
    setSaveError(null);
    setDraft(prev => ({
      ...prev,
      footer: {
        ...(prev.footer || DEFAULT_SITE_SETTINGS.footer!),
        [key]: value
      },
      ...(key === 'copyrightText' ? { footerText: value } : {})
    }));
  };

  const updateFooterSupportLink = (
    key: keyof NonNullable<SiteSettings['footer']>['supportLinks'],
    value: string
  ) => {
    setSaveSuccess(null);
    setSaveError(null);
    const currentFooter = draft.footer || DEFAULT_SITE_SETTINGS.footer!;
    setDraft(prev => ({
      ...prev,
      footer: {
        ...currentFooter,
        supportLinks: {
          ...currentFooter.supportLinks,
          [key]: value
        }
      }
    }));
  };

  const updateColor = (key: keyof NonNullable<SiteSettings['colors']>, value: string) => {
    setSaveSuccess(null);
    setSaveError(null);
    setDraft(prev => ({
      ...prev,
      colors: {
        ...(prev.colors || DEFAULT_SITE_SETTINGS.colors!),
        [key]: value
      }
    }));
  };

  const updateSocial = (key: keyof NonNullable<SiteSettings['socialLinks']>, value: string) => {
    setSaveSuccess(null);
    setSaveError(null);
    setDraft(prev => ({
      ...prev,
      socialLinks: {
        ...(prev.socialLinks || DEFAULT_SITE_SETTINGS.socialLinks!),
        [key]: value
      }
    }));
  };

  const updateStat = (index: number, patch: Partial<SiteStatItem>) => {
    setSaveSuccess(null);
    setSaveError(null);
    const currentStats = [...(draft.statsItems || DEFAULT_SITE_SETTINGS.statsItems!)];
    currentStats[index] = { ...currentStats[index], ...patch };
    setDraft(prev => ({ ...prev, statsItems: currentStats }));
  };

  const formatSaveError = (err: unknown): string => {
    if (err instanceof Error) {
      try {
        const parsed = JSON.parse(err.message);
        if (parsed?.error) {
          return `Firestore rejected saving site settings (${parsed.operationType || 'write'} on ${parsed.path || 'site_config/main'}): ${parsed.error}`;
        }
      } catch {
        // Plain error message
      }
      return err.message;
    }
    return 'Unknown error while saving settings to Firestore.';
  };

  const handlePublish = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      const normalizedDraft = mergeSiteSettings(draft);
      await onPublish(normalizedDraft);
      setSaveSuccess(`Published to Firestore (${new Date().toLocaleTimeString()}). Changes are now live on the public website.`);
      setPreviewOpen(false);
    } catch (err) {
      setSaveError(formatSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleResetAllDefaults = () => {
    setSaveError(null);
    setSaveSuccess(null);
    setDraft(mergeSiteSettings({
      ...DEFAULT_SITE_SETTINGS,
      hiddenMockIds: draft.hiddenMockIds
    }));
  };

  const handleDiscardDraft = () => {
    setSaveError(null);
    setSaveSuccess(null);
    setDraft(mergeSiteSettings(liveSettings));
  };

  const nav = draft.navigation || DEFAULT_SITE_SETTINGS.navigation!;
  const footer = draft.footer || DEFAULT_SITE_SETTINGS.footer!;
  const colors = draft.colors || DEFAULT_SITE_SETTINGS.colors!;
  const social = draft.socialLinks || DEFAULT_SITE_SETTINGS.socialLinks!;
  const stats = draft.statsItems?.length ? draft.statsItems : DEFAULT_SITE_SETTINGS.statsItems!;

  const tabs: Array<{ id: CmsSectionTab; label: string; icon: React.ReactNode }> = [
    { id: 'brand', label: 'Brand & Colors', icon: <Palette size={15} /> },
    { id: 'navigation', label: 'Navigation & Header', icon: <NavIcon size={15} /> },
    { id: 'home', label: 'Home Hero & Sections', icon: <Layout size={15} /> },
    { id: 'subpages', label: 'Sub-Pages', icon: <FileText size={15} /> },
    { id: 'footer', label: 'Footer & Social', icon: <Globe size={15} /> },
    { id: 'contact', label: 'Contact Details', icon: <Phone size={15} /> },
  ];

  const renderImageField = (
    label: string,
    target: MediaFieldTarget,
    value: string,
    hint?: string
  ) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase text-navy/70">{label}</label>
        <button
          type="button"
          onClick={() => setMediaTarget(target)}
          className="px-3 py-1.5 bg-navy/5 hover:bg-safari hover:text-white text-navy rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ImageIcon size={13} /> Choose from Media Library
        </button>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-16 h-12 rounded-xl overflow-hidden bg-navy/5 border border-navy/10 shrink-0 flex items-center justify-center">
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon size={16} className="text-navy/25" />
          )}
        </div>
        <input
          type="url"
          value={value || ''}
          onChange={e => updateField(target, e.target.value)}
          placeholder="https://..."
          className="flex-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy focus:ring-2 focus:ring-safari outline-none"
        />
      </div>
      {hint && <p className="text-[11px] text-navy/45">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Sticky Header & Controls */}
      <div className="bg-white border border-navy/10 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-3xl font-serif font-bold text-navy">Website CMS</h1>
            {hasUnsavedChanges ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
                Unpublished Draft Changes
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                Live & Synced
              </span>
            )}
          </div>
          <p className="text-xs text-navy/55 mt-1">
            Customize navigation, headings, buttons, sub-pages, footer, contact info, Media Library images, and CSS brand colors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-10 px-4 bg-navy text-white hover:bg-navy/90 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Eye size={15} /> Preview Before Publishing
          </button>

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="h-10 px-4 border border-navy/15 text-navy/70 hover:bg-navy/5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X size={14} /> Discard Draft
            </button>
          )}

          <button
            type="button"
            onClick={handleResetAllDefaults}
            className="h-10 px-4 border border-navy/15 text-navy/70 hover:bg-navy/5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="h-10 px-5 bg-safari hover:bg-safari/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 shadow-lg shadow-safari/20 disabled:opacity-50 cursor-pointer transition-colors"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{saving ? 'Publishing...' : 'Publish to Live Site'}</span>
          </button>
        </div>
      </div>

      {/* Explicit Save Confirmation / Error Feedback */}
      {saveError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start justify-between gap-3 text-red-900">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-wider text-red-700">
                Save Failed — Changes Were NOT Published
              </p>
              <p className="text-xs text-red-800 break-words">{saveError}</p>
            </div>
          </div>
          <button type="button" onClick={() => setSaveError(null)} className="text-red-500 hover:text-red-700 p-1">
            <X size={15} />
          </button>
        </div>
      )}

      {saveSuccess && !saveError && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start justify-between gap-3 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-emerald-800">{saveSuccess}</p>
          </div>
          <button type="button" onClick={() => setSaveSuccess(null)} className="text-emerald-600 hover:text-emerald-800 p-1">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Section Navigation */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-navy/10 shadow-sm">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSection(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeSection === tab.id
                ? 'bg-navy text-white shadow-sm'
                : 'text-navy/65 hover:bg-navy/5 hover:text-navy'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Main Editor Form Container */}
      <div className="bg-white border border-navy/10 rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
        {/* 1. BRAND & COLORS */}
        {activeSection === 'brand' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Site Identity & Logo
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Site Name / Wordmark</label>
                  <input
                    type="text"
                    value={draft.siteName || ''}
                    onChange={e => updateField('siteName', e.target.value)}
                    className="w-full mt-1 px-4 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Meta Tagline / SEO Description</label>
                  <input
                    type="text"
                    value={draft.siteTagline || ''}
                    onChange={e => updateField('siteTagline', e.target.value)}
                    className="w-full mt-1 px-4 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>

              {renderImageField(
                'Website Logo Image URL',
                'logoUrl',
                draft.logoUrl || '',
                'Displayed in the navigation bar, loading screen, and footer.'
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2">
                <div>
                  <h2 className="font-serif font-bold text-xl text-navy">Brand Colors (Dynamic CSS Variables)</h2>
                  <p className="text-xs text-navy/50">
                    Applied live across the public app via <code className="font-mono">--color-primary</code>, <code className="font-mono">--color-secondary</code>, <code className="font-mono">--color-cream</code>, <code className="font-mono">--color-background</code>, and <code className="font-mono">--color-text</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateField('colors', { ...DEFAULT_SITE_SETTINGS.colors! })}
                  className="text-xs font-bold text-safari hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={12} /> Reset Colors Only
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {([
                  { key: 'primary', label: 'Primary / Navy', cssVar: '--color-navy', def: DEFAULT_SITE_SETTINGS.colors!.primary },
                  { key: 'secondary', label: 'Accent / Safari', cssVar: '--color-safari', def: DEFAULT_SITE_SETTINGS.colors!.secondary },
                  { key: 'cream', label: 'Soft Surface / Cream', cssVar: '--color-cream', def: DEFAULT_SITE_SETTINGS.colors!.cream },
                  { key: 'background', label: 'Page Background', cssVar: '--color-background', def: DEFAULT_SITE_SETTINGS.colors!.background },
                  { key: 'text', label: 'Base Body Text', cssVar: '--color-text', def: DEFAULT_SITE_SETTINGS.colors!.text },
                ] as const).map(item => (
                  <div key={item.key} className="p-4 rounded-2xl border border-navy/10 bg-off-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-navy">{item.label}</p>
                        <p className="text-[10px] font-mono text-navy/45">{item.cssVar} (default {item.def})</p>
                      </div>
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(colors[item.key]) ? colors[item.key] : item.def}
                        onChange={e => updateColor(item.key, e.target.value)}
                        className="w-10 h-9 rounded-lg border border-navy/15 cursor-pointer bg-transparent p-0.5"
                      />
                    </div>
                    <input
                      type="text"
                      value={colors[item.key]}
                      onChange={e => updateColor(item.key, e.target.value)}
                      placeholder={item.def}
                      className="w-full px-3 py-2 bg-white border border-navy/10 rounded-lg text-xs font-mono text-navy"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. NAVIGATION & HEADER */}
        {activeSection === 'navigation' && (
          <div className="space-y-6">
            <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
              Desktop & Mobile Navigation Labels
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {([
                { key: 'homeLabel', label: 'Home Link Label' },
                { key: 'exploreLabel', label: 'Explore / Destinations Link' },
                { key: 'eventsLabel', label: 'Events Link Label' },
                { key: 'operatorsLabel', label: 'Operators & Guides Link' },
                { key: 'mobilePartnersLabel', label: 'Mobile Tab: Partners Label' },
                { key: 'mobileTripsLabel', label: 'Mobile Tab: Trips Label' },
                { key: 'ctaLabel', label: 'Header CTA Button (Desktop)' },
                { key: 'ctaMobileLabel', label: 'Header CTA Button (Mobile)' },
                { key: 'tripsLabel', label: 'Signed-In Profile Button' },
                { key: 'signInLabel', label: 'Sign In Button Label' },
              ] as const).map(f => (
                <div key={f.key}>
                  <label className="text-xs font-bold uppercase text-navy/70">{f.label}</label>
                  <input
                    type="text"
                    value={nav[f.key] || ''}
                    onChange={e => updateNav(f.key, e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. HOME HERO & SECTIONS */}
        {activeSection === 'home' && (
          <div className="space-y-8">
            {/* Hero */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Home Hero Banner
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Headline Lead</label>
                  <input
                    type="text"
                    value={draft.heroTitle || ''}
                    onChange={e => updateField('heroTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Highlighted Word</label>
                  <input
                    type="text"
                    value={draft.heroTitleHighlight || ''}
                    onChange={e => updateField('heroTitleHighlight', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-safari"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Headline Suffix</label>
                  <input
                    type="text"
                    value={draft.heroTitleSuffix ?? ''}
                    onChange={e => updateField('heroTitleSuffix', e.target.value)}
                    placeholder="e.g. of Kenya"
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={draft.heroSubtitle || ''}
                  onChange={e => updateField('heroSubtitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Search Input Placeholder</label>
                  <input
                    type="text"
                    value={draft.heroSearchPlaceholder || ''}
                    onChange={e => updateField('heroSearchPlaceholder', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Search CTA Button Text</label>
                  <input
                    type="text"
                    value={draft.heroButtonText || ''}
                    onChange={e => updateField('heroButtonText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              {renderImageField('Hero Background Image', 'heroBgImage', draft.heroBgImage || '')}
            </div>

            {/* Trending Now */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Trending Now Section
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Kicker Badge</label>
                  <input
                    type="text"
                    value={draft.trendingBadge || ''}
                    onChange={e => updateField('trendingBadge', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Section Heading</label>
                  <input
                    type="text"
                    value={draft.trendingTitle || ''}
                    onChange={e => updateField('trendingTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Action Link Label</label>
                  <input
                    type="text"
                    value={draft.trendingCtaText || ''}
                    onChange={e => updateField('trendingCtaText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Optional Description</label>
                <input
                  type="text"
                  value={draft.trendingSubtitle || ''}
                  onChange={e => updateField('trendingSubtitle', e.target.value)}
                  placeholder="Optional subtitle below Trending Now heading"
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
            </div>

            {/* Upcoming Experiences */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Upcoming Events Section
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Kicker Badge</label>
                  <input
                    type="text"
                    value={draft.eventsBadge || ''}
                    onChange={e => updateField('eventsBadge', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Section Heading</label>
                  <input
                    type="text"
                    value={draft.eventsTitle || ''}
                    onChange={e => updateField('eventsTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">View All Button Text</label>
                  <input
                    type="text"
                    value={draft.eventsCtaText || ''}
                    onChange={e => updateField('eventsCtaText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Event Card Button Text</label>
                  <input
                    type="text"
                    value={draft.eventsCardButtonText || ''}
                    onChange={e => updateField('eventsCardButtonText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Section Description</label>
                <textarea
                  rows={2}
                  value={draft.eventsSubtitle || ''}
                  onChange={e => updateField('eventsSubtitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              {renderImageField('Events Section Background Image', 'eventsBgImage', draft.eventsBgImage || '')}
            </div>

            {/* Operator Spotlight */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Tour Operators Spotlight Section
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Kicker Badge</label>
                  <input
                    type="text"
                    value={draft.operatorsBadge || ''}
                    onChange={e => updateField('operatorsBadge', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Section Heading</label>
                  <input
                    type="text"
                    value={draft.operatorsTitle || ''}
                    onChange={e => updateField('operatorsTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Operator Card CTA Button</label>
                  <input
                    type="text"
                    value={draft.operatorsCtaText || ''}
                    onChange={e => updateField('operatorsCtaText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Optional Description</label>
                <input
                  type="text"
                  value={draft.operatorsSubtitle || ''}
                  onChange={e => updateField('operatorsSubtitle', e.target.value)}
                  placeholder="Optional subtitle below Tour Operators heading"
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
            </div>

            {/* Stats Bar */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Home Stats Strip (4 Metrics)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((st, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-off-white border border-navy/10 space-y-2.5">
                    <span className="text-[10px] font-black uppercase text-safari">Metric #{idx + 1}</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-navy/60">Value</label>
                        <input
                          type="number"
                          step="any"
                          value={st.value}
                          onChange={e => updateStat(idx, { value: Number(e.target.value) || 0 })}
                          className="w-full mt-1 px-2.5 py-1.5 bg-white border border-navy/10 rounded-lg text-xs font-mono text-navy"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-navy/60">Suffix</label>
                        <input
                          type="text"
                          value={st.suffix}
                          onChange={e => updateStat(idx, { suffix: e.target.value })}
                          placeholder="+"
                          className="w-full mt-1 px-2.5 py-1.5 bg-white border border-navy/10 rounded-lg text-xs font-mono text-navy"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-navy/60">Label</label>
                      <input
                        type="text"
                        value={st.label}
                        onChange={e => updateStat(idx, { label: e.target.value })}
                        className="w-full mt-1 px-2.5 py-1.5 bg-white border border-navy/10 rounded-lg text-xs font-medium text-navy"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Partner Invite Strip */}
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Partner Enrollment Strip
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Kicker Badge</label>
                  <input
                    type="text"
                    value={draft.partnerBadge || ''}
                    onChange={e => updateField('partnerBadge', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">CTA Button Text</label>
                  <input
                    type="text"
                    value={draft.partnerButtonText || ''}
                    onChange={e => updateField('partnerButtonText', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Partner Headline</label>
                <input
                  type="text"
                  value={draft.partnerTitle || ''}
                  onChange={e => updateField('partnerTitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Partner Subtitle</label>
                <textarea
                  rows={2}
                  value={draft.partnerSubtitle || ''}
                  onChange={e => updateField('partnerSubtitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              {renderImageField('Partner Banner Background Image', 'partnerBgImage', draft.partnerBgImage || '')}
            </div>
          </div>
        )}

        {/* 4. SUB-PAGES */}
        {activeSection === 'subpages' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Explore / Destinations Page
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Optional Page Heading</label>
                  <input
                    type="text"
                    value={draft.exploreTitle || ''}
                    onChange={e => updateField('exploreTitle', e.target.value)}
                    placeholder="Leave blank to show search bar only"
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Optional Page Description</label>
                  <input
                    type="text"
                    value={draft.exploreSubtitle || ''}
                    onChange={e => updateField('exploreSubtitle', e.target.value)}
                    placeholder="Leave blank unless needed"
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Search Input Placeholder</label>
                  <input
                    type="text"
                    value={draft.exploreSearchPlaceholder || ''}
                    onChange={e => updateField('exploreSearchPlaceholder', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Show Map Button</label>
                  <input
                    type="text"
                    value={draft.exploreShowMapButton || ''}
                    onChange={e => updateField('exploreShowMapButton', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Show List Button</label>
                  <input
                    type="text"
                    value={draft.exploreShowListButton || ''}
                    onChange={e => updateField('exploreShowListButton', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Events Directory Page
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Events Feed Heading</label>
                  <input
                    type="text"
                    value={draft.eventsPageTitle || ''}
                    onChange={e => updateField('eventsPageTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Events Feed Subtitle</label>
                  <input
                    type="text"
                    value={draft.eventsPageSubtitle || ''}
                    onChange={e => updateField('eventsPageSubtitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Show Calendar Button</label>
                  <input
                    type="text"
                    value={draft.eventsCalendarShowLabel || ''}
                    onChange={e => updateField('eventsCalendarShowLabel', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Hide Calendar Button</label>
                  <input
                    type="text"
                    value={draft.eventsCalendarHideLabel || ''}
                    onChange={e => updateField('eventsCalendarHideLabel', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Operators & Guides Directory Page
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Optional Page Heading</label>
                  <input
                    type="text"
                    value={draft.operatorsPageTitle || ''}
                    onChange={e => updateField('operatorsPageTitle', e.target.value)}
                    placeholder="Leave blank for compact directory"
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Optional Description</label>
                  <input
                    type="text"
                    value={draft.operatorsPageSubtitle || ''}
                    onChange={e => updateField('operatorsPageSubtitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Search Input Placeholder</label>
                  <input
                    type="text"
                    value={draft.operatorsSearchPlaceholder || ''}
                    onChange={e => updateField('operatorsSearchPlaceholder', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                My Kenya & Partner Onboarding Pages
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">My Kenya Kicker</label>
                  <input
                    type="text"
                    value={draft.tripsBadge || ''}
                    onChange={e => updateField('tripsBadge', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">My Kenya Heading</label>
                  <input
                    type="text"
                    value={draft.tripsTitle || ''}
                    onChange={e => updateField('tripsTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">My Kenya Description</label>
                  <input
                    type="text"
                    value={draft.tripsSubtitle || ''}
                    onChange={e => updateField('tripsSubtitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">My Kenya Sign-In CTA Button</label>
                  <input
                    type="text"
                    value={draft.tripsSignInButton || ''}
                    onChange={e => updateField('tripsSignInButton', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Partner Path Heading</label>
                  <input
                    type="text"
                    value={draft.partnerPathTitle || ''}
                    onChange={e => updateField('partnerPathTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Partner Path Subtitle</label>
                  <input
                    type="text"
                    value={draft.partnerPathSubtitle || ''}
                    onChange={e => updateField('partnerPathSubtitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Partner Event Callout Heading</label>
                  <input
                    type="text"
                    value={draft.partnerEventCalloutTitle || ''}
                    onChange={e => updateField('partnerEventCalloutTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Partner Event Callout Button</label>
                  <input
                    type="text"
                    value={draft.partnerEventCalloutButton || ''}
                    onChange={e => updateField('partnerEventCalloutButton', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Partner Event Callout Description</label>
                <input
                  type="text"
                  value={draft.partnerEventCalloutSubtitle || ''}
                  onChange={e => updateField('partnerEventCalloutSubtitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. FOOTER & SOCIAL */}
        {activeSection === 'footer' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Footer Brand & Columns
              </h2>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Footer Brand Summary</label>
                <textarea
                  rows={2}
                  value={footer.description}
                  onChange={e => updateFooter('description', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Categories Column Title</label>
                  <input
                    type="text"
                    value={footer.categoriesTitle}
                    onChange={e => updateFooter('categoriesTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Support Column Title</label>
                  <input
                    type="text"
                    value={footer.supportTitle}
                    onChange={e => updateFooter('supportTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {([
                  { key: 'allDestinations', label: 'Support Link 1' },
                  { key: 'upcomingEvents', label: 'Support Link 2' },
                  { key: 'tripPlanner', label: 'Support Link 3' },
                  { key: 'searchOperators', label: 'Support Link 4' },
                ] as const).map(item => (
                  <div key={item.key}>
                    <label className="text-xs font-bold uppercase text-navy/70">{item.label}</label>
                    <input
                      type="text"
                      value={footer.supportLinks[item.key]}
                      onChange={e => updateFooterSupportLink(item.key, e.target.value)}
                      className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Newsletter Block
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Newsletter Heading</label>
                  <input
                    type="text"
                    value={footer.newsletterTitle}
                    onChange={e => updateFooter('newsletterTitle', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Button Text</label>
                  <input
                    type="text"
                    value={footer.newsletterButton}
                    onChange={e => updateFooter('newsletterButton', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Email Input Placeholder</label>
                  <input
                    type="text"
                    value={footer.newsletterPlaceholder}
                    onChange={e => updateFooter('newsletterPlaceholder', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Subscribe Confirmation Message</label>
                  <input
                    type="text"
                    value={footer.newsletterSuccessMessage}
                    onChange={e => updateFooter('newsletterSuccessMessage', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Newsletter Description</label>
                <textarea
                  rows={2}
                  value={footer.newsletterSubtitle}
                  onChange={e => updateFooter('newsletterSubtitle', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
                Copyright, Legal Links & Social URLs
              </h2>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Copyright Notice</label>
                <input
                  type="text"
                  value={footer.copyrightText}
                  onChange={e => updateFooter('copyrightText', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Privacy Link Label</label>
                  <input
                    type="text"
                    value={footer.privacyLabel}
                    onChange={e => updateFooter('privacyLabel', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Privacy URL</label>
                  <input
                    type="text"
                    value={footer.privacyUrl}
                    onChange={e => updateFooter('privacyUrl', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Terms Link Label</label>
                  <input
                    type="text"
                    value={footer.termsLabel}
                    onChange={e => updateFooter('termsLabel', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-navy/70">Terms URL</label>
                  <input
                    type="text"
                    value={footer.termsUrl}
                    onChange={e => updateFooter('termsUrl', e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                {(['facebook', 'instagram', 'twitter', 'linkedin', 'whatsapp'] as const).map(network => (
                  <div key={network}>
                    <label className="text-xs font-bold uppercase text-navy/70">{network} URL</label>
                    <input
                      type="url"
                      value={social[network] || ''}
                      onChange={e => updateSocial(network, e.target.value)}
                      placeholder={`https://${network}.com/...`}
                      className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. CONTACT DETAILS */}
        {activeSection === 'contact' && (
          <div className="space-y-6">
            <h2 className="font-serif font-bold text-xl text-navy border-b border-navy/10 pb-2">
              Public Contact Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Concierge / Support Email</label>
                <input
                  type="email"
                  value={draft.contactEmail || ''}
                  onChange={e => updateField('contactEmail', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Contact Phone</label>
                <input
                  type="tel"
                  value={draft.contactPhone || ''}
                  onChange={e => updateField('contactPhone', e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">WhatsApp Concierge Number</label>
                <input
                  type="tel"
                  value={draft.whatsappNumber || ''}
                  onChange={e => updateField('whatsappNumber', e.target.value)}
                  placeholder="+254 700 000 000"
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-navy/70">Office / City Location</label>
                <input
                  type="text"
                  value={draft.contactLocation || ''}
                  onChange={e => updateField('contactLocation', e.target.value)}
                  placeholder="Nairobi, Kenya"
                  className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-navy/70">About Summary</label>
              <textarea
                rows={3}
                value={draft.aboutText || ''}
                onChange={e => updateField('aboutText', e.target.value)}
                className="w-full mt-1 px-3.5 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
              />
            </div>
          </div>
        )}
      </div>

      {/* Media Library Picker */}
      <MediaPicker
        isOpen={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          if (mediaTarget) {
            updateField(mediaTarget, url);
          }
        }}
        title="Select Image from Media Library"
      />

      {/* Live Preview Modal */}
      <WebsiteCmsPreview
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        settings={draft}
        onPublish={handlePublish}
        saving={saving}
      />
    </div>
  );
};
