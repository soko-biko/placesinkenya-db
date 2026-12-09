export interface KenyaRegionMeta {
  id: string;
  label: string;
  suggestedTowns: string[];
}

export const KENYA_REGIONS: KenyaRegionMeta[] = [
  {
    id: 'nairobi',
    label: 'Nairobi',
    suggestedTowns: ['Nairobi', 'Westlands', 'Gigiri', 'Karen', 'Kilimani', 'Ruaka', 'Kiambu', 'Thika']
  },
  {
    id: 'coast',
    label: 'Coastline',
    suggestedTowns: ['Mombasa', 'Diani', 'Watamu', 'Malindi', 'Kilifi', 'Lamu', 'Nyali', 'Kwale']
  },
  {
    id: 'rift',
    label: 'Rift Valley',
    suggestedTowns: ['Naivasha', 'Nakuru', 'Eldoret', 'Kajiado', 'Ngong', 'Kericho', 'Baringo', 'Kitale']
  },
  {
    id: 'mtkenya',
    label: 'Mt. Kenya',
    suggestedTowns: ['Nanyuki', 'Nyeri', 'Sagana', 'Meru', 'Embu', 'Laikipia', 'Karatina']
  },
  {
    id: 'mara',
    label: 'Maasai Mara',
    suggestedTowns: ['Maasai Mara', 'Narok', 'Talek', 'Sekenani']
  },
  {
    id: 'amboseli',
    label: 'Amboseli',
    suggestedTowns: ['Amboseli', 'Loitokitok', 'Voi', 'Tsavo', 'Taveta']
  },
  {
    id: 'northern',
    label: 'Northern Kenya',
    suggestedTowns: ['Samburu', 'Isiolo', 'Lodwar', 'Marsabit', 'Maralal', 'Garissa']
  },
  {
    id: 'western',
    label: 'Western Kenya',
    suggestedTowns: ['Kisumu', 'Kakamega', 'Kisii', 'Bungoma', 'Busia', 'Homa Bay']
  }
];

export const ALL_SUGGESTED_TOWNS = Array.from(
  new Set(KENYA_REGIONS.flatMap(r => r.suggestedTowns))
);
