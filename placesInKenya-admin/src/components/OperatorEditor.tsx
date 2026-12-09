import React, { useState, useEffect } from 'react';
import { TourOperator } from '../types';
import { MediaPicker } from './MediaPicker';
import { Image as ImageIcon, Check, X, Loader2, AlertCircle } from 'lucide-react';

interface OperatorEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<TourOperator>) => Promise<void>;
  initialData?: TourOperator | null;
}

const buildDefaultOperator = (initialData?: TourOperator | null): Partial<TourOperator> => ({
  name: initialData?.name || '',
  type: initialData?.type || 'COMPANY',
  title: initialData?.title || '',
  bio: initialData?.bio || '',
  location: initialData?.location || 'Nairobi',
  basePrice: Number(initialData?.basePrice ?? 15000),
  rating: Number(initialData?.rating ?? 4.8),
  reviewsCount: Number(initialData?.reviewsCount ?? 0),
  tripsCompleted: Number(initialData?.tripsCompleted ?? 0),
  imageUrl: initialData?.imageUrl || '',
  verified: initialData?.isVerified ?? initialData?.verified ?? true,
  isVerified: initialData?.isVerified ?? initialData?.verified ?? true,
  featured: Boolean(initialData?.featured),
  email: initialData?.email || '',
  phone: initialData?.phone || '',
  whatsapp: initialData?.whatsapp || initialData?.phone || '',
  websiteUrl: initialData?.websiteUrl || '',
  bookingLink: initialData?.bookingLink || '',
  specialties: Array.isArray(initialData?.specialties) ? initialData.specialties : [],
  languages: Array.isArray(initialData?.languages) ? initialData.languages : []
});

export const OperatorEditor: React.FC<OperatorEditorProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [formData, setFormData] = useState<Partial<TourOperator>>(() => buildDefaultOperator(initialData));
  const [specialtyInput, setSpecialtyInput] = useState('');
  const [languageInput, setLanguageInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData(buildDefaultOperator(initialData));
      setSpecialtyInput('');
      setLanguageInput('');
      setError('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const addSpecialty = () => {
    const clean = specialtyInput.trim();
    if (!clean) return;
    if (!formData.specialties?.includes(clean)) {
      setFormData(prev => ({ ...prev, specialties: [...(prev.specialties || []), clean] }));
    }
    setSpecialtyInput('');
  };

  const addLanguage = () => {
    const clean = languageInput.trim();
    if (!clean) return;
    if (!formData.languages?.includes(clean)) {
      setFormData(prev => ({ ...prev, languages: [...(prev.languages || []), clean] }));
    }
    setLanguageInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.name?.trim()) {
      setError('Operator or Guide Name is required.');
      return;
    }

    setSaving(true);
    try {
      const verifiedVal = Boolean(formData.verified ?? formData.isVerified ?? true);
      await onSave({
        ...formData,
        verified: verifiedVal,
        isVerified: verifiedVal,
        whatsapp: formData.whatsapp || formData.phone || '',
        bookingLink: formData.bookingLink || formData.websiteUrl || ''
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to save tour operator.');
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
              {initialData?.id ? 'Edit Tour Operator / Guide' : 'New Tour Operator / Guide'}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Company / Guide Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="e.g. Great Rift Safaris"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Title / Credential Badge</label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="e.g. Certified Bronze Guide (KPSGA)"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Type</label>
                <select
                  value={formData.type || 'COMPANY'}
                  onChange={e => setFormData({ ...formData, type: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                >
                  <option value="COMPANY">Company / Agency</option>
                  <option value="INDIVIDUAL">Individual Guide</option>
                  <option value="RESTAURANT">Hospitality Partner</option>
                  <option value="CLUB">Club</option>
                  <option value="RECREATIONAL">Recreational</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Location</label>
                <input
                  type="text"
                  value={formData.location || ''}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Nairobi"
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Base Price (KES)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.basePrice ?? 15000}
                  onChange={e => setFormData({ ...formData, basePrice: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Rating (0-5)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={formData.rating ?? 4.8}
                  onChange={e => setFormData({ ...formData, rating: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Email Address</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="contact@operator.co.ke"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone || ''}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="+254 700 000 000"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">WhatsApp Number</label>
                <input
                  type="tel"
                  value={formData.whatsapp || ''}
                  onChange={e => setFormData({ ...formData, whatsapp: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="+254 700 000 000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Website URL</label>
                <input
                  type="url"
                  value={formData.websiteUrl || ''}
                  onChange={e => setFormData({ ...formData, websiteUrl: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="https://vendorwebsite.com"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Reviews</label>
                <input
                  type="number"
                  min="0"
                  value={formData.reviewsCount ?? 0}
                  onChange={e => setFormData({ ...formData, reviewsCount: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Trips Done</label>
                <input
                  type="number"
                  min="0"
                  value={formData.tripsCompleted ?? 0}
                  onChange={e => setFormData({ ...formData, tripsCompleted: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Website Reservations Page URL (Book Online)</label>
              <input
                type="url"
                value={formData.bookingLink || ''}
                onChange={e => setFormData({ ...formData, bookingLink: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                placeholder="https://vendorwebsite.com/reservations"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Specialties</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={specialtyInput}
                    onChange={e => setSpecialtyInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSpecialty();
                      }
                    }}
                    placeholder="e.g. Luxury Safari"
                    className="flex-1 px-3 py-2 bg-white border border-navy/10 rounded-xl text-xs text-navy"
                  />
                  <button type="button" onClick={addSpecialty} className="px-3 py-2 bg-navy/10 text-navy rounded-xl text-xs font-bold">Add</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formData.specialties?.map(s => (
                    <span key={s} className="px-2.5 py-1 bg-safari/10 text-safari text-[11px] font-bold rounded-full flex items-center gap-1">
                      {s}
                      <button type="button" onClick={() => setFormData(p => ({ ...p, specialties: p.specialties?.filter(x => x !== s) }))}><X size={11} /></button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Languages</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={languageInput}
                    onChange={e => setLanguageInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLanguage();
                      }
                    }}
                    placeholder="e.g. English, Swahili"
                    className="flex-1 px-3 py-2 bg-white border border-navy/10 rounded-xl text-xs text-navy"
                  />
                  <button type="button" onClick={addLanguage} className="px-3 py-2 bg-navy/10 text-navy rounded-xl text-xs font-bold">Add</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formData.languages?.map(lang => (
                    <span key={lang} className="px-2.5 py-1 bg-navy/10 text-navy text-[11px] font-bold rounded-full flex items-center gap-1">
                      {lang}
                      <button type="button" onClick={() => setFormData(p => ({ ...p, languages: p.languages?.filter(x => x !== lang) }))}><X size={11} /></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Bio / Description</label>
              <textarea
                rows={3}
                value={formData.bio || ''}
                onChange={e => setFormData({ ...formData, bio: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-navy/70">Logo / Showcase Image URL</label>
              <div className="flex flex-col sm:flex-row gap-2 mt-1">
                <input
                  type="text"
                  value={formData.imageUrl || ''}
                  onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="flex-1 px-4 py-3 bg-white border border-navy/10 rounded-xl text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-safari"
                  placeholder="https://..."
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

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.verified ?? true}
                  onChange={e => setFormData({ ...formData, verified: e.target.checked, isVerified: e.target.checked })}
                  className="w-4 h-4 accent-safari"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-navy">Verified Partner</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.featured)}
                  onChange={e => setFormData({ ...formData, featured: e.target.checked })}
                  className="w-4 h-4 accent-safari"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-navy">Featured Spotlight</span>
              </label>
            </div>
          </div>

          <div className="pt-6 border-t border-navy/10 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 h-12 border border-navy/10 rounded-xl text-xs font-bold text-navy">Cancel</button>
            <button type="submit" disabled={saving} className="px-8 h-12 bg-safari text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-safari/20">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save Operator
            </button>
          </div>
        </form>
      </div>

      <MediaPicker isOpen={mediaPickerOpen} onClose={() => setMediaPickerOpen(false)} onSelect={url => setFormData(p => ({ ...p, imageUrl: url }))} />
    </div>
  );
};
