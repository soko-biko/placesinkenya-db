import React, { useState, useEffect } from 'react';
import { X, MapPin, Star, ShieldCheck, Languages, MessageCircle, ExternalLink } from 'lucide-react';
import { TourOperator, OperatorType } from '../types';
import { getOperatorWhatsAppUrl, normalizeExternalUrl } from '../utils/links';

interface OperatorDetailModalProps {
  operator: TourOperator;
  onClose: () => void;
}

export const OperatorDetailModal: React.FC<OperatorDetailModalProps> = ({ operator, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'credentials'>('overview');
  const isCompany = operator.type === OperatorType.COMPANY;
  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(operator.name)}&background=0D1B2A&color=fff`;
  const reviewCount = operator.reviewsCount || operator.tripsCompleted || 0;
  const whatsappUrl = getOperatorWhatsAppUrl(operator);
  const reservationsUrl = normalizeExternalUrl(operator.bookingLink || operator.websiteUrl);

  // Lock body scroll while popup is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-6 lg:p-12 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="operator-modal-title"
    >
      <div className="absolute inset-0 bg-navy/95 backdrop-blur-md sm:backdrop-blur-lg" onClick={onClose} />

      <div className="relative bg-white w-full sm:w-[600px] md:w-[640px] lg:w-[640px] h-auto max-h-[calc(100vh-120px)] sm:max-h-[85vh] lg:max-h-[80vh] overflow-hidden rounded-t-[2.5rem] sm:rounded-3xl shadow-[0_0_80px_rgba(0,0,0,0.6)] border border-navy/5 animate-slide-up flex flex-col text-navy">
        {/* ══ SECTION A: IMAGE HERO ZONE ══════════════════════════════════════ */}
        <div className="relative w-full aspect-[16/7] sm:aspect-[16/8] shrink-0 max-h-[25vh] sm:max-h-[30vh]">
          <img
            src={operator.imageUrl || fallbackUrl}
            alt={operator.name}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== fallbackUrl) {
                e.currentTarget.src = fallbackUrl;
              }
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 p-2.5 bg-black/40 backdrop-blur-md hover:bg-safari rounded-full text-white transition-all border border-white/10 active:scale-90 cursor-pointer"
          >
            <X size={16} />
          </button>

          <div className="absolute bottom-4 inset-x-4 flex items-center gap-2 flex-wrap transition-all duration-300 ease-out">
            <span className="bg-safari text-white text-[9px] font-black uppercase tracking-[0.2em] px-3.5 h-6 rounded-full flex items-center shadow-lg max-w-full truncate transition-all duration-300 ease-out">
              {isCompany ? 'Fleet Operator' : operator.title || 'Elite Guide'}
            </span>
            {operator.isVerified && (
              <span className="bg-white/95 backdrop-blur-md text-green-700 border border-green-500/30 px-2.5 h-6 rounded-full flex items-center gap-1 text-[9px] font-black uppercase tracking-wider shadow-sm shrink-0 transition-all duration-300 ease-out">
                <ShieldCheck size={11} className="text-green-600 shrink-0" />
                Verified
              </span>
            )}
          </div>
        </div>

        {/* ══ SECTION B: TITLE & METRICS ZONE ═════════════════════════════ */}
        <div className="px-5 sm:px-6 pt-3.5 pb-2 shrink-0">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2
              id="operator-modal-title"
              className="font-serif font-bold text-[clamp(1.15rem,2.8vw,1.6rem)] leading-snug text-navy line-clamp-1"
            >
              {operator.name}
            </h2>
            <div className="flex items-center gap-1.5 text-safari bg-navy/5 px-2.5 h-6 rounded-full border border-navy/10 shrink-0 text-xs font-bold">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={11}
                    fill={i < Math.floor(operator.rating) ? 'currentColor' : 'none'}
                    className="text-safari"
                  />
                ))}
              </div>
              <span className="text-navy">{operator.rating.toFixed(1)}</span>
              <span className="text-navy/50 font-medium">({reviewCount})</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[clamp(0.72rem,1.8vw,0.85rem)] text-navy/60">
            {operator.location && (
              <span className="flex items-center gap-1">
                <MapPin size={12} className="text-safari" />
                {operator.location}
              </span>
            )}
            {operator.location && operator.languages && operator.languages.length > 0 && <span>•</span>}
            {operator.languages && operator.languages.length > 0 && (
              <span className="flex items-center gap-1 font-semibold text-navy">
                <Languages size={12} className="text-safari" />
                {operator.languages.join(', ')}
              </span>
            )}
          </div>
        </div>

        {/* ══ SECTION C: SCROLLABLE DETAILS ═══════════════════════════════ */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4 no-scrollbar">
          {/* Tabs Selector row */}
          <div className="flex border-b border-navy/10 shrink-0 mb-3 gap-2 sticky top-0 bg-white z-10 pb-2">
            {[
              { id: 'overview', label: 'About Partner' },
              { id: 'credentials', label: 'Rates & Verification' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-1 px-1 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-safari text-safari font-extrabold'
                    : 'border-transparent text-navy/40 hover:text-navy'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-4">
              {operator.bio && (
                <p className="text-[clamp(0.78rem,1.8vw,0.92rem)] text-navy/75 leading-relaxed font-light">
                  {operator.bio}
                </p>
              )}

              {operator.specialties && operator.specialties.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {operator.specialties.map((specialty) => (
                    <span
                      key={specialty}
                      className="text-[9px] font-black bg-navy/5 border border-navy/5 uppercase tracking-widest px-3 h-7 flex items-center rounded-full text-navy/60"
                    >
                      {specialty}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'credentials' && (
            <div className="space-y-3">
              <div className="p-3.5 bg-navy/5 rounded-[20px] flex items-center justify-between gap-3 text-xs">
                <span className="text-[10px] text-navy/50 uppercase font-black tracking-[0.15em]">
                  {isCompany ? 'Rates From' : 'Daily Guide Rate'}
                </span>
                <span className="text-navy text-sm font-bold tracking-tight">
                  Ksh {operator.basePrice.toLocaleString()}
                  {!isCompany && <span className="text-xs font-normal text-navy/50"> / day</span>}
                </span>
              </div>

              <div className="p-3 bg-navy/5 rounded-[20px] flex items-center gap-3 text-navy/60 text-xs leading-normal">
                <ShieldCheck size={18} className="text-safari shrink-0" />
                <p className="text-[10px] uppercase font-bold tracking-wide">
                  {operator.isVerified
                    ? 'Verified Kenyan partner. Connect directly on WhatsApp or reserve on their official website.'
                    : 'Registered partner listing. Contact directly for availability and custom itineraries.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ══ SECTION D: RESERVATIONS AND ACTIONS (BOTTOM STICKY) ════════ */}
        <div className="px-5 sm:px-6 pt-2.5 pb-4.5 sm:pb-5 border-t border-navy/5 bg-white flex flex-col gap-2 shrink-0 shadow-inner z-20">
          <div className="flex items-center justify-between">
            <span className="text-[9px] text-navy/45 uppercase font-black tracking-widest">
              {isCompany ? 'Rates From' : 'Daily Guide Rate'}
            </span>
            <span className="text-navy text-sm sm:text-base font-bold tracking-tight font-sans">
              Ksh {operator.basePrice.toLocaleString()}
              {!isCompany && <span className="text-xs font-normal text-navy/50"> / day</span>}
            </span>
          </div>

          <div className="flex gap-2 sm:gap-2.5 items-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 h-11 px-4 bg-navy hover:bg-navy/90 text-white rounded-full font-black uppercase text-[10px] tracking-wider cursor-pointer active:scale-95 transition-all shadow-sm whitespace-nowrap"
            >
              <MessageCircle size={13} className="text-safari" />
              <span>Contact {isCompany ? 'Operator' : 'Guide'}</span>
            </a>

            <a
              href={reservationsUrl || whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-11 px-4 bg-safari hover:bg-safari/95 text-white rounded-full font-black uppercase text-[10px] tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg whitespace-nowrap"
            >
              <ExternalLink size={12} />
              <span>Book Online</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
