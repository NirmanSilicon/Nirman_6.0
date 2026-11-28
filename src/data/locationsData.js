export const ODISHA_LOCATIONS = [
  {
    id: 'bhubaneswar',
    name: { en: 'Bhubaneswar, Khordha (Odisha)', hi: 'भुवनेश्वर, खुर्दा (ओडिशा)', or: 'ଭୁବନେଶ୍ୱର, ଖୋର୍ଦ୍ଧା (ଓଡ଼ିଶା)' },
    village: 'Bhubaneswar',
    district: 'Khordha',
    state: 'Odisha',
    lat: 20.2961,
    lon: 85.8245
  },
  {
    id: 'cuttack',
    name: { en: 'Cuttack (Odisha)', hi: 'कटक (ओडिशा)', or: 'କଟକ (ଓଡ଼ିଶା)' },
    village: 'Cuttack',
    district: 'Cuttack',
    state: 'Odisha',
    lat: 20.4625,
    lon: 85.883
  },
  {
    id: 'puri',
    name: { en: 'Puri (Odisha)', hi: 'पुरी (ओडिशा)', or: 'ପୁରୀ (ଓଡ଼ିଶା)' },
    village: 'Puri',
    district: 'Puri',
    state: 'Odisha',
    lat: 19.8135,
    lon: 85.8312
  },
  {
    id: 'sambalpur',
    name: { en: 'Sambalpur (Odisha)', hi: 'संबलपुर (ओडिशा)', or: 'ସମ୍ବଲପୁର (ଓଡ଼ିଶା)' },
    village: 'Sambalpur',
    district: 'Sambalpur',
    state: 'Odisha',
    lat: 21.4669,
    lon: 83.9812
  },
  {
    id: 'berhampur',
    name: { en: 'Berhampur, Ganjam (Odisha)', hi: 'बरहमपुर, गंजाम (ओडिशा)', or: 'ବ୍ରହ୍ମପୁର, ଗଞ୍ଜାମ (ଓଡ଼ିଶା)' },
    village: 'Berhampur',
    district: 'Ganjam',
    state: 'Odisha',
    lat: 19.315,
    lon: 84.7941
  },
  {
    id: 'balasore',
    name: { en: 'Balasore (Odisha)', hi: 'बालेश्वर (ओडिशा)', or: 'ବାଲେଶ୍ୱର (ଓଡ଼ିଶା)' },
    village: 'Balasore',
    district: 'Balasore',
    state: 'Odisha',
    lat: 21.4934,
    lon: 86.9135
  },
  {
    id: 'koraput',
    name: { en: 'Koraput (Odisha)', hi: 'कोरापुट (ओडिशा)', or: 'କୋରାପୁଟ (ଓଡ଼ିଶା)' },
    village: 'Koraput',
    district: 'Koraput',
    state: 'Odisha',
    lat: 18.8135,
    lon: 82.7123
  },
  {
    id: 'bargarh',
    name: { en: 'Bargarh (Odisha)', hi: 'बरगढ़ (ओडिशा)', or: 'ବରଗଡ଼ (ଓଡ଼ିଶା)' },
    village: 'Bargarh',
    district: 'Bargarh',
    state: 'Odisha',
    lat: 21.335,
    lon: 83.6194
  }
];

export const DEFAULT_LOCATION = ODISHA_LOCATIONS[0];

export function findLocationByText(district = '', village = '') {
  const query = `${village} ${district}`.toLowerCase();
  const match = ODISHA_LOCATIONS.find(
    (loc) =>
      query.includes(loc.district.toLowerCase()) ||
      query.includes(loc.village.toLowerCase())
  );
  return match || DEFAULT_LOCATION;
}
