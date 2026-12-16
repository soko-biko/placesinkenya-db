
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, auth, storage } from './config';
import { writeBatch } from 'firebase/firestore';
import { 
  Place, 
  TourOperator, 
  Guide,
  Event,
  Category,
  MediaAsset,
  AuditLog,
  Registration, 
  AppUser,
  SiteSettings,
  DEFAULT_SITE_SETTINGS
} from '../types';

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
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ========== AUDIT LOG SERVICE ==========
export const auditLogService = {
  logAction: async (action: string, targetType: string, targetId?: string, details?: Record<string, any>) => {
    try {
      const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const log: AuditLog = {
        id: logId,
        action,
        adminUid: auth.currentUser?.uid || 'system',
        adminEmail: auth.currentUser?.email || 'admin@placesinkenya.com',
        targetType,
        targetId: targetId || '',
        timestamp: new Date().toISOString(),
        details: details || {}
      };
      await setDoc(doc(db, 'audit_logs', logId), log);
    } catch (err) {
      console.warn('Audit logging error:', err);
    }
  },
  getRecentLogs: async () => {
    try {
      const q = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as AuditLog));
    } catch (err) {
      return [];
    }
  }
};

function sanitizeForFirestore<T extends Record<string, any>>(data: T): Record<string, any> {
  const clean: Record<string, any> = {};
  Object.entries(data).forEach(([key, value]) => {
    if (key.startsWith('_')) return; // Strip internal UI metadata like _source, _legacyCollection
    if (value !== undefined) {
      clean[key] = value;
    }
  });
  return clean;
}

function normalizePlacePayload(data: Partial<Place>): Record<string, any> {
  const clean = sanitizeForFirestore(data);
  return {
    ...clean,
    price: Number(clean.price ?? 0),
    rating: Number(clean.rating ?? 4.8),
    status: clean.status || 'PUBLISHED',
    isTrending: Boolean(clean.isTrending),
    isVerified: Boolean(clean.isVerified),
    featured: Boolean(clean.featured),
    ownerId: clean.ownerId || auth.currentUser?.uid || 'admin',
    tags: Array.isArray(clean.tags) ? clean.tags : []
  };
}

function normalizeProviderPayload(data: Partial<TourOperator>): Record<string, any> {
  const clean = sanitizeForFirestore(data);
  const verifiedFlag = clean.isVerified ?? clean.verified ?? true;
  const phoneVal = clean.phone || '';
  const whatsappVal = clean.whatsapp || phoneVal || '';
  const websiteVal = clean.websiteUrl || '';
  const bookingVal = clean.bookingLink || websiteVal || '';
  return {
    ...clean,
    type: clean.type || 'COMPANY',
    basePrice: Number(clean.basePrice ?? 15000),
    rating: Number(clean.rating ?? 4.8),
    verified: Boolean(verifiedFlag),
    isVerified: Boolean(verifiedFlag),
    featured: Boolean(clean.featured),
    phone: phoneVal,
    whatsapp: whatsappVal,
    websiteUrl: websiteVal,
    bookingLink: bookingVal,
    specialties: Array.isArray(clean.specialties) ? clean.specialties : [],
    languages: Array.isArray(clean.languages) ? clean.languages : []
  };
}

function normalizeEventPayload(data: Partial<Event>): Record<string, any> {
  const clean = sanitizeForFirestore(data);
  const booked = Number(clean.bookedCapacity ?? clean.registrations ?? 0);
  const platforms = Array.isArray(clean.bookingPlatforms)
    ? clean.bookingPlatforms
        .map((p: any) => ({
          platform: String(p?.platform || '').trim() || 'Booking Link',
          url: String(p?.url || '').trim()
        }))
        .filter((p: any) => p.url.length > 0)
    : [];
  const primaryBooking = clean.bookingLink || platforms[0]?.url || '';
  return {
    ...clean,
    price: Number(clean.price ?? 0),
    date: clean.date || new Date().toISOString().split('T')[0],
    totalCapacity: Number(clean.totalCapacity ?? 100),
    bookedCapacity: booked,
    registrations: Number(clean.registrations ?? booked),
    interestedCount: Number(clean.interestedCount ?? 0),
    status: clean.status || 'PUBLISHED',
    featured: Boolean(clean.featured),
    bookingPlatforms: platforms,
    bookingLink: primaryBooking,
    gallery: Array.isArray(clean.gallery) ? clean.gallery.filter(Boolean) : []
  };
}

// ========== PLACES SERVICE ==========
export const placesService = {
  getAll: async () => {
    const path = 'places';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data(),
        _source: 'firestore'
      } as Place));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  getById: async (id: string) => {
    try {
      const docSnap = await getDoc(doc(db, 'places', id));
      return docSnap.exists() ? ({ id: docSnap.id, ...docSnap.data(), _source: 'firestore' } as Place) : null;
    } catch (e) {
      return null;
    }
  },
  create: async (data: Partial<Place>) => {
    const path = 'places';
    try {
      const payload = {
        ...normalizePlacePayload(data),
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, path), payload);
      await auditLogService.logAction('CREATE_PLACE', 'Place', docRef.id, { name: data.name });
      return { id: docRef.id, ...payload, _source: 'firestore' } as unknown as Place;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  upsertWithId: async (id: string, data: Partial<Place>) => {
    const path = `places/${id}`;
    try {
      const payload = {
        ...normalizePlacePayload(data),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, 'places', id), payload, { merge: true });
      await auditLogService.logAction('UPSERT_PLACE', 'Place', id, { name: data.name });
      return { id, ...payload, _source: 'firestore' } as unknown as Place;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  update: async (id: string, data: Partial<Place>) => {
    return placesService.upsertWithId(id, data);
  },
  delete: async (id: string) => {
    const path = `places/${id}`;
    try {
      await deleteDoc(doc(db, 'places', id));
      await auditLogService.logAction('DELETE_PLACE', 'Place', id);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== TOUR OPERATORS / PROVIDERS SERVICE (Canonical collection: 'providers') ==========
export const operatorsService = {
  getAll: async () => {
    const path = 'providers';
    try {
      const snapshot = await getDocs(collection(db, path));
      const providers = snapshot.docs.map(docSnap => {
        const d = docSnap.data();
        const verified = Boolean(d.isVerified ?? d.verified ?? false);
        return {
          id: docSnap.id,
          ...d,
          verified,
          isVerified: verified,
          rating: Number(d.rating ?? 4.8),
          basePrice: Number(d.basePrice ?? 0),
          _source: 'firestore'
        } as TourOperator;
      });

      // Also inspect legacy 'operators' and 'guides' collections for any unmigrated records
      const seenIds = new Set(providers.map(p => p.id));
      const legacyLists: TourOperator[] = [];

      try {
        const legacyOpsSnap = await getDocs(collection(db, 'operators'));
        legacyOpsSnap.docs.forEach(docSnap => {
          if (!seenIds.has(docSnap.id)) {
            const d = docSnap.data();
            seenIds.add(docSnap.id);
            legacyLists.push({
              id: docSnap.id,
              ...d,
              type: d.type || 'COMPANY',
              verified: Boolean(d.isVerified ?? d.verified ?? true),
              isVerified: Boolean(d.isVerified ?? d.verified ?? true),
              rating: Number(d.rating ?? 4.8),
              basePrice: Number(d.basePrice ?? 15000),
              _source: 'legacy',
              _legacyCollection: 'operators'
            } as TourOperator);
          }
        });
      } catch (e) {
        console.warn('Could not read legacy operators collection:', e);
      }

      try {
        const legacyGuidesSnap = await getDocs(collection(db, 'guides'));
        legacyGuidesSnap.docs.forEach(docSnap => {
          if (!seenIds.has(docSnap.id)) {
            const d = docSnap.data();
            seenIds.add(docSnap.id);
            legacyLists.push({
              id: docSnap.id,
              ...d,
              type: d.type || 'INDIVIDUAL',
              verified: Boolean(d.isVerified ?? d.verified ?? true),
              isVerified: Boolean(d.isVerified ?? d.verified ?? true),
              rating: Number(d.rating ?? 4.9),
              basePrice: Number(d.basePrice ?? 10000),
              _source: 'legacy',
              _legacyCollection: 'guides'
            } as TourOperator);
          }
        });
      } catch (e) {
        console.warn('Could not read legacy guides collection:', e);
      }

      return [...providers, ...legacyLists];
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  create: async (data: Partial<TourOperator>) => {
    const path = 'providers';
    try {
      const payload = {
        ...normalizeProviderPayload(data),
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, path), payload);
      await auditLogService.logAction('CREATE_PROVIDER', 'Provider', docRef.id, { name: data.name });
      return { id: docRef.id, ...payload, _source: 'firestore' } as unknown as TourOperator;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  upsertWithId: async (id: string, data: Partial<TourOperator>) => {
    const path = `providers/${id}`;
    try {
      const payload = {
        ...normalizeProviderPayload(data),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, 'providers', id), payload, { merge: true });
      await auditLogService.logAction('UPSERT_PROVIDER', 'Provider', id, { name: data.name });
      return { id, ...payload, _source: 'firestore' } as unknown as TourOperator;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  update: async (id: string, data: Partial<TourOperator>) => {
    return operatorsService.upsertWithId(id, data);
  },
  delete: async (id: string, legacyCollection?: 'operators' | 'guides') => {
    const path = `providers/${id}`;
    try {
      await deleteDoc(doc(db, 'providers', id));
      if (legacyCollection) {
        await deleteDoc(doc(db, legacyCollection, id)).catch(() => undefined);
      }
      await auditLogService.logAction('DELETE_PROVIDER', 'Provider', id);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== PRIVATE GUIDES SERVICE ==========
export const guidesService = {
  getAll: async () => {
    const path = 'guides';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Guide));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },
  create: async (data: Partial<Guide>) => {
    const path = 'guides';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...data,
        verified: data.verified ?? true,
        createdAt: serverTimestamp()
      });
      await auditLogService.logAction('CREATE_GUIDE', 'Guide', docRef.id, { name: data.name });
      return { id: docRef.id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  upsertWithId: async (id: string, data: Partial<Guide>) => {
    const path = `guides/${id}`;
    try {
      await setDoc(doc(db, 'guides', id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
      await auditLogService.logAction('UPSERT_GUIDE', 'Guide', id, { name: data.name });
      return { id, ...data };
    } catch (error) { handleFirestoreError(error, OperationType.WRITE, path); }
  },
  update: async (id: string, data: Partial<Guide>) => {
    const path = `guides/${id}`;
    try {
      await updateDoc(doc(db, 'guides', id), data);
      await auditLogService.logAction('UPDATE_GUIDE', 'Guide', id, { name: data.name });
      return { id, ...data };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  delete: async (id: string) => {
    const path = `guides/${id}`;
    try {
      await deleteDoc(doc(db, 'guides', id));
      await auditLogService.logAction('DELETE_GUIDE', 'Guide', id);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== EVENTS SERVICE ==========
export const eventsService = {
  getAll: async () => {
    const path = 'events';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data(),
        _source: 'firestore'
      } as Event));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },
  create: async (data: Partial<Event>) => {
    const path = 'events';
    try {
      const payload = {
        ...normalizeEventPayload(data),
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, path), payload);
      await auditLogService.logAction('CREATE_EVENT', 'Event', docRef.id, { title: data.title });
      return { id: docRef.id, ...payload, _source: 'firestore' } as unknown as Event;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  upsertWithId: async (id: string, data: Partial<Event>) => {
    const path = `events/${id}`;
    try {
      const payload = {
        ...normalizeEventPayload(data),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, 'events', id), payload, { merge: true });
      await auditLogService.logAction('UPSERT_EVENT', 'Event', id, { title: data.title });
      return { id, ...payload, _source: 'firestore' } as unknown as Event;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  update: async (id: string, data: Partial<Event>) => {
    return eventsService.upsertWithId(id, data);
  },
  delete: async (id: string) => {
    const path = `events/${id}`;
    try {
      await deleteDoc(doc(db, 'events', id));
      await auditLogService.logAction('DELETE_EVENT', 'Event', id);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

// ========== CATEGORIES SERVICE ==========
export const categoriesService = {
  getAll: async () => {
    const path = 'categories';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Category));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },
  upsertWithId: async (id: string, data: Partial<Category>) => {
    const payload = { ...data, id, slug: data.slug || id, updatedAt: serverTimestamp() };
    await setDoc(doc(db, 'categories', id), payload, { merge: true });
    await auditLogService.logAction('UPSERT_CATEGORY', 'Category', id, { name: data.name });
    return { id, ...payload } as Category;
  },
  create: async (data: Partial<Category>) => {
    const slug = data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `cat-${Date.now()}`;
    const catId = slug;
    const cat: Category = {
      id: catId,
      name: data.name || '',
      slug,
      description: data.description || '',
      imageUrl: data.imageUrl || '',
      displayOrder: data.displayOrder || 1,
      isActive: data.isActive !== false,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'categories', catId), cat, { merge: true });
    await auditLogService.logAction('CREATE_CATEGORY', 'Category', catId, { name: data.name });
    return cat;
  },
  update: async (id: string, data: Partial<Category>) => {
    await updateDoc(doc(db, 'categories', id), data as any);
    await auditLogService.logAction('UPDATE_CATEGORY', 'Category', id, { name: data.name });
  },
  delete: async (id: string) => {
    // Safety check if places belong to this category
    const q = query(collection(db, 'places'), where('category', '==', id));
    const snap = await getDocs(q);
    if (!snap.empty) {
      throw new Error(`Cannot delete category "${id}" because ${snap.size} place(s) are currently associated with it.`);
    }
    await deleteDoc(doc(db, 'categories', id));
    await auditLogService.logAction('DELETE_CATEGORY', 'Category', id);
  }
};

// ========== MEDIA LIBRARY SERVICE ==========
export const mediaService = {
  getAll: async () => {
    const path = 'media';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as MediaAsset));
    } catch (error) {
      return [];
    }
  },
  upload: async (file: File, metadata?: Partial<MediaAsset>): Promise<MediaAsset> => {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedImageTypes.includes(file.type)) {
      throw new Error('Upload a JPEG, PNG, WEBP, or GIF image.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Images must be 10 MB or smaller.');
    }

    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const storagePath = `media/${timestamp}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file, { contentType: file.type });
    const downloadURL = await getDownloadURL(storageRef);

    const assetId = `med_${timestamp}_${Math.random().toString(36).substring(2, 7)}`;
    const asset: MediaAsset = {
      id: assetId,
      filename: file.name,
      storagePath,
      downloadURL,
      contentType: file.type || 'image/jpeg',
      size: file.size,
      uploadedAt: new Date().toISOString(),
      uploadedBy: auth.currentUser?.email || 'admin',
      altText: metadata?.altText || file.name.replace(/\.[^/.]+$/, ''),
      caption: metadata?.caption || '',
      tags: metadata?.tags || [],
      associatedEntityType: metadata?.associatedEntityType || 'general',
      associatedEntityId: metadata?.associatedEntityId || ''
    };

    await setDoc(doc(db, 'media', assetId), asset);
    await auditLogService.logAction('UPLOAD_MEDIA', 'MediaAsset', assetId, { filename: file.name });
    return asset;
  },
  updateMetadata: async (id: string, metadata: Partial<MediaAsset>) => {
    await updateDoc(doc(db, 'media', id), metadata as any);
  },
  delete: async (id: string, storagePath?: string) => {
    try {
      if (storagePath) {
        const storageRef = ref(storage, storagePath);
        await deleteObject(storageRef).catch(e => console.warn('Storage object delete warning:', e));
      }
      await deleteDoc(doc(db, 'media', id));
      await auditLogService.logAction('DELETE_MEDIA', 'MediaAsset', id);
      return true;
    } catch (e) {
      console.error('Failed to delete media asset:', e);
      throw e;
    }
  }
};

// ========== REGISTRATIONS / APPROVAL SERVICE ==========
export const registrationsService = {
  getPending: async () => {
    const path = 'registrations';
    try {
      const q = query(
        collection(db, path), 
        where('status', '==', 'PENDING')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Registration));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  getAllByStatus: async (status: Registration['status']) => {
    const path = 'registrations';
    try {
      const q = query(
        collection(db, path), 
        where('status', '==', status)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Registration));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  updateStatus: async (id: string, status: Registration['status'], adminNotes?: string) => {
    const path = `registrations/${id}`;
    try {
      const updateData: any = { status, reviewedAt: new Date().toISOString() };
      if (adminNotes) updateData.adminNotes = adminNotes;
      await updateDoc(doc(db, 'registrations', id), updateData);
      await auditLogService.logAction('UPDATE_REGISTRATION_STATUS', 'Registration', id, { status, adminNotes });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  approveAndPublish: async (id: string, adminId: string) => {
    const path = `registrations/${id}`;
    try {
      const docRef = doc(db, 'registrations', id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) throw new Error('Registration not found');
      const data = docSnap.data() as Registration;
      
      // Update registration status
      await updateDoc(docRef, { 
        status: 'APPROVED', 
        reviewedBy: adminId, 
        reviewedAt: new Date().toISOString() 
      });
      
      // Publish approved event submissions only after admin review.
      if ((data as any).submissionKind === 'EVENT') {
        const eventData = (data as any).event;
        if (!eventData || typeof eventData !== 'object') {
          throw new Error('Event submission is missing its event details.');
        }
        await setDoc(doc(db, 'events', id), {
          ...eventData,
          id,
          status: 'PUBLISHED',
          ownerId: adminId,
          publishedAt: new Date().toISOString()
        }, { merge: true });
      // Publish approved Tour Operators and Guides into canonical 'providers' collection
      } else if (data.type === 'GUIDE') {
        const providerPayload = {
          name: data.businessName,
          type: 'INDIVIDUAL',
          title: 'Licensed Guide',
          bio: data.description,
          basePrice: 10000,
          rating: 5.0,
          region: (data.details as any)?.region || '',
          town: (data.details as any)?.town || '',
          location: (data.details as any)?.location || data.details?.address || data.details?.areasOperated || 'Kenya',
          specialties: data.details?.specialties || data.details?.services || [],
          languages: data.details?.languages || ['English', 'Swahili'],
          email: data.email,
          phone: data.phone,
          whatsapp: data.phone || '',
          websiteUrl: data.details?.websiteUrl || '',
          bookingLink: data.details?.bookingLink || data.details?.websiteUrl || '',
          imageUrl: data.documents.logoUrl || data.documents.profilePhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb',
          verified: true,
          isVerified: true,
          registeredAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'providers', id), providerPayload, { merge: true });
      } else if (data.type === 'OPERATOR') {
        const providerPayload = {
          name: data.businessName,
          type: 'COMPANY',
          bio: data.description,
          basePrice: 15000,
          rating: 5.0,
          region: (data.details as any)?.region || '',
          town: (data.details as any)?.town || '',
          location: (data.details as any)?.location || data.details?.address || data.details?.areasOperated || 'Kenya',
          specialties: data.details?.specialties || data.details?.services || [],
          languages: data.details?.languages || ['English', 'Swahili'],
          email: data.email,
          phone: data.phone,
          whatsapp: data.phone || '',
          websiteUrl: data.details?.websiteUrl || '',
          bookingLink: data.details?.bookingLink || data.details?.websiteUrl || '',
          imageUrl: data.documents.logoUrl || 'https://images.unsplash.com/photo-1516426122078-c23e76319801',
          verified: true,
          isVerified: true,
          registeredAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'providers', id), providerPayload, { merge: true });
      } else {
        // Place / Business (RESTAURANT, HOTEL, EXPERIENCE, SHOPPING, etc.)
        await setDoc(doc(db, 'places', id), {
          name: data.businessName,
          description: data.description,
          category: data.type === 'SHOPPING' ? 'SHOPPING' : (data.type as any),
          region: (data.details as any)?.region || '',
          town: (data.details as any)?.town || '',
          location: (data.details as any)?.location || data.details?.address || 'Kenya',
          ...(typeof data.details?.latitude === 'number' ? { latitude: data.details.latitude } : {}),
          ...(typeof data.details?.longitude === 'number' ? { longitude: data.details.longitude } : {}),
          imageUrl: data.documents.logoUrl || data.documents.photos?.[0] || 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e',
          ownerId: adminId,
          price: 0,
          rating: 5.0,
          isVerified: true,
          status: 'PUBLISHED',
          bookingLink: data.details?.bookingLink || '',
          createdAt: new Date().toISOString()
        }, { merge: true });
      }
      
      await auditLogService.logAction('APPROVE_REGISTRATION', 'Registration', id, { businessName: data.businessName, type: data.type });
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};

// ========== USERS SERVICE ==========
export const usersService = {
  getAll: async () => {
    const path = 'users';
    try {
      const [snapshot, adminSnapshot] = await Promise.all([
        getDocs(collection(db, path)),
        getDocs(collection(db, 'admins'))
      ]);
      const adminUids = new Set(adminSnapshot.docs.map(docSnap => docSnap.id));
      return snapshot.docs.map(docSnap => ({
        uid: docSnap.id,
        ...docSnap.data(),
        role: adminUids.has(docSnap.id) ? 'ADMIN' : 'USER'
      } as AppUser));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },
  updateRole: async (uid: string, role: 'USER' | 'ADMIN') => {
    const path = `users/${uid}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), { role });
      const adminRef = doc(db, 'admins', uid);
      if (role === 'ADMIN') {
        batch.set(adminRef, {
          uid,
          grantedBy: auth.currentUser?.uid || '',
          grantedAt: new Date().toISOString()
        });
      } else {
        batch.delete(adminRef);
      }
      await batch.commit();
      await auditLogService.logAction('UPDATE_USER_ROLE', 'User', uid, { newRole: role });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};

// ========== SITE SETTINGS SERVICE ==========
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

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([k, v]) => {
      if (v !== undefined && !k.startsWith('_')) {
        out[k] = stripUndefinedDeep(v);
      }
    });
    return out as T;
  }
  return value;
}

export const siteSettingsService = {
  getSettings: async (): Promise<SiteSettings> => {
    const path = 'site_config/main';
    try {
      const docSnap = await getDoc(doc(db, 'site_config', 'main'));
      if (docSnap.exists()) {
        const data = docSnap.data() as SiteSettings;
        const merged = mergeSiteSettings(data);
        localStorage.setItem('places_site_settings', JSON.stringify(merged));
        return merged;
      }
    } catch (error) {
      console.warn('Could not fetch site settings from Firestore, using fallback:', error);
    }

    const cached = localStorage.getItem('places_site_settings');
    if (cached) {
      try {
        return mergeSiteSettings(JSON.parse(cached));
      } catch (e) {}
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
      footerText: settings.footer?.copyrightText ?? settings.footerText ?? current.footer?.copyrightText ?? current.footerText,
      updatedAt: new Date().toISOString()
    });

    const payload = stripUndefinedDeep(updated);

    try {
      await setDoc(doc(db, 'site_config', 'main'), payload, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }

    // Only update local cache and log audit after Firestore confirms the save
    localStorage.setItem('places_site_settings', JSON.stringify(updated));
    await auditLogService.logAction('UPDATE_SITE_SETTINGS', 'SiteConfig', 'main', { updatedFields: Object.keys(settings) });

    return updated;
  }
};

// ========== CATALOG SYNC SERVICE (Demo & localStorage <-> Firestore) ==========
export const catalogSyncService = {
  getHiddenMockIds: async (): Promise<{ places: string[]; events: string[]; providers: string[] }> => {
    const settings = await siteSettingsService.getSettings();
    return {
      places: settings.hiddenMockIds?.places || [],
      events: settings.hiddenMockIds?.events || [],
      providers: settings.hiddenMockIds?.providers || []
    };
  },

  hideMockId: async (kind: 'places' | 'events' | 'providers', id: string) => {
    const current = await catalogSyncService.getHiddenMockIds();
    const nextList = Array.from(new Set([...(current[kind] || []), id]));
    await siteSettingsService.updateSettings({
      hiddenMockIds: {
        ...current,
        [kind]: nextList
      }
    });
  },

  getLocalItems: (): { places: Place[]; events: Event[] } => {
    let localPlaces: Place[] = [];
    let localEvents: Event[] = [];
    try {
      const rawPlaces = localStorage.getItem('places_custom_partners');
      if (rawPlaces) {
        const parsed = JSON.parse(rawPlaces);
        if (Array.isArray(parsed)) {
          localPlaces = parsed.map((p: any) => ({
            ...p,
            id: String(p.id || `local-place-${Date.now()}`),
            name: p.name || p.title || 'Local Partner Place',
            category: p.category || 'EXPERIENCE',
            description: p.description || '',
            location: p.location || 'Kenya',
            imageUrl: p.imageUrl || '',
            price: Number(p.price ?? 0),
            rating: Number(p.rating ?? 4.9),
            status: p.status || 'PUBLISHED',
            _source: 'local' as const
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to parse localStorage places_custom_partners:', e);
    }

    try {
      const rawEvents = localStorage.getItem('places_custom_events');
      if (rawEvents) {
        const parsed = JSON.parse(rawEvents);
        if (Array.isArray(parsed)) {
          localEvents = parsed.map((ev: any) => ({
            ...ev,
            id: String(ev.id || `local-event-${Date.now()}`),
            title: ev.title || 'Local Custom Event',
            category: ev.category || 'CULTURE',
            description: ev.description || '',
            location: ev.location || 'Nairobi, Kenya',
            date: ev.date || new Date().toISOString().split('T')[0],
            price: Number(ev.price ?? 0),
            imageUrl: ev.imageUrl || '',
            status: ev.status || 'PUBLISHED',
            _source: 'local' as const
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to parse localStorage places_custom_events:', e);
    }

    return { places: localPlaces, events: localEvents };
  },

  removeLocalItem: (kind: 'places' | 'events', id: string) => {
    const key = kind === 'places' ? 'places_custom_partners' : 'places_custom_events';
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((item: any) => item.id !== id);
        if (filtered.length === 0) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, JSON.stringify(filtered));
        }
      }
    } catch (e) {
      console.warn(`Failed to remove localStorage item from ${key}:`, e);
    }
  },

  migrateItemsToFirestore: async (payload: {
    places?: Place[];
    events?: Event[];
    providers?: TourOperator[];
  }) => {
    let migratedPlaces = 0;
    let migratedEvents = 0;
    let migratedProviders = 0;

    for (const p of payload.places || []) {
      await placesService.upsertWithId(p.id, p);
      if (p._source === 'local') {
        catalogSyncService.removeLocalItem('places', p.id);
      }
      migratedPlaces++;
    }

    for (const ev of payload.events || []) {
      await eventsService.upsertWithId(ev.id, ev);
      if (ev._source === 'local') {
        catalogSyncService.removeLocalItem('events', ev.id);
      }
      migratedEvents++;
    }

    for (const op of payload.providers || []) {
      await operatorsService.upsertWithId(op.id, op);
      if (op._source === 'legacy' && op._legacyCollection) {
        await deleteDoc(doc(db, op._legacyCollection, op.id)).catch(() => undefined);
      }
      migratedProviders++;
    }

    return { migratedPlaces, migratedEvents, migratedProviders };
  }
};

