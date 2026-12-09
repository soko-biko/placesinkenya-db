import React, { useState } from 'react';
import { SiteSettings, DEFAULT_SITE_SETTINGS } from '../types';
import {
  X,
  Monitor,
  Smartphone,
  Search,
  MapPin,
  Calendar,
  Star,
  ArrowRight,
  Plus,
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Home,
  Compass,
  Users,
  User
} from 'lucide-react';

interface WebsiteCmsPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  onPublish: () => Promise<void>;
  saving: boolean;
}

type PreviewSection = 'home' | 'subpages' | 'footer';

export const WebsiteCmsPreview: React.FC<WebsiteCmsPreviewProps> = ({
  isOpen,
  onClose,
  settings,
  onPublish,
  saving
}) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [section, setSection] = useState<PreviewSection>('home');

  if (!isOpen) return null;

  const colors = {
    primary: settings.colors?.primary || DEFAULT_SITE_SETTINGS.colors!.primary,
    secondary: settings.colors?.secondary || DEFAULT_SITE_SETTINGS.colors!.secondary,
    cream: settings.colors?.cream || DEFAULT_SITE_SETTINGS.colors!.cream,
    background: settings.colors?.background || DEFAULT_SITE_SETTINGS.colors!.background,
    text: settings.colors?.text || DEFAULT_SITE_SETTINGS.colors!.text,
  };

  const nav = settings.navigation || DEFAULT_SITE_SETTINGS.navigation!;
  const footer = settings.footer || DEFAULT_SITE_SETTINGS.footer!;
  const social = settings.socialLinks || DEFAULT_SITE_SETTINGS.socialLinks!;
  const stats = settings.statsItems?.length ? settings.statsItems : DEFAULT_SITE_SETTINGS.statsItems!;

  const logoSrc = settings.logoUrl || DEFAULT_SITE_SETTINGS.logoUrl!;
  const heroBg = settings.heroBgImage || DEFAULT_SITE_SETTINGS.heroBgImage;
  const eventsBg = settings.eventsBgImage || DEFAULT_SITE_SETTINGS.eventsBgImage;
  const partnerBg = settings.partnerBgImage || DEFAULT_SITE_SETTINGS.partnerBgImage;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex flex-col">
      {/* Preview Toolbar */}
      <div className="bg-navy text-white px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-md bg-safari/20 text-safari text-[10px] font-black uppercase tracking-widest">
            Live Draft Preview
          </span>
          <span className="text-xs text-white/70 hidden sm:inline">
            Review layout, copy, images, and CSS brand colors before publishing
          </span>
        </div>

        {/* View Switchers */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-white/10 p-1 rounded-lg text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSection('home')}
              className={`px-3 py-1 rounded-md transition-colors ${
                section === 'home' ? 'bg-safari text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              Home Page
            </button>
            <button
              type="button"
              onClick={() => setSection('subpages')}
              className={`px-3 py-1 rounded-md transition-colors ${
                section === 'subpages' ? 'bg-safari text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              Sub-Pages
            </button>
            <button
              type="button"
              onClick={() => setSection('footer')}
              className={`px-3 py-1 rounded-md transition-colors ${
                section === 'footer' ? 'bg-safari text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              Footer & Contact
            </button>
          </div>

          <div className="flex bg-white/10 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              title="Desktop preview"
              className={`p-1.5 rounded-md transition-colors ${
                device === 'desktop' ? 'bg-white text-navy' : 'text-white/70 hover:text-white'
              }`}
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              title="Mobile preview"
              className={`p-1.5 rounded-md transition-colors ${
                device === 'mobile' ? 'bg-white text-navy' : 'text-white/70 hover:text-white'
              }`}
            >
              <Smartphone size={15} />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              await onPublish();
            }}
            className="h-9 px-4 bg-safari hover:bg-safari/90 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            <span>{saving ? 'Publishing...' : 'Confirm & Publish'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <X size={15} /> Close
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center bg-neutral-900">
        <div
          className={`rounded-2xl overflow-hidden shadow-2xl border border-white/15 transition-all duration-300 flex flex-col ${
            device === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-6xl'
          }`}
          style={{
            backgroundColor: colors.background,
            color: colors.text,
            height: 'fit-content'
          }}
        >
          {/* Simulated Navbar */}
          <header
            className="px-4 sm:px-6 h-16 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${colors.background}E6`,
              borderColor: `${colors.primary}14`
            }}
          >
            <div className="flex items-center gap-2 shrink-0">
              {logoSrc && (
                <img src={logoSrc} alt={settings.siteName} className="w-10 h-10 object-contain" />
              )}
              <span className="font-serif font-bold text-base" style={{ color: colors.primary }}>
                {settings.siteName || 'PlacesInKenya'}
              </span>
            </div>

            {device === 'desktop' && (
              <nav className="flex items-center gap-6">
                <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: colors.secondary }}>
                  {nav.homeLabel}
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60" style={{ color: colors.primary }}>
                  {nav.exploreLabel}
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60" style={{ color: colors.primary }}>
                  {nav.eventsLabel}
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60" style={{ color: colors.primary }}>
                  {nav.operatorsLabel}
                </span>
              </nav>
            )}

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="h-9 px-4 rounded-full text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-1"
                style={{ backgroundColor: colors.primary }}
              >
                <Plus size={12} style={{ color: colors.secondary }} />
                {device === 'mobile' ? nav.ctaMobileLabel : nav.ctaLabel}
              </span>
              <span
                className="h-9 px-3 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center"
                style={{ borderColor: `${colors.primary}33`, color: colors.primary }}
              >
                {nav.signInLabel}
              </span>
            </div>
          </header>

          {/* HOME PREVIEW */}
          {section === 'home' && (
            <div>
              {/* Hero */}
              <div
                className="relative py-16 sm:py-24 px-6 text-center bg-cover bg-center"
                style={{ backgroundImage: `url("${heroBg}")` }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.35) 50%, rgba(0,0,0,0.7) 100%)'
                  }}
                />
                <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                  <h1 className="font-serif text-3xl sm:text-5xl font-bold text-white leading-tight">
                    {settings.heroTitle}{' '}
                    <span className="italic" style={{ color: colors.secondary }}>
                      {settings.heroTitleHighlight}
                    </span>{' '}
                    {settings.heroTitleSuffix}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 max-w-lg mx-auto">
                    {settings.heroSubtitle}
                  </p>
                  <div className="max-w-lg mx-auto h-14 bg-white/15 backdrop-blur-md border border-white/25 rounded-full px-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-white/80 text-xs truncate">
                      <Search size={16} />
                      <span className="truncate">{settings.heroSearchPlaceholder}</span>
                    </div>
                    <span
                      className="px-5 py-2.5 rounded-full text-white text-[10px] font-black uppercase tracking-widest shrink-0"
                      style={{ backgroundColor: colors.primary }}
                    >
                      {settings.heroButtonText || 'Explore'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Trending Now */}
              <div className="p-6 sm:p-10 bg-white">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: colors.secondary }}>
                      {settings.trendingBadge || "What's Hot"}
                    </span>
                    <h2 className="text-2xl font-serif font-bold" style={{ color: colors.primary }}>
                      {settings.trendingTitle || 'Trending Now'}
                    </h2>
                    {settings.trendingSubtitle && (
                      <p className="text-xs opacity-70 mt-1" style={{ color: colors.text }}>
                        {settings.trendingSubtitle}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 opacity-70" style={{ color: colors.primary }}>
                    {settings.trendingCtaText || 'Explore All'} <ArrowRight size={13} />
                  </span>
                </div>
                <div className={`grid gap-4 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {['Maasai Mara Safari', 'Diani Beach Resort', 'Nairobi National Park'].map((title) => (
                    <div key={title} className="rounded-2xl border p-4 space-y-2" style={{ borderColor: `${colors.primary}15` }}>
                      <div className="h-28 rounded-xl" style={{ backgroundColor: colors.cream }} />
                      <p className="font-serif font-bold text-sm" style={{ color: colors.primary }}>{title}</p>
                      <p className="text-[11px] flex items-center gap-1 opacity-60">
                        <MapPin size={11} style={{ color: colors.secondary }} /> Kenya
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming Experiences */}
              <div className="p-6 sm:p-10 relative" style={{ backgroundColor: colors.background }}>
                {eventsBg && (
                  <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <img src={eventsBg} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="relative z-10">
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: colors.secondary }}>
                        {settings.eventsBadge || 'Upcoming Events'}
                      </span>
                      <h2 className="text-2xl font-serif font-bold" style={{ color: colors.primary }}>
                        {settings.eventsTitle}
                      </h2>
                      <p className="text-xs opacity-70 max-w-xl mt-1" style={{ color: colors.primary }}>
                        {settings.eventsSubtitle}
                      </p>
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 opacity-70" style={{ color: colors.primary }}>
                      {settings.eventsCtaText || 'View All Events'} <ArrowRight size={13} />
                    </span>
                  </div>
                  <div className={`grid gap-4 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    {['Lamu Cultural Festival', 'Rift Valley Trail Run'].map((ev) => (
                      <div key={ev} className="bg-white rounded-2xl p-4 border flex flex-col justify-between gap-3" style={{ borderColor: `${colors.primary}12` }}>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold flex items-center gap-1" style={{ color: colors.secondary }}>
                            <Calendar size={11} /> Upcoming
                          </span>
                          <p className="font-serif font-bold text-sm" style={{ color: colors.primary }}>{ev}</p>
                        </div>
                        <div className="flex justify-end">
                          <span className="px-3 py-1 rounded-full text-white text-[9px] font-black uppercase tracking-widest" style={{ backgroundColor: colors.primary }}>
                            {settings.eventsCardButtonText || 'Reserve'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Operators Spotlight */}
              <div className="p-6 sm:p-10 bg-white">
                <div className="mb-6">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: colors.secondary }}>
                    {settings.operatorsBadge || 'Verified Professionals'}
                  </span>
                  <h2 className="text-2xl font-serif font-bold" style={{ color: colors.primary }}>
                    {settings.operatorsTitle || 'Elite Tour Operators'}
                  </h2>
                  {settings.operatorsSubtitle && (
                    <p className="text-xs opacity-70 mt-1" style={{ color: colors.text }}>
                      {settings.operatorsSubtitle}
                    </p>
                  )}
                </div>
                <div className={`grid gap-4 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {['Savannah Horizon Safaris', 'Coastal Trails Guides'].map((op) => (
                    <div key={op} className="rounded-2xl border p-4 flex items-center justify-between gap-3" style={{ borderColor: `${colors.primary}15` }}>
                      <div>
                        <p className="font-serif font-bold text-sm flex items-center gap-1" style={{ color: colors.primary }}>
                          <ShieldCheck size={13} style={{ color: colors.secondary }} /> {op}
                        </p>
                        <p className="text-[11px] opacity-60 flex items-center gap-1 mt-1">
                          <Star size={10} style={{ color: colors.secondary }} /> 4.9 Verified
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-white text-[9px] font-black uppercase" style={{ backgroundColor: colors.primary }}>
                        {settings.operatorsCtaText || 'Book Tour'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stats Bar */}
              <div className="p-6 sm:p-10 text-white" style={{ backgroundColor: colors.primary }}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
                  {stats.map((st, idx) => (
                    <div key={idx} className="space-y-1">
                      <p className="text-2xl font-serif font-bold tabular-nums">
                        {st.value}
                        <span style={{ color: colors.secondary }}>{st.suffix}</span>
                      </p>
                      <p className="text-[9px] font-black uppercase tracking-[0.25em] text-white/50">
                        {st.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Partner Invite Strip */}
              <div className="p-6 sm:p-10 text-white relative overflow-hidden" style={{ backgroundColor: colors.primary }}>
                {partnerBg && (
                  <div className="absolute inset-0 opacity-20 pointer-events-none">
                    <img src={partnerBg} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="space-y-2 text-center md:text-left">
                    <span className="text-[10px] font-black uppercase tracking-[0.35em]" style={{ color: colors.secondary }}>
                      {settings.partnerBadge || 'Merchant Enrollment'}
                    </span>
                    <h2 className="text-2xl font-serif font-bold text-white">
                      {settings.partnerTitle}{' '}
                      <span className="text-white/50">{settings.partnerSubtitle}</span>
                    </h2>
                  </div>
                  <span
                    className="px-6 py-3 rounded-full bg-white text-[10px] font-black uppercase tracking-widest shrink-0"
                    style={{ color: colors.primary }}
                  >
                    {settings.partnerButtonText || 'Become a Partner'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SUB-PAGES PREVIEW */}
          {section === 'subpages' && (
            <div className="p-6 sm:p-8 space-y-6" style={{ backgroundColor: colors.background }}>
              {/* Explore Page Preview */}
              <div className="bg-white rounded-2xl border p-5 space-y-3" style={{ borderColor: `${colors.primary}15` }}>
                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: colors.secondary }}>
                  Explore / Destinations Page
                </span>
                {settings.exploreTitle && (
                  <h3 className="font-serif font-bold text-xl" style={{ color: colors.primary }}>
                    {settings.exploreTitle}
                  </h3>
                )}
                {settings.exploreSubtitle && (
                  <p className="text-xs opacity-70">{settings.exploreSubtitle}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border flex items-center gap-2 text-xs opacity-60" style={{ borderColor: `${colors.primary}20` }}>
                    <Search size={14} /> {settings.exploreSearchPlaceholder}
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: `${colors.primary}20`, color: colors.primary }}>
                      {settings.exploreShowMapButton}
                    </span>
                    <span className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold" style={{ backgroundColor: colors.primary }}>
                      {settings.exploreShowListButton}
                    </span>
                  </div>
                </div>
              </div>

              {/* Events Page Preview */}
              <div className="bg-white rounded-2xl border p-5 space-y-2" style={{ borderColor: `${colors.primary}15` }}>
                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: colors.secondary }}>
                  Events Directory Page
                </span>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif font-bold text-lg" style={{ color: colors.primary }}>
                      {settings.eventsPageTitle}
                    </h3>
                    <p className="text-xs opacity-60">{settings.eventsPageSubtitle}</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 rounded-full text-white text-xs font-semibold" style={{ backgroundColor: colors.primary }}>
                      {settings.eventsCalendarHideLabel}
                    </span>
                    <span className="px-3 py-1 rounded-full border text-xs font-semibold" style={{ borderColor: `${colors.primary}20`, color: colors.primary }}>
                      {settings.eventsCalendarShowLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Operators & Guides Page Preview */}
              <div className="bg-white rounded-2xl border p-5 space-y-2" style={{ borderColor: `${colors.primary}15` }}>
                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: colors.secondary }}>
                  Operators & Guides Page
                </span>
                {settings.operatorsPageTitle && (
                  <h3 className="font-serif font-bold text-xl" style={{ color: colors.primary }}>
                    {settings.operatorsPageTitle}
                  </h3>
                )}
                {settings.operatorsPageSubtitle && (
                  <p className="text-xs opacity-70">{settings.operatorsPageSubtitle}</p>
                )}
                <div className="h-10 px-3 rounded-xl flex items-center gap-2 text-xs opacity-60" style={{ backgroundColor: `${colors.primary}0D` }}>
                  <Search size={14} /> {settings.operatorsSearchPlaceholder}
                </div>
              </div>

              {/* My Kenya Auth Prompt & Partner Registration Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl p-6 text-white space-y-3" style={{ backgroundColor: colors.primary }}>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: colors.secondary }}>
                    {settings.tripsBadge}
                  </span>
                  <h3 className="font-serif font-bold text-xl">{settings.tripsTitle}</h3>
                  <p className="text-xs text-white/60">{settings.tripsSubtitle}</p>
                  <div className="pt-2">
                    <span className="inline-block px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white" style={{ backgroundColor: colors.secondary }}>
                      {settings.tripsSignInButton}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl p-6 text-white space-y-3" style={{ backgroundColor: colors.primary }}>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: colors.secondary }}>
                    Partner Onboarding
                  </span>
                  <h3 className="font-serif font-bold text-xl">{settings.partnerPathTitle}</h3>
                  <p className="text-xs text-white/60">{settings.partnerPathSubtitle}</p>
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <p className="text-xs font-bold">{settings.partnerEventCalloutTitle}</p>
                    <p className="text-[11px] text-white/60">{settings.partnerEventCalloutSubtitle}</p>
                    <span className="inline-block mt-1 px-4 py-1.5 rounded-full text-[9px] font-black uppercase text-white" style={{ backgroundColor: colors.secondary }}>
                      {settings.partnerEventCalloutButton}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FOOTER & CONTACT PREVIEW */}
          <footer className="p-6 sm:p-10 text-white" style={{ backgroundColor: colors.primary }}>
            <div className={`grid gap-8 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-4'}`}>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {logoSrc && <img src={logoSrc} alt="" className="w-10 h-10 object-contain" />}
                  <span className="font-serif text-lg font-bold">{settings.siteName}</span>
                </div>
                <p className="text-xs text-white/50 leading-relaxed">{footer.description}</p>
                <div className="space-y-1 text-[11px] text-white/70 pt-1">
                  {settings.contactEmail && (
                    <p className="flex items-center gap-1.5"><Mail size={12} style={{ color: colors.secondary }} /> {settings.contactEmail}</p>
                  )}
                  {settings.contactPhone && (
                    <p className="flex items-center gap-1.5"><Phone size={12} style={{ color: colors.secondary }} /> {settings.contactPhone}</p>
                  )}
                  {settings.contactLocation && (
                    <p className="flex items-center gap-1.5"><MapPin size={12} style={{ color: colors.secondary }} /> {settings.contactLocation}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(social)
                    .filter(([, url]) => Boolean(url))
                    .map(([key]) => (
                      <span key={key} className="px-2 py-1 rounded-full bg-white/10 text-[9px] uppercase font-bold">
                        {key}
                      </span>
                    ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-widest" style={{ color: colors.secondary }}>
                  {footer.categoriesTitle}
                </h4>
                <p className="text-xs text-white/60">Restaurants · Safaris · Outdoors · Adventures</p>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-widest" style={{ color: colors.secondary }}>
                  {footer.supportTitle}
                </h4>
                <ul className="space-y-1.5 text-[11px] text-white/60 font-bold uppercase tracking-wider">
                  <li>{footer.supportLinks.allDestinations}</li>
                  <li>{footer.supportLinks.upcomingEvents}</li>
                  <li>{footer.supportLinks.tripPlanner}</li>
                  <li>{footer.supportLinks.searchOperators}</li>
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-widest" style={{ color: colors.secondary }}>
                  {footer.newsletterTitle}
                </h4>
                <p className="text-xs text-white/50">{footer.newsletterSubtitle}</p>
                <div className="h-10 bg-white/10 border border-white/15 rounded-full px-3 flex items-center justify-between text-xs">
                  <span className="text-white/40 truncate">{footer.newsletterPlaceholder}</span>
                  <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase text-white" style={{ backgroundColor: colors.secondary }}>
                    {footer.newsletterButton}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-[10px] font-bold uppercase tracking-widest text-white/40">
              <span>{footer.copyrightText}</span>
              <div className="flex gap-6">
                <span>{footer.privacyLabel}</span>
                <span>{footer.termsLabel}</span>
              </div>
            </div>
          </footer>

          {/* Mobile Bottom Nav Preview */}
          {device === 'mobile' && (
            <div
              className="h-14 border-t flex items-center justify-around px-2"
              style={{ backgroundColor: colors.background, borderColor: `${colors.primary}14` }}
            >
              {[
                { label: nav.homeLabel, icon: <Home size={14} />, active: true },
                { label: nav.exploreLabel, icon: <Compass size={14} /> },
                { label: nav.eventsLabel, icon: <Calendar size={14} /> },
                { label: nav.mobilePartnersLabel, icon: <Users size={14} /> },
                { label: nav.mobileTripsLabel, icon: <User size={14} /> }
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center text-[8px] font-black uppercase" style={{ color: item.active ? colors.secondary : `${colors.primary}66` }}>
                  {item.icon}
                  <span className="mt-0.5">{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
