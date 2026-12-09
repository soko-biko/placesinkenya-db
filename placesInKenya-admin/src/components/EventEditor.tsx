import React, { useState, useEffect } from 'react';
import { BookingPlatformLink, Event } from '../types';
import { MediaPicker } from './MediaPicker';
import { Image as ImageIcon, Plus, Trash2, Check, X, Loader2, AlertCircle } from 'lucide-react';

interface EventEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Event>) => Promise<void>;
  initialData?: Event | null;
}

const buildDefaultEvent = (initialData?: Event | null): Partial<Event> => {
  const initialPlatforms: BookingPlatformLink[] =
    initialData?.bookingPlatforms && initialData.bookingPlatforms.length > 0
      ? initialData.bookingPlatforms
      : initialData?.bookingLink
        ? [{ platform: 'Website', url: initialData.bookingLink }]
        : [{ platform: 'Website', url: '' }];

  return {
    title: initialData?.title || '',
    category: initialData?.category || 'CULTURE',
    description: initialData?.description || '',
    location: initialData?.location || 'Nairobi, Kenya',
    date: initialData?.date ? String(initialData.date).split('T')[0] : new Date().toISOString().split('T')[0],
    time: initialData?.time || '',
    price: Number(initialData?.price ?? 0),
    imageUrl: initialData?.imageUrl || '',
    providerId: initialData?.providerId || 'admin',
    providerName: initialData?.providerName || 'Places in Kenya Official',
    totalCapacity: Number(initialData?.totalCapacity ?? 100),
    bookedCapacity: Number(initialData?.bookedCapacity ?? 0),
    registrations: Number(initialData?.registrations ?? initialData?.bookedCapacity ?? 0),
    interestedCount: Number(initialData?.interestedCount ?? 0),
    mapsLink: initialData?.mapsLink || '',
    featured: Boolean(initialData?.featured),
    status: initialData?.status || 'PUBLISHED',
    bookingLink: initialData?.bookingLink || '',
    bookingPlatforms: initialPlatforms,
    gallery: Array.isArray(initialData?.gallery) ? initialData.gallery : [],
    organizer: initialData?.organizer || {
      logo: '',
      bio: '',
      rating: 4.8
    }
  };
};

export const EventEditor: React.FC<EventEditorProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [formData, setFormData] = useState<Partial<Event>>(() => buildDefaultEvent(initialData));
  const [galleryInput, setGalleryInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mediaTarget, setMediaTarget] = useState<'cover' | 'organizer' | 'gallery' | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(buildDefaultEvent(initialData));
      setGalleryInput('');
      setError('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const platforms = formData.bookingPlatforms || [{ platform: 'Website', url: '' }];
  const gallery = formData.gallery || [];

  const handleAddGalleryUrl = () => {
    const clean = galleryInput.trim();
    if (!clean) return;
    if (!gallery.includes(clean)) {
      setFormData(prev => ({ ...prev, gallery: [...(prev.gallery || []), clean] }));
    }
    setGalleryInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.title?.trim() || !formData.date) {
      setError('Event Title and Date are required.');
      return;
    }

    const cleanPlatforms = platforms
      .map(p => ({ platform: p.platform.trim() || 'Booking Link', url: p.url.trim() }))
      .filter(p => p.url.length > 0);
    const primaryBookingLink = cleanPlatforms[0]?.url || formData.bookingLink || '';

    const hasOrganizerData = Boolean(
      formData.organizer?.logo?.trim() || formData.organizer?.bio?.trim()
    );

    setSaving(true);
    try {
      await onSave({
        ...formData,
        bookingPlatforms: cleanPlatforms,
        bookingLink: primaryBookingLink,
        organizer: hasOrganizerData
          ? {
              logo: formData.organizer?.logo?.trim() || '',
              bio: formData.organizer?.bio?.trim() || '',
              rating: Number(formData.organizer?.rating ?? 4.8)
            }
          : undefined
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-[32px] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-navy/10">
        <div className="p-6 border-b border-navy/10 flex items-center justify-between bg-cream/30">
          <div>
            <h3 className="font-serif font-bold text-2xl text-navy">
              {initialData?.id ? 'Edit Event' : 'New Event / Experience'}
            </h3>
            {initialData?.id && (
              <p className="text-[11px] font-mono text-navy/50 mt-0.5">ID: {initialData.id}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-navy/5 hover:bg-navy/10 flex items-center justify-center text-navy/60 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-off-white">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Event Title *</label>
              <input
                type="text"
                required
                value={formData.title || ''}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                placeholder="e.g. Kenya International Jazz Safari 2026"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Date *</label>
                <input
                  type="date"
                  required
                  value={formData.date || ''}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Time</label>
                <input
                  type="text"
                  value={formData.time || ''}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                  placeholder="e.g. 09:00 AM - 06:00 PM"
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Category</label>
                <input
                  type="text"
                  value={formData.category || ''}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="e.g. ADVENTURES, FOOD_DRINK, CULTURE"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Location</label>
                <input
                  type="text"
                  value={formData.location || ''}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="e.g. Carnivore Grounds, Nairobi"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Google Maps Link</label>
                <input
                  type="text"
                  value={formData.mapsLink || ''}
                  onChange={e => setFormData({ ...formData, mapsLink: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="https://maps.app.goo.gl/..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Ticket Price (KES)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.price ?? 0}
                  onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Total Capacity</label>
                <input
                  type="number"
                  min="0"
                  value={formData.totalCapacity ?? 100}
                  onChange={e => setFormData({ ...formData, totalCapacity: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Booked Capacity</label>
                <input
                  type="number"
                  min="0"
                  value={formData.bookedCapacity ?? 0}
                  onChange={e => setFormData({ ...formData, bookedCapacity: Number(e.target.value), registrations: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Interested</label>
                <input
                  type="number"
                  min="0"
                  value={formData.interestedCount ?? 0}
                  onChange={e => setFormData({ ...formData, interestedCount: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Organizer / Host</label>
                <input
                  type="text"
                  value={formData.providerName || ''}
                  onChange={e => setFormData({ ...formData, providerName: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Provider ID</label>
                <input
                  type="text"
                  value={formData.providerId || ''}
                  onChange={e => setFormData({ ...formData, providerId: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Status</label>
                <select
                  value={formData.status || 'PUBLISHED'}
                  onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Description</label>
              <textarea
                rows={3}
                value={formData.description || ''}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
            </div>

            {/* Organizer Details */}
            <div className="p-4 bg-white border border-navy/10 rounded-2xl space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70 block">Organizer Profile</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 flex gap-2">
                  <input
                    type="text"
                    value={formData.organizer?.logo || ''}
                    onChange={e => setFormData({
                      ...formData,
                      organizer: { logo: e.target.value, bio: formData.organizer?.bio || '', rating: formData.organizer?.rating ?? 4.8 }
                    })}
                    placeholder="Organizer Logo URL"
                    className="flex-1 px-3 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaTarget('organizer')}
                    className="px-3 py-2.5 bg-navy text-white rounded-xl text-[11px] font-bold shrink-0"
                  >
                    Pick
                  </button>
                </div>
                <div>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={formData.organizer?.rating ?? 4.8}
                    onChange={e => setFormData({
                      ...formData,
                      organizer: { logo: formData.organizer?.logo || '', bio: formData.organizer?.bio || '', rating: Number(e.target.value) }
                    })}
                    placeholder="Organizer Rating"
                    className="w-full px-3 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={formData.organizer?.bio || ''}
                onChange={e => setFormData({
                  ...formData,
                  organizer: { logo: formData.organizer?.logo || '', bio: e.target.value, rating: formData.organizer?.rating ?? 4.8 }
                })}
                placeholder="Organizer bio..."
                className="w-full px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy resize-none"
              />
            </div>

            {/* Booking Platform Links */}
            <div className="p-4 bg-white border border-navy/10 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-navy/70 block">Booking Platform Links</label>
                  <p className="text-[11px] text-navy/50">Add ticketing platforms (Website, Mtickets, Ticketsasa, Eventbrite, Madfun, HustleSasa, Mookh, WhatsApp).</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(p => ({
                    ...p,
                    bookingPlatforms: [...(p.bookingPlatforms || []), { platform: 'Ticketsasa', url: '' }]
                  }))}
                  className="px-3 py-1.5 bg-safari/10 text-safari hover:bg-safari hover:text-white rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors shrink-0"
                >
                  <Plus size={14} /> Add Platform
                </button>
              </div>

              <div className="space-y-2.5">
                {platforms.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <input
                        type="text"
                        list="admin-editor-platform-presets"
                        value={item.platform}
                        onChange={e => {
                          const updated = [...platforms];
                          updated[idx] = { ...updated[idx], platform: e.target.value };
                          setFormData({ ...formData, bookingPlatforms: updated });
                        }}
                        placeholder="Platform"
                        className="w-full px-3 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                      />
                    </div>
                    <div className="col-span-7">
                      <input
                        type="url"
                        value={item.url}
                        onChange={e => {
                          const updated = [...platforms];
                          updated[idx] = { ...updated[idx], url: e.target.value };
                          setFormData({
                            ...formData,
                            bookingPlatforms: updated,
                            bookingLink: idx === 0 ? e.target.value : formData.bookingLink
                          });
                        }}
                        placeholder="https://tickets.platform.co.ke/event"
                        className="w-full px-3 py-2.5 bg-off-white border border-navy/10 rounded-xl text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
                      {platforms.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData,
                            bookingPlatforms: platforms.filter((_, i) => i !== idx)
                          })}
                          className="p-2 text-navy/40 hover:text-red-500 transition-colors"
                          title="Remove platform"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <datalist id="admin-editor-platform-presets">
                <option value="Website" />
                <option value="Mtickets" />
                <option value="Ticketsasa" />
                <option value="Eventbrite" />
                <option value="Madfun" />
                <option value="HustleSasa" />
                <option value="Mookh" />
                <option value="WhatsApp" />
              </datalist>
            </div>

            {/* Cover Image */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Event Poster Image URL</label>
              <div className="flex flex-col sm:flex-row gap-2 mt-1">
                <input
                  type="text"
                  value={formData.imageUrl || ''}
                  onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
                <button
                  type="button"
                  onClick={() => setMediaTarget('cover')}
                  className="px-4 py-3 bg-navy text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 hover:bg-navy/90 transition-colors shadow"
                >
                  <ImageIcon size={16} /> Media Library
                </button>
              </div>
              {formData.imageUrl && (
                <div className="mt-3 aspect-video w-full max-w-sm rounded-2xl overflow-hidden border border-navy/10 shadow-sm bg-navy/5">
                  <img
                    src={formData.imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={e => (e.currentTarget.src = 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?q=80&w=600&auto=format&fit=crop')}
                  />
                </div>
              )}
            </div>

            {/* Gallery Images */}
            <div className="p-4 bg-white border border-navy/10 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Event Gallery Images</label>
                <button
                  type="button"
                  onClick={() => setMediaTarget('gallery')}
                  className="px-3 py-1.5 bg-navy/10 text-navy rounded-lg text-[11px] font-bold uppercase tracking-wider hover:bg-navy hover:text-white transition-colors"
                >
                  + From Library
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={galleryInput}
                  onChange={e => setGalleryInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddGalleryUrl();
                    }
                  }}
                  placeholder="Paste additional image URL..."
                  className="flex-1 px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs text-navy"
                />
                <button type="button" onClick={handleAddGalleryUrl} className="px-4 py-2 bg-safari/10 text-safari font-bold text-xs rounded-xl">
                  Add Photo
                </button>
              </div>
              {gallery.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                  {gallery.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative aspect-square rounded-xl overflow-hidden border border-navy/10 group">
                      <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, gallery: gallery.filter((_, i) => i !== idx) }))}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center opacity-80 group-hover:opacity-100"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formData.featured)}
                onChange={e => setFormData({ ...formData, featured: e.target.checked })}
                className="w-4 h-4 accent-safari"
              />
              <span className="text-xs font-bold uppercase tracking-wider text-navy">Featured Event</span>
            </label>
          </div>

          <div className="pt-6 border-t border-navy/10 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 h-12 border border-navy/10 rounded-xl text-xs font-bold text-navy">Cancel</button>
            <button type="submit" disabled={saving} className="px-8 h-12 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save Event
            </button>
          </div>
        </form>
      </div>

      <MediaPicker
        isOpen={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        onSelect={url => {
          if (mediaTarget === 'cover') {
            setFormData(p => ({ ...p, imageUrl: url }));
          } else if (mediaTarget === 'organizer') {
            setFormData(p => ({
              ...p,
              organizer: { logo: url, bio: p.organizer?.bio || '', rating: p.organizer?.rating ?? 4.8 }
            }));
          } else if (mediaTarget === 'gallery') {
            setFormData(p => ({ ...p, gallery: [...(p.gallery || []), url] }));
          }
        }}
      />
    </div>
  );
};
