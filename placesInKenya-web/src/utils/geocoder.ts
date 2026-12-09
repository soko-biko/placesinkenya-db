import { Place } from '../types';

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function withSpread(baseLat: number, baseLng: number, place: Place, scale = 0.012): [number, number] {
  const seed = hashSeed(`${place.id || ''}:${place.name || ''}:${place.location || ''}`);
  const angle = (seed % 360) * (Math.PI / 180);
  const radius = (((seed >> 4) % 100) / 100) * scale;
  return [
    baseLat + Math.sin(angle) * radius,
    baseLng + Math.cos(angle) * radius
  ];
}

function parseCoordsFromUrl(url?: string): [number, number] | null {
  if (!url || typeof url !== 'string') return null;
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  const qMatch = url.match(/[?&](?:q|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (qMatch) {
    const lat = parseFloat(qMatch[1]);
    const lng = parseFloat(qMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
}

/**
 * Returns accurate geographic coordinates for typical locations, cities, counties, or national parks in Kenya.
 * Supports explicit lat/lng fields, Maps URLs, and keyword matching with non-overlapping jitter for all registered places.
 */
export function getCoordinates(place: Place): [number, number] {
  const p = place as any;

  // 1. Explicit coordinate fields
  if (p.lat !== undefined && p.lng !== undefined && p.lat !== null && p.lng !== null) {
    const lat = parseFloat(p.lat);
    const lng = parseFloat(p.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
      return [lat, lng];
    }
  }
  if (p.latitude !== undefined && p.longitude !== undefined && p.latitude !== null && p.longitude !== null) {
    const lat = parseFloat(p.latitude);
    const lng = parseFloat(p.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
      return [lat, lng];
    }
  }
  if (p.coordinates && typeof p.coordinates === 'object') {
    const lat = parseFloat(p.coordinates.lat ?? p.coordinates.latitude);
    const lng = parseFloat(p.coordinates.lng ?? p.coordinates.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
      return [lat, lng];
    }
  }

  // 2. Embedded coordinates inside mapsLink or bookingLink
  const urlCoords = parseCoordsFromUrl(p.mapsLink) || parseCoordsFromUrl(p.bookingLink);
  if (urlCoords) return urlCoords;

  const nameLower = (place.name || p.title || '').toLowerCase();
  const townLower = (place.town || '').toLowerCase();
  const regionLower = (place.region || '').toLowerCase();
  const locLower = (place.location || '').toLowerCase();
  const combined = `${nameLower} ${townLower} ${locLower} ${regionLower}`;

  // 3. Specific landmark & attraction matches
  if (combined.includes('maasai mara') || combined.includes('mara safari') || combined.includes('mara')) {
    return withSpread(-1.49, 35.14, place, 0.045);
  }
  if (combined.includes('diani') || combined.includes('ukunda') || combined.includes('kwale')) {
    return withSpread(-4.2799, 39.5947, place, 0.015);
  }
  if (combined.includes('carnivore')) {
    return [-1.3256, 36.8051];
  }
  if (combined.includes('alchemist')) {
    return [-1.2644, 36.8044];
  }
  if (combined.includes('village market')) {
    return [-1.2335, 36.8005];
  }
  if (combined.includes('karen')) {
    return withSpread(-1.3197, 36.7068, place, 0.012);
  }
  if (combined.includes('westlands')) {
    return withSpread(-1.2673, 36.811, place, 0.01);
  }
  if (combined.includes('kilimani') || combined.includes('lavington') || combined.includes('kileleshwa')) {
    return withSpread(-1.2886, 36.7848, place, 0.01);
  }
  if (combined.includes('gigiri') || combined.includes('runda') || combined.includes('karura')) {
    return withSpread(-1.2367, 36.809, place, 0.01);
  }
  if (combined.includes('ngong') || combined.includes('kajiado')) {
    return withSpread(-1.4038, 36.6375, place, 0.02);
  }
  if (combined.includes('savage wilderness') || combined.includes('sagana')) {
    return withSpread(-0.7254, 37.2104, place, 0.015);
  }
  if (combined.includes("hell's gate") || combined.includes('hells gate') || combined.includes('naivasha')) {
    return withSpread(-0.8926, 36.3235, place, 0.025);
  }
  if (combined.includes('mama oliech')) {
    return [-1.2882, 36.7952];
  }

  // 4. Kenyan cities, towns & national parks
  const kenyanLocations: Array<{ keywords: string[]; coords: [number, number]; spread?: number }> = [
    { keywords: ['nairobi'], coords: [-1.2921, 36.8219], spread: 0.025 },
    { keywords: ['mombasa', 'nyali', 'bamburi', 'shanzu'], coords: [-4.0435, 39.6682], spread: 0.02 },
    { keywords: ['watamu'], coords: [-3.3536, 40.0203], spread: 0.015 },
    { keywords: ['malindi'], coords: [-3.2192, 40.1169], spread: 0.015 },
    { keywords: ['kilifi'], coords: [-3.6305, 39.8499], spread: 0.015 },
    { keywords: ['lamu', 'shela'], coords: [-2.2717, 40.902], spread: 0.015 },
    { keywords: ['coast'], coords: [-4.0435, 39.6682], spread: 0.03 },
    { keywords: ['kisumu', 'victoria'], coords: [-0.0917, 34.768], spread: 0.02 },
    { keywords: ['nakuru', 'elementaita'], coords: [-0.3031, 36.08], spread: 0.02 },
    { keywords: ['nanyuki', 'laikipia', 'ol pejeta', 'lewa'], coords: [0.016, 37.0734], spread: 0.03 },
    { keywords: ['mount kenya', 'mt. kenya', 'mt kenya', 'nyeri'], coords: [-0.4197, 36.9476], spread: 0.025 },
    { keywords: ['meru'], coords: [0.0463, 37.6559], spread: 0.02 },
    { keywords: ['samburu', 'northern'], coords: [0.5682, 37.5833], spread: 0.035 },
    { keywords: ['tsavo', 'voi', 'taita'], coords: [-3.3961, 38.5561], spread: 0.04 },
    { keywords: ['amboseli'], coords: [-2.6527, 37.2606], spread: 0.03 },
    { keywords: ['eldoret', 'uasin gishu'], coords: [0.5143, 35.2698], spread: 0.02 },
    { keywords: ['kisii'], coords: [-0.6817, 34.7667], spread: 0.015 },
    { keywords: ['kakamega'], coords: [0.2827, 34.7519], spread: 0.015 },
    { keywords: ['kericho'], coords: [-0.3689, 35.2863], spread: 0.015 },
    { keywords: ['baringo', 'bogoria'], coords: [0.6167, 36.0833], spread: 0.025 },
    { keywords: ['turkana', 'lodwar'], coords: [3.1191, 35.5973], spread: 0.035 },
    { keywords: ['thika'], coords: [-1.0332, 37.0693], spread: 0.015 },
    { keywords: ['machakos'], coords: [-1.5177, 37.2634], spread: 0.015 },
    { keywords: ['kiambu', 'limuru', 'tigoni'], coords: [-1.1714, 36.8356], spread: 0.018 },
    { keywords: ['western'], coords: [-0.1022, 34.7617], spread: 0.03 },
    { keywords: ['rift'], coords: [-0.8926, 36.3235], spread: 0.04 }
  ];

  for (const entry of kenyanLocations) {
    if (entry.keywords.some((kw) => combined.includes(kw))) {
      return withSpread(entry.coords[0], entry.coords[1], place, entry.spread ?? 0.015);
    }
  }

  // 5. Fallback spread around central Kenya so unrecognized locations never stack on top of one another
  return withSpread(-0.55, 36.9, place, 0.65);
}
