import React, { useState, useMemo } from 'react';
import { TourOperator, OperatorType } from '../types';
import { Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OperatorDetailModal } from './OperatorDetailModal';
import { useSiteSettings } from '../hooks/useFirestore';

interface OperatorsListProps {
  operators: TourOperator[];
}

export const OperatorsList: React.FC<OperatorsListProps> = ({ operators }) => {
  const { settings } = useSiteSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('ALL');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [activeTab, setActiveTab] = useState<OperatorType | 'ALL'>('ALL');
  const [selectedOperator, setSelectedOperator] = useState<TourOperator | null>(null);

  const specialties = useMemo(() => {
    const all = operators.flatMap(o => o.specialties || []);
    return ['ALL', ...Array.from(new Set(all))];
  }, [operators]);

  const locations = useMemo(() => {
    const all = operators.map(o => o.location).filter(Boolean);
    return ['ALL', ...Array.from(new Set(all as string[]))];
  }, [operators]);

  const filteredOperators = useMemo(() => {
    return operators.filter(o => {
      const matchesSearch = o.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (o.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      const matchesSpecialty = selectedSpecialty === 'ALL' || o.specialties?.includes(selectedSpecialty);
      const matchesLocation = selectedLocation === 'ALL' || o.location === selectedLocation;
      const matchesTab = activeTab === 'ALL' || o.type === activeTab;
      return matchesSearch && matchesSpecialty && matchesLocation && matchesTab;
    });
  }, [operators, searchQuery, selectedSpecialty, selectedLocation, activeTab]);

  const operatorGridClass = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4';

  const IconOperatorCard: React.FC<{ operator: TourOperator }> = ({ operator }) => {
    const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(operator.name)}&background=0D1B2A&color=fff`;

    return (
      <motion.button
        type="button"
        layout
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        onClick={() => setSelectedOperator(operator)}
        className="bg-white rounded-2xl overflow-hidden border border-navy/5 shadow-sm hover:shadow-md hover:-translate-y-[2px] transition-all duration-300 flex flex-col h-full group cursor-pointer text-center w-full"
      >
        <div className="relative w-full aspect-square overflow-hidden shrink-0">
          <img
            src={operator.imageUrl || fallbackUrl}
            alt={operator.name}
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== fallbackUrl) {
                e.currentTarget.src = fallbackUrl;
              }
            }}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        <div className="p-3 text-center flex items-center justify-center flex-1 w-full">
          <h3 className="text-sm sm:text-base font-serif font-bold text-navy truncate w-full group-hover:text-safari transition-colors">
            {operator.name}
          </h3>
        </div>
      </motion.button>
    );
  };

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
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 justify-between">
           <div className="relative group flex-1 max-w-sm">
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

           <div 
             className="flex flex-row items-center gap-3 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 shrink-0"
             style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
           >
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

              <div className="flex items-center gap-2 shrink-0">
                 <select 
                   value={selectedSpecialty}
                   onChange={(e) => setSelectedSpecialty(e.target.value)}
                   className="h-9 bg-navy/5 rounded-xl px-3 text-[8.5px] font-black uppercase tracking-widest text-navy outline-none cursor-pointer border border-transparent hover:border-navy/10"
                 >
                    <option value="ALL">All Specialties</option>
                    {specialties.filter(s => s !== 'ALL').map(s => <option key={s as string} value={s as string}>{s as string}</option>)}
                 </select>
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
        </div>

        {/* Info Bar */}
        <div className="flex items-center justify-between border-t border-navy/5 pt-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-navy/40">
            {filteredOperators.length} {filteredOperators.length === 1 ? 'Partner' : 'Partners & Guides'}
          </span>
        </div>
      </div>

      {/* Main Icon View Grid */}
      <AnimatePresence mode="popLayout">
         {filteredOperators.length > 0 ? (
           <div className="w-full">
             <motion.div 
               key="operators-icon-view"
               className={operatorGridClass}
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
             >
               {filteredOperators.map(o => (
                 <IconOperatorCard key={o.id} operator={o} />
               ))}
             </motion.div>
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
                   setSelectedSpecialty('ALL');
                   setSelectedLocation('ALL');
                   setActiveTab('ALL');
               }}
               className="h-10 px-6 bg-navy text-white rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-safari transition-all cursor-pointer"
             > Clear Refinements </button>
           </motion.div>
         )}
      </AnimatePresence>

      {selectedOperator && (
        <OperatorDetailModal
          operator={selectedOperator}
          onClose={() => setSelectedOperator(null)}
        />
      )}
    </div>
  );
};
