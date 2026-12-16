
export type CatalogItemSource = 'firestore' | 'demo' | 'local' | 'legacy';

export interface Place {
  id: string;
  name: string;
  description: string;
  location: string;
  region?: string;
  town?: string;
  category: string;
  imageUrl: string;
  price: number;
  rating: number;
  featured?: boolean;
  isTrending?: boolean;
  isVerified?: boolean;
  ownerId?: string;
  tags?: string[];
  reviewsCount?: number;
  numRatings?: number;
  bookingLink?: string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  createdAt?: any;
  _source?: CatalogItemSource;
}

export interface TourOperator {
  id: string;
  name: string;
  type: string;
  title?: string;
  bio: string;
  basePrice: number;
  imageUrl?: string;
  verified: boolean;
  isVerified?: boolean;
  featured?: boolean;
  email?: string;
  phone?: string;
  whatsapp?: string;
  websiteUrl?: string;
  bookingLink?: string;
  rating?: number;
  reviewsCount?: number;
  totalRatings?: number;
  tripsCompleted?: number;
  specialties?: string[];
  languages?: string[];
  location?: string;
  region?: string;
  town?: string;
  createdAt?: any;
  _source?: CatalogItemSource;
  _legacyCollection?: 'operators' | 'guides';
}

export interface Guide {
  _source?: CatalogItemSource;
  id: string;
  name: string;
  title?: string;
  type?: string;
  bio: string;
  basePrice?: number;
  imageUrl?: string;
  verified: boolean;
  isVerified?: boolean;
  featured?: boolean;
  email?: string;
  phone?: string;
  whatsapp?: string;
  websiteUrl?: string;
  bookingLink?: string;
  rating?: number;
  reviewsCount?: number;
  tripsCompleted?: number;
  languages?: string[];
  location?: string;
  specialties?: string[];
}

export interface BookingPlatformLink {
  platform: string;
  url: string;
}

export interface EventOrganizer {
  logo: string;
  bio: string;
  rating: number;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  location: string;
  date: string;
  time?: string;
  price: number;
  imageUrl: string;
  category: string;
  providerId?: string;
  providerName?: string;
  totalCapacity?: number;
  bookedCapacity?: number;
  registrations?: number;
  interestedCount?: number;
  organizer?: EventOrganizer;
  gallery?: string[];
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  featured?: boolean;
  bookingLink?: string;
  bookingPlatforms?: BookingPlatformLink[];
  mapsLink?: string;
  createdAt?: any;
  _source?: CatalogItemSource;
}

export interface Category {
  _source?: CatalogItemSource;
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: any;
}

export interface MediaAsset {
  id: string;
  filename: string;
  storagePath: string;
  downloadURL: string;
  contentType: string;
  size: number;
  uploadedAt: any;
  uploadedBy?: string;
  altText?: string;
  caption?: string;
  associatedEntityType?: string;
  associatedEntityId?: string;
  featured?: boolean;
  tags?: string[];
}

export interface AuditLog {
  id: string;
  action: string;
  adminUid: string;
  adminEmail?: string;
  targetType: string;
  targetId?: string;
  timestamp: any;
  details?: Record<string, any>;
}

export interface Registration {
  id?: string;
  type: 'OPERATOR' | 'GUIDE' | 'RESTAURANT' | 'HOTEL' | 'EXPERIENCE' | 'CREATOR' | 'SHOPPING';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MORE_INFO_NEEDED';
  submittedAt: any;
  businessName: string;
  email: string;
  phone: string;
  description: string;
  details: {
    regNumber?: string;
    address?: string;
    services?: string[];
    priceRange?: string;
    yearsOfExperience?: number;
    languages?: string[];
    specialties?: string[];
    areasOperated?: string;
    legalName?: string;
    licenseNumber?: string;
    websiteUrl?: string;
    bookingLink?: string;
    latitude?: number;
    longitude?: number;
  };
  documents: {
    logoUrl?: string;
    photos: string[];
    certificateUrl?: string;
    profilePhotoUrl?: string;
    licenseUrl?: string;
  };
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: any;
}

export interface AppUser {
  uid: string;
  email: string;
  displayName?: string;
  role: 'USER' | 'ADMIN';
  createdAt: any;
  persona?: string;
}

export interface SiteStatItem {
  value: number;
  suffix: string;
  label: string;
}

export interface SiteNavigationSettings {
  homeLabel: string;
  exploreLabel: string;
  eventsLabel: string;
  operatorsLabel: string;
  mobilePartnersLabel: string;
  mobileTripsLabel: string;
  ctaLabel: string;
  ctaMobileLabel: string;
  tripsLabel: string;
  signInLabel: string;
}

export interface SiteFooterSettings {
  description: string;
  categoriesTitle: string;
  supportTitle: string;
  supportLinks: {
    allDestinations: string;
    upcomingEvents: string;
    tripPlanner: string;
    searchOperators: string;
  };
  newsletterTitle: string;
  newsletterSubtitle: string;
  newsletterPlaceholder: string;
  newsletterButton: string;
  newsletterSuccessMessage: string;
  copyrightText: string;
  privacyLabel: string;
  privacyUrl: string;
  termsLabel: string;
  termsUrl: string;
}

export interface SiteBrandColors {
  primary: string;
  secondary: string;
  cream: string;
  background: string;
  text: string;
}

export interface SiteSocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  whatsapp?: string;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl?: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  contactLocation?: string;
  heroTitle: string;
  heroTitleHighlight: string;
  heroTitleSuffix?: string;
  heroSubtitle: string;
  heroBgImage: string;
  heroSearchPlaceholder: string;
  heroButtonText?: string;
  trendingBadge?: string;
  trendingTitle?: string;
  trendingSubtitle?: string;
  trendingCtaText?: string;
  eventsBadge?: string;
  eventsTitle: string;
  eventsSubtitle: string;
  eventsCtaText?: string;
  eventsCardButtonText?: string;
  eventsBgImage: string;
  operatorsBadge?: string;
  operatorsTitle?: string;
  operatorsSubtitle?: string;
  operatorsCtaText?: string;
  statsItems?: SiteStatItem[];
  partnerBadge?: string;
  partnerTitle: string;
  partnerSubtitle: string;
  partnerButtonText?: string;
  partnerBgImage: string;
  exploreTitle?: string;
  exploreSubtitle?: string;
  exploreSearchPlaceholder?: string;
  exploreShowMapButton?: string;
  exploreShowListButton?: string;
  eventsPageTitle?: string;
  eventsPageSubtitle?: string;
  eventsCalendarShowLabel?: string;
  eventsCalendarHideLabel?: string;
  operatorsPageTitle?: string;
  operatorsPageSubtitle?: string;
  operatorsSearchPlaceholder?: string;
  tripsBadge?: string;
  tripsTitle?: string;
  tripsSubtitle?: string;
  tripsSignInButton?: string;
  partnerPathTitle?: string;
  partnerPathSubtitle?: string;
  partnerEventCalloutTitle?: string;
  partnerEventCalloutSubtitle?: string;
  partnerEventCalloutButton?: string;
  navigation?: SiteNavigationSettings;
  footer?: SiteFooterSettings;
  colors?: SiteBrandColors;
  socialLinks?: SiteSocialLinks;
  aboutText?: string;
  footerText?: string;
  hiddenMockIds?: {
    places?: string[];
    events?: string[];
    providers?: string[];
  };
  updatedAt?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'PlacesInKenya',
  siteTagline: 'A cinematic explorer for Kenya\'s best destinations, tour operators, and personalized trip planning.',
  logoUrl: 'https://lh3.googleusercontent.com/d/1G9iYeJQ4q67zu7dBwjXm9BTz_boLAzco',
  contactEmail: 'concierge@placesinkenya.com',
  contactPhone: '+254 700 000 000',
  whatsappNumber: '+254 700 000 000',
  contactLocation: 'Nairobi, Kenya',
  heroTitle: 'Experience the',
  heroTitleHighlight: 'Majesty',
  heroTitleSuffix: 'of Kenya',
  heroSubtitle: 'A curated collective of the most authentic destinations in the heart of Africa.',
  heroBgImage: 'https://images.unsplash.com/photo-1516426122078-c23e76319801',
  heroSearchPlaceholder: 'Search by name, location, or experience...',
  heroButtonText: 'Explore',
  trendingBadge: "What's Hot",
  trendingTitle: 'Trending Now',
  trendingSubtitle: '',
  trendingCtaText: 'Explore All',
  eventsBadge: 'Upcoming Events',
  eventsTitle: 'Ways to Experience Kenya',
  eventsSubtitle: 'A sequence of scheduled prestige events, from athletic safaris to jazz festivals in the city.',
  eventsCtaText: 'View All Events',
  eventsCardButtonText: 'Reserve',
  eventsBgImage: 'https://images.unsplash.com/photo-1547448415-e9f5b28e570d',
  operatorsBadge: 'Verified Professionals',
  operatorsTitle: 'Elite Tour Operators',
  operatorsSubtitle: '',
  operatorsCtaText: 'Book Tour',
  statsItems: [
    { value: 2500, suffix: '+', label: 'Places' },
    { value: 120, suffix: '+', label: 'Events' },
    { value: 500, suffix: '+', label: 'Guides' },
    { value: 4.8, suffix: '', label: 'Average Rating' }
  ],
  partnerBadge: 'Merchant Enrollment',
  partnerTitle: 'Represent a Kenyan Destination or Tour Service?',
  partnerSubtitle: 'Join our exclusive verified provider directory.',
  partnerButtonText: 'Become a Partner',
  partnerBgImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e',
  exploreTitle: '',
  exploreSubtitle: '',
  exploreSearchPlaceholder: 'Search places by name, category, or location...',
  exploreShowMapButton: 'Show Map',
  exploreShowListButton: 'Show List View',
  eventsPageTitle: 'All Events & Experiences',
  eventsPageSubtitle: 'Showing all scheduled events in Kenya',
  eventsCalendarShowLabel: 'Show Calendar',
  eventsCalendarHideLabel: 'Hide Calendar',
  operatorsPageTitle: '',
  operatorsPageSubtitle: '',
  operatorsSearchPlaceholder: 'Search operators or guides...',
  tripsBadge: 'My Kenya',
  tripsTitle: 'Your Saved Places & Events',
  tripsSubtitle: 'Sign in to access your custom itinerary, saved places, and your reviews.',
  tripsSignInButton: 'Sign In to Start Planning',
  partnerPathTitle: 'Choose Your Path',
  partnerPathSubtitle: 'Select the category that best represents your professional offering.',
  partnerEventCalloutTitle: 'Are you hosting an Event?',
  partnerEventCalloutSubtitle: 'Publish workshops, food gatherings, safaris, and cultural events directly to PlacesInKenya events.',
  partnerEventCalloutButton: 'List Event Instead',
  navigation: {
    homeLabel: 'Home',
    exploreLabel: 'Explore',
    eventsLabel: 'Events',
    operatorsLabel: 'Operators & Guides',
    mobilePartnersLabel: 'Partners',
    mobileTripsLabel: 'My Kenya',
    ctaLabel: 'List Your Business',
    ctaMobileLabel: 'List',
    tripsLabel: 'My Kenya',
    signInLabel: 'Sign In'
  },
  footer: {
    description: "Kenya's most comprehensive destination guide. Discover amazing places and experiences across Kenya.",
    categoriesTitle: 'Establishments',
    supportTitle: 'Support',
    supportLinks: {
      allDestinations: 'All Destinations',
      upcomingEvents: 'Upcoming Events',
      tripPlanner: 'Trip Planner',
      searchOperators: 'Search Operators'
    },
    newsletterTitle: 'Newsletter',
    newsletterSubtitle: 'Receive the weekly curated digest of hidden spaces and premium experiences in Kenya.',
    newsletterPlaceholder: 'Your email address',
    newsletterButton: 'Join',
    newsletterSuccessMessage: 'Successfully joined the PlacesInKenya digest!',
    copyrightText: '© 2026 PlacesInKenya. All Rights Reserved.',
    privacyLabel: 'Privacy',
    privacyUrl: '#',
    termsLabel: 'Terms',
    termsUrl: '#'
  },
  colors: {
    primary: '#0D1B2A',
    secondary: '#E8621A',
    cream: '#F5EFE6',
    background: '#FAFAF8',
    text: '#1A1A1A'
  },
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
    linkedin: 'https://linkedin.com',
    whatsapp: ''
  },
  aboutText: 'Places in Kenya is the authoritative digital platform showcasing curated destinations, authentic local tour operators, and licensed private guides across Kenya.',
  footerText: '© 2026 PlacesInKenya. All Rights Reserved.'
};


