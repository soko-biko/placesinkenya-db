import React, { useState, useEffect } from 'react';
import {
  Place,
  Event,
  TourOperator,
  BookingPlatformLink,
  CatalogItemSource
} from '../types';
import { MediaPicker } from './MediaPicker';
import { PLACE_CATEGORIES } from './PlaceEditor';
import { KENYA_REGIONS, ALL_SUGGESTED_TOWNS } from '../utils/regions';
import {
  X,
  Eye,
  Edit3,
  Check,
  Loader2,
  Trash2,
  ExternalLink,
  MapPin,
  Star,
  Calendar,
  Clock,
  Users,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  Image as ImageIcon,
  Plus,
  ShieldCheck,
  TrendingUp,
  Database,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

export type InspectorKind = 'place' | 'event' | 'operator';

interface RecordInspectorModalProps {
  isOpen: boolean;
  kind: InspectorKind;
  record: Place | Event | TourOperator | null;
  onClose: () => void;
  onSave: (id: string, data: any) => Promise<void>;
  onDelete?: (record: Place | Event | TourOperator) => Promise<void>;
}

const SOURCE_BADGE: Record<CatalogItemSource, { label: string; className: string }> = {
  firestore: {
    label: 'Firestore Live',
    className: 'bg-green-100 text-green-800 border-green-200'
  },
  demo: {
    label: 'Starter Demo (Unseeded)',
    className: 'bg-amber-100 text-amber-800 border-amber-200'
  },
  local: {
    label: 'Local Storage',
    className: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  legacy: {
    label: 'Legacy Collection',
    className: 'bg-purple-100 text-purple-800 border-purple-200'
  }
};

const COLLECTION_NAME: Record<InspectorKind, string> = {
  place: 'places',
  event: 'events',
  operator: 'providers'
};

export const RecordInspectorModal: React.FC<RecordInspectorModalProps> = ({
  isOpen,
  kind,
  record,
  onClose,
  onSave,
  onDelete
}) => {
  const [mode, setMode] = useState<'inspect' | 'edit'>('inspect');
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [chipInput, setChipInput] = useState('');
  const [langInput, setLangInput] = useState('');
  const [galleryInput, setGalleryInput] = useState('');
  const [mediaTarget, setMediaTarget] = useState<'cover' | 'organizer' | 'gallery' | null>(null);

  useEffect(() => {
    if (isOpen && record) {
      setMode('inspect');
      setConfirmDelete(false);
      setError('');
      setSaveSuccess('');
      setChipInput('');
      setLangInput('');
      setGalleryInput('');
      if (kind === 'event') {
        const ev = record as Event;
        const platforms: BookingPlatformLink[] =
          ev.bookingPlatforms && ev.bookingPlatforms.length > 0
            ? ev.bookingPlatforms
            : ev.bookingLink
              ? [{ platform: 'Website', url: ev.bookingLink }]
              : [];
        setFormData({
          ...ev,
          date: ev.date ? String(ev.date).split('T')[0] : new Date().toISOString().split('T')[0],
          bookingPlatforms: platforms,
          gallery: Array.isArray(ev.gallery) ? ev.gallery : [],
          organizer: ev.organizer || { logo: '', bio: '', rating: 4.8 }
        });
      } else if (kind === 'operator') {
        const op = record as TourOperator;
        const verified = op.isVerified ?? op.verified ?? true;
        setFormData({
          ...op,
          verified,
          isVerified: verified,
          specialties: Array.isArray(op.specialties) ? op.specialties : [],
          languages: Array.isArray(op.languages) ? op.languages : [],
          whatsapp: op.whatsapp || op.phone || '',
          bookingLink: op.bookingLink || op.websiteUrl || ''
        });
      } else {
        const pl = record as Place;
        setFormData({
          ...pl,
          tags: Array.isArray(pl.tags) ? pl.tags : [],
          status: pl.status || 'PUBLISHED'
        });
      }
    }
  }, [isOpen, record, kind]);

  if (!isOpen || !record) return null;

  const source: CatalogItemSource = (record as any)._source || 'firestore';
  const sourceBadge = SOURCE_BADGE[source] || SOURCE_BADGE.firestore;
  const displayTitle = kind === 'event' ? (formData.title || (record as Event).title) : (formData.name || (record as Place | TourOperator).name);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaveSuccess('');

    if (kind === 'place' && (!formData.name?.trim() || !formData.location?.trim())) {
      setError('Place Name and Location are required.');
      return;
    }
    if (kind === 'event' && (!formData.title?.trim() || !formData.date)) {
      setError('Event Title and Date are required.');
      return;
    }
    if (kind === 'operator' && !formData.name?.trim()) {
      setError('Operator / Guide Name is required.');
      return;
    }

    let payload = { ...formData };
    if (kind === 'event') {
      const cleanPlatforms = (payload.bookingPlatforms || [])
        .map((p: BookingPlatformLink) => ({
          platform: p.platform.trim() || 'Booking Link',
          url: p.url.trim()
        }))
        .filter((p: BookingPlatformLink) => p.url.length > 0);
      const hasOrg = Boolean(payload.organizer?.logo?.trim() || payload.organizer?.bio?.trim());
      payload = {
        ...payload,
        bookingPlatforms: cleanPlatforms,
        bookingLink: cleanPlatforms[0]?.url || payload.bookingLink || '',
        organizer: hasOrg
          ? {
              logo: payload.organizer?.logo?.trim() || '',
              bio: payload.organizer?.bio?.trim() || '',
              rating: Number(payload.organizer?.rating ?? 4.8)
            }
          : undefined
      };
    } else if (kind === 'operator') {
      const verifiedVal = Boolean(payload.verified ?? payload.isVerified ?? true);
      payload = {
        ...payload,
        verified: verifiedVal,
        isVerified: verifiedVal,
        whatsapp: payload.whatsapp || payload.phone || '',
        bookingLink: payload.bookingLink || payload.websiteUrl || ''
      };
    }

    setSaving(true);
    try {
      await onSave(record.id, payload);
      setFormData({ ...payload, _source: 'firestore' });
      setMode('inspect');
      setSaveSuccess(`Saved live to Firestore collection "${COLLECTION_NAME[kind]}".`);
    } catch (err: any) {
      setError(err?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete(record);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete record.');
    } finally {
      setDeleting(false);
    }
  };

  const renderInspectPlace = () => {
    const pl = formData as Place;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-navy/5 border border-navy/10 shadow-sm">
              <img
                src={pl.imageUrl || 'https://images.unsplash.com/photo-1516426122078-c23e76319801'}
                alt={pl.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3 bg-white rounded-xl border border-navy/10 text-[11px] text-navy/60 break-all">
              <span className="font-bold text-navy block mb-1">Image URL</span>
              {pl.imageUrl || '—'}
            </div>
          </div>

          <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
            <InfoCard label="Name" value={pl.name} span2 />
            <InfoCard label="Category" value={pl.category?.replace(/_/g, ' ')} />
            <InfoCard label="Region" value={pl.region || '—'} />
            <InfoCard label="Town" value={pl.town || '—'} />
            <InfoCard label="Location" value={pl.location} icon={<MapPin size={13} />} />
            <InfoCard label="Price (KES)" value={pl.price ? `KES ${Number(pl.price).toLocaleString()}` : 'Free / 0'} />
            <InfoCard label="Rating" value={`${Number(pl.rating ?? 0).toFixed(1)} / 5`} icon={<Star size={13} className="text-safari" />} />
            <InfoCard label="Reviews Count" value={String(pl.reviewsCount ?? 0)} />
            <InfoCard label="Num Ratings" value={String(pl.numRatings ?? 0)} />
            <InfoCard label="Status" value={pl.status || 'PUBLISHED'} />
            <InfoCard label="Owner ID" value={pl.ownerId || 'admin'} mono />
            <InfoCard label="Flags" value={[
              pl.isVerified ? 'Verified' : null,
              pl.isTrending ? 'Trending' : null,
              pl.featured ? 'Featured' : null
            ].filter(Boolean).join(', ') || 'None'} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50">Description</span>
          <p className="text-sm text-navy leading-relaxed whitespace-pre-line">{pl.description || 'No description provided.'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Booking / Website Link</span>
            {pl.bookingLink ? (
              <a
                href={pl.bookingLink}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-safari hover:underline inline-flex items-center gap-1.5 break-all"
              >
                {pl.bookingLink} <ExternalLink size={12} className="shrink-0" />
              </a>
            ) : (
              <span className="text-xs text-navy/40">No booking link configured</span>
            )}
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Searchable Tags</span>
            <div className="flex flex-wrap gap-1.5">
              {pl.tags && pl.tags.length > 0 ? (
                pl.tags.map(t => (
                  <span key={t} className="px-2.5 py-1 bg-safari/10 text-safari rounded-full text-[11px] font-bold">
                    #{t}
                  </span>
                ))
              ) : (
                <span className="text-xs text-navy/40">No tags</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderInspectEvent = () => {
    const ev = formData as Event;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-navy/5 border border-navy/10 shadow-sm">
              <img
                src={ev.imageUrl || 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e'}
                alt={ev.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3 bg-white rounded-xl border border-navy/10 text-[11px] text-navy/60 break-all">
              <span className="font-bold text-navy block mb-1">Cover Image URL</span>
              {ev.imageUrl || '—'}
            </div>
          </div>

          <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
            <InfoCard label="Title" value={ev.title} span2 />
            <InfoCard label="Category" value={ev.category} />
            <InfoCard label="Date" value={ev.date} icon={<Calendar size={13} />} />
            <InfoCard label="Time" value={ev.time || '—'} icon={<Clock size={13} />} />
            <InfoCard label="Price (KES)" value={ev.price ? `KES ${Number(ev.price).toLocaleString()}` : 'Free'} />
            <InfoCard label="Location" value={ev.location} icon={<MapPin size={13} />} span2 />
            <InfoCard label="Status" value={ev.status || 'PUBLISHED'} />
            <InfoCard label="Host / Provider" value={ev.providerName || '—'} />
            <InfoCard label="Provider ID" value={ev.providerId || '—'} mono />
            <InfoCard label="Capacity" value={`${ev.bookedCapacity ?? 0} / ${ev.totalCapacity ?? 100}`} icon={<Users size={13} />} />
            <InfoCard label="Registrations" value={String(ev.registrations ?? 0)} />
            <InfoCard label="Interested" value={String(ev.interestedCount ?? 0)} />
            <InfoCard label="Featured" value={ev.featured ? 'Yes' : 'No'} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50">Description</span>
          <p className="text-sm text-navy leading-relaxed whitespace-pre-line">{ev.description || 'No description provided.'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Booking Platforms & Maps</span>
            {ev.bookingPlatforms && ev.bookingPlatforms.length > 0 ? (
              <div className="space-y-1.5">
                {ev.bookingPlatforms.map((bp, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-xs bg-off-white px-3 py-2 rounded-lg">
                    <span className="font-bold text-navy">{bp.platform}</span>
                    <a href={bp.url} target="_blank" rel="noreferrer" className="text-safari hover:underline truncate max-w-[220px] inline-flex items-center gap-1">
                      {bp.url} <ExternalLink size={11} className="shrink-0" />
                    </a>
                  </div>
                ))}
              </div>
            ) : ev.bookingLink ? (
              <a href={ev.bookingLink} target="_blank" rel="noreferrer" className="text-xs text-safari hover:underline inline-flex items-center gap-1">
                {ev.bookingLink} <ExternalLink size={12} />
              </a>
            ) : (
              <span className="text-xs text-navy/40">No booking platforms set</span>
            )}
            {ev.mapsLink && (
              <div className="pt-2 border-t border-navy/5 text-xs">
                <span className="font-bold text-navy/60 mr-2">Maps:</span>
                <a href={ev.mapsLink} target="_blank" rel="noreferrer" className="text-safari hover:underline break-all">
                  {ev.mapsLink}
                </a>
              </div>
            )}
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Organizer Details</span>
            {ev.organizer && (ev.organizer.logo || ev.organizer.bio) ? (
              <div className="flex items-start gap-3">
                {ev.organizer.logo && (
                  <img src={ev.organizer.logo} alt="Organizer" className="w-12 h-12 rounded-xl object-cover border border-navy/10 shrink-0" />
                )}
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-navy flex items-center gap-1.5">
                    <span>Rating: {ev.organizer.rating ?? 4.8}</span>
                    <Star size={12} className="text-safari fill-safari" />
                  </div>
                  <p className="text-navy/70">{ev.organizer.bio || '—'}</p>
                </div>
              </div>
            ) : (
              <span className="text-xs text-navy/40">No custom organizer profile attached</span>
            )}
          </div>
        </div>

        {ev.gallery && ev.gallery.length > 0 && (
          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Event Gallery ({ev.gallery.length} images)</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ev.gallery.map((imgUrl, idx) => (
                <div key={`${imgUrl}-${idx}`} className="space-y-1">
                  <div className="aspect-video rounded-xl overflow-hidden border border-navy/10 bg-navy/5">
                    <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-[10px] text-navy/50 truncate">{imgUrl}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderInspectOperator = () => {
    const op = formData as TourOperator;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-navy/5 border border-navy/10 shadow-sm">
              <img
                src={op.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(op.name || 'P')}&background=0D1B2A&color=fff`}
                alt={op.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3 bg-white rounded-xl border border-navy/10 text-[11px] text-navy/60 break-all">
              <span className="font-bold text-navy block mb-1">Image URL</span>
              {op.imageUrl || '—'}
            </div>
          </div>

          <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
            <InfoCard label="Name" value={op.name} span2 />
            <InfoCard label="Type" value={op.type || 'COMPANY'} />
            <InfoCard label="Title / Credential" value={op.title || '—'} span2 />
            <InfoCard label="Region" value={op.region || '—'} />
            <InfoCard label="Town" value={op.town || '—'} />
            <InfoCard label="Location" value={op.location || '—'} icon={<MapPin size={13} />} />
            <InfoCard label="Base Price" value={`KES ${Number(op.basePrice ?? 0).toLocaleString()}`} />
            <InfoCard label="Rating" value={`${Number(op.rating ?? 0).toFixed(1)} / 5`} icon={<Star size={13} className="text-safari" />} />
            <InfoCard label="Reviews / Trips" value={`${op.reviewsCount ?? 0} reviews · ${op.tripsCompleted ?? 0} trips`} />
            <InfoCard label="Verified" value={op.isVerified ?? op.verified ? 'Yes (Verified)' : 'Pending / Unverified'} />
            <InfoCard label="Featured" value={op.featured ? 'Yes' : 'No'} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50">Bio / Description</span>
          <p className="text-sm text-navy leading-relaxed whitespace-pre-line">{op.bio || 'No bio provided.'}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <InfoCard label="Email" value={op.email || '—'} icon={<Mail size={13} />} />
          <InfoCard label="Phone" value={op.phone || '—'} icon={<Phone size={13} />} />
          <InfoCard label="WhatsApp" value={op.whatsapp || op.phone || '—'} icon={<MessageCircle size={13} />} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block">Web & Reservation Links</span>
            <div className="space-y-1.5 text-xs">
              <div>
                <span className="font-bold text-navy/60 mr-2">Website:</span>
                {op.websiteUrl ? (
                  <a href={op.websiteUrl} target="_blank" rel="noreferrer" className="text-safari hover:underline inline-flex items-center gap-1 break-all">
                    {op.websiteUrl} <ExternalLink size={11} />
                  </a>
                ) : '—'}
              </div>
              <div>
                <span className="font-bold text-navy/60 mr-2">Book Online URL:</span>
                {op.bookingLink ? (
                  <a href={op.bookingLink} target="_blank" rel="noreferrer" className="text-safari hover:underline inline-flex items-center gap-1 break-all">
                    {op.bookingLink} <ExternalLink size={11} />
                  </a>
                ) : '—'}
              </div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block mb-1.5">Specialties</span>
              <div className="flex flex-wrap gap-1.5">
                {op.specialties && op.specialties.length > 0 ? op.specialties.map(s => (
                  <span key={s} className="px-2.5 py-0.5 bg-safari/10 text-safari rounded-full text-[11px] font-bold">{s}</span>
                )) : <span className="text-xs text-navy/40">None</span>}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy/50 block mb-1.5">Languages</span>
              <div className="flex flex-wrap gap-1.5">
                {op.languages && op.languages.length > 0 ? op.languages.map(l => (
                  <span key={l} className="px-2.5 py-0.5 bg-navy/10 text-navy rounded-full text-[11px] font-bold">{l}</span>
                )) : <span className="text-xs text-navy/40">None</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderEditForm = () => {
    if (kind === 'place') {
      const tags: string[] = formData.tags || [];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Place Name *</label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Category *</label>
              <select
                value={formData.category || 'OUTDOORS'}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              >
                {PLACE_CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Region</label>
              <input
                type="text"
                list="inspector-regions"
                value={formData.region || ''}
                onChange={e => setFormData({ ...formData, region: e.target.value })}
                placeholder="e.g. Nairobi, Coastline, Rift Valley"
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
              <datalist id="inspector-regions">
                {KENYA_REGIONS.map(r => <option key={r.id} value={r.label} />)}
              </datalist>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Town</label>
              <input
                type="text"
                list="inspector-towns"
                value={formData.town || ''}
                onChange={e => setFormData({ ...formData, town: e.target.value })}
                placeholder="e.g. Westlands, Diani, Naivasha"
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
              <datalist id="inspector-towns">
                {ALL_SUGGESTED_TOWNS.map(t => <option key={t} value={t} />)}
              </datalist>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Location *</label>
              <input
                type="text"
                required
                value={formData.location || ''}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Price (KES)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.price ?? 0}
                  onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={formData.rating ?? 4.8}
                  onChange={e => setFormData({ ...formData, rating: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Reviews</label>
                <input
                  type="number"
                  min="0"
                  value={formData.reviewsCount ?? 0}
                  onChange={e => setFormData({ ...formData, reviewsCount: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Booking / Website URL</label>
              <input
                type="text"
                value={formData.bookingLink || ''}
                onChange={e => setFormData({ ...formData, bookingLink: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Owner ID</label>
                <input
                  type="text"
                  value={formData.ownerId || 'admin'}
                  onChange={e => setFormData({ ...formData, ownerId: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Status</label>
                <select
                  value={formData.status || 'PUBLISHED'}
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Description</label>
            <textarea
              rows={3}
              value={formData.description || ''}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Image URL</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={formData.imageUrl || ''}
                onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                className="flex-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy"
              />
              <button type="button" onClick={() => setMediaTarget('cover')} className="px-4 py-2.5 bg-navy text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                <ImageIcon size={14} /> Library
              </button>
            </div>
            {formData.imageUrl && (
              <img src={formData.imageUrl} alt="Preview" className="mt-2 h-36 w-64 object-cover rounded-xl border border-navy/10" />
            )}
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Tags</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={chipInput}
                onChange={e => setChipInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const t = chipInput.trim();
                    if (t && !tags.includes(t)) setFormData({ ...formData, tags: [...tags, t] });
                    setChipInput('');
                  }
                }}
                placeholder="Add tag & press Enter..."
                className="flex-1 px-3 py-2 bg-white border border-navy/10 rounded-xl text-xs text-navy"
              />
              <button
                type="button"
                onClick={() => {
                  const t = chipInput.trim();
                  if (t && !tags.includes(t)) setFormData({ ...formData, tags: [...tags, t] });
                  setChipInput('');
                }}
                className="px-4 py-2 bg-navy/10 text-navy rounded-xl text-xs font-bold"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tags.map(t => (
                <span key={t} className="px-2.5 py-1 bg-safari/10 text-safari rounded-full text-xs font-bold flex items-center gap-1">
                  {t}
                  <button type="button" onClick={() => setFormData({ ...formData, tags: tags.filter(x => x !== t) })}><X size={12} /></button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 p-4 bg-white rounded-2xl border border-navy/10">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
              <input type="checkbox" checked={Boolean(formData.isTrending)} onChange={e => setFormData({ ...formData, isTrending: e.target.checked })} className="w-4 h-4 accent-safari" />
              Trending
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
              <input type="checkbox" checked={Boolean(formData.isVerified)} onChange={e => setFormData({ ...formData, isVerified: e.target.checked })} className="w-4 h-4 accent-safari" />
              Verified
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
              <input type="checkbox" checked={Boolean(formData.featured)} onChange={e => setFormData({ ...formData, featured: e.target.checked })} className="w-4 h-4 accent-safari" />
              Featured
            </label>
          </div>
        </div>
      );
    }

    if (kind === 'event') {
      const platforms: BookingPlatformLink[] = formData.bookingPlatforms || [];
      const gallery: string[] = formData.gallery || [];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Event Title *</label>
              <input
                type="text"
                required
                value={formData.title || ''}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Date *</label>
              <input type="date" required value={formData.date || ''} onChange={e => setFormData({ ...formData, date: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Time</label>
              <input type="text" value={formData.time || ''} onChange={e => setFormData({ ...formData, time: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" placeholder="e.g. 10:00 AM" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Category</label>
              <input type="text" value={formData.category || ''} onChange={e => setFormData({ ...formData, category: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Location</label>
              <input type="text" value={formData.location || ''} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Host / Provider Name</label>
              <input type="text" value={formData.providerName || ''} onChange={e => setFormData({ ...formData, providerName: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Provider ID</label>
              <input type="text" value={formData.providerId || ''} onChange={e => setFormData({ ...formData, providerId: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Price (KES)</label>
                <input type="number" min="0" value={formData.price ?? 0} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Status</label>
                <select value={formData.status || 'PUBLISHED'} onChange={e => setFormData({ ...formData, status: e.target.value })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy">
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Capacity</label>
                <input type="number" min="0" value={formData.totalCapacity ?? 100} onChange={e => setFormData({ ...formData, totalCapacity: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Booked</label>
                <input type="number" min="0" value={formData.bookedCapacity ?? 0} onChange={e => setFormData({ ...formData, bookedCapacity: Number(e.target.value), registrations: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Interested</label>
                <input type="number" min="0" value={formData.interestedCount ?? 0} onChange={e => setFormData({ ...formData, interestedCount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Google Maps Link</label>
              <input type="text" value={formData.mapsLink || ''} onChange={e => setFormData({ ...formData, mapsLink: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Description</label>
            <textarea rows={3} value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Booking Platforms</label>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, bookingPlatforms: [...platforms, { platform: 'Ticketsasa', url: '' }] })}
                className="px-3 py-1 bg-safari/10 text-safari rounded-lg text-[11px] font-bold flex items-center gap-1"
              >
                <Plus size={12} /> Add Link
              </button>
            </div>
            {platforms.map((p, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={p.platform}
                  onChange={e => {
                    const next = [...platforms];
                    next[idx] = { ...next[idx], platform: e.target.value };
                    setFormData({ ...formData, bookingPlatforms: next });
                  }}
                  placeholder="Platform"
                  className="col-span-4 px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
                />
                <input
                  type="url"
                  value={p.url}
                  onChange={e => {
                    const next = [...platforms];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setFormData({ ...formData, bookingPlatforms: next });
                  }}
                  placeholder="https://..."
                  className="col-span-7 px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
                />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, bookingPlatforms: platforms.filter((_, i) => i !== idx) })}
                  className="col-span-1 text-navy/40 hover:text-red-500 flex justify-center"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Cover Image URL</label>
            <div className="flex gap-2 mt-1">
              <input type="text" value={formData.imageUrl || ''} onChange={e => setFormData({ ...formData, imageUrl: e.target.value })} className="flex-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
              <button type="button" onClick={() => setMediaTarget('cover')} className="px-4 py-2.5 bg-navy text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                <ImageIcon size={14} /> Library
              </button>
            </div>
            {formData.imageUrl && (
              <img src={formData.imageUrl} alt="Preview" className="mt-2 h-36 w-64 object-cover rounded-xl border border-navy/10" />
            )}
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Gallery Images</label>
              <button type="button" onClick={() => setMediaTarget('gallery')} className="px-3 py-1 bg-navy/10 text-navy rounded-lg text-[11px] font-bold">+ Library</button>
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={galleryInput}
                onChange={e => setGalleryInput(e.target.value)}
                placeholder="Paste gallery image URL..."
                className="flex-1 px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = galleryInput.trim();
                  if (clean && !gallery.includes(clean)) setFormData({ ...formData, gallery: [...gallery, clean] });
                  setGalleryInput('');
                }}
                className="px-4 py-2 bg-safari/10 text-safari rounded-xl text-xs font-bold"
              >
                Add
              </button>
            </div>
            {gallery.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {gallery.map((g, i) => (
                  <div key={`${g}-${i}`} className="relative aspect-square rounded-lg overflow-hidden border border-navy/10">
                    <img src={g} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gallery: gallery.filter((_, idx) => idx !== i) })}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70 block">Organizer Profile</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2 flex gap-2">
                <input
                  type="text"
                  value={formData.organizer?.logo || ''}
                  onChange={e => setFormData({ ...formData, organizer: { ...(formData.organizer || {}), logo: e.target.value } })}
                  placeholder="Organizer Logo URL"
                  className="flex-1 px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
                />
                <button type="button" onClick={() => setMediaTarget('organizer')} className="px-3 py-2 bg-navy text-white rounded-xl text-xs font-bold">Pick</button>
              </div>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={formData.organizer?.rating ?? 4.8}
                onChange={e => setFormData({ ...formData, organizer: { ...(formData.organizer || {}), rating: Number(e.target.value) } })}
                placeholder="Rating"
                className="px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
              />
            </div>
            <textarea
              rows={2}
              value={formData.organizer?.bio || ''}
              onChange={e => setFormData({ ...formData, organizer: { ...(formData.organizer || {}), bio: e.target.value } })}
              placeholder="Organizer bio..."
              className="w-full px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
            <input type="checkbox" checked={Boolean(formData.featured)} onChange={e => setFormData({ ...formData, featured: e.target.checked })} className="w-4 h-4 accent-safari" />
            Featured Event
          </label>
        </div>
      );
    }

    // kind === 'operator'
    const specialties: string[] = formData.specialties || [];
    const languages: string[] = formData.languages || [];
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Operator / Guide Name *</label>
            <input type="text" required value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Title / Credential</label>
            <input type="text" value={formData.title || ''} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy" placeholder="e.g. Certified Bronze Guide" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Type</label>
            <select value={formData.type || 'COMPANY'} onChange={e => setFormData({ ...formData, type: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy">
              <option value="COMPANY">Company / Agency</option>
              <option value="INDIVIDUAL">Individual Guide</option>
              <option value="RESTAURANT">Hospitality Partner</option>
              <option value="CLUB">Club</option>
              <option value="RECREATIONAL">Recreational</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Region</label>
            <input type="text" list="inspector-regions" value={formData.region || ''} onChange={e => setFormData({ ...formData, region: e.target.value })} placeholder="e.g. Nairobi, Coastline" className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Town</label>
            <input type="text" list="inspector-towns" value={formData.town || ''} onChange={e => setFormData({ ...formData, town: e.target.value })} placeholder="e.g. Westlands, Diani" className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Location</label>
            <input type="text" value={formData.location || ''} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Base Price (KES)</label>
              <input type="number" min="0" value={formData.basePrice ?? 15000} onChange={e => setFormData({ ...formData, basePrice: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Rating</label>
              <input type="number" step="0.1" min="0" max="5" value={formData.rating ?? 4.8} onChange={e => setFormData({ ...formData, rating: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Reviews Count</label>
              <input type="number" min="0" value={formData.reviewsCount ?? 0} onChange={e => setFormData({ ...formData, reviewsCount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Trips Completed</label>
              <input type="number" min="0" value={formData.tripsCompleted ?? 0} onChange={e => setFormData({ ...formData, tripsCompleted: Number(e.target.value) })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Email</label>
            <input type="email" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Phone</label>
              <input type="tel" value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">WhatsApp</label>
              <input type="tel" value={formData.whatsapp || ''} onChange={e => setFormData({ ...formData, whatsapp: e.target.value })} className="w-full mt-1 px-3 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Website URL</label>
            <input type="url" value={formData.websiteUrl || ''} onChange={e => setFormData({ ...formData, websiteUrl: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Reservations / Booking URL</label>
            <input type="url" value={formData.bookingLink || ''} onChange={e => setFormData({ ...formData, bookingLink: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Bio</label>
          <textarea rows={3} value={formData.bio || ''} onChange={e => setFormData({ ...formData, bio: e.target.value })} className="w-full mt-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Specialties</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={chipInput}
                onChange={e => setChipInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const s = chipInput.trim();
                    if (s && !specialties.includes(s)) setFormData({ ...formData, specialties: [...specialties, s] });
                    setChipInput('');
                  }
                }}
                placeholder="Add specialty..."
                className="flex-1 px-3 py-2 bg-white border border-navy/10 rounded-xl text-xs text-navy"
              />
              <button type="button" onClick={() => { const s = chipInput.trim(); if (s && !specialties.includes(s)) setFormData({ ...formData, specialties: [...specialties, s] }); setChipInput(''); }} className="px-3 py-2 bg-navy/10 text-navy rounded-xl text-xs font-bold">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {specialties.map(s => (
                <span key={s} className="px-2.5 py-1 bg-safari/10 text-safari rounded-full text-xs font-bold flex items-center gap-1">
                  {s}
                  <button type="button" onClick={() => setFormData({ ...formData, specialties: specialties.filter(x => x !== s) })}><X size={11} /></button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Languages</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={langInput}
                onChange={e => setLangInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const l = langInput.trim();
                    if (l && !languages.includes(l)) setFormData({ ...formData, languages: [...languages, l] });
                    setLangInput('');
                  }
                }}
                placeholder="Add language..."
                className="flex-1 px-3 py-2 bg-white border border-navy/10 rounded-xl text-xs text-navy"
              />
              <button type="button" onClick={() => { const l = langInput.trim(); if (l && !languages.includes(l)) setFormData({ ...formData, languages: [...languages, l] }); setLangInput(''); }} className="px-3 py-2 bg-navy/10 text-navy rounded-xl text-xs font-bold">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {languages.map(l => (
                <span key={l} className="px-2.5 py-1 bg-navy/10 text-navy rounded-full text-xs font-bold flex items-center gap-1">
                  {l}
                  <button type="button" onClick={() => setFormData({ ...formData, languages: languages.filter(x => x !== l) })}><X size={11} /></button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Showcase Image URL</label>
          <div className="flex gap-2 mt-1">
            <input type="text" value={formData.imageUrl || ''} onChange={e => setFormData({ ...formData, imageUrl: e.target.value })} className="flex-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy" />
            <button type="button" onClick={() => setMediaTarget('cover')} className="px-4 py-2.5 bg-navy text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
              <ImageIcon size={14} /> Library
            </button>
          </div>
          {formData.imageUrl && (
            <img src={formData.imageUrl} alt="Preview" className="mt-2 h-36 w-64 object-cover rounded-xl border border-navy/10" />
          )}
        </div>

        <div className="flex flex-wrap gap-6 p-4 bg-white rounded-2xl border border-navy/10">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
            <input
              type="checkbox"
              checked={Boolean(formData.isVerified ?? formData.verified)}
              onChange={e => setFormData({ ...formData, verified: e.target.checked, isVerified: e.target.checked })}
              className="w-4 h-4 accent-safari"
            />
            Verified Partner
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-navy">
            <input
              type="checkbox"
              checked={Boolean(formData.featured)}
              onChange={e => setFormData({ ...formData, featured: e.target.checked })}
              className="w-4 h-4 accent-safari"
            />
            Featured Spotlight
          </label>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-[32px] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-navy/10">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-navy/10 flex flex-wrap items-center justify-between gap-4 bg-cream/40">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${sourceBadge.className}`}>
                {sourceBadge.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-navy/5 text-navy/70 border border-navy/10 inline-flex items-center gap-1">
                <Database size={10} /> {COLLECTION_NAME[kind]}/{record.id}
              </span>
            </div>
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-navy truncate">
              {displayTitle || 'Inspect Record'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-navy/5 p-1 rounded-xl flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMode('inspect')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  mode === 'inspect' ? 'bg-white text-navy shadow-sm' : 'text-navy/60 hover:text-navy'
                }`}
              >
                <Eye size={14} /> Inspect
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  mode === 'edit' ? 'bg-safari text-white shadow-sm' : 'text-navy/60 hover:text-navy'
                }`}
              >
                <Edit3 size={14} /> Edit & Save
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-navy/5 hover:bg-navy/10 flex items-center justify-center text-navy/60 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 sm:p-8 bg-off-white space-y-5">
          {source === 'demo' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-3">
              <span>
                This is a starter demo record currently shown on the public site. Saving changes will promote it directly into Firestore with the exact ID <code className="font-mono font-bold">{record.id}</code> (no duplicates).
              </span>
            </div>
          )}

          {source === 'local' && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs">
              This record came from browser localStorage. Saving will promote it into canonical Firestore and clear the local draft copy.
            </div>
          )}

          {saveSuccess && (
            <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'inspect' ? (
            <>
              {kind === 'place' && renderInspectPlace()}
              {kind === 'event' && renderInspectEvent()}
              {kind === 'operator' && renderInspectOperator()}
            </>
          ) : (
            renderEditForm()
          )}
        </form>

        {/* Footer */}
        <div className="p-5 sm:p-6 border-t border-navy/10 bg-white flex flex-wrap items-center justify-between gap-3">
          <div>
            {onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-red-600">Confirm removal?</span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="px-3.5 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 flex items-center gap-1.5"
                  >
                    {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    Yes, Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-2 border border-navy/15 rounded-xl text-xs font-bold text-navy/70"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-4 h-11 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 size={14} /> Delete Record
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 h-11 border border-navy/15 rounded-xl text-xs font-bold text-navy hover:bg-navy/5"
            >
              Close
            </button>

            {mode === 'inspect' ? (
              <button
                type="button"
                onClick={() => setMode('edit')}
                className="px-6 h-11 bg-safari hover:bg-safari/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
              >
                <Edit3 size={15} /> Edit & Save Record
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-6 h-11 bg-safari hover:bg-safari/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>

      <MediaPicker
        isOpen={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        onSelect={url => {
          if (mediaTarget === 'cover') {
            setFormData((p: any) => ({ ...p, imageUrl: url }));
          } else if (mediaTarget === 'organizer') {
            setFormData((p: any) => ({
              ...p,
              organizer: { ...(p.organizer || {}), logo: url, rating: p.organizer?.rating ?? 4.8 }
            }));
          } else if (mediaTarget === 'gallery') {
            setFormData((p: any) => ({ ...p, gallery: [...(p.gallery || []), url] }));
          }
        }}
      />
    </div>
  );
};

const InfoCard: React.FC<{
  label: string;
  value?: string;
  icon?: React.ReactNode;
  span2?: boolean;
  mono?: boolean;
}> = ({ label, value, icon, span2, mono }) => (
  <div className={`p-3 bg-white rounded-xl border border-navy/10 ${span2 ? 'sm:col-span-2' : ''}`}>
    <span className="text-[10px] font-bold uppercase tracking-wider text-navy/45 flex items-center gap-1 mb-1">
      {icon} {label}
    </span>
    <span className={`text-xs font-semibold text-navy block break-words ${mono ? 'font-mono' : ''}`}>
      {value || '—'}
    </span>
  </div>
);
