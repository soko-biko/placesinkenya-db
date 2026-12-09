import React, { useState, useEffect } from 'react';
import { Place } from '../types';
import { MediaPicker } from './MediaPicker';
import { KENYA_REGIONS, ALL_SUGGESTED_TOWNS } from '../utils/regions';
import { Image as ImageIcon, MapPin, Tag, DollarSign, Star, Check, X, Loader2, ExternalLink, AlertCircle } from 'lucide-react';

interface PlaceEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (placeData: Partial<Place>) => Promise<void>;
  initialData?: Place | null;
}

export const PLACE_CATEGORIES = [
  'RESTAURANT',
  'ENTERTAINMENT',
  'HANGOUT_SPOTS',
  'OUTDOORS',
  'SAFARI',
  'ADVENTURES',
  'HOTEL',
  'EXPERIENCE',
  'SHOPPING'
];

const buildDefaultPlace = (initialData?: Place | null): Partial<Place> => ({
  name: initialData?.name || '',
  category: initialData?.category || 'OUTDOORS',
  region: initialData?.region || '',
  town: initialData?.town || '',
  location: initialData?.location || '',
  description: initialData?.description || '',
  imageUrl: initialData?.imageUrl || '',
  price: Number(initialData?.price ?? 0),
  rating: Number(initialData?.rating ?? 4.8),
  reviewsCount: Number(initialData?.reviewsCount ?? 0),
  numRatings: Number(initialData?.numRatings ?? 0),
  ownerId: initialData?.ownerId || 'admin',
  bookingLink: initialData?.bookingLink || '',
  isTrending: Boolean(initialData?.isTrending),
  isVerified: initialData?.isVerified ?? true,
  featured: Boolean(initialData?.featured),
  status: initialData?.status || 'PUBLISHED',
  tags: Array.isArray(initialData?.tags) ? initialData.tags : []
});

export const PlaceEditor: React.FC<PlaceEditorProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [formData, setFormData] = useState<Partial<Place>>(() => buildDefaultPlace(initialData));
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData(buildDefaultPlace(initialData));
      setTagInput('');
      setError('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    const cleanTag = tagInput.trim();
    if (!formData.tags?.includes(cleanTag)) {
      setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), cleanTag] }));
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter(t => t !== tagToRemove) || []
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.name?.trim() || !formData.category?.trim() || !formData.location?.trim()) {
      setError('Please fill out all required fields (Name, Category, Location).');
      return;
    }

    setSaving(true);
    try {
      await onSave(formData);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to save place.');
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
              {initialData?.id ? 'Edit Catalogue Item' : 'New Catalogue Item'}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">
                Place Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Maasai Mara Safari Lodge"
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.category || 'OUTDOORS'}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              >
                {PLACE_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Region</label>
              <input
                type="text"
                list="admin-place-regions"
                value={formData.region || ''}
                onChange={e => {
                  const nextRegion = e.target.value;
                  const composed = [formData.town, nextRegion].filter(Boolean).join(', ');
                  setFormData(prev => ({
                    ...prev,
                    region: nextRegion,
                    location: prev.location || composed
                  }));
                }}
                placeholder="e.g. Nairobi, Coastline, Rift Valley"
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
              <datalist id="admin-place-regions">
                {KENYA_REGIONS.map(r => <option key={r.id} value={r.label} />)}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Town Business Is In</label>
              <input
                type="text"
                list="admin-place-towns"
                value={formData.town || ''}
                onChange={e => {
                  const nextTown = e.target.value;
                  const composed = [nextTown, formData.region].filter(Boolean).join(', ');
                  setFormData(prev => ({
                    ...prev,
                    town: nextTown,
                    location: prev.location || composed
                  }));
                }}
                placeholder="e.g. Westlands, Diani, Naivasha"
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
              <datalist id="admin-place-towns">
                {(KENYA_REGIONS.find(r => r.label.toLowerCase() === (formData.region || '').trim().toLowerCase())?.suggestedTowns || ALL_SUGGESTED_TOWNS).map(t => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
                <MapPin size={12} /> Display Location <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.location || ''}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Narok County, Maasai Mara"
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
                  <DollarSign size={12} /> Price (KES)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.price ?? 0}
                  onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
                  <Star size={12} /> Rating (0-5)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={formData.rating ?? 4.8}
                  onChange={e => setFormData({ ...formData, rating: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
                <ExternalLink size={12} /> Direct Booking / Website URL
              </label>
              <input
                type="text"
                value={formData.bookingLink || ''}
                onChange={e => setFormData({ ...formData, bookingLink: e.target.value })}
                placeholder="https://... or https://wa.me/254..."
                className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Reviews Count</label>
                <input
                  type="number"
                  min="0"
                  value={formData.reviewsCount ?? 0}
                  onChange={e => setFormData({ ...formData, reviewsCount: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Owner ID</label>
                <input
                  type="text"
                  value={formData.ownerId || 'admin'}
                  onChange={e => setFormData({ ...formData, ownerId: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Description</label>
            <textarea
              rows={3}
              value={formData.description || ''}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Write a compelling summary highlighting key attractions and experiences..."
              className="w-full px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari resize-none"
            />
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
              <ImageIcon size={12} /> Hero Image URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={formData.imageUrl || ''}
                onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
              <button
                type="button"
                onClick={() => setMediaPickerOpen(true)}
                className="px-4 py-3 bg-navy text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 hover:bg-navy/90 transition-colors shadow"
              >
                <ImageIcon size={16} /> Media Library
              </button>
            </div>
            {formData.imageUrl && (
              <div className="aspect-video w-full max-w-sm rounded-2xl overflow-hidden border border-navy/10 shadow-sm bg-navy/5">
                <img
                  src={formData.imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={e => (e.currentTarget.src = 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?q=80&w=600&auto=format&fit=crop')}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-navy/70 flex items-center gap-1">
              <Tag size={12} /> Searchable Tags
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add a tag and press Enter (e.g. Safari, Wildlife)..."
                className="flex-1 px-4 py-2.5 bg-white border border-navy/10 rounded-xl text-sm text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-5 py-2.5 bg-navy/10 text-navy font-bold text-xs rounded-xl hover:bg-navy/20 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {formData.tags?.map(tag => (
                <span key={tag} className="px-3 py-1 bg-safari/10 text-safari text-xs font-bold rounded-full flex items-center gap-1.5">
                  {tag}
                  <button type="button" onClick={() => handleRemoveTag(tag)} className="hover:text-red-600">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-navy/10 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isTrending || false}
                  onChange={e => setFormData({ ...formData, isTrending: e.target.checked })}
                  className="w-4 h-4 accent-safari"
                />
                <span className="text-xs font-bold text-navy uppercase tracking-wider">Trending</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isVerified ?? true}
                  onChange={e => setFormData({ ...formData, isVerified: e.target.checked })}
                  className="w-4 h-4 accent-safari"
                />
                <span className="text-xs font-bold text-navy uppercase tracking-wider">Verified</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.featured || false}
                  onChange={e => setFormData({ ...formData, featured: e.target.checked })}
                  className="w-4 h-4 accent-safari"
                />
                <span className="text-xs font-bold text-navy uppercase tracking-wider">Featured</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/60">Status:</span>
              <select
                value={formData.status || 'PUBLISHED'}
                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                className="px-3 py-2 bg-off-white border border-navy/10 rounded-xl text-xs font-bold text-navy"
              >
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-navy/10 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 h-12 border border-navy/10 rounded-xl text-xs font-bold text-navy hover:bg-navy/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-8 h-12 bg-safari hover:bg-safari/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20 transition-all"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {initialData?.id ? 'Save Place Changes' : 'Publish Place'}
            </button>
          </div>
        </form>
      </div>

      <MediaPicker
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={url => setFormData(prev => ({ ...prev, imageUrl: url }))}
      />
    </div>
  );
};
