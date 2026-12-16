import React, { useState, useEffect } from 'react';
import { 
  registrationsService, 
  placesService, 
  operatorsService, 
  guidesService,
  eventsService,
  categoriesService,
  mediaService,
  usersService,
  siteSettingsService,
  auditLogService,
  catalogSyncService
} from './firebase/services';
import { SEED_PLACES, SEED_EVENTS, SEED_PROVIDERS } from './data/seedCatalog';

const SEED_GUIDES: Guide[] = SEED_PROVIDERS.filter(provider => provider.type === 'INDIVIDUAL')
  .map(provider => ({ ...provider, _source: 'demo' } as Guide));

const SEED_CATEGORIES: Category[] = [
  ['SAFARI', 'Safari', 'Wildlife safaris and conservation experiences'],
  ['HANGOUT_SPOTS', 'Hangout Spots', 'Social spaces, beaches and places to unwind'],
  ['RESTAURANT', 'Restaurants & Dining', 'Restaurants, cafes and local food experiences'],
  ['ENTERTAINMENT', 'Entertainment', 'Nightlife, music and cultural entertainment'],
  ['OUTDOORS', 'Outdoors', 'Nature trails, parks and outdoor destinations'],
  ['ADVENTURES', 'Adventure', 'Outdoor activities and adrenaline experiences'],
  ['SHOPPING', 'Shopping', 'Markets, malls and local shopping destinations'],
  ['FOOD_DRINK', 'Food & Drink', 'Food festivals, tastings and culinary events']
].map(([id, name, description], index) => ({
  id: id.toLowerCase().replace(/_/g, '-'),
  slug: id.toLowerCase().replace(/_/g, '-'),
  name, description, displayOrder: index + 1, isActive: true, _source: 'demo'
} as Category));
import { 
  Registration, 
  Place, 
  TourOperator, 
  Guide, 
  Event, 
  Category, 
  MediaAsset, 
  AppUser, 
  SiteSettings, 
  AuditLog,
  CatalogItemSource,
  DEFAULT_SITE_SETTINGS 
} from './types';
import { 
  Building2, 
  Compass, 
  MapPin, 
  BarChart3, 
  Users, 
  Settings, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Search, 
  Plus, 
  Menu, 
  X, 
  LogOut,
  ExternalLink,
  ChevronRight,
  Eye,
  Mail,
  Calendar,
  FileText,
  Image as ImageIcon,
  Layers,
  Trash2,
  Edit3,
  Upload,
  Copy,
  ShieldCheck,
  Activity,
  Save,
  Loader2,
  RefreshCw,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './context/AuthContext';

// Editors & Inspector
import { PlaceEditor, PLACE_CATEGORIES } from './components/PlaceEditor';
import { OperatorEditor } from './components/OperatorEditor';
import { GuideEditor } from './components/GuideEditor';
import { EventEditor } from './components/EventEditor';
import { CategoryEditor } from './components/CategoryEditor';
import { WebsiteCmsEditor } from './components/WebsiteCmsEditor';
import { RecordInspectorModal, InspectorKind } from './components/RecordInspectorModal';

type TabType = 
  | 'dashboard' 
  | 'registrations' 
  | 'places' 
  | 'operators' 
  | 'guides' 
  | 'events' 
  | 'categories' 
  | 'media' 
  | 'users' 
  | 'settings' 
  | 'audit';

const App: React.FC = () => {
  const { user, loading: authLoading, isAdmin, login, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // General loading, search & status feedback state
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | CatalogItemSource>('ALL');
  const [eventCategoryFilter, setEventCategoryFilter] = useState<string>('ALL');
  const [operatorTypeFilter, setOperatorTypeFilter] = useState<string>('ALL');
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Counts & Stats
  const [pendingCount, setPendingCount] = useState(0);
  const [stats, setStats] = useState({
    places: 0,
    operators: 0,
    guides: 0,
    events: 0,
    categories: 0,
    users: 0,
    registrations: 0
  });

  // Data collections
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [regStatusFilter, setRegStatusFilter] = useState<Registration['status']>('PENDING');
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);

  const [places, setPlaces] = useState<Place[]>([]);
  const [placeCategoryFilter, setPlaceCategoryFilter] = useState<string>('ALL');
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [placeEditorOpen, setPlaceEditorOpen] = useState(false);

  const [operators, setOperators] = useState<TourOperator[]>([]);
  const [selectedOperator, setSelectedOperator] = useState<TourOperator | null>(null);
  const [operatorEditorOpen, setOperatorEditorOpen] = useState(false);

  const [guides, setGuides] = useState<Guide[]>([]);
  const [selectedGuide, setSelectedGuide] = useState<Guide | null>(null);
  const [guideEditorOpen, setGuideEditorOpen] = useState(false);

  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [eventEditorOpen, setEventEditorOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false);

  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [appUsers, setAppUsers] = useState<AppUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Inspector state
  const [inspectorState, setInspectorState] = useState<{
    isOpen: boolean;
    kind: InspectorKind;
    record: Place | Event | TourOperator | null;
  }>({
    isOpen: false,
    kind: 'place',
    record: null
  });

  // Site settings
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Initial Data Fetch
  useEffect(() => {
    if (isAdmin) {
      loadInitialData();
    }
  }, [isAdmin]);

  // Load active tab data
  useEffect(() => {
    if (isAdmin) {
      loadTabData(activeTab);
    }
  }, [isAdmin, activeTab, regStatusFilter]);

  const mergePlacesCatalog = (firestorePlaces: Place[], settings: SiteSettings): Place[] => {
    const hidden = new Set(settings.hiddenMockIds?.places || []);
    const localItems = catalogSyncService.getLocalItems().places;
    const merged: Place[] = [...firestorePlaces];
    localItems.forEach(lp => {
      if (!merged.some(p => p.id === lp.id)) merged.push(lp);
    });
    SEED_PLACES.forEach(sp => {
      if (!hidden.has(sp.id) && !merged.some(p => p.id === sp.id)) merged.push(sp);
    });
    return merged;
  };

  const mergeEventsCatalog = (firestoreEvents: Event[], settings: SiteSettings): Event[] => {
    const hidden = new Set(settings.hiddenMockIds?.events || []);
    const localItems = catalogSyncService.getLocalItems().events;
    const merged: Event[] = [...firestoreEvents];
    localItems.forEach(le => {
      if (!merged.some(e => e.id === le.id)) merged.push(le);
    });
    SEED_EVENTS.forEach(se => {
      if (!hidden.has(se.id) && !merged.some(e => e.id === se.id)) merged.push(se);
    });
    return merged;
  };

  const mergeProvidersCatalog = (firestoreOperators: TourOperator[], settings: SiteSettings): TourOperator[] => {
    const hidden = new Set(settings.hiddenMockIds?.providers || []);
    const merged: TourOperator[] = [...firestoreOperators];
    SEED_PROVIDERS.forEach(sp => {
      if (!hidden.has(sp.id) && !merged.some(o => o.id === sp.id)) merged.push(sp);
    });
    return merged;
  };

  const loadInitialData = async () => {
    try {
      const [pendingRegs, pList, oList, gList, eList, cList, uList, settings] = await Promise.all([
        registrationsService.getPending(),
        placesService.getAll(),
        operatorsService.getAll(),
        guidesService.getAll(),
        eventsService.getAll(),
        categoriesService.getAll(),
        usersService.getAll(),
        siteSettingsService.getSettings()
      ]);

      const mergedPlaces = mergePlacesCatalog(pList, settings);
      const mergedOperators = mergeProvidersCatalog(oList, settings);
      const mergedEvents = mergeEventsCatalog(eList, settings);
      const mergedGuides = [...gList, ...SEED_GUIDES.filter(seed => !gList.some(item => item.id === seed.id))];
      const mergedCategories = [...cList, ...SEED_CATEGORIES.filter(seed => !cList.some(item => item.id === seed.id))];

      setPendingCount(pendingRegs.length);
      setStats({
        places: mergedPlaces.length,
        operators: mergedOperators.length,
        guides: mergedGuides.length,
        events: mergedEvents.length,
        categories: mergedCategories.length,
        users: uList.length,
        registrations: pendingRegs.length
      });
      setSiteSettings(settings);
    } catch (err) {
      console.error("Error loading initial CMS data:", err);
    }
  };

  const loadTabData = async (tab: TabType) => {
    setLoading(true);
    setPendingDeleteKey(null);
    try {
      switch (tab) {
        case 'dashboard': {
          const logs = await auditLogService.getRecentLogs();
          setAuditLogs(logs);
          await loadInitialData();
          break;
        }
        case 'registrations': {
          const regData = await registrationsService.getAllByStatus(regStatusFilter);
          setRegistrations(regData);
          if (regStatusFilter === 'PENDING') setPendingCount(regData.length);
          break;
        }
        case 'places': {
          const [pData, settings] = await Promise.all([
            placesService.getAll(),
            siteSettingsService.getSettings()
          ]);
          setSiteSettings(settings);
          setPlaces(mergePlacesCatalog(pData, settings));
          break;
        }
        case 'operators': {
          const [oData, settings] = await Promise.all([
            operatorsService.getAll(),
            siteSettingsService.getSettings()
          ]);
          setSiteSettings(settings);
          setOperators(mergeProvidersCatalog(oData, settings));
          break;
        }
        case 'guides': {
          const gData = await guidesService.getAll();
          setGuides([...gData, ...SEED_GUIDES.filter(seed => !gData.some(item => item.id === seed.id))]);
          break;
        }
        case 'events': {
          const [eData, settings] = await Promise.all([
            eventsService.getAll(),
            siteSettingsService.getSettings()
          ]);
          setSiteSettings(settings);
          setEvents(mergeEventsCatalog(eData, settings));
          break;
        }
        case 'categories': {
          const cData = await categoriesService.getAll();
          setCategories([...cData, ...SEED_CATEGORIES.filter(seed => !cData.some(item => item.id === seed.id))]);
          break;
        }
        case 'media': {
          const mData = await mediaService.getAll();
          setMediaAssets(mData);
          break;
        }
        case 'users': {
          const uData = await usersService.getAll();
          setAppUsers(uData);
          break;
        }
        case 'settings': {
          const sData = await siteSettingsService.getSettings();
          setSiteSettings(sData);
          break;
        }
        case 'audit': {
          const aLogs = await auditLogService.getRecentLogs();
          setAuditLogs(aLogs);
          break;
        }
      }
    } catch (err) {
      console.error(`Error loading tab ${tab}:`, err);
      notify('error', `Could not load ${tab}. Check the Firestore connection and permissions, then retry.`);
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Registrations
  const handleApproveRegistration = async (id: string) => {
    if (!user) return;
    try {
      await registrationsService.approveAndPublish(id, user.uid);
      setRegistrations(prev => prev.filter(r => r.id !== id));
      setSelectedReg(null);
      setPendingCount(prev => Math.max(0, prev - 1));
      alert('Application Approved & Listing Published successfully.');
    } catch (err) {
      console.error(err);
      alert('Approval failed.');
    }
  };

  const handleUpdateRegStatus = async (id: string, status: Registration['status'], notes: string) => {
    try {
      await registrationsService.updateStatus(id, status, notes);
      setRegistrations(prev => prev.filter(r => r.id !== id));
      setSelectedReg(null);
      alert(`Registration status updated to ${status}.`);
    } catch (err) {
      console.error(err);
    }
  };

  // Handlers for Places CRUD
  const handleSavePlaceById = async (id: string | null, data: Partial<Place>) => {
    if (id) {
      await placesService.upsertWithId(id, data);
      if (selectedPlace?._source === 'local') {
        catalogSyncService.removeLocalItem('places', id);
      }
      notify('success', `Saved "${data.name || id}" to live places catalogue.`);
    } else {
      await placesService.create(data);
      notify('success', `Published new place "${data.name}".`);
    }
    await loadTabData('places');
    setSelectedPlace(null);
  };

  const handleSavePlace = async (data: Partial<Place>) => {
    await handleSavePlaceById(selectedPlace?.id || null, data);
  };

  const handleDeletePlace = async (place: Place) => {
    try {
      if (place._source === 'firestore') {
        await placesService.delete(place.id);
      } else if (place._source === 'local') {
        catalogSyncService.removeLocalItem('places', place.id);
      }
      if (SEED_PLACES.some(sp => sp.id === place.id)) {
        await catalogSyncService.hideMockId('places', place.id);
      }
      setPlaces(prev => prev.filter(p => p.id !== place.id));
      setPendingDeleteKey(null);
      notify('success', `Removed "${place.name}" from Places Catalogue and public site.`);
    } catch (err) {
      console.error(err);
      notify('error', 'Failed to delete place.');
    }
  };

  // Handlers for Operators CRUD (canonical collection: 'providers')
  const handleSaveOperatorById = async (id: string | null, data: Partial<TourOperator>) => {
    if (id) {
      await operatorsService.upsertWithId(id, data);
      notify('success', `Saved "${data.name || id}" to live providers directory.`);
    } else {
      await operatorsService.create(data);
      notify('success', `Published new operator "${data.name}".`);
    }
    await loadTabData('operators');
    setSelectedOperator(null);
  };

  const handleSaveOperator = async (data: Partial<TourOperator>) => {
    await handleSaveOperatorById(selectedOperator?.id || null, data);
  };

  const handleDeleteOperator = async (op: TourOperator) => {
    try {
      if (op._source === 'firestore' || op._source === 'legacy') {
        await operatorsService.delete(op.id, op._legacyCollection);
      }
      if (SEED_PROVIDERS.some(sp => sp.id === op.id)) {
        await catalogSyncService.hideMockId('providers', op.id);
      }
      setOperators(prev => prev.filter(o => o.id !== op.id));
      setPendingDeleteKey(null);
      notify('success', `Removed "${op.name}" from Tour Operators and public site.`);
    } catch (err) {
      console.error(err);
      notify('error', 'Failed to delete tour operator.');
    }
  };

  // Handlers for Guides CRUD
  const handleSaveGuide = async (data: Partial<Guide>) => {
    if (selectedGuide?.id) {
      if (selectedGuide._source === 'demo') await guidesService.upsertWithId(selectedGuide.id, data);
      else await guidesService.update(selectedGuide.id, data);
    } else {
      await guidesService.create(data);
    }
    await loadTabData('guides');
    setSelectedGuide(null);
  };

  const handleDeleteGuide = async (id: string) => {
    if (!confirm('Are you sure you want to delete this private guide?')) return;
    try {
      const guide = guides.find(item => item.id === id);
      if (guide?._source !== 'demo') await guidesService.delete(id);
      setGuides(prev => prev.filter(g => g.id !== id));
    } catch (err) {
      console.error(err);
      alert('Delete failed.');
    }
  };

  // Handlers for Events CRUD
  const handleSaveEventById = async (id: string | null, data: Partial<Event>) => {
    if (id) {
      await eventsService.upsertWithId(id, data);
      if (selectedEvent?._source === 'local') {
        catalogSyncService.removeLocalItem('events', id);
      }
      notify('success', `Saved "${data.title || id}" to live events feed.`);
    } else {
      await eventsService.create(data);
      notify('success', `Published new event "${data.title}".`);
    }
    await loadTabData('events');
    setSelectedEvent(null);
  };

  const handleSaveEvent = async (data: Partial<Event>) => {
    await handleSaveEventById(selectedEvent?.id || null, data);
  };

  const handleDeleteEvent = async (ev: Event) => {
    try {
      if (ev._source === 'firestore') {
        await eventsService.delete(ev.id);
      } else if (ev._source === 'local') {
        catalogSyncService.removeLocalItem('events', ev.id);
      }
      if (SEED_EVENTS.some(se => se.id === ev.id)) {
        await catalogSyncService.hideMockId('events', ev.id);
      }
      setEvents(prev => prev.filter(e => e.id !== ev.id));
      setPendingDeleteKey(null);
      notify('success', `Removed "${ev.title}" from Event Feed and public site.`);
    } catch (err) {
      console.error(err);
      notify('error', 'Failed to delete event.');
    }
  };

  // Explicit Sync / Migration of Demo, Local, and Legacy items into canonical Firestore collections
  const handleMigrateTabItems = async (kind: 'places' | 'events' | 'operators') => {
    setMigrating(true);
    try {
      if (kind === 'places') {
        const pending = places.filter(p => p._source === 'demo' || p._source === 'local');
        const res = await catalogSyncService.migrateItemsToFirestore({ places: pending });
        await loadTabData('places');
        notify('success', `Synced ${res.migratedPlaces} place(s) into Firestore without duplicates.`);
      } else if (kind === 'events') {
        const pending = events.filter(e => e._source === 'demo' || e._source === 'local');
        const res = await catalogSyncService.migrateItemsToFirestore({ events: pending });
        await loadTabData('events');
        notify('success', `Synced ${res.migratedEvents} event(s) into Firestore without duplicates.`);
      } else {
        const pending = operators.filter(o => o._source === 'demo' || o._source === 'legacy');
        const res = await catalogSyncService.migrateItemsToFirestore({ providers: pending });
        await loadTabData('operators');
        notify('success', `Synced ${res.migratedProviders} operator(s) into canonical Firestore "providers" collection.`);
      }
    } catch (err: any) {
      console.error(err);
      notify('error', err?.message || 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  // Handlers for Categories CRUD
  const handleSaveCategory = async (data: Partial<Category>) => {
    if (selectedCategory?.id) {
      if (selectedCategory._source === 'demo') await categoriesService.upsertWithId(selectedCategory.id, data);
      else await categoriesService.update(selectedCategory.id, data);
    } else {
      await categoriesService.create(data);
    }
    await loadTabData('categories');
    setSelectedCategory(null);
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm(`Are you sure you want to delete category "${id}"?`)) return;
    try {
      if (categories.find(item => item.id === id)?._source !== 'demo') await categoriesService.delete(id);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete category.');
    }
  };

  // Media Library Upload & Delete
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    try {
      const asset = await mediaService.upload(file, { altText: file.name });
      setMediaAssets(prev => [asset, ...prev]);
    } catch (err) {
      console.error(err);
      alert('Upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleDeleteMedia = async (asset: MediaAsset) => {
    if (!confirm(`Delete media asset "${asset.filename}"?`)) return;
    try {
      await mediaService.delete(asset.id, asset.storagePath);
      setMediaAssets(prev => prev.filter(m => m.id !== asset.id));
    } catch (err) {
      console.error(err);
      alert('Delete failed.');
    }
  };

  const handleRestoreStarterCatalog = async () => {
    if (!confirm('Restore the built-in starter places, operators and events that were previously hidden? This will only unhide starter demo IDs; it will not delete or overwrite live records.')) return;
    try {
      const current = siteSettings.hiddenMockIds || {};
      const restored = await siteSettingsService.updateSettings({
        hiddenMockIds: {
          ...current,
          places: (current.places || []).filter(id => !SEED_PLACES.some(item => item.id === id)),
          events: (current.events || []).filter(id => !SEED_EVENTS.some(item => item.id === id)),
          providers: (current.providers || []).filter(id => !SEED_PROVIDERS.some(item => item.id === id))
        }
      });
      setSiteSettings(restored);
      await Promise.all([loadTabData('places'), loadTabData('operators'), loadTabData('events')]);
      notify('success', 'Starter demo records restored in the admin catalogue. No live records were changed.');
    } catch (err) {
      console.error('Starter catalogue restore failed:', err);
      notify('error', 'Could not restore starter records. Check Firestore permissions and try again.');
    }
  };

  // Website CMS Publish (strictly awaits Firestore confirmation before reporting success)
  const handlePublishSiteSettings = async (nextSettings: SiteSettings) => {
    try {
      const saved = await siteSettingsService.updateSettings(nextSettings);
      setSiteSettings(saved);
      notify('success', 'Website configuration published to Firestore and synced live.');
    } catch (err: any) {
      console.error('Website CMS publish failed:', err);
      notify('error', 'Failed to save Website CMS configuration to Firestore.');
      throw err;
    }
  };

  // User Role Toggle
  const handleToggleUserRole = async (uid: string, currentRole?: string) => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Are you sure you want to set role for user ${uid} to ${newRole}?`)) return;
    try {
      await usersService.updateRole(uid, newRole);
      setAppUsers(prev => prev.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error(err);
      alert('Failed to update user role.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-safari border-t-transparent rounded-full animate-spin"></div>
          <p className="text-white/60 text-xs font-mono uppercase tracking-widest">Authenticating Admin...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-9xl font-serif font-black text-navy/10 leading-none">404</h1>
        <div className="space-y-6 max-w-sm">
          <h2 className="text-2xl font-serif font-bold text-navy">Reality Not Found</h2>
          <p className="text-navy/40 font-medium leading-relaxed italic text-sm">
            The coordinates you provided do not correspond to an authorized administrator account.
          </p>
          <div className="pt-8">
            <button 
              onClick={login}
              className="px-10 h-14 border border-navy/10 rounded-2xl text-[10px] font-black uppercase tracking-widest text-navy hover:bg-navy hover:text-white transition-all shadow-sm"
            >
              Verify Master Credentials
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Command Hub', icon: <BarChart3 size={18} /> },
    { id: 'registrations', label: 'Approval Center', icon: <FileText size={18} />, badge: pendingCount },
    { id: 'places', label: 'Places Catalogue', icon: <MapPin size={18} /> },
    { id: 'operators', label: 'Tour Operators', icon: <Building2 size={18} /> },
    { id: 'guides', label: 'Private Guides', icon: <Compass size={18} /> },
    { id: 'events', label: 'Event Feed', icon: <Calendar size={18} /> },
    { id: 'categories', label: 'Categories', icon: <Layers size={18} /> },
    { id: 'media', label: 'Media Library', icon: <ImageIcon size={18} /> },
    { id: 'users', label: 'Member List', icon: <Users size={18} /> },
    { id: 'settings', label: 'Website CMS Config', icon: <Settings size={18} /> },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-off-white text-navy font-sans flex overflow-hidden">
      {/* Sidebar */}
      <aside className={`bg-navy transition-all duration-300 flex flex-col shrink-0 ${sidebarOpen ? 'w-72' : 'w-0 overflow-hidden'}`}>
        <div className="p-8 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-safari flex items-center justify-center rounded-xl text-white shadow-xl shadow-safari/20 font-serif font-bold text-xl">K</div>
            <div>
              <span className="text-white font-serif font-bold text-lg tracking-tight block">PlacesInKenya</span>
              <span className="text-safari text-[9px] font-mono uppercase tracking-widest block">Admin CMS v2.0</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center justify-between px-5 h-12 rounded-xl text-xs font-bold transition-all ${
                activeTab === item.id 
                  ? 'bg-safari text-white shadow-lg shadow-safari/20' 
                  : 'text-white/50 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge && item.badge > 0 ? (
                <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow">{item.badge}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/5 space-y-4 bg-navy-dark/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-safari/20 border border-safari/30 flex items-center justify-center text-safari font-serif font-bold text-sm">
              {user.email?.[0].toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider truncate">Master Administrator</p>
              <p className="text-xs font-semibold text-safari truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={logout} 
            className="w-full h-10 rounded-xl bg-white/5 border border-white/10 text-white/60 flex items-center justify-center gap-2 text-xs font-bold hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all"
          >
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        {/* Top Navigation */}
        <header className="h-20 bg-white border-b border-navy/10 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)} 
              className="w-10 h-10 rounded-xl bg-navy/5 flex items-center justify-center text-navy/60 hover:bg-navy hover:text-white transition-colors"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <div className="flex items-center gap-3 bg-navy/5 h-11 px-4 rounded-xl border border-navy/5 w-80 max-w-full">
              <Search size={16} className="text-navy/30" />
              <input 
                type="text" 
                placeholder="Search across CMS..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent border-none outline-none flex-1 text-xs font-medium text-navy placeholder:text-navy/30" 
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => loadTabData(activeTab)} 
              className="h-10 px-4 bg-navy/5 hover:bg-navy/10 text-navy/70 rounded-xl flex items-center gap-2 text-xs font-bold transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <a 
              href="/" 
              target="_blank" 
              rel="noreferrer"
              className="h-10 px-4 bg-safari/10 text-safari hover:bg-safari hover:text-white rounded-xl flex items-center gap-2 text-xs font-bold transition-colors"
            >
              <Globe size={14} /> View Public Site
            </a>
          </div>
        </header>

        {/* Tab Workspace */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-cream/20">
          {toast && (
            <div className={`mb-5 px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
              toast.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}>
              <span className="flex items-center gap-2">
                {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {toast.message}
              </span>
              <button type="button" onClick={() => setToast(null)} className="opacity-60 hover:opacity-100">
                <X size={14} />
              </button>
            </div>
          )}
          <AnimatePresence mode="wait">
            {/* 1. DASHBOARD TAB */}
            {activeTab === 'dashboard' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
                <div>
                  <h1 className="text-3xl font-serif font-bold text-navy">Command Hub</h1>
                  <p className="text-xs text-navy/50">Real-time CMS statistics, database records, and system health.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[
                    { label: 'Pending Approvals', val: stats.registrations, icon: <AlertCircle className="text-red-500" />, tab: 'registrations' },
                    { label: 'Catalogue Places', val: stats.places, icon: <MapPin className="text-safari" />, tab: 'places' },
                    { label: 'Tour Operators', val: stats.operators, icon: <Building2 className="text-navy" />, tab: 'operators' },
                    { label: 'Private Guides', val: stats.guides, icon: <Compass className="text-green-600" />, tab: 'guides' },
                    { label: 'Events & Experiences', val: stats.events, icon: <Calendar className="text-purple-600" />, tab: 'events' },
                    { label: 'Categories', val: stats.categories, icon: <Layers className="text-blue-600" />, tab: 'categories' },
                    { label: 'Registered Users', val: stats.users, icon: <Users className="text-amber-600" />, tab: 'users' },
                    { label: 'CMS Status', val: 'Active', icon: <CheckCircle2 className="text-green-500" />, tab: 'settings' }
                  ].map(stat => (
                    <div 
                      key={stat.label} 
                      onClick={() => setActiveTab(stat.tab as any)}
                      className="bg-white border border-navy/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-navy/40">{stat.label}</p>
                        <p className="text-3xl font-serif font-bold text-navy group-hover:text-safari transition-colors">{stat.val}</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-navy/5 flex items-center justify-center text-xl">
                        {stat.icon}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Audit Logs Preview */}
                <div className="bg-white border border-navy/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-lg text-navy">Recent CMS Audit Activity</h3>
                    <button onClick={() => setActiveTab('audit')} className="text-xs font-bold text-safari hover:underline">View All Logs →</button>
                  </div>
                  <div className="divide-y divide-navy/5">
                    {auditLogs.slice(0, 5).map(log => (
                      <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-navy">{log.action}</span> on <span className="text-safari font-mono">{log.targetType}</span> ({log.targetId || 'global'})
                          <p className="text-[10px] text-navy/40">{log.adminEmail}</p>
                        </div>
                        <span className="text-[10px] text-navy/40 font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                    {auditLogs.length === 0 && (
                      <p className="py-6 text-center text-navy/40 text-xs italic">No activity logged yet.</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. REGISTRATIONS / APPROVAL CENTER TAB */}
            {activeTab === 'registrations' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-serif font-bold text-navy">Approval Center</h1>
                    <p className="text-xs text-navy/50">Review incoming business and guide applications before publishing.</p>
                  </div>
                  <div className="flex gap-1 p-1 bg-white rounded-xl border border-navy/10 shadow-sm">
                    {(['PENDING', 'APPROVED', 'REJECTED', 'MORE_INFO_NEEDED'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => setRegStatusFilter(st)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                          regStatusFilter === st ? 'bg-navy text-white shadow' : 'text-navy/40 hover:text-navy'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                {loading ? (
                  <div className="py-20 flex flex-col items-center gap-3">
                    <Loader2 size={32} className="animate-spin text-safari" />
                    <p className="text-xs font-bold uppercase text-navy/40">Fetching registrations...</p>
                  </div>
                ) : registrations.length === 0 ? (
                  <div className="bg-white border-2 border-dashed border-navy/10 rounded-2xl p-12 text-center space-y-2">
                    <FileText size={48} className="mx-auto text-navy/20" />
                    <p className="font-serif font-bold text-navy">No {regStatusFilter.toLowerCase()} registrations found.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {registrations.map(reg => (
                      <div key={reg.id} className="bg-white border border-navy/10 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <span className="px-2.5 py-1 bg-safari/10 text-safari rounded-md text-[10px] font-bold uppercase tracking-wider">
                              {reg.type}
                            </span>
                            <span className="text-xs text-navy/40 font-mono">
                              {reg.submittedAt?.seconds ? new Date(reg.submittedAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                          <h3 className="text-xl font-serif font-bold text-navy">{reg.businessName}</h3>
                          <p className="text-xs text-navy/60 line-clamp-2 max-w-2xl">{reg.description}</p>
                          <div className="flex items-center gap-4 text-xs font-medium text-navy/50 pt-1">
                            <span>📧 {reg.email}</span>
                            <span>📞 {reg.phone}</span>
                            {reg.details?.address && <span>📍 {reg.details.address}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setSelectedReg(reg)}
                            className="px-4 py-2 bg-navy/5 hover:bg-navy/10 text-navy text-xs font-bold rounded-xl flex items-center gap-2"
                          >
                            <Eye size={14} /> Inspect
                          </button>
                          {reg.status === 'PENDING' && (
                            <button
                              onClick={() => handleApproveRegistration(reg.id!)}
                              className="px-5 py-2 bg-safari text-white hover:bg-safari-hover text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-2 shadow-lg shadow-safari/20"
                            >
                              <CheckCircle2 size={14} /> Approve & Publish
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* 3. PLACES TAB */}
            {activeTab === 'places' && (() => {
              const q = searchTerm.trim().toLowerCase();
              const unseededCount = places.filter(p => p._source === 'demo' || p._source === 'local').length;
              const filteredPlaces = places
                .filter(p => placeCategoryFilter === 'ALL' || p.category === placeCategoryFilter)
                .filter(p => sourceFilter === 'ALL' || (p._source || 'firestore') === sourceFilter)
                .filter(p => {
                  if (!q) return true;
                  return (
                    (p.name || '').toLowerCase().includes(q) ||
                    (p.location || '').toLowerCase().includes(q) ||
                    (p.category || '').toLowerCase().includes(q) ||
                    (p.description || '').toLowerCase().includes(q) ||
                    (p.id || '').toLowerCase().includes(q) ||
                    (p.tags || []).some(t => t.toLowerCase().includes(q))
                  );
                });

              return (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-serif font-bold text-navy">Places Catalogue</h1>
                      <p className="text-xs text-navy/50">
                        Managing {places.length} destination(s) synced with public Explore & Trending sections (<code className="font-mono">places</code>).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {unseededCount > 0 && (
                        <button
                          type="button"
                          disabled={migrating}
                          onClick={() => handleMigrateTabItems('places')}
                          className="px-4 h-11 bg-amber-500/15 border border-amber-500/30 text-amber-900 hover:bg-amber-500/25 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                        >
                          {migrating ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                          Sync Starter & Local ({unseededCount}) to Firestore
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setSelectedPlace(null); setPlaceEditorOpen(true); }}
                        className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20 hover:bg-safari-hover transition-colors"
                      >
                        <Plus size={16} /> Add New Place
                      </button>
                    </div>
                  </div>

                  {/* Search & Filter Controls */}
                  <div className="bg-white p-4 rounded-2xl border border-navy/10 space-y-3">
                    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                      <div className="relative flex-1 max-w-md">
                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy/35" />
                        <input
                          type="text"
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          placeholder="Search places by name, location, category, tags, or ID..."
                          className="w-full h-10 pl-10 pr-4 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:ring-2 focus:ring-safari"
                        />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={sourceFilter}
                          onChange={e => setSourceFilter(e.target.value as any)}
                          className="h-10 px-3 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none"
                        >
                          <option value="ALL">All Sources ({places.length})</option>
                          <option value="firestore">Firestore Live</option>
                          <option value="demo">Starter Demo</option>
                          <option value="local">Local Storage</option>
                        </select>
                        <span className="text-xs font-bold text-navy/50 px-2">
                          Showing {filteredPlaces.length} of {places.length}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-bold uppercase text-navy/40 mr-1">Category:</span>
                      {['ALL', ...PLACE_CATEGORIES].map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPlaceCategoryFilter(cat)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            placeCategoryFilter === cat ? 'bg-navy text-white' : 'bg-navy/5 text-navy/60 hover:bg-navy/10'
                          }`}
                        >
                          {cat.replace(/_/g, ' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Searchable Places List */}
                  {loading ? (
                    <div className="py-20 text-center"><Loader2 size={32} className="animate-spin text-safari mx-auto" /></div>
                  ) : filteredPlaces.length === 0 ? (
                    <div className="bg-white border border-navy/10 rounded-2xl p-12 text-center space-y-2">
                      <p className="font-serif font-bold text-lg text-navy">No matching places found</p>
                      <p className="text-xs text-navy/50">Try clearing your search or category filter, or add a new place.</p>
                    </div>
                  ) : (
                    <div className="bg-white border border-navy/10 rounded-2xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-navy/10 bg-cream/40 text-[10px] font-black uppercase tracking-wider text-navy/50">
                              <th className="py-3.5 px-4">Place</th>
                              <th className="py-3.5 px-4">Category & Location</th>
                              <th className="py-3.5 px-4">Price & Rating</th>
                              <th className="py-3.5 px-4">Status & Source</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-navy/5 text-xs">
                            {filteredPlaces.map(place => {
                              const rowDeleteKey = `place:${place.id}`;
                              const src = place._source || 'firestore';
                              return (
                                <tr key={place.id} className="hover:bg-off-white/80 transition-colors">
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-3.5 min-w-[220px]">
                                      <img
                                        src={place.imageUrl || 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e'}
                                        alt={place.name}
                                        className="w-14 h-11 rounded-xl object-cover border border-navy/10 shrink-0 bg-navy/5"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-serif font-bold text-sm text-navy truncate max-w-[240px]">{place.name}</p>
                                        <p className="text-[10px] font-mono text-navy/45 truncate">ID: {place.id}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <span className="inline-block px-2 py-0.5 bg-navy/5 text-navy rounded text-[10px] font-bold uppercase mb-1">
                                      {place.category}
                                    </span>
                                    <p className="text-navy/60 flex items-center gap-1 text-[11px]">
                                      <MapPin size={11} className="shrink-0" /> {place.location}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold text-safari">
                                      {place.price ? `KES ${Number(place.price).toLocaleString()}` : 'Free / Open'}
                                    </p>
                                    <p className="text-[11px] text-navy/60 mt-0.5">
                                      Rating: {Number(place.rating ?? 0).toFixed(1)} · {place.reviewsCount ?? 0} reviews
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-wrap gap-1.5">
                                      <SourcePill source={src} />
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        place.status === 'DRAFT' ? 'bg-gray-100 text-gray-700' :
                                        place.status === 'ARCHIVED' ? 'bg-red-100 text-red-700' :
                                        'bg-emerald-50 text-emerald-700'
                                      }`}>
                                        {place.status || 'PUBLISHED'}
                                      </span>
                                      {place.isTrending && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-safari/15 text-safari">
                                          Trending
                                        </span>
                                      )}
                                      {place.isVerified && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700">
                                          Verified
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    {pendingDeleteKey === rowDeleteKey ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePlace(place)}
                                          className="px-2.5 py-1.5 bg-red-600 text-white rounded-lg text-[11px] font-bold hover:bg-red-700"
                                        >
                                          Confirm Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(null)}
                                          className="px-2 py-1.5 border border-navy/15 rounded-lg text-[11px] font-bold text-navy/70"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setInspectorState({ isOpen: true, kind: 'place', record: place })}
                                          className="px-3 py-1.5 bg-navy text-white hover:bg-navy/90 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                                        >
                                          <Eye size={13} /> Inspect
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => { setSelectedPlace(place); setPlaceEditorOpen(true); }}
                                          className="p-2 text-navy/60 hover:text-navy hover:bg-navy/5 rounded-lg transition-colors"
                                          title="Quick Edit"
                                        >
                                          <Edit3 size={15} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(rowDeleteKey)}
                                          className="p-2 text-red-500/70 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                          title="Delete Place"
                                        >
                                          <Trash2 size={15} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })()}

            {/* 4. TOUR OPERATORS TAB (Canonical collection: 'providers') */}
            {activeTab === 'operators' && (() => {
              const q = searchTerm.trim().toLowerCase();
              const unseededCount = operators.filter(o => o._source === 'demo' || o._source === 'legacy').length;
              const filteredOperators = operators
                .filter(o => operatorTypeFilter === 'ALL' || (o.type || 'COMPANY') === operatorTypeFilter)
                .filter(o => sourceFilter === 'ALL' || (o._source || 'firestore') === sourceFilter)
                .filter(o => {
                  if (!q) return true;
                  return (
                    (o.name || '').toLowerCase().includes(q) ||
                    (o.title || '').toLowerCase().includes(q) ||
                    (o.location || '').toLowerCase().includes(q) ||
                    (o.bio || '').toLowerCase().includes(q) ||
                    (o.email || '').toLowerCase().includes(q) ||
                    (o.id || '').toLowerCase().includes(q) ||
                    (o.specialties || []).some(s => s.toLowerCase().includes(q))
                  );
                });

              return (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-serif font-bold text-navy">Tour Operators & Guides</h1>
                      <p className="text-xs text-navy/50">
                        Managing {operators.length} partner(s) synced with public Operators & Guides directory (<code className="font-mono">providers</code>).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {unseededCount > 0 && (
                        <button
                          type="button"
                          disabled={migrating}
                          onClick={() => handleMigrateTabItems('operators')}
                          className="px-4 h-11 bg-amber-500/15 border border-amber-500/30 text-amber-900 hover:bg-amber-500/25 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                        >
                          {migrating ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                          Sync Starter & Legacy ({unseededCount}) to Firestore
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setSelectedOperator(null); setOperatorEditorOpen(true); }}
                        className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
                      >
                        <Plus size={16} /> Add Tour Operator
                      </button>
                    </div>
                  </div>

                  {/* Search & Filter Bar */}
                  <div className="bg-white p-4 rounded-2xl border border-navy/10 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy/35" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        placeholder="Search operators & guides by name, location, specialty, or ID..."
                        className="w-full h-10 pl-10 pr-4 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:ring-2 focus:ring-safari"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={operatorTypeFilter}
                        onChange={e => setOperatorTypeFilter(e.target.value)}
                        className="h-10 px-3 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none"
                      >
                        <option value="ALL">All Types</option>
                        <option value="COMPANY">Companies</option>
                        <option value="INDIVIDUAL">Individual Guides</option>
                        <option value="RESTAURANT">Hospitality</option>
                      </select>
                      <select
                        value={sourceFilter}
                        onChange={e => setSourceFilter(e.target.value as any)}
                        className="h-10 px-3 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none"
                      >
                        <option value="ALL">All Sources ({operators.length})</option>
                        <option value="firestore">Firestore Live</option>
                        <option value="demo">Starter Demo</option>
                        <option value="legacy">Legacy Collection</option>
                      </select>
                      <span className="text-xs font-bold text-navy/50 px-2">
                        Showing {filteredOperators.length} of {operators.length}
                      </span>
                    </div>
                  </div>

                  {/* Searchable Operators List */}
                  {loading ? (
                    <div className="py-20 text-center"><Loader2 size={32} className="animate-spin text-safari mx-auto" /></div>
                  ) : filteredOperators.length === 0 ? (
                    <div className="bg-white border border-navy/10 rounded-2xl p-12 text-center space-y-2">
                      <p className="font-serif font-bold text-lg text-navy">No matching operators or guides</p>
                      <p className="text-xs text-navy/50">Try clearing your search or type filter.</p>
                    </div>
                  ) : (
                    <div className="bg-white border border-navy/10 rounded-2xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-navy/10 bg-cream/40 text-[10px] font-black uppercase tracking-wider text-navy/50">
                              <th className="py-3.5 px-4">Operator / Guide</th>
                              <th className="py-3.5 px-4">Type & Location</th>
                              <th className="py-3.5 px-4">Rate & Rating</th>
                              <th className="py-3.5 px-4">Verification & Source</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-navy/5 text-xs">
                            {filteredOperators.map(op => {
                              const rowDeleteKey = `operator:${op.id}`;
                              const src = op._source || 'firestore';
                              const isVerified = Boolean(op.isVerified ?? op.verified);
                              return (
                                <tr key={op.id} className="hover:bg-off-white/80 transition-colors">
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-3.5 min-w-[220px]">
                                      <img
                                        src={op.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(op.name || 'O')}&background=0D1B2A&color=fff`}
                                        alt={op.name}
                                        className="w-12 h-12 rounded-xl object-cover border border-navy/10 shrink-0 bg-navy/5"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-serif font-bold text-sm text-navy truncate max-w-[220px]">{op.name}</p>
                                        <p className="text-[11px] text-navy/55 truncate max-w-[220px]">{op.title || op.email || op.phone || `ID: ${op.id}`}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <span className="inline-block px-2 py-0.5 bg-safari/10 text-safari rounded text-[10px] font-bold uppercase mb-1">
                                      {op.type || 'COMPANY'}
                                    </span>
                                    <p className="text-navy/60 flex items-center gap-1 text-[11px]">
                                      <MapPin size={11} className="shrink-0" /> {op.location || 'Kenya'}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold text-navy">From KES {Number(op.basePrice ?? 0).toLocaleString()}</p>
                                    <p className="text-[11px] text-navy/60 mt-0.5">
                                      Rating: {Number(op.rating ?? 0).toFixed(1)} · {op.reviewsCount ?? 0} reviews
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-wrap gap-1.5">
                                      <SourcePill source={src} />
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        isVerified ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                                      }`}>
                                        {isVerified ? 'Verified' : 'Unverified'}
                                      </span>
                                      {op.featured && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-safari/15 text-safari">
                                          Featured
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    {pendingDeleteKey === rowDeleteKey ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteOperator(op)}
                                          className="px-2.5 py-1.5 bg-red-600 text-white rounded-lg text-[11px] font-bold hover:bg-red-700"
                                        >
                                          Confirm Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(null)}
                                          className="px-2 py-1.5 border border-navy/15 rounded-lg text-[11px] font-bold text-navy/70"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setInspectorState({ isOpen: true, kind: 'operator', record: op })}
                                          className="px-3 py-1.5 bg-navy text-white hover:bg-navy/90 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                                        >
                                          <Eye size={13} /> Inspect
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => { setSelectedOperator(op); setOperatorEditorOpen(true); }}
                                          className="p-2 text-navy/60 hover:text-navy hover:bg-navy/5 rounded-lg transition-colors"
                                          title="Quick Edit"
                                        >
                                          <Edit3 size={15} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(rowDeleteKey)}
                                          className="p-2 text-red-500/70 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                          title="Delete Operator"
                                        >
                                          <Trash2 size={15} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })()}

            {/* 5. PRIVATE GUIDES TAB */}
            {activeTab === 'guides' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-serif font-bold text-navy">Private Guides (Legacy)</h1>
                    <p className="text-xs text-navy/50">Manage legacy independent guide records. Note: public site uses the Tour Operators & Guides directory above.</p>
                  </div>
                  <button
                    onClick={() => { setSelectedGuide(null); setGuideEditorOpen(true); }}
                    className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
                  >
                    <Plus size={16} /> Add Private Guide
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {guides
                    .filter(g => g.name.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map(guide => (
                      <div key={guide.id} className="bg-white border border-navy/10 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all space-y-4">
                        <div className="flex items-center gap-4">
                          <img src={guide.imageUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb'} alt={guide.name} className="w-14 h-14 rounded-full object-cover border border-navy/10" />
                          <div>
                            <h3 className="font-serif font-bold text-base text-navy">{guide.name}</h3>
                            <p className="text-xs text-safari font-medium">{guide.title}</p>
                          </div>
                        </div>
                        <p className="text-xs text-navy/60 line-clamp-2">{guide.bio}</p>
                        <div className="pt-3 border-t border-navy/5 flex items-center justify-between text-xs">
                          <span className="font-bold text-navy">KES {(guide.basePrice || 0).toLocaleString()} / day</span>
                          <div className="flex gap-2">
                            <button onClick={() => { setSelectedGuide(guide); setGuideEditorOpen(true); }} className="p-2 text-navy/60 hover:text-navy">
                              <Edit3 size={16} />
                            </button>
                            <button onClick={() => handleDeleteGuide(guide.id!)} className="p-2 text-red-500/70 hover:text-red-500">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </motion.div>
            )}

            {/* 6. EVENTS TAB */}
            {activeTab === 'events' && (() => {
              const q = searchTerm.trim().toLowerCase();
              const unseededCount = events.filter(e => e._source === 'demo' || e._source === 'local').length;
              const eventCategories = ['ALL', ...Array.from(new Set(events.map(e => e.category).filter(Boolean)))];
              const filteredEvents = events
                .filter(e => eventCategoryFilter === 'ALL' || e.category === eventCategoryFilter)
                .filter(e => sourceFilter === 'ALL' || (e._source || 'firestore') === sourceFilter)
                .filter(e => {
                  if (!q) return true;
                  return (
                    (e.title || '').toLowerCase().includes(q) ||
                    (e.location || '').toLowerCase().includes(q) ||
                    (e.category || '').toLowerCase().includes(q) ||
                    (e.providerName || '').toLowerCase().includes(q) ||
                    (e.description || '').toLowerCase().includes(q) ||
                    (e.id || '').toLowerCase().includes(q)
                  );
                });

              return (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-serif font-bold text-navy">Event Feed</h1>
                      <p className="text-xs text-navy/50">
                        Managing {events.length} event(s) synced with public Upcoming Experiences & Events pages (<code className="font-mono">events</code>).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {unseededCount > 0 && (
                        <button
                          type="button"
                          disabled={migrating}
                          onClick={() => handleMigrateTabItems('events')}
                          className="px-4 h-11 bg-amber-500/15 border border-amber-500/30 text-amber-900 hover:bg-amber-500/25 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                        >
                          {migrating ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                          Sync Starter & Local ({unseededCount}) to Firestore
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setSelectedEvent(null); setEventEditorOpen(true); }}
                        className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
                      >
                        <Plus size={16} /> Add New Event
                      </button>
                    </div>
                  </div>

                  {/* Search & Filter Bar */}
                  <div className="bg-white p-4 rounded-2xl border border-navy/10 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy/35" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        placeholder="Search events by title, host, location, category, or ID..."
                        className="w-full h-10 pl-10 pr-4 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:ring-2 focus:ring-safari"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={eventCategoryFilter}
                        onChange={e => setEventCategoryFilter(e.target.value)}
                        className="h-10 px-3 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none"
                      >
                        {eventCategories.map(c => (
                          <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                      <select
                        value={sourceFilter}
                        onChange={e => setSourceFilter(e.target.value as any)}
                        className="h-10 px-3 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none"
                      >
                        <option value="ALL">All Sources ({events.length})</option>
                        <option value="firestore">Firestore Live</option>
                        <option value="demo">Starter Demo</option>
                        <option value="local">Local Storage</option>
                      </select>
                      <span className="text-xs font-bold text-navy/50 px-2">
                        Showing {filteredEvents.length} of {events.length}
                      </span>
                    </div>
                  </div>

                  {/* Searchable Events List */}
                  {loading ? (
                    <div className="py-20 text-center"><Loader2 size={32} className="animate-spin text-safari mx-auto" /></div>
                  ) : filteredEvents.length === 0 ? (
                    <div className="bg-white border border-navy/10 rounded-2xl p-12 text-center space-y-2">
                      <p className="font-serif font-bold text-lg text-navy">No matching events found</p>
                      <p className="text-xs text-navy/50">Try clearing your search or category filter, or add a new event.</p>
                    </div>
                  ) : (
                    <div className="bg-white border border-navy/10 rounded-2xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-navy/10 bg-cream/40 text-[10px] font-black uppercase tracking-wider text-navy/50">
                              <th className="py-3.5 px-4">Event</th>
                              <th className="py-3.5 px-4">Date & Location</th>
                              <th className="py-3.5 px-4">Price & Capacity</th>
                              <th className="py-3.5 px-4">Status & Source</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-navy/5 text-xs">
                            {filteredEvents.map(ev => {
                              const rowDeleteKey = `event:${ev.id}`;
                              const src = ev._source || 'firestore';
                              return (
                                <tr key={ev.id} className="hover:bg-off-white/80 transition-colors">
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-3.5 min-w-[220px]">
                                      <img
                                        src={ev.imageUrl || 'https://images.unsplash.com/photo-1547448415-e9f5b28e570d'}
                                        alt={ev.title}
                                        className="w-14 h-11 rounded-xl object-cover border border-navy/10 shrink-0 bg-navy/5"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-serif font-bold text-sm text-navy truncate max-w-[230px]">{ev.title}</p>
                                        <p className="text-[11px] text-navy/55 truncate max-w-[230px]">
                                          Host: {ev.providerName || 'Official'} · <span className="font-mono text-[10px]">ID: {ev.id}</span>
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold text-navy flex items-center gap-1">
                                      <Calendar size={11} className="text-safari shrink-0" /> {String(ev.date || '').split('T')[0]}
                                      {ev.time ? ` · ${ev.time}` : ''}
                                    </p>
                                    <p className="text-navy/60 flex items-center gap-1 text-[11px] mt-0.5">
                                      <MapPin size={11} className="shrink-0" /> {ev.location}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold text-safari">
                                      {ev.price ? `KES ${Number(ev.price).toLocaleString()}` : 'Free'}
                                    </p>
                                    <p className="text-[11px] text-navy/60 mt-0.5">
                                      Booked: {ev.bookedCapacity ?? 0}/{ev.totalCapacity ?? 100} · {ev.category}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-wrap gap-1.5">
                                      <SourcePill source={src} />
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        ev.status === 'DRAFT' ? 'bg-gray-100 text-gray-700' :
                                        ev.status === 'ARCHIVED' ? 'bg-red-100 text-red-700' :
                                        'bg-emerald-50 text-emerald-700'
                                      }`}>
                                        {ev.status || 'PUBLISHED'}
                                      </span>
                                      {ev.featured && (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-safari/15 text-safari">
                                          Featured
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    {pendingDeleteKey === rowDeleteKey ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteEvent(ev)}
                                          className="px-2.5 py-1.5 bg-red-600 text-white rounded-lg text-[11px] font-bold hover:bg-red-700"
                                        >
                                          Confirm Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(null)}
                                          className="px-2 py-1.5 border border-navy/15 rounded-lg text-[11px] font-bold text-navy/70"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setInspectorState({ isOpen: true, kind: 'event', record: ev })}
                                          className="px-3 py-1.5 bg-navy text-white hover:bg-navy/90 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                                        >
                                          <Eye size={13} /> Inspect
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => { setSelectedEvent(ev); setEventEditorOpen(true); }}
                                          className="p-2 text-navy/60 hover:text-navy hover:bg-navy/5 rounded-lg transition-colors"
                                          title="Quick Edit"
                                        >
                                          <Edit3 size={15} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteKey(rowDeleteKey)}
                                          className="p-2 text-red-500/70 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                          title="Delete Event"
                                        >
                                          <Trash2 size={15} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })()}

            {/* 7. CATEGORIES TAB */}
            {activeTab === 'categories' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-serif font-bold text-navy">Categories & Collections</h1>
                    <p className="text-xs text-navy/50">Manage high-level groupings (Outdoors, Safari, Shopping, Dining, etc.)</p>
                  </div>
                  <button
                    onClick={() => { setSelectedCategory(null); setCategoryEditorOpen(true); }}
                    className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
                  >
                    <Plus size={16} /> Add Category
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categories.map(cat => (
                    <div key={cat.id} className="bg-white border border-navy/10 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-safari uppercase font-mono">{cat.slug}</span>
                        <h3 className="font-serif font-bold text-lg text-navy">{cat.name}</h3>
                        <p className="text-xs text-navy/50">{cat.description || 'No description provided'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => { setSelectedCategory(cat); setCategoryEditorOpen(true); }} className="p-2 text-navy/60 hover:text-navy"><Edit3 size={16} /></button>
                        <button onClick={() => handleDeleteCategory(cat.id!)} className="p-2 text-red-500/70 hover:text-red-500"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* 8. MEDIA LIBRARY TAB */}
            {activeTab === 'media' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-serif font-bold text-navy">Media Library</h1>
                    <p className="text-xs text-navy/50">Upload and manage image assets stored securely in Firebase Storage.</p>
                  </div>
                  <label className="px-6 h-11 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-safari/20">
                    {uploadingMedia ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload Image'}</span>
                    <input type="file" accept="image/*" onChange={handleMediaUpload} className="hidden" disabled={uploadingMedia} />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
                  {mediaAssets.map(asset => (
                    <div key={asset.id} className="bg-white border border-navy/10 rounded-2xl overflow-hidden shadow-sm group relative">
                      <div className="aspect-square bg-navy/10 relative">
                        <img src={asset.downloadURL} alt={asset.filename} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-navy/80 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-between text-white">
                          <p className="text-xs font-bold truncate">{asset.filename}</p>
                          <div className="flex items-center justify-between pt-2">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(asset.downloadURL);
                                alert('Download URL copied to clipboard!');
                              }}
                              className="p-2 bg-white/20 hover:bg-white/30 rounded-lg text-xs"
                              title="Copy URL"
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteMedia(asset)}
                              className="p-2 bg-red-500/80 hover:bg-red-500 rounded-lg text-xs"
                              title="Delete Asset"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* 9. MEMBER LIST TAB */}
            {activeTab === 'users' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div>
                  <h1 className="text-3xl font-serif font-bold text-navy">Member Directory</h1>
                  <p className="text-xs text-navy/50">User accounts and permissions stored in Firebase Auth & Firestore.</p>
                </div>

                <div className="bg-white border border-navy/10 rounded-2xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-navy/10 bg-navy/5 text-navy/60 text-[10px] font-bold uppercase tracking-wider">
                        <th className="p-4">User</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Role</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/5 text-xs">
                      {appUsers.map(u => (
                        <tr key={u.uid} className="hover:bg-navy/5">
                          <td className="p-4 font-bold text-navy">{u.displayName || u.email?.split('@')[0] || 'Member'}</td>
                          <td className="p-4 text-navy/70">{u.email}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                              u.role === 'ADMIN' ? 'bg-safari text-white' : 'bg-navy/10 text-navy/70'
                            }`}>
                              {u.role || 'USER'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleToggleUserRole(u.uid, u.role)}
                              className="text-xs font-bold text-safari hover:underline"
                            >
                              Toggle Role
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* 10. WEBSITE CMS CONFIG TAB */}
            {activeTab === 'settings' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                <div className="bg-white border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-navy">Starter catalogue recovery</h2>
                    <p className="text-xs text-navy/60 mt-1">Restore built-in demo places, operators and events hidden by earlier admin deletions. Existing Firestore records are preserved.</p>
                  </div>
                  <button type="button" onClick={handleRestoreStarterCatalog} className="shrink-0 px-5 h-11 bg-amber-500 text-white rounded-xl text-xs font-bold hover:bg-amber-600 transition-colors">
                    Restore Starter Records
                  </button>
                </div>
                <WebsiteCmsEditor
                  liveSettings={siteSettings}
                  onPublish={handlePublishSiteSettings}
                />
              </motion.div>
            )}

            {/* 11. AUDIT LOGS TAB */}
            {activeTab === 'audit' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div>
                  <h1 className="text-3xl font-serif font-bold text-navy">Audit Trail</h1>
                  <p className="text-xs text-navy/50">Immutable history of administrative operations for compliance and security.</p>
                </div>

                <div className="bg-white border border-navy/10 rounded-2xl p-6 shadow-sm">
                  <div className="space-y-3 divide-y divide-navy/5">
                    {auditLogs.map(log => (
                      <div key={log.id} className="pt-3 flex items-start justify-between text-xs">
                        <div>
                          <p className="font-bold text-navy">{log.action}</p>
                          <p className="text-navy/60">Target: <span className="font-mono text-safari">{log.targetType}</span> (ID: {log.targetId || 'N/A'})</p>
                          <p className="text-[10px] text-navy/40">Executed by: {log.adminEmail}</p>
                        </div>
                        <span className="font-mono text-[10px] text-navy/40">{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* MODAL EDITORS */}
      <PlaceEditor 
        isOpen={placeEditorOpen}
        onClose={() => setPlaceEditorOpen(false)}
        onSave={handleSavePlace}
        initialData={selectedPlace}
      />

      <OperatorEditor 
        isOpen={operatorEditorOpen}
        onClose={() => setOperatorEditorOpen(false)}
        onSave={handleSaveOperator}
        initialData={selectedOperator}
      />

      <GuideEditor 
        isOpen={guideEditorOpen}
        onClose={() => setGuideEditorOpen(false)}
        onSave={handleSaveGuide}
        initialData={selectedGuide}
      />

      <EventEditor 
        isOpen={eventEditorOpen}
        onClose={() => setEventEditorOpen(false)}
        onSave={handleSaveEvent}
        initialData={selectedEvent}
      />

      <CategoryEditor 
        isOpen={categoryEditorOpen}
        onClose={() => setCategoryEditorOpen(false)}
        onSave={handleSaveCategory}
        initialData={selectedCategory}
      />

      <RecordInspectorModal
        isOpen={inspectorState.isOpen}
        kind={inspectorState.kind}
        record={inspectorState.record}
        onClose={() => setInspectorState(prev => ({ ...prev, isOpen: false }))}
        onSave={async (id, data) => {
          if (inspectorState.kind === 'place') {
            await handleSavePlaceById(id, data);
          } else if (inspectorState.kind === 'event') {
            await handleSaveEventById(id, data);
          } else {
            await handleSaveOperatorById(id, data);
          }
          setInspectorState(prev => ({
            ...prev,
            record: { ...data, id, _source: 'firestore' }
          }));
        }}
        onDelete={async (rec) => {
          if (inspectorState.kind === 'place') {
            await handleDeletePlace(rec as Place);
          } else if (inspectorState.kind === 'event') {
            await handleDeleteEvent(rec as Event);
          } else {
            await handleDeleteOperator(rec as TourOperator);
          }
        }}
      />
    </div>
  );
};

const SourcePill: React.FC<{ source: CatalogItemSource }> = ({ source }) => {
  if (source === 'demo') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
        Demo
      </span>
    );
  }
  if (source === 'local') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800 border border-blue-200">
        Local
      </span>
    );
  }
  if (source === 'legacy') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-purple-800 border border-purple-200">
        Legacy
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-100 text-green-800 border border-green-200">
      Firestore
    </span>
  );
};

export default App;
