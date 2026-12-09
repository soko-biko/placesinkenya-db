import React, { useState, useEffect } from 'react';
import { X, MapPin, Star, Users, PlusCircle, ExternalLink, Clock, MessageCircle, CheckCircle2, Calendar } from 'lucide-react';
import { Place, TourOperator, OperatorType, SavedItem } from '../types';
import { motion } from 'motion/react';
import { getOperatorWhatsAppUrl } from '../utils/links';

interface PlaceDetailModalProps {
  place: Place;
  onClose: () => void;
  onAddToTrip: (place: Place, date?: string) => void;
  onExploreOperators: (tags: string[]) => void;
  onAddReview: (rating: number, comment: string, placeId: string) => void;
  savedItem?: SavedItem;
  operators: TourOperator[];
}

export const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({ 
  place, 
  onClose, 
  onAddToTrip, 
  onExploreOperators, 
  onAddReview, 
  savedItem, 
  operators 
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'guides' | 'reviews'>('overview');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [plannedDate, setPlannedDate] = useState<string>('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const isSaved = !!savedItem;
  const isCompleted = savedItem?.completed;

  // Lock body scroll while popup is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmitReview = () => {
    if (comment.trim()) {
      onAddReview(rating, comment, place.id);
      setShowReviewForm(false);
      setComment('');
    }
  };

  const placeCity = place.location?.split(',')[0]?.trim().toLowerCase() || '';
  const placeCategoryWord = place.category?.toLowerCase().replace('_', ' ') || '';
  const matchedOperators = operators.filter((o) => {
    const matchesLocation = placeCity && o.location?.toLowerCase().includes(placeCity);
    const matchesTags = o.specialties?.some((s) =>
      place.tags?.some((t) => s.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(s.toLowerCase())) ||
      (placeCategoryWord && s.toLowerCase().includes(placeCategoryWord))
    );
    return matchesLocation || matchesTags;
  });

  const safariOperators = matchedOperators.length > 0
    ? matchedOperators
    : operators.filter(o => o.specialties?.includes('Safari') || o.type === OperatorType.COMPANY || o.type === OperatorType.INDIVIDUAL);

  return (
    // ── Overlay: Dark blurred layout background matching EventDetailModal ──
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-6 lg:p-12 overflow-hidden">
      <div className="absolute inset-0 bg-navy/95 backdrop-blur-md sm:backdrop-blur-lg" onClick={onClose}></div>
      
      {/* ── Modal Main Frame ── */}
      <div className="relative bg-white w-full sm:w-[600px] md:w-[640px] lg:w-[640px] h-auto max-h-[calc(100vh-120px)] sm:max-h-[85vh] lg:max-h-[80vh] overflow-hidden rounded-t-[2.5rem] sm:rounded-3xl shadow-[0_0_80px_rgba(0,0,0,0.6)] border border-navy/5 animate-slide-up flex flex-col text-navy">
        
        {/* ══ SECTION A: IMAGE HERO ZONE ══════════════════════════════════════ */}
        <div className="relative w-full aspect-[16/7] sm:aspect-[16/8] shrink-0 max-h-[25vh] sm:max-h-[30vh]">
          <img 
            src={place.imageUrl || '/placeholder.jpg'} 
            alt={place.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent"></div>
          
          {/* Close button top right */}
          <button 
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 p-2.5 bg-black/40 backdrop-blur-md hover:bg-safari rounded-full text-white transition-all border border-white/10 active:scale-90 cursor-pointer"
          >
            <X size={16} />
          </button>

          {/* Category Badge on the bottom left of the image */}
          {place.category && (
            <div className="absolute bottom-4 left-4 flex gap-2">
              <span className="bg-safari text-white text-[9px] font-black uppercase tracking-[0.2em] px-3.5 h-6 rounded-full flex items-center shadow-lg">
                {place.category.replace('_', ' ')}
              </span>
            </div>
          )}
        </div>

        {/* ══ SECTION B: TITLE & METRICS ZONE ═════════════════════════════ */}
        <div className="px-5 sm:px-6 pt-3.5 pb-2 shrink-0">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-serif font-bold text-[clamp(1.15rem,2.8vw,1.6rem)] leading-snug text-navy line-clamp-1">
              {place.name}
            </h2>
            <div className="flex items-center gap-1.5 text-safari bg-navy/5 px-2.5 h-6 rounded-full border border-navy/10 shrink-0 text-xs font-bold">
              <Star size={12} fill="currentColor" />
              <span className="text-navy">{place.rating}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[clamp(0.72rem,1.8vw,0.85rem)] text-navy/60">
            <span className="flex items-center gap-1">
              <MapPin size={12} className="text-safari" />
              {place.location}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-semibold text-navy">
              <Clock size={12} className="text-safari" />
              7AM - 6PM Best Time
            </span>
            <span>•</span>
            <span className="text-safari font-semibold">Family Friendly</span>
          </div>
        </div>

        {/* ══ SECTION C: SCROLLABLE EXPERIENCE PORTAL ── */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4 no-scrollbar">
          
          {/* Tabs Selector row */}
          <div className="flex border-b border-navy/10 shrink-0 mb-3 gap-2 sticky top-0 bg-white z-10 pb-2">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'guides', label: 'Guides' },
              { id: 'reviews', label: 'Reviews' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id !== 'reviews') setShowReviewForm(false);
                }}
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

          {/* Dynamic Tab Panel Content */}
          <div className="space-y-4">
            {activeTab === 'overview' && (
              <div className="space-y-3">
                <p className="text-[clamp(0.78rem,1.8vw,0.92rem)] text-navy/75 leading-relaxed font-light">
                  {place.description}
                </p>
                
                {/* Information Chips */}
                <div className="flex flex-wrap gap-2 pt-2 transition-all duration-300 ease-out">
                  <span className="text-[9px] font-black bg-navy/5 border border-navy/5 uppercase tracking-widest px-3 h-7 flex items-center rounded-full text-navy/60 transition-all duration-300 ease-out">
                    Entry: {place.price && place.price > 0 ? `Ksh ${place.price.toLocaleString()}` : 'Free Entrance'}
                  </span>
                  {place.tags?.slice(0, 3).map(tag => (
                    <span key={tag} className="text-[9px] font-black bg-navy/5 border border-navy/5 uppercase tracking-widest px-3 h-7 flex items-center rounded-full text-navy/60 transition-all duration-300 ease-out">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'guides' && (
              <div className="space-y-3 flex flex-col justify-start">
                <p className="text-[10px] text-navy/50 font-black uppercase tracking-[0.15em]">
                  Verified Local Partners
                </p>
                <div className="space-y-2.5">
                  {safariOperators.slice(0, 4).map(op => {
                    const whatsappHref = getOperatorWhatsAppUrl(
                      op,
                      `Hi ${op.name}, I found you under ${place.name} on PlacesInKenya and would like to inquire about a guided experience.`
                    );
                    return (
                      <div key={op.id} className="bg-navy/5 p-3.5 rounded-[24px] border border-navy/5 flex flex-wrap items-center justify-between gap-3 transition-all duration-300 ease-out">
                        <div className="flex items-center gap-3 min-w-0">
                          {op.imageUrl ? (
                            <img
                              src={op.imageUrl}
                              alt={op.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-md shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-safari flex items-center justify-center font-black text-sm text-white border-2 border-white shadow-md shrink-0">
                              {op.name[0]}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-serif font-bold text-xs text-navy truncate">{op.name}</p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-navy/60 mt-0.5">
                              <Star size={10} fill="currentColor" className="text-safari shrink-0" />
                              <span className="truncate">{op.rating} • From Ksh {op.basePrice.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>

                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 h-9 px-3.5 bg-safari hover:bg-safari/95 text-white rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all duration-300 ease-out shadow-sm whitespace-nowrap"
                          title={`Message ${op.name} on WhatsApp`}
                        >
                          <MessageCircle size={12} />
                          <span>Contact Operator</span>
                        </a>
                      </div>
                    );
                  })}
                  {safariOperators.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-navy/10 p-3 text-center text-xs text-navy/35 italic">
                      No direct partners matched. Click below to browse registered guides.
                    </div>
                  )}
                </div>
                
                <button 
                  onClick={() => onExploreOperators(place.tags || [])}
                  className="w-full h-10 bg-navy/5 hover:bg-navy/10 text-navy rounded-full border border-navy/10 text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Users size={12} className="text-safari" />
                  <span>Contact Registered Guides</span>
                </button>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-4">
                {!showReviewForm ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between shrink-0">
                      <p className="text-[10px] text-navy/50 font-black uppercase tracking-[0.15em]">
                        Guest Book Logs
                      </p>
                      {isSaved && isCompleted ? (
                        <button 
                          onClick={() => setShowReviewForm(true)}
                          className="text-[9px] font-black uppercase text-safari hover:underline cursor-pointer"
                        >
                          + Write Review
                        </button>
                      ) : (
                        <span className="text-[8px] text-navy/40 italic uppercase tracking-wider">
                          Save as Completed to Comment
                        </span>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      <div className="p-3.5 bg-navy/5 gap-2 rounded-[24px] flex flex-col">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-serif font-bold text-navy">Maina W.</span>
                          <span className="text-safari flex gap-0.5 shrink-0"><Star size={10} fill="currentColor" /><Star size={10} fill="currentColor" /><Star size={10} fill="currentColor" /></span>
                        </div>
                        <p className="text-xs text-navy/65 leading-normal italic">
                          "An absolutely incredible experience. The views were completely breathtaking and we had great local assistance."
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 flex flex-col">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1 shrink-0">
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star 
                            key={i} 
                            size={16} 
                            className={`${i <= rating ? 'text-safari fill-safari' : 'text-navy/20'} cursor-pointer hover:scale-110 transition-transform`} 
                            onClick={() => setRating(i)}
                          />
                        ))}
                      </div>
                      <button 
                        onClick={() => setShowReviewForm(false)}
                        className="text-[9px] font-black uppercase text-navy/40 hover:text-navy cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    
                    <textarea 
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full h-20 bg-navy/5 border border-navy/10 rounded-2xl p-3 text-xs focus:ring-1 focus:ring-safari outline-none transition-all placeholder:text-navy/35 resize-none text-navy"
                      placeholder="Detail your experience for other travellers..."
                    />
                    
                    <button 
                      onClick={handleSubmitReview}
                      disabled={!comment.trim()}
                      className="w-full h-10 bg-safari text-white rounded-full font-black uppercase text-[9px] tracking-widest hover:bg-safari/95 transition-all disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle size={11} />
                      <span>Submit Review Dossier</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ══ SECTION D: RESERVATIONS AND ACTIONS (BOTTOM STICKY) ═════ */}
        <div className="px-5 sm:px-6 pt-2.5 pb-4.5 sm:pb-5 border-t border-navy/5 bg-white flex flex-col gap-2 shrink-0 shadow-inner z-20">
          
          {showSuccess && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-2.5 text-green-700 mb-1"
            >
              <CheckCircle2 size={16} className="text-green-600 shrink-0" />
              <div className="flex-1 min-w-0 text-left">
                <p className="text-[11px] font-bold">Successfully booked!</p>
                <p className="text-[9.5px] text-green-600/80">Added to your My Kenya library. Complete details via the booking link.</p>
              </div>
            </motion.div>
          )}

          {/* Quick Schedule Date Row (rendered only if not saved yet) */}
          {!isSaved && (
            <div className="flex items-center gap-2 justify-between">
              <span className="text-[9px] font-black uppercase tracking-widest text-navy/45 flex items-center gap-1.5 leading-none">
                <Calendar size={11} className="text-safari" /> Planned Visit Date:
              </span>
              <input 
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="bg-navy/5 border border-navy/10 rounded-full px-3 h-7 text-[10px] font-semibold focus:ring-1 focus:ring-safari outline-none transition-all text-navy w-32 shrink-0"
              />
            </div>
          )}

          {/* Action Row Buttons */}
          <div className="flex gap-2 sm:gap-2.5 items-center">
            
            {/* Primary Action Button: Add to Planner */}
            <button 
              onClick={() => {
                onAddToTrip(place, plannedDate);
                setShowSuccess(true);
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 h-11 px-4 ${
                isSaved 
                  ? 'bg-green-500/15 text-green-700 border border-green-500/30' 
                  : 'bg-safari hover:bg-safari/95 text-white shadow-lg'
              } rounded-full font-black uppercase text-[10px] tracking-wider cursor-pointer active:scale-95 transition-all whitespace-nowrap`}
            >
              {isSaved ? <CheckCircle2 size={13} /> : <PlusCircle size={13} />}
              <span>{isSaved ? 'Scheduled in Trip' : 'Add to Trip'}</span>
            </button>

            {/* Link Action: Reserve Now */}
            <a 
              href={place.bookingLink || 'https://wa.me/254700000000'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onAddToTrip(place, plannedDate || new Date().toISOString().split('T')[0]);
                setShowSuccess(true);
              }}
              className="flex-1 h-11 px-4 bg-navy hover:bg-navy/90 text-white rounded-full font-black uppercase text-[10px] tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm whitespace-nowrap"
            >
              <ExternalLink size={12} />
              <span>Book Pass</span>
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};
