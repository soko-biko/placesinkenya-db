import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Place } from '../types';
import { getCoordinates } from '../utils/geocoder';
import {
  KENYA_REGIONS,
  ActiveRegionStat,
  getActiveRegionDirectory,
  getRegionMeta,
  resolvePlaceRegion,
  resolvePlaceTown
} from '../utils/regions';
import { ZoomIn, ZoomOut, Navigation, Crosshair, Locate, AlertCircle, X, CheckCircle2, MapPin } from 'lucide-react';

interface DestinationMapProps {
  places: Place[];
  allPlaces?: Place[];
  selectedPlace?: Place | null;
  selectedRegion?: string;
  onRegionChange?: (region: string) => void;
  selectedTown?: string;
  onTownChange?: (town: string) => void;
  regionDirectory?: ActiveRegionStat[];
  onPlaceClick: (place: Place) => void;
  activeCategory?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Haversine formula to compute geographic distance in kilometers
function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const DestinationMap: React.FC<DestinationMapProps> = ({
  places,
  allPlaces,
  selectedPlace,
  selectedRegion: controlledRegion,
  onRegionChange,
  selectedTown: controlledTown,
  onTownChange,
  regionDirectory: externalRegionDirectory,
  onPlaceClick
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.FeatureGroup | null>(null);
  const userLayerRef = useRef<L.FeatureGroup | null>(null);
  const onPlaceClickRef = useRef(onPlaceClick);
  onPlaceClickRef.current = onPlaceClick;

  const [isMapReady, setIsMapReady] = useState(false);

  // Fallback internal state when rendered standalone without controlled region/town props
  const [internalRegion, setInternalRegion] = useState('');
  const [internalTown, setInternalTown] = useState('');

  const isRegionControlled = typeof onRegionChange === 'function';
  const isTownControlled = typeof onTownChange === 'function';
  const activeRegion = isRegionControlled ? (controlledRegion || '') : internalRegion;
  const activeTown = isTownControlled ? (controlledTown || '') : internalTown;

  // Geolocation & 20km Filter States
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isNearMeActive, setIsNearMeActive] = useState(false);
  const [nearbyCount, setNearbyCount] = useState<number | null>(null);
  const [plottedCount, setPlottedCount] = useState(0);

  const computedDirectory = useMemo(() => {
    if (externalRegionDirectory && externalRegionDirectory.length > 0) {
      return externalRegionDirectory;
    }
    return getActiveRegionDirectory(allPlaces || places || []);
  }, [externalRegionDirectory, allPlaces, places]);

  const regionStatsMap = useMemo(() => {
    const map: Record<string, ActiveRegionStat> = {};
    computedDirectory.forEach((stat) => {
      map[stat.region.toLowerCase()] = stat;
    });
    return map;
  }, [computedDirectory]);

  const regionButtons = useMemo(() => {
    const canonical = KENYA_REGIONS.map((r) => ({
      label: r.label,
      count: regionStatsMap[r.label.toLowerCase()]?.count || 0
    }));
    const canonicalSet = new Set(canonical.map(c => c.label.toLowerCase()));
    const extras = computedDirectory
      .filter(stat => !canonicalSet.has(stat.region.toLowerCase()))
      .map(stat => ({ label: stat.region, count: stat.count }));
    return [...canonical, ...extras];
  }, [regionStatsMap, computedDirectory]);

  const activeRegionStat = useMemo(() => {
    if (!activeRegion) return null;
    return regionStatsMap[activeRegion.toLowerCase()] || null;
  }, [activeRegion, regionStatsMap]);

  const activeTownsInRegion = useMemo(() => {
    return activeRegionStat?.towns || [];
  }, [activeRegionStat]);

  // Apply geographic filter locally if DestinationMap is not controlled by CataloguePage
  const effectivePlaces = useMemo(() => {
    if (isRegionControlled) return places;
    return (places || []).filter((p) => {
      if (activeRegion) {
        const placeRegion = resolvePlaceRegion(p).toLowerCase();
        const explicitRegion = (p.region || '').trim().toLowerCase();
        if (placeRegion !== activeRegion.toLowerCase() && explicitRegion !== activeRegion.toLowerCase()) {
          return false;
        }
      }
      if (activeTown) {
        const placeTown = resolvePlaceTown(p).toLowerCase();
        const explicitTown = (p.town || '').trim().toLowerCase();
        const safeLocation = (p.location || '').toLowerCase();
        const target = activeTown.toLowerCase();
        if (placeTown !== target && explicitTown !== target && !safeLocation.includes(target)) {
          return false;
        }
      }
      return true;
    });
  }, [places, isRegionControlled, activeRegion, activeTown]);

  // Initialize Map (Standard OpenStreetMap style only)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialCenter: [number, number] = [-1.2921, 36.8219];
    const initialZoom = 7;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: true,
      maxBounds: L.latLngBounds(L.latLng(-6.5, 32.5), L.latLng(6.0, 43.0)),
      minZoom: 5,
      maxZoom: 18
    }).setView(initialCenter, initialZoom);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    const markersLayer = L.featureGroup().addTo(map);
    const userLayer = L.featureGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;
    userLayerRef.current = userLayer;
    setIsMapReady(true);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Keep Leaflet container size synchronized with layout changes
  useEffect(() => {
    const container = mapContainerRef.current;
    const handleResize = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    };

    window.addEventListener('resize', handleResize);
    const timer1 = setTimeout(handleResize, 100);
    const timer2 = setTimeout(handleResize, 350);

    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        handleResize();
      });
      observer.observe(container);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer1);
      clearTimeout(timer2);
      if (observer) observer.disconnect();
    };
  }, [isMapReady]);

  // Handle Geolocation Request ("Near My Location")
  const handleNearMe = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        const newLocation = { lat: userLat, lng: userLng };

        setUserLocation(newLocation);
        setIsNearMeActive(true);
        setIsLocating(false);

        const map = mapInstanceRef.current;
        if (map) {
          map.setView([userLat, userLng], 12, { animate: true, duration: 1.0 });
        }
      },
      (err) => {
        setIsLocating(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setLocationError('Location access was denied. Please allow location permissions in your browser.');
            break;
          case err.POSITION_UNAVAILABLE:
            setLocationError('Your location position is currently unavailable.');
            break;
          case err.TIMEOUT:
            setLocationError('Location request timed out. Please try again.');
            break;
          default:
            setLocationError('Could not retrieve your location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleClearLocationFilter = () => {
    setIsNearMeActive(false);
    setUserLocation(null);
    setLocationError(null);
    setNearbyCount(null);

    if (userLayerRef.current) {
      userLayerRef.current.clearLayers();
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([-1.2921, 36.8219], 7, { animate: true, duration: 1.0 });
    }
  };

  // Render User Location Pin & 20km Radius Circle on map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const userLayer = userLayerRef.current;
    if (!map || !userLayer || !isMapReady) return;

    userLayer.clearLayers();

    if (isNearMeActive && userLocation) {
      const { lat, lng } = userLocation;

      const circle20km = L.circle([lat, lng], {
        radius: 20000,
        color: '#E8621A',
        fillColor: '#E8621A',
        fillOpacity: 0.08,
        weight: 2,
        dashArray: '6, 6'
      });
      userLayer.addLayer(circle20km);

      const userIcon = L.divIcon({
        html: `
          <div class="relative flex items-center justify-center select-none" style="width: 44px; height: 44px;">
            <div class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-35"></div>
            <div class="w-10 h-10 rounded-full bg-navy border-2 border-white shadow-2xl flex items-center justify-center relative z-10 text-white">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E8621A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
                <circle cx="12" cy="12" r="10"/>
                <circle cx="12" cy="12" r="3" fill="#E8621A"/>
              </svg>
            </div>
            <div class="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-navy text-white text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded shadow-lg whitespace-nowrap">
              You Are Here
            </div>
          </div>
        `,
        className: 'pk-user-marker',
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });

      const userMarker = L.marker([lat, lng], { icon: userIcon });
      userLayer.addLayer(userMarker);
    }
  }, [userLocation, isNearMeActive, isMapReady]);

  // Update Markers when Places, Region/Town, or Location changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer || !isMapReady) return;

    markersLayer.clearLayers();

    if (!effectivePlaces || effectivePlaces.length === 0) {
      setNearbyCount(isNearMeActive ? 0 : null);
      setPlottedCount(0);
      if (activeRegion && !isNearMeActive) {
        const meta = getRegionMeta(activeRegion);
        if (meta) {
          map.setView(meta.center, meta.zoom, { animate: true, duration: 0.8 });
        }
      }
      return;
    }

    let displayPlaces = effectivePlaces;
    if (isNearMeActive && userLocation) {
      displayPlaces = effectivePlaces.filter((place) => {
        const coords = getCoordinates(place);
        const distKm = getDistanceKm(userLocation.lat, userLocation.lng, coords[0], coords[1]);
        return distKm <= 20;
      });
      setNearbyCount(displayPlaces.length);
    } else {
      setNearbyCount(null);
    }

    const placesToRender = (isNearMeActive && userLocation && displayPlaces.length === 0) ? effectivePlaces : displayPlaces;
    setPlottedCount(placesToRender.length);

    placesToRender.forEach((place) => {
      const coords = getCoordinates(place);
      const distFromUser = userLocation ? getDistanceKm(userLocation.lat, userLocation.lng, coords[0], coords[1]) : null;

      const rawCategory = String(place.category || 'EXPERIENCE');
      const formattedCategory = escapeHtml(rawCategory.replace(/_/g, ' '));
      const safeName = escapeHtml(place.name || (place as any).title || 'Registered Place');
      const townLabel = resolvePlaceTown(place);
      const regionLabel = resolvePlaceRegion(place);
      const displayLocation = place.town && place.region
        ? `${place.town}, ${place.region}`
        : (place.location || `${townLabel}, ${regionLabel}`);
      const safeLocation = escapeHtml(displayLocation);
      const safeDescription = escapeHtml(place.description || 'Verified Kenyan destination.');
      const safeImage = escapeHtml(place.imageUrl || '');
      const numericRating = Number(place.rating);
      const safeRating = Number.isFinite(numericRating) ? numericRating.toFixed(1) : '4.5';
      const numericPrice = Number(place.price);
      const priceLabel = Number.isFinite(numericPrice) && numericPrice > 0 ? `Ksh ${numericPrice.toLocaleString()}` : 'Free Access';

      let badgeColor = '#0D1B2A';
      switch (rawCategory) {
        case 'SAFARI': badgeColor = '#D97706'; break;
        case 'RESTAURANT': badgeColor = '#E11D48'; break;
        case 'ENTERTAINMENT': badgeColor = '#7C3AED'; break;
        case 'OUTDOORS':
        case 'ADVENTURES': badgeColor = '#059669'; break;
        case 'HANGOUT_SPOTS': badgeColor = '#0284C7'; break;
        case 'HOTEL': badgeColor = '#2563EB'; break;
        case 'SHOPPING': badgeColor = '#0D9488'; break;
        default: badgeColor = '#E8621A';
      }

      const customIcon = L.divIcon({
        html: `
          <div class="pk-marker-wrap relative flex items-center justify-center cursor-pointer" style="width: 36px; height: 36px;">
            ${place.isTrending || place.isVerified ? `
              <div class="absolute inset-0 rounded-full animate-ping opacity-30" style="background-color: ${badgeColor};"></div>
            ` : ''}
            
            <div class="pk-marker-pin w-9 h-9 rounded-full border-2 border-white shadow-xl flex items-center justify-center transition-all duration-300 select-none relative z-10" 
                 style="background-color: ${badgeColor};">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-white">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </div>

            <!-- Hover Preview Card: hidden by default, shown only when hovering this specific marker -->
            <div class="pk-marker-card bg-navy/95 backdrop-blur-md text-white rounded-2xl p-2.5 shadow-2xl border border-white/15 w-52 text-left">
              ${safeImage ? `
                <div class="w-full h-20 rounded-xl overflow-hidden mb-2 bg-white/10 relative">
                  <img src="${safeImage}" alt="${safeName}" class="w-full h-full object-cover" />
                  <span class="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-md text-white font-bold text-[7px] uppercase tracking-widest px-2 py-0.5 rounded-full">
                    ${formattedCategory}
                  </span>
                  ${distFromUser !== null ? `
                    <span class="absolute top-1.5 right-1.5 bg-safari text-white font-black text-[7px] uppercase tracking-widest px-1.5 py-0.5 rounded-full">
                      ${distFromUser.toFixed(1)} km
                    </span>
                  ` : ''}
                </div>
              ` : ''}
              <div class="font-serif font-bold text-xs text-white leading-tight truncate">${safeName}</div>
              <div class="flex items-center justify-between text-[9px] text-white/70 mt-1">
                <span class="truncate max-w-[120px] text-white/60">📍 ${safeLocation}</span>
                <span class="text-amber-400 font-bold shrink-0">★ ${safeRating}</span>
              </div>
              <div class="text-[9px] font-black uppercase text-safari mt-1.5 pt-1 border-t border-white/10 flex justify-between items-center">
                <span>${priceLabel}</span>
                <span class="text-[8px] text-white/40">Click for details →</span>
              </div>
            </div>
          </div>
        `,
        className: 'pk-marker',
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const marker = L.marker(coords, { icon: customIcon });
      const btnId = `popup-explore-btn-${escapeHtml(place.id || safeName).replace(/[^a-zA-Z0-9_-]/g, '_')}`;

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 font-sans rounded-xl overflow-hidden text-navy border-none max-w-[280px]';
      popupContent.innerHTML = `
        ${safeImage ? `
          <div class="relative rounded-lg overflow-hidden h-28 w-full mb-3 bg-navy/5">
            <img src="${safeImage}" class="w-full h-full object-cover" alt="${safeName}" />
            <span class="absolute top-2 left-2 bg-white/95 text-navy font-black text-[8px] uppercase tracking-widest px-2.5 h-5 rounded-full flex items-center justify-center shadow-sm">
              ${formattedCategory}
            </span>
            ${distFromUser !== null ? `
              <span class="absolute top-2 right-2 bg-safari text-white font-black text-[8px] uppercase tracking-widest px-2.5 h-5 rounded-full flex items-center justify-center shadow-sm">
                📍 ${distFromUser.toFixed(1)} km away
              </span>
            ` : ''}
          </div>
        ` : ''}
        <div class="space-y-1">
          <div class="flex justify-between items-start gap-2">
            <h4 class="font-serif font-black text-sm text-navy leading-snug">${safeName}</h4>
            <div class="flex items-center gap-0.5 shrink-0 bg-navy/5 px-1.5 py-0.5 rounded text-[10px] font-bold">
              <span class="text-amber-500">★</span> ${safeRating}
            </div>
          </div>
          <p class="text-[10px] text-navy/40 flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-safari shrink-0"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            ${safeLocation}
          </p>
          <p class="text-[10.5px] text-navy/70 line-clamp-2 mt-1.5 leading-relaxed">${safeDescription}</p>
          
          <div class="flex items-center justify-between pt-3 mt-3 border-t border-navy/5">
            <span class="text-[10px] font-black uppercase tracking-wider text-navy/35">
              ${Number.isFinite(numericPrice) && numericPrice > 0 ? `From ${priceLabel}` : 'Free Access'}
            </span>
            <button id="${btnId}" class="h-7 px-3 bg-navy hover:bg-safari text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1 shadow-sm">
              Curate <span class="font-sans">→</span>
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        closeButton: false,
        maxWidth: 280,
        className: 'pk-popup'
      });

      marker.on('click', () => {
        onPlaceClickRef.current(place);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.addEventListener('click', () => {
            onPlaceClickRef.current(place);
            marker.closePopup();
          });
        }
      });

      markersLayer.addLayer(marker);
    });

    if (isNearMeActive && userLocation) {
      map.setView([userLocation.lat, userLocation.lng], 11, { animate: true, duration: 0.8 });
    } else if (placesToRender.length > 1) {
      const bounds = markersLayer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: [48, 84],
          maxZoom: activeTown ? 13 : 12,
          animate: true,
          duration: 0.8
        });
      }
    } else if (placesToRender.length === 1) {
      const singleCoords = getCoordinates(placesToRender[0]);
      map.setView(singleCoords, activeTown ? 12 : 11, {
        animate: true,
        duration: 0.8
      });
    }
  }, [effectivePlaces, activeRegion, activeTown, isMapReady, isNearMeActive, userLocation]);

  // Smooth fly to when a place is externally selected
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer || !isMapReady || !selectedPlace) return;

    const coords = getCoordinates(selectedPlace);

    map.setView(coords, 12, {
      animate: true,
      duration: 1.0
    });

    markersLayer.eachLayer((layer: any) => {
      const latLng = layer.getLatLng?.();
      if (latLng && latLng.lat === coords[0] && latLng.lng === coords[1]) {
        setTimeout(() => {
          layer.openPopup();
        }, 800);
      }
    });
  }, [selectedPlace, isMapReady]);

  // Map Controls Helpers
  const handleZoomIn = () => { mapInstanceRef.current?.zoomIn(); };
  const handleZoomOut = () => { mapInstanceRef.current?.zoomOut(); };
  const handleCenterKenya = () => {
    setIsNearMeActive(false);
    if (isRegionControlled) onRegionChange('');
    else setInternalRegion('');
    if (isTownControlled) onTownChange('');
    else setInternalTown('');
    mapInstanceRef.current?.setView([-1.2921, 36.8219], 7, { animate: true, duration: 1.0 });
  };

  const handleSelectRegion = (regionLabel: string) => {
    setIsNearMeActive(false);
    const nextRegion = activeRegion.toLowerCase() === regionLabel.toLowerCase() ? '' : regionLabel;

    if (isRegionControlled) {
      onRegionChange(nextRegion);
    } else {
      setInternalRegion(nextRegion);
    }

    if (isTownControlled) {
      onTownChange('');
    } else {
      setInternalTown('');
    }

    const map = mapInstanceRef.current;
    if (map) {
      if (!nextRegion) {
        map.setView([-1.2921, 36.8219], 7, { animate: true, duration: 0.9 });
      } else {
        const meta = getRegionMeta(nextRegion);
        if (meta) {
          map.setView(meta.center, meta.zoom, { animate: true, duration: 0.9 });
        }
      }
    }
  };

  const handleSelectTown = (townName: string) => {
    setIsNearMeActive(false);
    const nextTown = activeTown.toLowerCase() === townName.toLowerCase() ? '' : townName;
    if (isTownControlled) {
      onTownChange(nextTown);
    } else {
      setInternalTown(nextTown);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#e8ecef] rounded-3xl overflow-hidden border border-navy/5 shadow-lux flex flex-col">
      {/* Map Element */}
      <div
        id="interactive-destination-map"
        ref={mapContainerRef}
        className="w-full flex-1 relative z-0"
        style={{ minHeight: '450px', height: '100%', backgroundColor: '#e8ecef' }}
      />

      {/* Embedded Custom Controls Panel (Left Side) */}
      <div className="absolute top-4 left-4 z-[400] flex flex-col gap-1.5">
        <button 
          onClick={handleZoomIn}
          className="w-10 h-10 bg-white hover:bg-navy text-navy hover:text-white rounded-xl shadow-lux flex items-center justify-center transition-all cursor-pointer border border-navy/10"
          title="Zoom In"
        >
          <ZoomIn size={16} />
        </button>
        <button 
          onClick={handleZoomOut}
          className="w-10 h-10 bg-white hover:bg-navy text-navy hover:text-white rounded-xl shadow-lux flex items-center justify-center transition-all cursor-pointer border border-navy/10"
          title="Zoom Out"
        >
          <ZoomOut size={16} />
        </button>
        <button 
          onClick={handleCenterKenya}
          className="w-10 h-10 bg-white hover:bg-safari text-navy hover:text-white rounded-xl shadow-lux flex items-center justify-center transition-all cursor-pointer border border-navy/10 mt-1"
          title="Zoom to Entire Kenya"
        >
          <Crosshair size={16} />
        </button>
        <button 
          onClick={handleNearMe}
          disabled={isLocating}
          className={`w-10 h-10 rounded-xl shadow-lux flex items-center justify-center transition-all cursor-pointer border ${
            isNearMeActive 
              ? 'bg-safari text-white border-safari' 
              : 'bg-white hover:bg-safari text-navy hover:text-white border-navy/10'
          }`}
          title="Near My Location (20km)"
        >
          <Locate size={18} className={isLocating ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Top Right Action Overlay: 'Near My Location' + Plotted Count */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col items-end gap-2">
        <button
          onClick={isNearMeActive ? handleClearLocationFilter : handleNearMe}
          disabled={isLocating}
          className={`h-10 px-4 rounded-xl font-black text-xs uppercase tracking-wider shadow-2xl flex items-center gap-2 transition-all cursor-pointer border backdrop-blur-md ${
            isNearMeActive
              ? 'bg-safari text-white border-safari hover:opacity-95'
              : 'bg-navy/90 hover:bg-navy text-white border-white/20'
          }`}
        >
          <Locate size={15} className={isLocating ? 'animate-spin text-safari' : isNearMeActive ? 'text-white' : 'text-safari'} />
          <span className="hidden sm:inline">{isLocating ? 'Locating...' : isNearMeActive ? 'Near Me (20km Active)' : 'Near My Location'}</span>
          <span className="sm:hidden">{isLocating ? 'Locating' : isNearMeActive ? '20km' : 'Near Me'}</span>
          {isNearMeActive && (
            <X size={14} className="ml-1 opacity-70 hover:opacity-100" />
          )}
        </button>

        {/* Registered Places Plotted Badge */}
        <div className="bg-white/95 backdrop-blur-md border border-navy/10 text-navy text-[10px] font-bold px-3 py-1 rounded-xl shadow-md flex items-center gap-1.5">
          <MapPin size={12} className="text-safari shrink-0" />
          <span>
            {plottedCount} {plottedCount === 1 ? 'place' : 'places'} mapped
            {activeTown ? ` in ${activeTown}` : activeRegion ? ` in ${activeRegion}` : ''}
          </span>
        </div>

        {/* Empty Region Notice */}
        {activeRegion && plottedCount === 0 && (
          <div className="bg-navy/95 backdrop-blur-md border border-white/15 text-white text-[10px] font-bold px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-2">
            <span>No registered places in {activeRegion} yet.</span>
            <button
              onClick={() => handleSelectRegion('')}
              className="text-safari underline cursor-pointer ml-1"
            >
              Show All
            </button>
          </div>
        )}

        {/* Nearby Count Notification Banner */}
        {isNearMeActive && (
          <div className="bg-navy/95 backdrop-blur-md border border-white/15 text-white text-[10px] font-bold px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
            <span>
              {nearbyCount !== null && nearbyCount > 0
                ? `${nearbyCount} place${nearbyCount === 1 ? '' : 's'} within 20km`
                : 'No places within 20km. Displaying all Kenyan spots.'}
            </span>
          </div>
        )}

        {/* Location Permission / Error Toast */}
        {locationError && (
          <div className="bg-red-950/90 border border-red-500/40 text-red-200 text-[10px] font-bold p-3 rounded-xl shadow-2xl max-w-xs flex items-start gap-2 animate-fadeIn">
            <AlertCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">
              <span>{locationError}</span>
            </div>
            <button onClick={() => setLocationError(null)} className="text-red-300 hover:text-white p-0.5">
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Floating Regions & Active Towns Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-[400] bg-navy/95 backdrop-blur-md border border-white/10 rounded-2xl p-2 sm:p-3 shadow-2xl flex flex-col gap-2 overflow-hidden">
        {activeRegion && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 shrink-0">
              <MapPin size={12} className="text-safari shrink-0" />
              <span className="text-[9px] font-black uppercase tracking-widest text-white/80">
                Active Towns in {activeRegion}
              </span>
            </div>

            {activeTownsInRegion.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none whitespace-nowrap py-0.5 px-0.5 max-w-full">
                <button
                  onClick={() => handleSelectTown('')}
                  className={`px-2.5 h-6 text-[9px] font-extrabold uppercase tracking-wider rounded-lg transition-all cursor-pointer border shrink-0 ${
                    !activeTown
                      ? 'bg-safari text-white border-safari'
                      : 'bg-white/10 hover:bg-white/20 text-white/80 border-white/10'
                  }`}
                >
                  All Towns ({activeRegionStat?.count || 0})
                </button>
                {activeTownsInRegion.map((t) => {
                  const isSelected = activeTown.toLowerCase() === t.town.toLowerCase();
                  return (
                    <button
                      key={t.town}
                      onClick={() => handleSelectTown(t.town)}
                      className={`px-2.5 h-6 text-[9px] font-extrabold uppercase tracking-wider rounded-lg transition-all cursor-pointer border shrink-0 ${
                        isSelected
                          ? 'bg-safari text-white border-safari'
                          : 'bg-white/10 hover:bg-safari/80 text-white border-white/10'
                      }`}
                    >
                      {t.town} ({t.count})
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="text-[10px] text-white/50 italic">
                No active towns with registered places in {activeRegion} yet.
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
              <Navigation size={12} className="text-safari rotate-45" />
            </div>
            <div>
              <div className="text-[9px] font-black uppercase tracking-widest text-safari leading-none">Regions</div>
              <div className="text-[9px] font-medium text-white/50 hidden sm:block">Filter & active towns</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none whitespace-nowrap py-0.5 px-0.5 max-w-full">
            <button
              onClick={() => handleSelectRegion('')}
              className={`px-3 h-7 text-[9px] font-extrabold uppercase tracking-wider rounded-lg transition-all cursor-pointer border shrink-0 active:scale-95 ${
                !activeRegion
                  ? 'bg-safari text-white border-safari'
                  : 'bg-white/10 hover:bg-safari text-white border-white/10'
              }`}
            >
              All Regions
            </button>
            {regionButtons.map((r) => {
              const isSelected = activeRegion.toLowerCase() === r.label.toLowerCase();
              return (
                <button
                  key={r.label}
                  onClick={() => handleSelectRegion(r.label)}
                  className={`px-3 h-7 text-[9px] font-extrabold uppercase tracking-wider rounded-lg transition-all cursor-pointer border shrink-0 active:scale-95 ${
                    isSelected
                      ? 'bg-safari text-white border-safari'
                      : r.count > 0
                        ? 'bg-white/10 hover:bg-safari text-white border-white/10'
                        : 'bg-white/5 hover:bg-white/15 text-white/45 border-white/5'
                  }`}
                >
                  {r.label} ({r.count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Leaflet Custom Style & Tailwind Reset Protection */}
      <style>{`
        .leaflet-container {
          font-family: 'Josefin Sans', sans-serif !important;
          background: #e8ecef !important;
        }
        .leaflet-container .leaflet-pane,
        .leaflet-container .leaflet-tile-container,
        .leaflet-container .leaflet-tile,
        .leaflet-container img.leaflet-tile,
        .leaflet-container .leaflet-marker-icon,
        .leaflet-container .leaflet-marker-shadow {
          max-width: none !important;
          max-height: none !important;
        }
        .leaflet-container img.leaflet-tile {
          width: 256px !important;
          height: 256px !important;
        }
        .leaflet-control-attribution {
          margin-bottom: ${activeRegion ? '104px' : '64px'} !important;
          background: rgba(255, 255, 255, 0.85) !important;
          backdrop-filter: blur(4px);
          border-radius: 6px;
          padding: 2px 6px !important;
          font-size: 10px !important;
        }
        .pk-marker, .pk-user-marker {
          background: transparent !important;
          border: none !important;
        }
        .pk-marker:hover {
          z-index: 9999 !important;
        }
        .pk-marker-wrap .pk-marker-card {
          position: absolute;
          bottom: 44px;
          left: 50%;
          transform: translateX(-50%) scale(0.9);
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          z-index: 40;
          transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease;
        }
        .pk-marker-wrap:hover .pk-marker-pin {
          transform: scale(1.22);
        }
        .pk-marker-wrap:hover .pk-marker-card {
          opacity: 1;
          visibility: visible;
          transform: translateX(-50%) scale(1);
        }
        .pk-popup .leaflet-popup-content-wrapper {
          background-color: #FAFAF8 !important;
          border-radius: 1rem !important;
          padding: 6px !important;
          box-shadow: 0 25px 50px -12px rgba(13, 27, 42, 0.25) !important;
          border: 1px solid rgba(13, 27, 42, 0.05) !important;
        }
        .pk-popup .leaflet-popup-tip {
          background-color: #FAFAF8 !important;
        }
      `}</style>
    </div>
  );
};
