import type { PlaceType } from '../types'

// Well-known electronics parts markets and repair clusters, used alongside the authorised-recycler register.
export const SHOPS: { name: string; type: PlaceType; lat: number; lng: number; address: string; hours: string }[] = [
  { name: 'Nehru Place IT Market', type: 'reseller', lat: 28.5494, lng: 77.2518, address: 'Nehru Place, New Delhi 110019', hours: 'Mon-Sat 10:00-19:00' },
  { name: 'Lajpat Rai Market (Chandni Chowk)', type: 'reseller', lat: 28.6562, lng: 77.2371, address: 'Lajpat Rai Market, Old Delhi 110006', hours: 'Mon-Sat 10:30-19:00' },
  { name: 'Gaffar Market Mobile Repair Lane', type: 'repair', lat: 28.6431, lng: 77.1906, address: 'Gaffar Market, Karol Bagh, New Delhi 110005', hours: 'Daily 10:30-20:00' },
  { name: 'Lamington Road Electronics Market', type: 'reseller', lat: 18.9626, lng: 72.8190, address: 'Lamington Road, Grant Road, Mumbai 400007', hours: 'Mon-Sat 10:30-19:30' },
  { name: 'Manish Market Component Lane', type: 'reseller', lat: 18.9480, lng: 72.8330, address: 'Manish Market, Crawford Market, Mumbai 400003', hours: 'Mon-Sat 11:00-19:00' },
  { name: 'SP Road Electronics Market', type: 'reseller', lat: 12.9716, lng: 77.5780, address: 'SP Road, Bengaluru 560002', hours: 'Mon-Sat 10:00-19:30' },
  { name: 'Chickpet Component Bazaar', type: 'reseller', lat: 12.9663, lng: 77.5747, address: 'Chickpet, Bengaluru 560053', hours: 'Mon-Sat 10:00-19:00' },
  { name: 'Ritchie Street Electronics Hub', type: 'reseller', lat: 13.0646, lng: 80.2646, address: 'Ritchie Street, Mount Road, Chennai 600002', hours: 'Mon-Sat 10:00-19:30' },
  { name: 'Burma Bazaar Parts Market', type: 'reseller', lat: 13.0888, lng: 80.2866, address: 'Parry\'s Corner, Chennai 600001', hours: 'Mon-Sat 10:00-19:00' },
  { name: 'Jagdish Market Electronics', type: 'reseller', lat: 17.3840, lng: 78.4790, address: 'Jagdish Market, Abids, Hyderabad 500001', hours: 'Mon-Sat 10:30-20:00' },
  { name: 'Chandni Chowk Electronics Market', type: 'reseller', lat: 22.5670, lng: 88.3580, address: 'Chandni Chowk, Central Avenue, Kolkata 700072', hours: 'Mon-Sat 10:30-19:30' },
  { name: 'Saheed Nagar Electronics Lane', type: 'reseller', lat: 20.2886, lng: 85.8470, address: 'Saheed Nagar, Bhubaneswar 751007', hours: 'Mon-Sat 10:30-20:00' },
  { name: 'Unit-1 Market Mobile and PC Repair', type: 'repair', lat: 20.2713, lng: 85.8400, address: 'Unit-1 Market, Bhubaneswar 751009', hours: 'Daily 10:00-20:00' },
  { name: 'Janpath Laptop Repair Cluster', type: 'repair', lat: 20.2670, lng: 85.8410, address: 'Janpath, Bhubaneswar 751001', hours: 'Mon-Sat 10:30-19:30' },
  { name: 'Cuttack Badambadi Electronics Bazaar', type: 'reseller', lat: 20.4670, lng: 85.8830, address: 'Badambadi, Cuttack 753009', hours: 'Mon-Sat 10:30-19:30' },
  { name: 'Law Garden Electronics Market', type: 'reseller', lat: 23.0270, lng: 72.5560, address: 'Law Garden, Ellisbridge, Ahmedabad 380006', hours: 'Mon-Sat 10:30-19:30' },
  { name: 'Laxmi Road Computer Market', type: 'reseller', lat: 18.5160, lng: 73.8560, address: 'Laxmi Road, Pune 411002', hours: 'Mon-Sat 10:30-20:00' },
  { name: 'Hazratganj Electronics Arcade', type: 'reseller', lat: 26.8500, lng: 80.9400, address: 'Hazratganj, Lucknow 226001', hours: 'Mon-Sat 10:30-20:00' },
  { name: 'Johari Bazaar Mobile Repair Lane', type: 'repair', lat: 26.9190, lng: 75.8250, address: 'Johari Bazaar, Jaipur 302003', hours: 'Daily 10:30-20:30' },
  { name: 'Ranchi Main Road Electronics', type: 'reseller', lat: 23.3700, lng: 85.3240, address: 'Main Road, Ranchi 834001', hours: 'Mon-Sat 10:30-19:30' },
]
