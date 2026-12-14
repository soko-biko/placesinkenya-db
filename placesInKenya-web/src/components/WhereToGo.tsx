import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Calendar, Clock, Smile, Sparkles, Star, Users, ArrowRight, ShieldCheck, Search, Loader2, Bookmark, BookmarkCheck } from 'lucide-react';
import { Event } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { EventDetailModal } from './EventDetailModal';
import { Container } from './Container';
import { useSiteSettings } from '../hooks/useFirestore';

interface WhereToGoProps {
  events: Event[];
  onAddToTrip: (event: Event) => void;
  savedItemIds: string[];
}


const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const WhereToGo: React.FC<WhereToGoProps> = ({ events, onAddToTrip, savedItemIds }) => {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const { settings } = useSiteSettings();


  // Initialize selectedDate to null (display all events by default)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(true);

  // Calendar navigation state
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());

  const categories = ['ALL', 'FESTIVALS', 'FOOD_DRINK', 'ADVENTURES', 'CULTURE', 'WILDLIFE'];

  // Days in current viewMonth
  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Helper arrays for dates
  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);
  const emptyCells = Array.from({ length: firstDayIndex });

  // Get date strings with events for dot indicators
  const eventDatesSet = useMemo(() => {
    const set = new Set<string>();
    events.forEach(e => {
      const d = new Date(e.date);
      set.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    });
    return set;
  }, [events]);

  const hasEventOnDate = (day: number) => {
    return eventDatesSet.has(`${viewYear}-${viewMonth}-${day}`);
  };

  const isSelectedDate = (day: number) => {
    if (!selectedDate) return false;
    return selectedDate.getDate() === day &&
           selectedDate.getMonth() === viewMonth &&
           selectedDate.getFullYear() === viewYear;
  };

  const isTodayDate = (day: number) => {
    const today = new Date();
    return today.getDate() === day &&
           today.getMonth() === viewMonth &&
           today.getFullYear() === viewYear;
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(prev => prev - 1);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(prev => prev + 1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  const handleDaySelect = (day: number) => {
    const newDate = new Date(viewYear, viewMonth, day);
    newDate.setHours(0, 0, 0, 0);
    if (
      selectedDate &&
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === viewMonth &&
      selectedDate.getFullYear() === viewYear
    ) {
      setSelectedDate(null);
    } else {
      setSelectedDate(newDate);
    }
  };

  const handleJumpToToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setSelectedDate(today);
    setViewMonth(today.getMonth());
    setViewYear(today.getFullYear());
  };

  const handleClearDate = () => {
    setSelectedDate(null);
  };

  // Filter events based on active filters
  const displayedEvents = useMemo(() => {
    return events.filter(e => {
      const matchesCat = selectedCategory === 'ALL' || e.category === selectedCategory;
      if (!selectedDate) return matchesCat;

      const eDate = new Date(e.date);
      const isSameDay = eDate.getDate() === selectedDate.getDate() &&
                         eDate.getMonth() === selectedDate.getMonth() &&
                         eDate.getFullYear() === selectedDate.getFullYear();
      return isSameDay && matchesCat;
    });
  }, [events, selectedDate, selectedCategory]);

  const eventGridCols = useMemo(() => {
    const count = displayedEvents.length;
    if (count > 500) return 5;
    if (count > 350) return 4;
    if (count > 200) return 3;
    if (count > 50) return 2;
    return 1;
  }, [displayedEvents.length]);

  const isEventsLargeSet = displayedEvents.length > 500;

  const eventGridClass = useMemo(() => {
    switch (eventGridCols) {
      case 5:
        return 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5';
      case 4:
        return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';
      case 3:
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
      case 2:
        return 'grid grid-cols-1 md:grid-cols-2 gap-4';
      default:
        return 'w-full space-y-0 divide-y divide-navy/10';
    }
  }, [eventGridCols]);

  // Nearest event logic
  const nearestUpcomingEvent = useMemo(() => {
    if (displayedEvents.length > 0) return null;
    const refDate = selectedDate ? new Date(selectedDate) : new Date();
    refDate.setHours(0, 0, 0, 0);
    return events
      .filter(e => {
        const eDate = new Date(e.date);
        eDate.setHours(0, 0, 0, 0);
        const matchesCat = selectedCategory === 'ALL' || e.category === selectedCategory;
        return eDate >= refDate && matchesCat;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
  }, [events, selectedDate, selectedCategory, displayedEvents]);

  return (
    <div className="min-h-screen bg-off-white pb-16">
      {/* Main Dual-Panel Layout Container */}
      <Container className="pt-24 sm:pt-28 pb-6 md:pb-8 space-y-6" id="events-main">
        {/* Events category filter chips & Calendar Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
          <div 
            className="flex flex-row gap-2 overflow-x-auto pb-1 scrollbar-none flex-1 min-w-0"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 h-8 px-4 rounded-full text-[10px] font-semibold capitalize border transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-navy text-white border-navy shadow-sm'
                    : 'bg-white text-navy/65 border-navy/5 hover:border-safari'
                }`}
              >
                {cat === 'ALL' ? 'All Events' : cat.toLowerCase().replace('_', ' & ')}
              </button>
            ))}
          </div>

          <button
            id="toggle-calendar-btn"
            onClick={() => setShowCalendar(prev => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 h-8 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer shrink-0 shadow-xs whitespace-nowrap self-start sm:self-auto ${
              showCalendar 
                ? 'bg-navy text-white border-navy hover:bg-navy/90' 
                : 'bg-white text-navy border-navy/15 hover:border-navy/30'
            }`}
            title={showCalendar ? "Hide calendar date picker" : "Show calendar date picker"}
          >
            <Calendar size={13} className={showCalendar ? 'text-safari' : 'text-navy/50'} />
            <span>{showCalendar ? (settings.eventsCalendarHideLabel || 'Hide Calendar') : (settings.eventsCalendarShowLabel || 'Show Calendar')}</span>
          </button>
        </div>

        <div className={`flex flex-col ${!isEventsLargeSet && showCalendar ? 'lg:flex-row' : ''} gap-8 items-start`}>
          
          {/* LEFT COLUMN: Sticky Calendar Date Picker & Filter Set - Hidden if > 500 items or toggled off */}
          {!isEventsLargeSet && showCalendar && (
            <aside className="w-full lg:w-[300px] lg:sticky lg:top-24 shrink-0 space-y-6">
              
              {/* Calendar Block Container */}
              <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.06)] border border-navy/5 p-4 sm:p-5 select-none">
                
                {/* Header Navigator */}
                <div className="flex items-center justify-between mb-4 border-b border-navy/5 pb-3">
                  <button 
                    onClick={handlePrevMonth}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-navy/5 text-navy transition-colors active:scale-90"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="font-serif font-bold text-sm tracking-tight text-navy">
                    {MONTHS[viewMonth]} {viewYear}
                  </span>
                  <button 
                    onClick={handleNextMonth}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-navy/5 text-navy transition-colors active:scale-90"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {/* Day Headers */}
                <div className="grid grid-cols-7 mb-2 text-center text-[10px] font-black uppercase tracking-wider text-navy/30">
                  {DAYS_SHORT.map(day => (
                    <div key={day} className="py-1">{day}</div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-y-1 gap-x-1">
                  {/* Pad out empty spaces */}
                  {emptyCells.map((_, i) => (
                    <div key={`empty-${i}`} className="w-8 h-8" />
                  ))}

                  {/* Day Buttons */}
                  {daysArray.map(day => {
                    const sel = isSelectedDate(day);
                    const isT = isTodayDate(day);
                    const hasEv = hasEventOnDate(day);

                    return (
                      <button
                        key={day}
                        onClick={() => handleDaySelect(day)}
                        className={`relative mx-auto w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                          sel 
                            ? 'bg-navy text-white shadow-md' 
                            : isT 
                            ? 'border-2 border-safari text-safari' 
                            : 'text-navy hover:bg-navy/5'
                        }`}
                      >
                        <span>{day}</span>
                        {/* Active Event Dot */}
                        {hasEv && !sel && (
                          <span className="absolute bottom-[2px] left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-safari" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Jump to Today & All Events Buttons */}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={handleJumpToToday}
                    className="flex-1 h-9 bg-navy/5 text-navy hover:bg-navy hover:text-white transition-all text-[9px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Calendar size={12} className="text-safari" />
                    <span>Today</span>
                  </button>
                  {selectedDate && (
                    <button
                      onClick={handleClearDate}
                      className="flex-1 h-9 bg-safari/10 text-safari hover:bg-safari hover:text-white transition-all text-[9px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>All Dates</span>
                    </button>
                  )}
                </div>
              </div>

            </aside>
          )}

          {/* RIGHT COLUMN: Interactive Events Listing Panel */}
          <section className="flex-1 w-full min-w-0">
            {/* Top Landscape Calendar Bar when > 500 items */}
            {isEventsLargeSet && showCalendar && (
              <div className="bg-white rounded-2xl shadow-sm border border-navy/10 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-bold text-navy">Filter Date:</span>
                  <div className="flex items-center gap-2">
                    <button onClick={handlePrevMonth} className="w-8 h-8 rounded-lg bg-navy/5 flex items-center justify-center"><ChevronLeft size={16} /></button>
                    <span className="text-[12px] font-bold text-navy">{MONTHS[viewMonth]} {viewYear}</span>
                    <button onClick={handleNextMonth} className="w-8 h-8 rounded-lg bg-navy/5 flex items-center justify-center"><ChevronRight size={16} /></button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleJumpToToday}
                    className="h-8 px-3 bg-navy text-white rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar size={13} /> Today
                  </button>
                  {selectedDate && (
                    <button
                      onClick={handleClearDate}
                      className="h-8 px-3 bg-safari/10 text-safari hover:bg-safari hover:text-white rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      Show All Dates
                    </button>
                  )}
                </div>
              </div>
            )}
            
            {/* List Header Info */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-navy/5 pb-4 mb-4 gap-3">
              <div className="space-y-0.5">
                <h2 className="font-serif font-bold text-lg md:text-xl text-navy">
                  {selectedDate
                    ? `Events on ${selectedDate.toLocaleDateString('en-KE', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`
                    : (settings.eventsPageTitle || 'All Events & Experiences')}
                </h2>
                <p className="text-xs text-navy/40">
                  {selectedDate
                    ? 'Filtered by chosen date (click date again to clear filter)'
                    : (settings.eventsPageSubtitle || 'Showing all scheduled events in Kenya')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedDate && (
                  <button 
                    onClick={handleClearDate}
                    className="text-[10px] font-black uppercase tracking-wider text-safari hover:underline cursor-pointer"
                  >
                    Show All Events
                  </button>
                )}
                <button
                  id="toggle-calendar-inline-btn"
                  onClick={() => setShowCalendar(prev => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/70 hover:text-navy border border-navy/15 bg-white px-2.5 h-7 rounded-md cursor-pointer hover:border-navy/30 transition-colors shadow-2xs"
                  title={showCalendar ? "Hide Calendar" : "Show Calendar"}
                >
                  <Calendar size={12} className={showCalendar ? 'text-safari' : 'text-navy/40'} />
                  <span>{showCalendar ? 'Hide Calendar' : 'Calendar'}</span>
                </button>
                <span className="text-[10px] font-black uppercase tracking-wider bg-navy/5 text-navy/60 h-7 px-3 rounded-full flex items-center w-max">
                  {displayedEvents.length} Active {displayedEvents.length === 1 ? 'Event' : 'Events'}
                </span>
              </div>
            </div>

            <div className="results-scroll max-h-[calc(100dvh-24rem)] sm:max-h-[calc(100dvh-22rem)] lg:max-h-[calc(100dvh-18rem)]" tabIndex={0} aria-label="Event results">
            <AnimatePresence mode="wait">
              {displayedEvents.length > 0 ? (
                <div key="events-responsive-wrapper" className={eventGridClass}>
                  {displayedEvents.map(event => {
                    const spotsLeft = event.totalCapacity - event.bookedCapacity;
                    const isFull = spotsLeft <= 0;
                    const itemIsSaved = savedItemIds.includes(event.id);

                    return (
                      <motion.article 
                        key={event.id}
                        layout
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="group flex flex-row items-stretch gap-3 sm:gap-6 py-3.5 sm:py-5 border-b border-navy/10 hover:bg-navy/[0.01] transition-all duration-300 ease-out cursor-pointer w-full text-left"
                        onClick={() => setSelectedEvent(event)}
                      >
                        {/* Compact Image Section — matching PlaceCard list thumbnail */}
                        <div className="relative w-24 sm:w-32 md:w-36 aspect-square sm:aspect-[4/3] rounded-xl overflow-hidden shrink-0 z-0 transition-all duration-300 ease-out">
                          <img 
                            src={event.imageUrl} 
                            alt={event.title} 
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <div className="absolute top-2 inset-x-2 z-10 flex flex-wrap gap-1 pointer-events-none transition-all duration-300 ease-out">
                            <span className="bg-safari text-white text-[7px] font-black uppercase tracking-[0.15em] px-2 h-5 flex items-center rounded-full border border-white/10 select-none max-w-full truncate transition-all duration-300 ease-out">
                              {event.category.replace('_', ' ')}
                            </span>
                          </div>
                        </div>

                        {/* Info & CTA details row */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                          <div className="space-y-1.5">
                            {/* Title */}
                            <h3 className="text-sm sm:text-base font-serif font-bold text-navy truncate group-hover:text-safari transition-colors">
                              {event.title}
                            </h3>

                            {/* Metadata */}
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider text-navy/50 transition-all duration-300 ease-out">
                              <span className="flex items-center gap-1 text-safari font-black">
                                <Calendar size={11} />
                                {new Date(event.date).toLocaleDateString('en-KE', { month: 'short', day: 'numeric', weekday: 'short' })}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <MapPin size={11} className="text-safari" />
                                {event.location}
                              </span>
                              {event.time && (
                                <>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Clock size={11} className="text-safari" />
                                    {event.time}
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Description */}
                            <p className="text-navy/60 text-[11px] sm:text-xs leading-relaxed line-clamp-1 sm:line-clamp-2 font-sans">
                              {event.description}
                            </p>
                          </div>

                          {/* Price, Spots Gauge & Action Block */}
                          <div className="flex items-center justify-between sm:justify-end gap-3 mt-3 pt-2.5 border-t border-navy/5">
                            {/* Spots remaining gauge */}
                            <div className="hidden md:flex flex-col gap-1 mr-auto max-w-[140px]">
                              <div className="flex justify-between text-[8px] font-black uppercase tracking-wider text-navy/40">
                                <span>Spots remaining</span>
                                <span className={spotsLeft < 10 ? 'text-red-500' : 'text-safari'}>
                                  {isFull ? 'Sold Out' : `${spotsLeft} / ${event.totalCapacity}`}
                                </span>
                              </div>
                              <div className="h-1 bg-navy/5 rounded-full overflow-hidden w-full">
                                <div 
                                  style={{ width: `${Math.min(100, (event.bookedCapacity / event.totalCapacity) * 100)}%` }}
                                  className={`h-full transition-all duration-300 ${spotsLeft < 10 ? 'bg-red-500' : 'bg-safari'}`}
                                />
                              </div>
                            </div>

                            <div className="flex flex-col sm:items-end sm:mr-3">
                              <span className="text-[7px] text-navy/30 uppercase font-black tracking-widest leading-none mb-0.5">Tickets from</span>
                              <span className="text-navy text-xs sm:text-sm font-bold tracking-tight font-sans">Ksh {(event.price * 130).toLocaleString()}</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAddToTrip(event);
                                }}
                                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                                  itemIsSaved 
                                    ? 'bg-navy border-navy text-white' 
                                    : 'border-navy/10 hover:border-navy text-navy hover:bg-navy/5'
                                }`}
                                title={itemIsSaved ? "Saved" : "Save to Trip"}
                              >
                                {itemIsSaved ? <BookmarkCheck size={12} className="text-safari" /> : <Bookmark size={12} />}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedEvent(event);
                                }}
                                className="h-8 px-3.5 bg-navy hover:bg-safari text-white rounded-full flex items-center justify-center gap-1 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                              >
                                <span className="text-[7.5px] font-black uppercase tracking-wider">Book Pass</span>
                                <ArrowRight size={9} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              ) : (
                <motion.div 
                  key="no-events-view"
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="py-12 flex flex-col items-center justify-center text-center space-y-5 bg-white rounded-2xl border border-dashed border-navy/10 px-6 shadow-sm"
                >
                  <div className="w-14 h-14 bg-navy/5 rounded-full flex items-center justify-center text-navy/20 relative">
                    <Calendar size={28} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-serif font-bold text-navy">No Scheduled Events</h3>
                    <p className="text-navy/40 max-w-sm mx-auto text-xs sm:text-sm leading-relaxed">
                      No matching events are scheduled for this date. Check our nearest upcoming event below or select another date.
                    </p>
                  </div>

                  {nearestUpcomingEvent && (
                    <div className="bg-cream/30 p-4 sm:p-5 rounded-xl border border-navy/5 space-y-3 max-w-md w-full text-left mt-2 shadow-sm">
                      <span className="text-[8px] font-black uppercase tracking-widest text-safari block">Nearest Upcoming Event</span>
                      <div className="flex gap-3 items-center">
                        <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-white shadow-sm">
                          <img src={nearestUpcomingEvent.imageUrl} className="w-full h-full object-cover" alt="" />
                        </div>
                        <div className="space-y-0.5">
                          <h4 className="font-serif font-bold text-xs sm:text-sm text-navy leading-normal line-clamp-1">{nearestUpcomingEvent.title}</h4>
                          <p className="text-[10px] font-black text-safari uppercase tracking-wider">
                            {new Date(nearestUpcomingEvent.date).toLocaleDateString('en-KE', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          const nDate = new Date(nearestUpcomingEvent.date);
                          setSelectedDate(nDate);
                          setViewMonth(nDate.getMonth());
                          setViewYear(nDate.getFullYear());
                        }}
                        className="w-full h-8 bg-navy hover:bg-safari text-white rounded-lg font-black uppercase tracking-widest text-[9px] transition-all cursor-pointer"
                      >
                        Navigate to this day
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            </div>

          </section>

        </div>
      </Container>

      {/* Modals */}
      <AnimatePresence>
        {selectedEvent && (
          <EventDetailModal 
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
            isSaved={savedItemIds.includes(selectedEvent.id)}
            onAddToTrip={onAddToTrip}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
