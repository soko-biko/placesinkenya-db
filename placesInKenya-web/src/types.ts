
export enum PlaceCategory {
  RESTAURANT = 'RESTAURANT',
  ENTERTAINMENT = 'ENTERTAINMENT',
  HANGOUT_SPOTS = 'HANGOUT_SPOTS',
  OUTDOORS = 'OUTDOORS',
  SAFARI = 'SAFARI',
  ADVENTURES = 'ADVENTURES',
  HOTEL = 'HOTEL',
  EXPERIENCE = 'EXPERIENCE',
  SHOPPING = 'SHOPPING'
}

export enum OperatorType {
  COMPANY = 'COMPANY',
  INDIVIDUAL = 'INDIVIDUAL',
  RESTAURANT = 'RESTAURANT',
  CLUB = 'CLUB',
  RECREATIONAL = 'RECREATIONAL'
}

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  description: string;
  location: string;
  region?: string;
  town?: string;
  rating: number;
  imageUrl: string;
  isTrending: boolean;
  isVerified?: boolean;
  price?: number;
  tags?: string[];
  ownerId: string;
  reviewsCount?: number;
  numRatings?: number;
  bookingLink?: string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
}

export interface BookingPlatformLink {
  platform: string;
  url: string;
}

export interface Event {
  id: string;
  title: string;
  providerId: string;
  providerName: string;
  date: string;
  time?: string;
  description: string;
  price: number;
  location: string;
  imageUrl: string;
  registrations: number;
  category: string;
  totalCapacity: number;
  bookedCapacity: number;
  organizer?: {
    logo: string;
    bio: string;
    rating: number;
  };
  gallery?: string[];
  mapsLink?: string;
  interestedCount?: number;
  bookingLink?: string;
  bookingPlatforms?: BookingPlatformLink[];
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
}

export interface TourOperator {
  id: string;
  name: string;
  type: OperatorType;
  bio: string;
  basePrice: number;
  rating: number;
  totalRatings?: number;
  reviewsCount?: number;
  specialties?: string[];
  location?: string;
  region?: string;
  town?: string;
  languages?: string[];
  imageUrl?: string;
  isVerified?: boolean;
  verified?: boolean;
  tripsCompleted?: number;
  title?: string; // e.g. "Licensed Safari Guide"
  phone?: string;
  whatsapp?: string;
  websiteUrl?: string;
  bookingLink?: string;
}

export interface User {
  uid: string;
  email: string;
  role: 'USER' | 'ADMIN';
  name?: string;
  persona?: 'TRAVELER' | 'LOCAL_EXPLORER' | 'BUSINESS_OWNER';
  photoURL?: string;
  savedPlaces?: string[];
  reviews?: string[];
  preferences?: {
    notifications: boolean;
    newsletter: boolean;
  };
}

export interface SavedItem {
  id: string;
  placeId: string;
  addedAt: string;
  plannedDate?: string;
  isEvent?: boolean;
  completed?: boolean;
}

export interface Itinerary {
  id: string;
  userId: string;
  name: string;
  places: string[];
  startDate: string;
  endDate: string;
  notes: string;
  createdAt: any;
}

export interface Rating {
  id: string;
  userId: string;
  placeId?: string;
  operatorId?: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface Registration {
  id?: string;
  type: 'OPERATOR' | 'GUIDE' | 'RESTAURANT' | 'HOTEL' | 'EXPERIENCE' | 'CREATOR' | 'SHOPPING';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MORE_INFO_NEEDED';
  submittedAt: any; // Firestore Timestamp or Date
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
    location?: string;
    region?: string;
    town?: string;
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

export interface PendingProvider {
  id: string;
  type: string;
  submittedAt?: any;
  businessName?: string;
  name?: string;
  description?: string;
  bio?: string;
  basePrice: number;
  email: string;
  phone: string;
  documents?: {
    logoUrl?: string;
    certificateUrl?: string;
    certificateName?: string;
    photos?: string[];
    attachedFiles?: Array<{
      id: string;
      name: string;
      size: string;
      type: string;
      dataUrl: string;
      category?: string;
    }>;
  };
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

