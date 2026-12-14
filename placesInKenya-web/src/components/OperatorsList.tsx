import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { TourOperator, OperatorType } from '../types';
import { Search, Star, ShieldCheck, SlidersHorizontal, Check, ChevronDown, X } from 'lucide-react';
import { motion } from 'motion/react';
import { OperatorDetailModal } from './OperatorDetailModal';
import { useSiteSettings } from '../hooks/useFirestore';

interface OperatorsListProps {
  operators: TourOperator[];
  initialSpecialties?: string[];
}

interface IconOperatorCardProps {
  operator: TourOperator;
  onSelect: (operator: TourOperator) => void;
}

const IconOperatorCard: React.FC<IconOperatorCardProps> = React.memo(({ operator, onSelect }) => {
  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(operator.name)}&background=0D1B2A&color=fff`;
  const numericRating = Number(operator.rating);
  const displayRating = (Number.isFinite(numericRating) && numericRating > 0 ? numericRating : 5).toFixed(1);

  return (
    <button
      type="button"
      onClick={() => onSelect(operator)}
      className="bg-white rounded-2xl overflow-hidden border border-navy/5 shadow-sm hover:shadow-md hover:-translate-y-[2px] transition-all duration-300 ease-out flex flex-col h-full group cursor-pointer text-center w-full"
    >
      <div className="relative w-full aspect-square overflow-hidden shrink-0 bg-navy/5">
        <img
          src={operator.imageUrl || fallbackUrl}
          alt={operator.name}
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== fallbackUrl) e.currentTarget.src = fallbackUrl;
          }}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
        />
      </div>
      <div className="p-2.5 sm:p-3 text-center flex flex-col items-center justify-center gap-1.5 flex-1 w-full min-w-0">
        <h3 className="text-xs sm:text-sm md:text-base font-serif font-bold text-navy truncate w-full group-hover:text-safari transition-colors">
          {operator.name}
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
          <span className="inline-flex items-center gap-1 bg-navy/5 text-navy px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border border-navy/5 shrink-0">
            <Star size={10} fill="currentColor" className="text-safari shrink-0" />
            <span>{displayRating}</span>
          </span>
          {operator.isVerified && (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-500/25 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider shrink-0">
              <ShieldCheck size={10} className="text-emerald-600 shrink-0" />
              <span>Verified</span>
            </span>
          )}
        </div>
      </div>
    </button>
  );
});

IconOperatorCard.displayName = 'IconOperatorCard';

export const OperatorsList: React.FC<OperatorsListProps> = ({ operators, initialSpecialties = [] }) => {
  const { settings } = useSiteSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>(initialSpecialties);
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [isSpecialtyMenuOpen, setIsSpecialtyMenuOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [activeTab, setActiveTab] = useState<OperatorType | 'ALL'>('ALL');
  const [selectedOperator, setSelectedOperator] = useState<TourOperator | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);
  const specialtyMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedSpecialties(initialSpecialties || []);
  }, [initialSpecialties]);

  useEffect(() => {
    setVisibleCount(24);
  }, [searchQuery, selectedSpecialties, selectedLocation, activeTab]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (specialtyMenuRef.current && !specialtyMenuRef.current.contains(e.target as Node)) {
        setIsSpecialtyMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSpecialtyMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const specialtyStats = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    operators.forEach((op) => {
      const seenForOp = new Set<string>();
      (op.specialties || []).forEach((raw) => {
        const label = String(raw || '').trim();
        if (!label) return;
        const key = label.toLowerCase();
        if (seenForOp.has(key)) return;
        seenForOp.add(key);
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { label, count: 1 });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [operators]);

  const visibleSpecialtyOptions = useMemo(() => {
    const q = specialtySearch.trim().toLowerCase();
    if (!q) return specialtyStats;
    return specialtyStats.filter(s => s.label.toLowerCase().includes(q));
  }, [specialtyStats, specialtySearch]);

  const locations = useMemo(() => {
    const all = operators.map(o => o.location).filter(Boolean);
    return ['ALL', ...Array.from(new Set(all as string[]))];
  }, [operators]);

  const toggleSpecialty = (label: string) => {
    const lower = label.toLowerCase();
    setSelectedSpecialties(prev =>
      prev.some(s => s.toLowerCase() === lower)
        ? prev.filter(s => s.toLowerCase() !== lower)
        : [...prev, label]
    );
  };

  const filteredOperators = useMemo(() => {
    const selectedLower = selectedSpecialties.map(s => s.trim().toLowerCase());

    const matched = operators.filter(o => {
      const matchesSearch = o.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (o.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      const opSpecsLower = (o.specialties || []).map(s => String(s || '').trim().toLowerCase());
      const matchesSpecialty =
        selectedLower.length === 0 ||
        selectedLower.some(sel => opSpecsLower.includes(sel));
      const matchesLocation = selectedLocation === 'ALL' || o.location === selectedLocation;
      const matchesTab = activeTab === 'ALL' || o.type === activeTab;
      return matchesSearch && matchesSpecialty && matchesLocation && matchesTab;
    });

    if (selectedLower.length > 1) {
      return [...matched].sort((a, b) => {
        const aSpecs = (a.specialties || []).map(s => String(s || '').trim().toLowerCase());
        const bSpecs = (b.specialties || []).map(s => String(s || '').trim().toLowerCase());
        const aHits = selectedLower.filter(sel => aSpecs.includes(sel)).length;
        const bHits = selectedLower.filter(sel => bSpecs.includes(sel)).length;
        return bHits - aHits;
      });
    }

    return matched;
  }, [operators, searchQuery, selectedSpecialties, selectedLocation, activeTab]);

  const visibleOperators = filteredOperators.slice(0, visibleCount);
  const handleSelectOperator = useCallback((operator: TourOperator) => {
    setSelectedOperator(operator);
  }, []);
  const operatorGridClass = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4';

  return (
    <div className="space-y-6 select-none">
      {(settings.operatorsPageTitle || settings.operatorsPageSubtitle) && (
        <div className="space-y-1">
          {settings.operatorsPageTitle && (
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-navy">{settings.operatorsPageTitle}</h1>
          )}
          {settings.operatorsPageSubtitle && (
            <p className="text-xs sm:text-sm text-navy/60">{settings.operatorsPageSubtitle}</p>
          )}
        </div>
      )}
      {/* Search & Filter Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.06)] border border-navy/5 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 justify-between">
           <div className="relative group flex-1 lg:max-w-sm">
              <div className="absolute inset-y-0 left-4 flex items-center text-navy/25 group-focus-within:text-safari transition-colors pointer-events-none">
                 <Search size={16} />
              </div>
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={settings.operatorsSearchPlaceholder || "Search operators or guides..."}
                className="w-full h-10 bg-navy/5 hover:bg-navy/10 focus:bg-white focus:ring-1 focus:ring-safari rounded-xl pl-10 pr-4 text-xs text-navy outline-none transition-all placeholder:text-navy/20"
              />
           </div>

           <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 p-1 bg-navy/5 rounded-xl shrink-0">
                 <button 
                  onClick={() => setActiveTab('ALL')}
                  className={`px-3.5 h-8 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all cursor-pointer ${activeTab === 'ALL' ? 'bg-white text-navy shadow-sm' : 'text-navy/40 hover:text-navy'}`}
                 > All </button>
                 <button 
                  onClick={() => setActiveTab(OperatorType.COMPANY)}
                  className={`px-3.5 h-8 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all cursor-pointer ${activeTab === OperatorType.COMPANY ? 'bg-white text-navy shadow-sm' : 'text-navy/40 hover:text-navy'}`}
                 > Companies </button>
                 <button 
                  onClick={() => setActiveTab(OperatorType.INDIVIDUAL)}
                  className={`px-3.5 h-8 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all cursor-pointer ${activeTab === OperatorType.INDIVIDUAL ? 'bg-white text-navy shadow-sm' : 'text-navy/40 hover:text-navy'}`}
                 > Guides </button>
              </div>

              {/* Multi-Select Specialties Dropdown */}
              <div className="relative" ref={specialtyMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsSpecialtyMenuOpen(prev => !prev)}
                  className={`h-9 px-3 rounded-xl text-[8.5px] font-black uppercase tracking-widest flex items-center gap-1.5 border transition-all cursor-pointer ${
                    selectedSpecialties.length > 0
                      ? 'bg-navy text-white border-navy shadow-sm'
                      : 'bg-navy/5 text-navy border-transparent hover:border-navy/10'
                  }`}
                >
                  <SlidersHorizontal size={11} className={selectedSpecialties.length > 0 ? 'text-safari' : 'text-navy/50'} />
                  <span>
                    {selectedSpecialties.length === 0
                      ? 'All Specialties'
                      : `Specialties (${selectedSpecialties.length})`}
                  </span>
                  <ChevronDown size={12} className={`transition-transform duration-200 ${isSpecialtyMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isSpecialtyMenuOpen && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-navy/10 z-40 p-3 space-y-2.5 text-left">
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-navy/5">
                      <span className="text-[9px] font-black uppercase tracking-widest text-navy/60">
                        Select Specialties
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedSpecialties.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedSpecialties([])}
                            className="text-[9px] font-bold text-safari hover:underline cursor-pointer"
                          >
                            Clear ({selectedSpecialties.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsSpecialtyMenuOpen(false)}
                          className="text-[9px] font-bold text-navy/50 hover:text-navy cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>

                    {specialtyStats.length > 6 && (
                      <div className="relative">
                        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-navy/30 pointer-events-none" />
                        <input
                          type="text"
                          value={specialtySearch}
                          onChange={(e) => setSpecialtySearch(e.target.value)}
                          placeholder="Filter specialties..."
                          className="w-full h-8 bg-navy/5 rounded-lg pl-7 pr-2.5 text-[11px] text-navy outline-none focus:bg-white focus:ring-1 focus:ring-safari"
                        />
                      </div>
                    )}

                    <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                      {visibleSpecialtyOptions.length > 0 ? (
                        visibleSpecialtyOptions.map((spec) => {
                          const isChecked = selectedSpecialties.some(
                            s => s.toLowerCase() === spec.label.toLowerCase()
                          );
                          return (
                            <button
                              key={spec.label}
                              type="button"
                              onClick={() => toggleSpecialty(spec.label)}
                              className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                                isChecked
                                  ? 'bg-safari/10 text-navy font-semibold'
                                  : 'hover:bg-navy/5 text-navy/75'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-all ${
                                    isChecked
                                      ? 'bg-safari border-safari text-white'
                                      : 'border-navy/20 bg-white'
                                  }`}
                                >
                                  {isChecked && <Check size={10} strokeWidth={3} />}
                                </span>
                                <span className="text-xs truncate">{spec.label}</span>
                              </div>
                              <span className="text-[10px] font-bold text-navy/35 shrink-0">{spec.count}</span>
                            </button>
                          );
                        })
                      ) : (
                        <p className="text-[11px] text-navy/40 text-center py-3">No matching specialties</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <select 
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="h-9 bg-navy/5 rounded-xl px-3 text-[8.5px] font-black uppercase tracking-widest text-navy outline-none cursor-pointer border border-transparent hover:border-navy/10"
              >
                 <option value="ALL">Every Region</option>
                 {locations.filter(l => l !== 'ALL').map(l => <option key={l as string} value={l as string}>{l as string}</option>)}
              </select>
           </div>
        </div>

        {/* Info Bar + Active Selected Specialties Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/5 pt-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-navy/40">
            {filteredOperators.length} {filteredOperators.length === 1 ? 'Partner' : 'Partners & Guides'}
          </span>

          {selectedSpecialties.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedSpecialties.map(spec => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => toggleSpecialty(spec)}
                  className="inline-flex items-center gap-1 px-2.5 h-6 bg-navy text-white hover:bg-safari rounded-full text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  <span>{spec}</span>
                  <X size={10} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedSpecialties([])}
                className="text-[9px] font-black uppercase tracking-wider text-navy/40 hover:text-red-500 ml-1 cursor-pointer"
              >
                Clear Specialties
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Icon View Grid */}
      <div className="results-scroll max-h-[calc(100dvh-21rem)] sm:max-h-[calc(100dvh-19rem)] lg:max-h-[calc(100dvh-16rem)]" tabIndex={0} aria-label="Tour operator results">
      {filteredOperators.length > 0 ? (
           <div className="w-full">
             <div className={operatorGridClass}>
               {visibleOperators.map(o => (
                 <IconOperatorCard key={o.id} operator={o} onSelect={handleSelectOperator} />
               ))}
             </div>
             {visibleCount < filteredOperators.length && (
               <div className="flex justify-center pt-6">
                 <button
                   type="button"
                   onClick={() => setVisibleCount(count => count + 24)}
                   className="h-10 px-6 bg-white border border-navy/10 text-navy rounded-xl text-xs font-bold hover:border-safari hover:text-safari transition-colors"
                 >
                   Show more partners ({filteredOperators.length - visibleOperators.length} remaining)
                 </button>
               </div>
             )}
           </div>
         ) : (
           <motion.div 
             initial={{ opacity: 0, scale: 0.98 }}
             animate={{ opacity: 1, scale: 1 }}
             className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-dashed border-navy/10"
           >
             <div className="w-16 h-16 bg-navy/5 rounded-full flex items-center justify-center text-navy/10 mb-5">
               <Search size={24} />
             </div>
             <h3 className="text-xl font-serif font-bold text-navy mb-1.5">No Partners Found</h3>
             <p className="text-navy/40 max-w-sm mx-auto text-xs leading-normal mb-6 px-4">
               Our collective is vast, but these specific filters yield no results. Try broadening your criteria.
             </p>
             <button 
               onClick={() => {
                   setSearchQuery('');
                   setSelectedSpecialties([]);
                   setSpecialtySearch('');
                   setSelectedLocation('ALL');
                   setActiveTab('ALL');
               }}
               className="h-10 px-6 bg-navy text-white rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-safari transition-all cursor-pointer"
             > Clear Refinements </button>
           </motion.div>
         )}

      </div>
      {selectedOperator && (
        <OperatorDetailModal
          operator={selectedOperator}
          onClose={() => setSelectedOperator(null)}
        />
      )}
    </div>
  );
};

