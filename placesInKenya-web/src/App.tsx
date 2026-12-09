
import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PlaceCard } from './components/PlaceCard';
import { LOGO, LOGO_URL, MOCK_PLACES, MOCK_OPERATORS, MOCK_EVENTS } from './constants';
import { Place, TourOperator, SavedItem, PlaceCategory, Event, Rating } from './types';
import { X, Mail, Lock, ShieldCheck, Plus, AlertCircle, CheckCircle2, MapPin, Star, Calendar, ArrowRight, ChevronRight, Search, ChevronDown, Phone, MessageCircle } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { usePlaces, useTrendingPlaces, useOperators, useEvents, useSiteSettings } from './hooks/useFirestore';
import { DEFAULT_SITE_SETTINGS } from './firebase/services';
import { motion, AnimatePresence } from 'motion/react';

// Lazy Components
const PartnerRegistration = lazy(() => import('./components/PartnerRegistration').then(m => ({ default: m.PartnerRegistration })));
const CataloguePage = lazy(() => import('./components/CataloguePage').then(m => ({ default: m.CataloguePage })));
const WhereToGo = lazy(() => import('./components/WhereToGo').then(m => ({ default: m.WhereToGo })));
const OperatorsList = lazy(() => import('./components/OperatorsList').then(m => ({ default: m.OperatorsList })));
const MyKenya = lazy(() => import('./components/MyKenya').then(m => ({ default: m.MyKenya })));
const PlaceDetailModal = lazy(() => import('./components/PlaceDetailModal').then(m => ({ default: m.PlaceDetailModal })));
const EventDetailModal = lazy(() => import('./components/EventDetailModal').then(m => ({ default: m.EventDetailModal })));
const OperatorDetailModal = lazy(() => import('./components/OperatorDetailModal').then(m => ({ default: m.OperatorDetailModal })));
const AuthFlow = lazy(() => import('./components/AuthFlow').then(m => ({ default: m.AuthFlow })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));

import { TrendingNow } from './components/TrendingNow';
import { UpcomingExperiences } from './components/UpcomingExperiences';
// Import commented out per design update
// import { CityExplorer } from './components/CityExplorer';
import { OperatorSpotlight } from './components/OperatorSpotlight';
import { StatsBar } from './components/StatsBar';
import { PartnerInviteStrip } from './components/PartnerInviteStrip';
import { Container } from './components/Container';
import { ErrorBoundary } from './components/ErrorBoundary';

const MemoizedHero = React.memo(Hero);
const MemoizedTrendingNow = React.memo(TrendingNow);
const MemoizedUpcomingExperiences = React.memo(UpcomingExperiences);
const MemoizedOperatorSpotlight = React.memo(OperatorSpotlight);
const MemoizedStatsBar = React.memo(StatsBar);
const MemoizedPartnerInviteStrip = React.memo(PartnerInviteStrip);

const SkeletonLoader: React.FC<{ logoUrl?: string; siteName?: string }> = ({ logoUrl = LOGO_URL, siteName = 'PlacesInKenya' }) => (
    <div className="min-h-screen bg-off-white flex flex-col items-center justify-center space-y-6 relative overflow-hidden">
        {/* Website Logo as background image */}
        <div 
          className="absolute inset-0 bg-center bg-no-repeat bg-contain opacity-10 pointer-events-none scale-75"
          style={{ backgroundImage: `url("${logoUrl}")` }}
        />
        <div className="relative z-10 w-24 h-24 bg-white/90 backdrop-blur-md rounded-3xl shadow-xl border border-navy/5 flex items-center justify-center p-4 animate-pulse">
            <img 
              src={logoUrl} 
              alt={siteName} 
              className="w-full h-full object-contain"
            />
        </div>
        <p className="relative z-10 text-xs font-bold uppercase tracking-[0.3em] text-navy/40 animate-pulse">Loading {siteName}...</p>
    </div>
);

const FooterSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-white/5 md:border-none pb-6 md:pb-0">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between md:hidden py-4"
      >
        <h4 className="font-bold uppercase tracking-widest text-[11px] text-safari">{title}</h4>
        <ChevronDown size={14} className={`text-safari transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <h4 className="hidden md:block font-bold uppercase tracking-widest text-[11px] text-safari mb-8">{title}</h4>
      <div className={`${isOpen ? 'block' : 'hidden'} md:block animate-fade-in`}>
        {children}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const { userProfile, login, signup, logout, isAuthenticated } = useAuth();
  const [activePage, setActivePage] = useState<string>('home');
  const [destinationFilter, setDestinationFilter] = useState({ query: '', category: 'ALL' as PlaceCategory | 'ALL', city: '' });
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedOperator, setSelectedOperator] = useState<TourOperator | null>(null);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [userReviews, setUserReviews] = useState<Rating[]>([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | 'ALL'>('ALL');
  const [operatorFilter, setOperatorFilter] = useState<string[]>([]);
  const [pendingSaveId, setPendingSaveId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Firestore Data
  const { places } = usePlaces();
  const { places: trendingPlaces } = useTrendingPlaces();
  const { operators } = useOperators();
  const { events: firestoreEvents } = useEvents();
  const { settings: siteSettings } = useSiteSettings();

  // Dynamic CSS brand color variables & document title sync
  useEffect(() => {
    const root = document.documentElement;
    const colors = siteSettings.colors || DEFAULT_SITE_SETTINGS.colors!;
    if (colors.primary) {
      root.style.setProperty('--color-primary', colors.primary);
      root.style.setProperty('--color-navy', colors.primary);
    }
    if (colors.secondary) {
      root.style.setProperty('--color-secondary', colors.secondary);
      root.style.setProperty('--color-safari', colors.secondary);
    }
    if (colors.cream) {
      root.style.setProperty('--color-cream', colors.cream);
    }
    if (colors.background) {
      root.style.setProperty('--color-background', colors.background);
      root.style.setProperty('--color-off-white', colors.background);
    }
    if (colors.text) {
      root.style.setProperty('--color-text', colors.text);
      root.style.setProperty('--color-text-dark', colors.text);
    }
    if (siteSettings.siteName) {
      document.title = siteSettings.siteName;
    }
    if (siteSettings.siteTagline) {
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) descMeta.setAttribute('content', siteSettings.siteTagline);
    }
  }, [siteSettings]);

  const [customEvents, setCustomEvents] = useState<Event[]>([]);
  const [customPlaces, setCustomPlaces] = useState<Place[]>([]);

  useEffect(() => {
    const loadedEvents = localStorage.getItem('places_custom_events');
    if (loadedEvents) {
      try {
        setCustomEvents(JSON.parse(loadedEvents));
      } catch (e) {
        console.error(e);
      }
    }
    const loadedPlaces = localStorage.getItem('places_custom_partners');
    if (loadedPlaces) {
      try {
        setCustomPlaces(JSON.parse(loadedPlaces));
      } catch (e) {
        console.error(e);
      }
    }
  }, [activePage]);

  useEffect(() => {
    const storedItems = localStorage.getItem('places_saved_items');
    if (storedItems) setSavedItems(JSON.parse(storedItems));
  }, []);

  useEffect(() => {
    localStorage.setItem('places_saved_items', JSON.stringify(savedItems));
  }, [savedItems]);

  const handleAuth = async () => {
    setAuthError('');
    try {
      if (authMode === 'login') {
        await login(authEmail, authPassword);
      } else {
        await signup(authEmail, authPassword, authEmail.split('@')[0], 'TRAVELER');
      }
      setIsAuthOpen(false);
      setAuthEmail('');
      setAuthPassword('');
      
      if (pendingSaveId) {
        handleSaveItem(pendingSaveId);
        setPendingSaveId(null);
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleSaveItem = (id: string, isEvent: boolean = false, initialDate?: string) => {
    if (!isAuthenticated) {
      setPendingSaveId(id);
      setIsAuthOpen(true);
      return;
    }
    
    if (!savedItems.some(i => i.placeId === id)) {
      const newItem: SavedItem = {
        id: Math.random().toString(36).substr(2, 9),
        placeId: id,
        addedAt: new Date().toISOString(),
        isEvent,
        plannedDate: initialDate
      };
      setSavedItems(prev => [...prev, newItem]);
    }
  };

  const handleSaveEvent = (event: Event) => {
    handleSaveItem(event.id, true, event.date);
  };

  const handleUpdateItemDate = (id: string, date: string) => {
    setSavedItems(prev => prev.map(item => 
      item.id === id ? { ...item, plannedDate: date } : item
    ));
  };

  const handleToggleCompleted = (id: string) => {
    setSavedItems(prev => prev.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  };

  const handleRemoveItem = (id: string) => {
    setSavedItems(prev => prev.filter(i => i.id !== id));
  };
  
  const handleAddReview = (rating: number, comment: string, placeId: string) => {
    if (!userProfile) return;
    const newReview: Rating = {
      id: Math.random().toString(36).substr(2, 9),
      userId: userProfile.uid,
      placeId,
      rating,
      comment,
      createdAt: new Date().toISOString()
    };
    setUserReviews(prev => [newReview, ...prev]);
  };

  const openOperatorView = (tags: string[]) => {
    setOperatorFilter(tags || []);
    setActivePage('operators');
    setSelectedPlace(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hiddenPlaces = useMemo(() => new Set(siteSettings.hiddenMockIds?.places || []), [siteSettings.hiddenMockIds?.places]);
  const hiddenEvents = useMemo(() => new Set(siteSettings.hiddenMockIds?.events || []), [siteSettings.hiddenMockIds?.events]);
  const hiddenProviders = useMemo(() => new Set(siteSettings.hiddenMockIds?.providers || []), [siteSettings.hiddenMockIds?.providers]);

  const mergedEvents = useMemo(() => {
    const rawEvents = [
      ...firestoreEvents.filter(e => e.status !== 'DRAFT' && e.status !== 'ARCHIVED'),
      ...customEvents,
      ...MOCK_EVENTS.filter(me => !hiddenEvents.has(me.id))
    ];
    return rawEvents.filter((ev, idx, self) => self.findIndex(e => e.id === ev.id) === idx);
  }, [firestoreEvents, customEvents, hiddenEvents]);

  const allDisplayPlaces = useMemo(() => {
    const normalizedCustomPlaces = customPlaces.map((p: any) => ({
      ...p,
      name: p.name || p.title || 'Featured Place'
    }));
    const rawPlaces: Place[] = [
      ...normalizedCustomPlaces,
      ...places.filter(p => p.status !== 'DRAFT' && p.status !== 'ARCHIVED')
    ];
    MOCK_PLACES.forEach(mp => {
      if (!hiddenPlaces.has(mp.id) && !rawPlaces.some(p => p.id === mp.id)) {
        rawPlaces.push(mp);
      }
    });
    return rawPlaces.filter((pl, idx, self) => self.findIndex(p => p.id === pl.id) === idx);
  }, [customPlaces, places, hiddenPlaces]);

  const displayTrendingPlaces = useMemo(() => allDisplayPlaces.filter(p => p.isTrending), [allDisplayPlaces]);
  const heroTrending = useMemo(() => displayTrendingPlaces.length > 0
    ? displayTrendingPlaces
    : trendingPlaces.filter(p => p.status !== 'DRAFT' && p.status !== 'ARCHIVED'),
  [displayTrendingPlaces, trendingPlaces]);

  const displayOperators = useMemo(() => {
    const rawOperators: TourOperator[] = operators.map(o => ({
      ...o,
      isVerified: o.isVerified ?? o.verified ?? false
    }));
    MOCK_OPERATORS.forEach(mo => {
      if (!hiddenProviders.has(mo.id) && !rawOperators.some(o => o.id === mo.id)) {
        rawOperators.push(mo);
      }
    });
    return rawOperators;
  }, [operators, hiddenProviders]);
  const filteredOperators = useMemo(() => operatorFilter.length > 0
    ? displayOperators.filter(o => o.specialties?.some(s => operatorFilter.includes(s)))
    : displayOperators, [displayOperators, operatorFilter]);

  const savedItemIds = useMemo(() => savedItems.map(i => i.placeId), [savedItems]);

  const handleNavigate = useCallback((page: string) => {
    setIsAuthOpen(false);
    if (page === 'operators') {
      setOperatorFilter([]);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 120);
  }, []);

  const handleSelectPlace = useCallback((place: Place) => setSelectedPlace(place), []);
  const handleSelectEvent = useCallback((event: Event) => setSelectedEvent(event), []);
  const handleSelectOperator = useCallback((operator: TourOperator) => setSelectedOperator(operator), []);
  const openDestinations = useCallback(() => handleNavigate('destinations'), [handleNavigate]);
  const openEvents = useCallback(() => handleNavigate('where-to-go'), [handleNavigate]);
  const openPartnerRegistration = useCallback(() => handleNavigate('partner-registration'), [handleNavigate]);

  const handleCityClick = (city: string) => {
    setDestinationFilter(prev => ({ ...prev, city, query: '' }));
    setActivePage('destinations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSearch = useCallback((q: string, category?: string) => {
    setDestinationFilter(prev => ({ 
      ...prev, 
      query: q, 
      category: (category as any) || 'ALL' 
    }));
    setActivePage('destinations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return (
          <motion.main key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pb-0 overflow-x-hidden">
            <MemoizedHero onSearch={handleHeroSearch} trendingPlaces={heroTrending} />
            
            <MemoizedTrendingNow 
              places={heroTrending} 
              onPlaceClick={handleSelectPlace}
              onViewAll={openDestinations}
            />

            <MemoizedUpcomingExperiences 
              events={mergedEvents} 
              onEventClick={handleSelectEvent}
              onViewAll={openEvents}
            />
            
            {/* REMOVED: Hubs section removed per design update */}

            <MemoizedOperatorSpotlight 
              operators={displayOperators} 
              onOperatorClick={handleSelectOperator}
            />

            <MemoizedStatsBar />

            <MemoizedPartnerInviteStrip onPartnerClick={openPartnerRegistration} />
          </motion.main>
        );
      case 'destinations':
        return (
          <CataloguePage 
            initialPlaces={allDisplayPlaces}
            initialSearch={destinationFilter.query}
            initialCategory={destinationFilter.category}
            initialCity={destinationFilter.city}
            onPlaceClick={setSelectedPlace}
            onSave={(id) => handleSaveItem(id)}
            savedItemIds={savedItemIds}
          />
        );
      case 'where-to-go':
        return <WhereToGo events={mergedEvents} onAddToTrip={handleSaveEvent} savedItemIds={savedItemIds} />;
      case 'operators':
        return (
          <motion.main 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="min-h-screen bg-off-white pb-16 pt-24 sm:pt-28"
          >
            <Container className="relative z-20">
               <OperatorsList operators={displayOperators} initialSpecialties={operatorFilter} />
            </Container>
          </motion.main>
        );
      case 'trips':
        return isAuthenticated ? (
          <MyKenya 
            savedPlaces={allDisplayPlaces.filter(p => savedItems.filter(i => !i.isEvent).map(i => i.placeId).includes(p.id))}
            savedEvents={mergedEvents.filter(e => savedItems.filter(i => i.isEvent).map(i => i.placeId).includes(e.id))}
            savedItems={savedItems}
            onUpdateDate={handleUpdateItemDate}
            onToggleCompleted={handleToggleCompleted}
            onRemoveItem={handleRemoveItem}
            onReviewItem={setSelectedPlace}
            onAddReview={handleAddReview}
            reviews={userReviews}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center py-24 sm:py-32 bg-navy">
            <div className="max-w-[450px] mx-auto px-6 text-center space-y-8">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto text-safari border border-white/10 shadow-2xl"><Lock size={32} /></div>
              <div className="space-y-3">
                <span className="text-safari font-bold uppercase tracking-[0.4em] text-[10px]">
                  {siteSettings.tripsBadge || 'My Kenya'}
                </span>
                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white">
                  {siteSettings.tripsTitle || 'Your Saved Places & Events'}
                </h2>
                <p className="text-white/40 text-sm sm:text-base font-light italic leading-relaxed">
                  {siteSettings.tripsSubtitle || 'Sign in to access your custom itinerary, saved places, and your reviews.'}
                </p>
              </div>
              <button 
                onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }} 
                className="w-full h-14 bg-safari text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] shadow-2xl shadow-safari/20 transition-all active:scale-95 flex items-center justify-center gap-4 group"
              >
                {siteSettings.tripsSignInButton || 'Sign In to Start Planning'} <ArrowRight size={16} className="group-hover:translate-x-2 transition-transform" />
              </button>
            </div>
          </div>
        );
      case 'partner-registration':
        return <PartnerRegistration />;
      case 'admin':
        return <AdminDashboard />;
      default:
        return null;
    }
  };

  const footerCfg = siteSettings.footer || DEFAULT_SITE_SETTINGS.footer!;
  const socialCfg = siteSettings.socialLinks || DEFAULT_SITE_SETTINGS.socialLinks!;
  const resolvedLogoUrl = siteSettings.logoUrl || LOGO_URL;
  const resolvedSiteName = siteSettings.siteName || 'PlacesInKenya';
  const socialEntries = [
    { key: 'facebook', url: socialCfg.facebook, label: 'F' },
    { key: 'instagram', url: socialCfg.instagram, label: 'I' },
    { key: 'twitter', url: socialCfg.twitter, label: 'T' },
    { key: 'linkedin', url: socialCfg.linkedin, label: 'L' },
    { key: 'whatsapp', url: socialCfg.whatsapp, label: 'W' },
  ].filter(item => Boolean(item.url && item.url.trim()));

  return (
    <div className="min-h-screen bg-background transition-all duration-500 overflow-x-hidden scrollbar-hide text-navy font-sans">
      <Navbar 
        user={userProfile} 
        onLogout={logout} 
        onOpenAuth={() => setIsAuthOpen(true)}
        onNavigate={handleNavigate}
        activePage={activePage}
        tripCount={savedItems.length}
      />

      <div className="pt-0 pb-16 lg:pb-0">
        <ErrorBoundary>
          <Suspense fallback={<SkeletonLoader logoUrl={resolvedLogoUrl} siteName={resolvedSiteName} />}>
            <AnimatePresence mode="wait">
              {renderPage()}
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* Footer styled with Niko Free style sheets */}
      <footer className="bg-navy pt-16 pb-12 text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-safari/30 to-transparent"></div>
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-16 mb-12 md:mb-16">
            {/* Brand Column */}
            <div className="space-y-4">
              <div 
                className="flex items-center cursor-pointer group" 
                onClick={() => { setActivePage('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              >
                <img 
                  src={resolvedLogoUrl} 
                  alt={`${resolvedSiteName} Logo`} 
                  className="h-14 w-14 object-contain -ml-4 -mr-4.5 shrink-0 transition-transform duration-300 group-hover:scale-105" 
                />
                <span className="font-serif text-xl sm:text-2xl font-bold text-white group-hover:text-safari transition-colors">{resolvedSiteName}</span>
              </div>
              <p className="text-white/40 text-xs sm:text-sm leading-relaxed max-w-xs">
                {footerCfg.description}
              </p>

              {/* Concierge Contact Details */}
              {(siteSettings.contactEmail || siteSettings.contactPhone || siteSettings.contactLocation) && (
                <div className="space-y-1.5 pt-1 text-xs text-white/50">
                  {siteSettings.contactEmail && (
                    <a href={`mailto:${siteSettings.contactEmail}`} className="flex items-center gap-2 hover:text-white transition-colors">
                      <Mail size={12} className="text-safari shrink-0" />
                      <span className="truncate">{siteSettings.contactEmail}</span>
                    </a>
                  )}
                  {siteSettings.contactPhone && (
                    <a href={`tel:${siteSettings.contactPhone.replace(/\s+/g, '')}`} className="flex items-center gap-2 hover:text-white transition-colors">
                      <Phone size={12} className="text-safari shrink-0" />
                      <span>{siteSettings.contactPhone}</span>
                    </a>
                  )}
                  {siteSettings.contactLocation && (
                    <p className="flex items-center gap-2 text-white/45">
                      <MapPin size={12} className="text-safari shrink-0" />
                      <span>{siteSettings.contactLocation}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Social icons with hover lift */}
              <div className="flex gap-4 pt-2">
                {socialEntries.map((social) => (
                  <a 
                    key={social.key} 
                    href={social.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:-translate-y-[2px] hover:border-white/30 transition-all duration-300 bg-white/5 active:scale-95"
                    title={social.key}
                  >
                    <span className="text-xs uppercase font-extrabold tracking-widest text-[8px]">{social.label}</span>
                  </a>
                ))}
              </div>
            </div>
            
            {/* Categories Column */}
            <FooterSection title={footerCfg.categoriesTitle || 'Establishments'}>
              <ul className="space-y-4">
                {[
                  { label: 'Restaurants', id: PlaceCategory.RESTAURANT },
                  { label: 'Entertainment', id: PlaceCategory.ENTERTAINMENT },
                  { label: 'Hangout Spots', id: PlaceCategory.HANGOUT_SPOTS },
                  { label: 'Outdoors', id: PlaceCategory.OUTDOORS },
                  { label: 'Adventures', id: PlaceCategory.ADVENTURES },
                  { label: 'Safaris', id: PlaceCategory.SAFARI }
                ].map(item => (
                  <li key={item.label}>
                    <button 
                      onClick={() => { setDestinationFilter(prev => ({ ...prev, category: item.id })); setActivePage('destinations'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="text-white/50 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider tap-target"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </FooterSection>

            {/* Quick Links Column */}
            <FooterSection title={footerCfg.supportTitle || 'Support'}>
              <ul className="space-y-4">
                <li><button onClick={() => handleNavigate('home')} className="text-white/50 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider tap-target">{footerCfg.supportLinks.allDestinations}</button></li>
                <li><button onClick={() => handleNavigate('where-to-go')} className="text-white/50 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider tap-target">{footerCfg.supportLinks.upcomingEvents}</button></li>
                <li><button onClick={() => handleNavigate('trips')} className="text-white/50 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider tap-target">{footerCfg.supportLinks.tripPlanner}</button></li>
                <li><button onClick={() => handleNavigate('operators')} className="text-white/50 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider tap-target">{footerCfg.supportLinks.searchOperators}</button></li>
              </ul>
            </FooterSection>

            {/* Newsletter Column */}
            <div className="space-y-6">
              <h4 className="font-bold uppercase tracking-widest text-[11px] text-safari">{footerCfg.newsletterTitle}</h4>
              <p className="text-white/40 text-sm leading-relaxed">
                {footerCfg.newsletterSubtitle}
              </p>
              {/* Inline pill input + primary colored button */}
              <form 
                onSubmit={(e) => { e.preventDefault(); alert(footerCfg.newsletterSuccessMessage || 'Successfully joined the digest!'); }}
                className="relative flex items-center w-full max-w-sm h-12 bg-white/5 border border-white/10 rounded-full focus-within:border-white/30 p-1 group transition-all"
              >
                <input 
                  type="email" 
                  placeholder={footerCfg.newsletterPlaceholder} 
                  className="w-full bg-transparent pl-4 pr-24 text-white text-xs outline-none font-sans placeholder:text-white/30"
                  required
                />
                <button 
                  type="submit" 
                  className="absolute right-1 top-1 bottom-1 px-4 bg-safari hover:bg-safari/90 text-white rounded-full text-[9px] font-black uppercase tracking-widest transition-all duration-300 active:scale-95 shadow-md shrink-0"
                >
                  {footerCfg.newsletterButton}
                </button>
              </form>
            </div>
          </div>

          <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-white/20 text-[10px] font-bold uppercase tracking-[0.2em]">{footerCfg.copyrightText || siteSettings.footerText}</p>
            <div className="flex gap-10">
               <a href={footerCfg.privacyUrl || '#'} className="text-white/20 hover:text-white transition-colors text-[10px] font-bold uppercase tracking-widest">{footerCfg.privacyLabel}</a>
               <a href={footerCfg.termsUrl || '#'} className="text-white/20 hover:text-white transition-colors text-[10px] font-bold uppercase tracking-widest">{footerCfg.termsLabel}</a>
            </div>
          </div>
        </Container>
      </footer>

      {/* Detail Modals */}
      <Suspense fallback={null}>
        {selectedPlace && (
          <PlaceDetailModal 
            place={selectedPlace}
            onClose={() => setSelectedPlace(null)}
            onAddToTrip={(p, date) => { handleSaveItem(p.id, false, date); setSelectedPlace(null); }}
            onExploreOperators={openOperatorView}
            onAddReview={handleAddReview}
            savedItem={savedItems.find(i => i.placeId === selectedPlace.id)}
            operators={displayOperators}
          />
        )}

        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
            isSaved={savedItemIds.includes(selectedEvent.id)}
            onAddToTrip={handleSaveEvent}
          />
        )}

        {selectedOperator && (
          <OperatorDetailModal
            operator={selectedOperator}
            onClose={() => setSelectedOperator(null)}
          />
        )}
      </Suspense>

      {/* Auth Flow */}
      <AnimatePresence>
        {isAuthOpen && (
          <AuthFlow 
            initialMode={authMode}
            onClose={() => setIsAuthOpen(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;

