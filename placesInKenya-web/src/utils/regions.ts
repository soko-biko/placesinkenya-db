import { Place } from '../types';

export interface KenyaRegionMeta {
  id: string;
  label: string;
  center: [number, number];
  zoom: number;
  aliases: string[];
  suggestedTowns: string[];
}

export const KENYA_REGIONS: KenyaRegionMeta[] = [
  {
    id: 'nairobi',
    label: 'Nairobi',
    center: [-1.2921, 36.8219],
    zoom: 11,
    aliases: ['nairobi', 'westlands', 'gigiri', 'karen', 'kilimani', 'lavington', 'kileleshwa', 'runda', 'ruaka', 'cbd', 'langata', "lang'ata", 'kasarani', 'embakasi', 'kiambu', 'limuru', 'tigoni', 'thika', 'juja', 'ruiru'],
    suggestedTowns: ['Nairobi', 'Westlands', 'Gigiri', 'Karen', 'Kilimani', 'Ruaka', 'Kiambu', 'Thika']
  },
  {
    id: 'coast',
    label: 'Coastline',
    center: [-4.0435, 39.6682],
    zoom: 9,
    aliases: ['coast', 'coastline', 'mombasa', 'diani', 'ukunda', 'kwale', 'watamu', 'malindi', 'kilifi', 'lamu', 'shela', 'nyali', 'bamburi', 'shanzu', 'shimoni', 'mtwapa'],
    suggestedTowns: ['Mombasa', 'Diani', 'Watamu', 'Malindi', 'Kilifi', 'Lamu', 'Nyali', 'Kwale']
  },
  {
    id: 'rift',
    label: 'Rift Valley',
    center: [-0.65, 36.05],
    zoom: 8,
    aliases: ['rift', 'rift valley', 'naivasha', 'nakuru', 'eldoret', 'kajiado', 'ngong', 'elementaita', 'baringo', 'bogoria', 'kericho', 'kitale', 'uasin gishu', "hell's gate", 'hells gate', 'gilgil'],
    suggestedTowns: ['Naivasha', 'Nakuru', 'Eldoret', 'Kajiado', 'Ngong', 'Kericho', 'Baringo', 'Kitale']
  },
  {
    id: 'mtkenya',
    label: 'Mt. Kenya',
    center: [-0.25, 37.25],
    zoom: 9,
    aliases: ['mt. kenya', 'mt kenya', 'mount kenya', 'nanyuki', 'nyeri', 'sagana', 'meru', 'embu', 'laikipia', 'ol pejeta', 'lewa', 'kirinyaga', 'karatina', "murang'a", 'muranga', 'naro moru', 'chogoria'],
    suggestedTowns: ['Nanyuki', 'Nyeri', 'Sagana', 'Meru', 'Embu', 'Laikipia', 'Karatina']
  },
  {
    id: 'mara',
    label: 'Maasai Mara',
    center: [-1.49, 35.14],
    zoom: 10,
    aliases: ['maasai mara', 'masai mara', 'mara', 'narok', 'talek', 'sekenani', 'oloololo'],
    suggestedTowns: ['Maasai Mara', 'Narok', 'Talek', 'Sekenani']
  },
  {
    id: 'amboseli',
    label: 'Amboseli',
    center: [-2.75, 37.55],
    zoom: 9,
    aliases: ['amboseli', 'kimana', 'loitokitok', 'oloitokitok', 'namanga', 'tsavo', 'voi', 'taita', 'taveta'],
    suggestedTowns: ['Amboseli', 'Loitokitok', 'Voi', 'Tsavo', 'Taveta']
  },
  {
    id: 'northern',
    label: 'Northern Kenya',
    center: [1.1, 37.6],
    zoom: 7,
    aliases: ['northern', 'northern kenya', 'samburu', 'isiolo', 'marsabit', 'turkana', 'lodwar', 'maralal', 'garissa', 'wajir', 'mandera', 'moyale', "archer's post"],
    suggestedTowns: ['Samburu', 'Isiolo', 'Lodwar', 'Marsabit', 'Maralal', 'Garissa']
  },
  {
    id: 'western',
    label: 'Western Kenya',
    center: [-0.1022, 34.7617],
    zoom: 9,
    aliases: ['western', 'western kenya', 'kisumu', 'kakamega', 'kisii', 'bungoma', 'busia', 'homa bay', 'homabay', 'rusinga', 'siaya', 'migori', 'victoria'],
    suggestedTowns: ['Kisumu', 'Kakamega', 'Kisii', 'Bungoma', 'Busia', 'Homa Bay']
  }
];

const TOWN_KEYWORDS: Array<{ keyword: string; town: string; region: string }> = [
  { keyword: 'maasai mara', town: 'Maasai Mara', region: 'Maasai Mara' },
  { keyword: 'masai mara', town: 'Maasai Mara', region: 'Maasai Mara' },
  { keyword: 'narok', town: 'Narok', region: 'Maasai Mara' },
  { keyword: 'talek', town: 'Talek', region: 'Maasai Mara' },
  { keyword: 'sekenani', town: 'Sekenani', region: 'Maasai Mara' },
  { keyword: 'diani', town: 'Diani', region: 'Coastline' },
  { keyword: 'ukunda', town: 'Diani', region: 'Coastline' },
  { keyword: 'kwale', town: 'Diani', region: 'Coastline' },
  { keyword: 'mombasa', town: 'Mombasa', region: 'Coastline' },
  { keyword: 'nyali', town: 'Nyali', region: 'Coastline' },
  { keyword: 'bamburi', town: 'Bamburi', region: 'Coastline' },
  { keyword: 'watamu', town: 'Watamu', region: 'Coastline' },
  { keyword: 'malindi', town: 'Malindi', region: 'Coastline' },
  { keyword: 'kilifi', town: 'Kilifi', region: 'Coastline' },
  { keyword: 'lamu', town: 'Lamu', region: 'Coastline' },
  { keyword: 'westlands', town: 'Westlands', region: 'Nairobi' },
  { keyword: 'gigiri', town: 'Gigiri', region: 'Nairobi' },
  { keyword: 'karen', town: 'Karen', region: 'Nairobi' },
  { keyword: 'kilimani', town: 'Kilimani', region: 'Nairobi' },
  { keyword: 'lavington', town: 'Lavington', region: 'Nairobi' },
  { keyword: 'ruaka', town: 'Ruaka', region: 'Nairobi' },
  { keyword: 'runda', town: 'Runda', region: 'Nairobi' },
  { keyword: 'kiambu', town: 'Kiambu', region: 'Nairobi' },
  { keyword: 'limuru', town: 'Limuru', region: 'Nairobi' },
  { keyword: 'thika', town: 'Thika', region: 'Nairobi' },
  { keyword: 'nairobi', town: 'Nairobi', region: 'Nairobi' },
  { keyword: 'ngong', town: 'Ngong', region: 'Rift Valley' },
  { keyword: 'kajiado', town: 'Kajiado', region: 'Rift Valley' },
  { keyword: 'naivasha', town: 'Naivasha', region: 'Rift Valley' },
  { keyword: "hell's gate", town: 'Naivasha', region: 'Rift Valley' },
  { keyword: 'nakuru', town: 'Nakuru', region: 'Rift Valley' },
  { keyword: 'eldoret', town: 'Eldoret', region: 'Rift Valley' },
  { keyword: 'kericho', town: 'Kericho', region: 'Rift Valley' },
  { keyword: 'baringo', town: 'Baringo', region: 'Rift Valley' },
  { keyword: 'sagana', town: 'Sagana', region: 'Mt. Kenya' },
  { keyword: 'nanyuki', town: 'Nanyuki', region: 'Mt. Kenya' },
  { keyword: 'nyeri', town: 'Nyeri', region: 'Mt. Kenya' },
  { keyword: 'laikipia', town: 'Laikipia', region: 'Mt. Kenya' },
  { keyword: 'meru', town: 'Meru', region: 'Mt. Kenya' },
  { keyword: 'embu', town: 'Embu', region: 'Mt. Kenya' },
  { keyword: 'amboseli', town: 'Amboseli', region: 'Amboseli' },
  { keyword: 'tsavo', town: 'Tsavo', region: 'Amboseli' },
  { keyword: 'voi', town: 'Voi', region: 'Amboseli' },
  { keyword: 'samburu', town: 'Samburu', region: 'Northern Kenya' },
  { keyword: 'isiolo', town: 'Isiolo', region: 'Northern Kenya' },
  { keyword: 'turkana', town: 'Lodwar', region: 'Northern Kenya' },
  { keyword: 'lodwar', town: 'Lodwar', region: 'Northern Kenya' },
  { keyword: 'marsabit', town: 'Marsabit', region: 'Northern Kenya' },
  { keyword: 'garissa', town: 'Garissa', region: 'Northern Kenya' },
  { keyword: 'kisumu', town: 'Kisumu', region: 'Western Kenya' },
  { keyword: 'kakamega', town: 'Kakamega', region: 'Western Kenya' },
  { keyword: 'kisii', town: 'Kisii', region: 'Western Kenya' },
  { keyword: 'bungoma', town: 'Bungoma', region: 'Western Kenya' },
  { keyword: 'busia', town: 'Busia', region: 'Western Kenya' },
  { keyword: 'homa bay', town: 'Homa Bay', region: 'Western Kenya' },
  { keyword: 'victoria', town: 'Kisumu', region: 'Western Kenya' }
];

export const ALL_SUGGESTED_TOWNS = Array.from(
  new Set(KENYA_REGIONS.flatMap(r => r.suggestedTowns))
);

export function normalizeRegionName(raw?: string | null): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();

  for (const reg of KENYA_REGIONS) {
    if (reg.label.toLowerCase() === lower || reg.id === lower) {
      return reg.label;
    }
    if (reg.aliases.some(alias => lower === alias || lower.includes(alias))) {
      return reg.label;
    }
  }
  return cleaned;
}

export function resolvePlaceRegion(place: Partial<Place> & { title?: string }): string {
  if (place.region && place.region.trim()) {
    return normalizeRegionName(place.region);
  }

  const combined = `${place.town || ''} ${place.location || ''} ${place.name || place.title || ''}`.toLowerCase();
  for (const entry of TOWN_KEYWORDS) {
    if (combined.includes(entry.keyword)) {
      return entry.region;
    }
  }
  for (const reg of KENYA_REGIONS) {
    if (reg.aliases.some(alias => combined.includes(alias))) {
      return reg.label;
    }
  }
  return 'Other Regions';
}

export function resolvePlaceTown(place: Partial<Place> & { title?: string }): string {
  if (place.town && place.town.trim()) {
    return place.town.trim();
  }

  const combined = `${place.name || place.title || ''} ${place.location || ''}`.toLowerCase();
  for (const entry of TOWN_KEYWORDS) {
    if (combined.includes(entry.keyword)) {
      return entry.town;
    }
  }

  const loc = (place.location || '').trim();
  if (loc) {
    const firstPart = loc.split(',')[0].trim();
    if (firstPart && firstPart.toLowerCase() !== 'kenya') {
      return firstPart;
    }
  }
  return 'Kenya';
}

export function getRegionMeta(regionLabel: string): KenyaRegionMeta | undefined {
  const normalized = normalizeRegionName(regionLabel).toLowerCase();
  return KENYA_REGIONS.find(
    r => r.label.toLowerCase() === normalized || r.id === normalized
  );
}

export interface ActiveTownStat {
  town: string;
  count: number;
}

export interface ActiveRegionStat {
  region: string;
  count: number;
  towns: ActiveTownStat[];
}

/**
 * Computes active regions and active towns per region from currently registered/loaded places.
 * Later can sort/augment by popularity/user traffic.
 */
export function getActiveRegionDirectory(places: Place[]): ActiveRegionStat[] {
  const regionMap: Record<string, { count: number; towns: Record<string, number> }> = {};

  places.forEach((p) => {
    if (!p) return;
    const region = resolvePlaceRegion(p);
    const town = resolvePlaceTown(p);
    if (!regionMap[region]) {
      regionMap[region] = { count: 0, towns: {} };
    }
    regionMap[region].count += 1;
    regionMap[region].towns[town] = (regionMap[region].towns[town] || 0) + 1;
  });

  const canonicalOrder = KENYA_REGIONS.map(r => r.label);
  const allRegionNames = Array.from(
    new Set([...canonicalOrder, ...Object.keys(regionMap)])
  ).filter(name => (regionMap[name]?.count || 0) > 0);

  return allRegionNames.map((region) => {
    const entry = regionMap[region];
    const towns = Object.entries(entry.towns)
      .map(([town, count]) => ({ town, count }))
      .sort((a, b) => b.count - a.count || a.town.localeCompare(b.town));

    return {
      region,
      count: entry.count,
      towns
    };
  });
}
