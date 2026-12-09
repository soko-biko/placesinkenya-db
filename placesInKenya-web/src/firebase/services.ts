
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from './config';
import { Place, TourOperator, PendingProvider, Event, SiteSettings } from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: "PlacesInKenya",
  siteTagline: "A cinematic explorer for Kenya's best destinations, tour operators, and personalized trip planning.",
  logoUrl: "https://lh3.googleusercontent.com/d/1G9iYeJQ4q67zu7dBwjXm9BTz_boLAzco",
  contactEmail: "concierge@placesinkenya.com",
  contactPhone: "+254 700 000 000",
  whatsappNumber: "+254 700 000 000",
  contactLocation: "Nairobi, Kenya",
  heroTitle: "Experience the",
  heroTitleHighlight: "Majesty",
  heroTitleSuffix: "of Kenya",
  heroSubtitle: "A curated collective of the most authentic destinations in the heart of Africa.",
  heroBgImage: "https://images.unsplash.com/photo-1516426122078-c23e76319801",
  heroSearchPlaceholder: "Search by name, location, or experience...",
  heroButtonText: "Explore",
  trendingBadge: "What's Hot",
  trendingTitle: "Trending Now",
  trendingSubtitle: "",
  trendingCtaText: "Explore All",
  eventsBadge: "Upcoming Events",
  eventsTitle: "Ways to Experience Kenya",
  eventsSubtitle: "A sequence of scheduled prestige events, from athletic safaris to jazz festivals in the city.",
  eventsCtaText: "View All Events",
  eventsCardButtonText: "Reserve",
  eventsBgImage: "https://images.unsplash.com/photo-1547448415-e9f5b28e570d",
  operatorsBadge: "Verified Professionals",
  operatorsTitle: "Elite Tour Operators",
  operatorsSubtitle: "",
  operatorsCtaText: "Book Tour",
  statsItems: [
    { value: 2500, suffix: "+", label: "Places" },
    { value: 120, suffix: "+", label: "Events" },
    { value: 500, suffix: "+", label: "Guides" },
    { value: 4.8, suffix: "", label: "Average Rating" }
  ],
  partnerBadge: "Merchant Enrollment",
  partnerTitle: "Represent a Kenyan Destination or Tour Service?",
  partnerSubtitle: "Join our exclusive verified provider directory.",
  partnerButtonText: "Become a Partner",
  partnerBgImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
  exploreTitle: "",
  exploreSubtitle: "",
  exploreSearchPlaceholder: "Search places by name, category, or location...",
  exploreShowMapButton: "Show Map",
  exploreShowListButton: "Show List View",
  eventsPageTitle: "All Events & Experiences",
  eventsPageSubtitle: "Showing all scheduled events in Kenya",
  eventsCalendarShowLabel: "Show Calendar",
  eventsCalendarHideLabel: "Hide Calendar",
  operatorsPageTitle: "",
  operatorsPageSubtitle: "",
  operatorsSearchPlaceholder: "Search operators or guides...",
  tripsBadge: "My Kenya",
  tripsTitle: "Your Saved Places & Events",
  tripsSubtitle: "Sign in to access your custom itinerary, saved places, and your reviews.",
  tripsSignInButton: "Sign In to Start Planning",
  partnerPathTitle: "Choose Your Path",
  partnerPathSubtitle: "Select the category that best represents your professional offering.",
  partnerEventCalloutTitle: "Are you hosting an Event?",
  partnerEventCalloutSubtitle: "Publish workshops, food gatherings, safaris, and cultural events directly to PlacesInKenya events.",
  partnerEventCalloutButton: "List Event Instead",
  navigation: {
    homeLabel: "Home",
    exploreLabel: "Explore",
    eventsLabel: "Events",
    operatorsLabel: "Operators & Guides",
    mobilePartnersLabel: "Partners",
    mobileTripsLabel: "My Kenya",
    ctaLabel: "List Your Business",
    ctaMobileLabel: "List",
    tripsLabel: "My Kenya",
    signInLabel: "Sign In"
  },
  footer: {
    description: "Kenya's most comprehensive destination guide. Discover amazing places and experiences across Kenya.",
    categoriesTitle: "Establishments",
    supportTitle: "Support",
    supportLinks: {
      allDestinations: "All Destinations",
      upcomingEvents: "Upcoming Events",
      tripPlanner: "Trip Planner",
      searchOperators: "Search Operators"
    },
    newsletterTitle: "Newsletter",
    newsletterSubtitle: "Receive the weekly curated digest of hidden spaces and premium experiences in Kenya.",
    newsletterPlaceholder: "Your email address",
    newsletterButton: "Join",
    newsletterSuccessMessage: "Successfully joined the PlacesInKenya digest!",
    copyrightText: "© 2026 PlacesInKenya. All Rights Reserved.",
    privacyLabel: "Privacy",
    privacyUrl: "#",
    termsLabel: "Terms",
    termsUrl: "#"
  },
  colors: {
    primary: "#0D1B2A",
    secondary: "#E8621A",
    cream: "#F5EFE6",
    background: "#FAFAF8",
    text: "#1A1A1A"
  },
  socialLinks: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    twitter: "https://twitter.com",
    linkedin: "https://linkedin.com",
    whatsapp: ""
  },
  aboutText: "Places in Kenya is the authoritative digital platform showcasing curated destinations, authentic local tour operators, and licensed private guides across Kenya.",
  footerText: "© 2026 PlacesInKenya. All Rights Reserved."
};

export function mergeSiteSettings(data?: Partial<SiteSettings> | null): SiteSettings {
  const incoming = data || {};
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...incoming,
    navigation: {
      ...DEFAULT_SITE_SETTINGS.navigation!,
      ...(incoming.navigation || {})
    },
    footer: {
      ...DEFAULT_SITE_SETTINGS.footer!,
      ...(incoming.footer || {}),
      supportLinks: {
        ...DEFAULT_SITE_SETTINGS.footer!.supportLinks,
        ...(incoming.footer?.supportLinks || {})
      }
    },
    colors: {
      ...DEFAULT_SITE_SETTINGS.colors!,
      ...(incoming.colors || {})
    },
    socialLinks: {
      ...DEFAULT_SITE_SETTINGS.socialLinks!,
      ...(incoming.socialLinks || {})
    },
    statsItems: Array.isArray(incoming.statsItems) && incoming.statsItems.length > 0
      ? incoming.statsItems
      : DEFAULT_SITE_SETTINGS.statsItems,
    hiddenMockIds: {
      places: incoming.hiddenMockIds?.places || [],
      events: incoming.hiddenMockIds?.events || [],
      providers: incoming.hiddenMockIds?.providers || []
    }
  };
}



enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));

  const isPermissionDenied = 
    (error && typeof error === 'object' && 'code' in error && (error as any).code === 'permission-denied') ||
    (error instanceof Error && (error.message.includes('permission-denied') || error.message.toLowerCase().includes('insufficient permissions')));

  if (isPermissionDenied) {
    throw new Error(JSON.stringify(errInfo));
  }
}

// ========== PLACES SERVICES ==========
export const placesService = {
  // Get all places with optional filters
  getAll: async (filters: { category?: string; isTrending?: boolean } = {}) => {
    const path = 'places';
    try {
      let q = query(collection(db, path));
      
      if (filters.category) {
        q = query(q, where('category', '==', filters.category));
      }
      
      if (filters.isTrending) {
        q = query(q, where('isTrending', '==', true));
      }
      
      const snapshot = await getDocs(q);
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Place));
      items.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      return items;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  
  // Get trending places
  getTrending: async () => {
    const path = 'places';
    try {
      const q = query(
        collection(db, path), 
        where('isTrending', '==', true)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Place))
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  
  // Get single place
  getById: async (id: string) => {
    const path = `places/${id}`;
    try {
      const docRef = doc(db, 'places', id);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? ({ id: docSnap.id, ...docSnap.data() } as Place) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },
  
  // Create place (admin only)
  create: async (data: Partial<Place>) => {
    const path = 'places';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...data,
        createdAt: serverTimestamp()
      });
      return { id: docRef.id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  
  // Update place (admin only)
  update: async (id: string, data: Partial<Place>) => {
    const path = `places/${id}`;
    try {
      const docRef = doc(db, 'places', id);
      await updateDoc(docRef, data as any);
      return { id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  
  // Delete place (admin only)
  delete: async (id: string) => {
    const path = `places/${id}`;
    try {
      await deleteDoc(doc(db, 'places', id));
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== EVENTS SERVICES ==========
export const eventsService = {
  // Get all events
  getAll: async () => {
    const path = 'events';
    try {
      const q = query(collection(db, path), orderBy('date', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  // Create event
  create: async (data: Partial<Event>) => {
    const path = 'events';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...data,
        createdAt: serverTimestamp()
      });
      return { id: docRef.id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // Update event
  update: async (id: string, data: Partial<Event>) => {
    const path = `events/${id}`;
    try {
      const docRef = doc(db, 'events', id);
      await updateDoc(docRef, data as any);
      return { id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // Delete event
  delete: async (id: string) => {
    const path = `events/${id}`;
    try {
      await deleteDoc(doc(db, 'events', id));
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== PROVIDERS SERVICES ==========
export const providersService = {
  // Get all providers
  getAll: async () => {
    const path = 'providers';
    try {
      const q = query(collection(db, path), orderBy('rating', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TourOperator));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  
  // Get single provider
  getById: async (id: string) => {
    const path = `providers/${id}`;
    try {
      const docRef = doc(db, 'providers', id);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? ({ id: docSnap.id, ...docSnap.data() } as TourOperator) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },
  
  // Create provider
  create: async (data: Partial<TourOperator>) => {
    const path = 'providers';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...data,
        rating: data.rating || 5.0,
        createdAt: serverTimestamp()
      });
      return { id: docRef.id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // Update provider
  update: async (id: string, data: Partial<TourOperator>) => {
    const path = `providers/${id}`;
    try {
      const docRef = doc(db, 'providers', id);
      await updateDoc(docRef, data as any);
      return { id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // Delete provider
  delete: async (id: string) => {
    const path = `providers/${id}`;
    try {
      await deleteDoc(doc(db, 'providers', id));
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== PENDING PROVIDERS SERVICES ==========
export const pendingProvidersService = {
  // Get all pending applications
  getAll: async () => {
    const path = 'registrations';
    try {
      const q = query(
        collection(db, path), 
        where('status', '==', 'PENDING'),
        orderBy('submittedAt', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  
  // Submit application
  create: async (data: any) => {
    const path = 'registrations';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...data,
        status: 'PENDING',
        submittedAt: serverTimestamp()
      });
      return { id: docRef.id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  
  // Approve application
  approve: async (id: string) => {
    const path = `registrations/${id}`;
    try {
      const docRef = doc(db, 'registrations', id);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) throw new Error('Application not found');
      
      const data = docSnap.data() as any;
      
      // Create provider
      const provider = await providersService.create({
        name: data.businessName || data.name,
        type: data.type,
        bio: data.description || data.bio,
        basePrice: data.details?.priceRange === 'LUXURY' ? 50000 : 15000,
        phone: data.phone || '',
        whatsapp: data.phone || '',
        websiteUrl: data.details?.websiteUrl || '',
        bookingLink: data.details?.bookingLink || data.details?.websiteUrl || '',
        region: data.details?.region || '',
        town: data.details?.town || '',
        location: data.details?.location || data.details?.address || 'Kenya',
        imageUrl: data.documents?.logoUrl || data.documents?.profilePhotoUrl || 'https://images.unsplash.com/photo-1549417229-aa67d3263c09',
        specialties: data.details?.specialties || [],
        languages: data.details?.languages || [],
        isVerified: true
      });
      
      // Update pending status
      await updateDoc(docRef, { 
        status: 'APPROVED',
        reviewedAt: serverTimestamp()
      });
      
      return provider;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  
  // Reject application
  reject: async (id: string) => {
    const path = `registrations/${id}`;
    try {
      const docRef = doc(db, 'registrations', id);
      await updateDoc(docRef, { status: 'REJECTED' });
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};

// ========== SITE SETTINGS SERVICE ==========
export const siteSettingsService = {
  getSettings: async (): Promise<SiteSettings> => {
    try {
      const docRef = doc(db, 'site_config', 'main');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as SiteSettings;
        const merged = mergeSiteSettings(data);
        localStorage.setItem('places_site_settings', JSON.stringify(merged));
        return merged;
      }
    } catch (error) {
      console.warn('Could not fetch site settings from Firestore, using local fallback:', error);
    }

    // LocalStorage fallback
    const cached = localStorage.getItem('places_site_settings');
    if (cached) {
      try {
        return mergeSiteSettings(JSON.parse(cached));
      } catch (e) {
        console.error(e);
      }
    }

    return mergeSiteSettings(DEFAULT_SITE_SETTINGS);
  },

  updateSettings: async (settings: Partial<SiteSettings>): Promise<SiteSettings> => {
    const path = 'site_config/main';
    const current = await siteSettingsService.getSettings();
    const updated: SiteSettings = mergeSiteSettings({
      ...current,
      ...settings,
      heroBgImage: (settings.heroBgImage ?? current.heroBgImage ?? '').trim(),
      eventsBgImage: (settings.eventsBgImage ?? current.eventsBgImage ?? '').trim(),
      partnerBgImage: (settings.partnerBgImage ?? current.partnerBgImage ?? '').trim(),
      logoUrl: (settings.logoUrl ?? current.logoUrl ?? '').trim(),
    });

    try {
      const docRef = doc(db, 'site_config', 'main');
      await setDoc(docRef, { ...updated, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      throw error;
    }

    localStorage.setItem('places_site_settings', JSON.stringify(updated));
    return updated;
  }
};


