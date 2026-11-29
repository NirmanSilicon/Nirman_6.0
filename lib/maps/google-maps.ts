// Google Maps Utility for GoldenHour
// Provides geocoding and map display functionality with fallbacks

interface GeocodeResult {
  formatted_address: string;
  latitude: number;
  longitude: number;
  place_id: string;
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
}

interface GeocodeResponse {
  results: GeocodeResult[];
  status: string;
}

// Known Bhubaneswar locations for fallback (no API needed)
const KNOWN_LOCATIONS: Record<string, { lat: number; lng: number; formatted: string }> = {
  "patia": { lat: 20.3529, lng: 85.8214, formatted: "Patia, Bhubaneswar, Odisha 751024" },
  "patia chowk": { lat: 20.3529, lng: 85.8214, formatted: "Patia Chowk, near KIIT Square, Bhubaneswar, Odisha 751024" },
  "kiit": { lat: 20.3529, lng: 85.8214, formatted: "KIIT University, Patia, Bhubaneswar, Odisha 751024" },
  "kiit square": { lat: 20.3529, lng: 85.8214, formatted: "KIIT Square, Patia, Bhubaneswar, Odisha 751024" },
  "khandagiri": { lat: 20.2500, lng: 85.8000, formatted: "Khandagiri Square, NH-16, Bhubaneswar, Odisha 751019" },
  "khandagiri square": { lat: 20.2500, lng: 85.8000, formatted: "Khandagiri Square, NH-16, Bhubaneswar, Odisha 751019" },
  "saheed nagar": { lat: 20.2704, lng: 85.8333, formatted: "Saheed Nagar, Bhubaneswar, Odisha 751007" },
  "vani vihar": { lat: 20.2704, lng: 85.8333, formatted: "Vani Vihar, Bhubaneswar, Odisha 751007" },
  "nayapalli": { lat: 20.2833, lng: 85.8167, formatted: "Nayapalli, Bhubaneswar, Odisha 751012" },
  "jayadev vihar": { lat: 20.2833, lng: 85.8167, formatted: "Jayadev Vihar, Bhubaneswar, Odisha 751012" },
  "old town": { lat: 20.2417, lng: 85.8333, formatted: "Old Town, Bhubaneswar, Odisha 751002" },
  "lingaraj": { lat: 20.2417, lng: 85.8333, formatted: "Lingaraj Temple Area, Old Town, Bhubaneswar, Odisha 751002" },
  "master canteen": { lat: 20.2704, lng: 85.8333, formatted: "Master Canteen, Bhubaneswar, Odisha 751001" },
  "unit 6": { lat: 20.2704, lng: 85.8333, formatted: "Unit-6, Bhubaneswar, Odisha 751001" },
  "capital hospital": { lat: 20.2704, lng: 85.8333, formatted: "Capital Hospital, Unit-6, Bhubaneswar, Odisha 751001" },
  "aiims": { lat: 20.2961, lng: 85.8245, formatted: "AIIMS Bhubaneswar, Sijua, Patrapada, Bhubaneswar, Odisha 751019" },
  "aiims bhubaneswar": { lat: 20.2961, lng: 85.8245, formatted: "AIIMS Bhubaneswar, Sijua, Patrapada, Bhubaneswar, Odisha 751019" },
  "kims": { lat: 20.3529, lng: 85.8214, formatted: "KIMS Hospital, KIIT Campus, Patia, Bhubaneswar, Odisha 751024" },
  "kims hospital": { lat: 20.3529, lng: 85.8214, formatted: "KIMS Hospital, KIIT Campus, Patia, Bhubaneswar, Odisha 751024" },
  "sum": { lat: 20.2605, lng: 85.8367, formatted: "SUM Ultimate Medicare, Kalinga Nagar, Bhubaneswar, Odisha 751003" },
  "sum hospital": { lat: 20.2605, lng: 85.8367, formatted: "SUM Ultimate Medicare, Kalinga Nagar, Bhubaneswar, Odisha 751003" },
  "apollo": { lat: 20.2833, lng: 85.8167, formatted: "Apollo Hospitals Bhubaneswar, Unit-15, Bhubaneswar, Odisha 751005" },
  "apollo hospital": { lat: 20.2833, lng: 85.8167, formatted: "Apollo Hospitals Bhubaneswar, Unit-15, Bhubaneswar, Odisha 751005" },
  "amri": { lat: 20.2500, lng: 85.8000, formatted: "AMRI Hospital Bhubaneswar, Khordha, Bhubaneswar, Odisha 751019" },
  "amri hospital": { lat: 20.2500, lng: 85.8000, formatted: "AMRI Hospital Bhubaneswar, Khordha, Bhubaneswar, Odisha 751019" },
  "bhubaneswar": { lat: 20.2961, lng: 85.8245, formatted: "Bhubaneswar, Odisha, India" },
  "odisha": { lat: 20.2961, lng: 85.8245, formatted: "Odisha, India" },
};

let mapsApiLoader: Promise<void> | null = null;

export function loadGoogleMapsApi(): Promise<void> {
  if (mapsApiLoader) return mapsApiLoader;

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn("Google Maps API key not configured. Geocoding and maps will not work.");
    return Promise.reject(new Error("Google Maps API key not configured"));
  }

  mapsApiLoader = new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && (window as Window & { google?: { maps?: unknown } }).google?.maps) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps API"));
    document.head.appendChild(script);
  });

  return mapsApiLoader;
}

// Fallback geocoding using OpenStreetMap Nominatim (free, no API key required)
async function geocodeWithNominatim(address: string): Promise<GeocodeResult | null> {
  try {
    const encodedAddress = encodeURIComponent(address);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'GoldenHour/1.0 (Emergency Medical App)',
        },
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    if (data && data.length > 0) {
      const result = data[0];
      return {
        formatted_address: result.display_name,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        place_id: result.place_id,
        address_components: result.address ? Object.entries(result.address).map(([key, value]) => ({
          long_name: value as string,
          short_name: value as string,
          types: [key],
        })) : [],
      };
    }
    return null;
  } catch (error) {
    console.warn("Nominatim geocoding failed:", error);
    return null;
  }
}

// Check known locations first (instant, no network)
function checkKnownLocations(address: string): GeocodeResult | null {
  const lowerAddress = address.toLowerCase().trim();

  // Direct match
  for (const [key, value] of Object.entries(KNOWN_LOCATIONS)) {
    if (lowerAddress.includes(key)) {
      return {
        formatted_address: value.formatted,
        latitude: value.lat,
        longitude: value.lng,
        place_id: `known_${key}`,
        address_components: [],
      };
    }
  }
  return null;
}

export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  // 1. Check known locations first (instant)
  const knownResult = checkKnownLocations(address);
  if (knownResult) return knownResult;

  // 2. Try Google Maps API if available
  try {
    await loadGoogleMapsApi();

    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ address }, (results, status) => {
        if (status === "OK" && results && results.length > 0) {
          const result = results[0];
          resolve({
            formatted_address: result.formatted_address,
            latitude: result.geometry.location.lat(),
            longitude: result.geometry.location.lng(),
            place_id: result.place_id,
            address_components: result.address_components,
          });
        } else {
          resolve(null);
        }
      });
    });
  } catch (googleError) {
    // 3. Fallback to OpenStreetMap Nominatim
    console.warn("Google Maps unavailable, trying Nominatim:", googleError);
    return geocodeWithNominatim(address);
  }
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<GeocodeResult | null> {
  // Try Google Maps first
  try {
    await loadGoogleMapsApi();

    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat: latitude, lng: longitude } }, (results, status) => {
        if (status === "OK" && results && results.length > 0) {
          const result = results[0];
          resolve({
            formatted_address: result.formatted_address,
            latitude: result.geometry.location.lat(),
            longitude: result.geometry.location.lng(),
            place_id: result.place_id,
            address_components: result.address_components,
          });
        } else {
          resolve(null);
        }
      });
    });
  } catch (googleError) {
    // Fallback to Nominatim reverse geocoding
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'GoldenHour/1.0 (Emergency Medical App)',
          },
        }
      );

      if (!response.ok) return null;

      const data = await response.json();
      if (data && data.display_name) {
        return {
          formatted_address: data.display_name,
          latitude,
          longitude,
          place_id: data.place_id || `nominatim_${latitude}_${longitude}`,
          address_components: data.address ? Object.entries(data.address).map(([key, value]) => ({
            long_name: value as string,
            short_name: value as string,
            types: [key],
          })) : [],
        };
      }
      return null;
    } catch (error) {
      console.warn("Reverse geocoding failed:", error);
      return null;
    }
  }
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateEtaMinutes(distanceKm: number): string {
  const avgSpeedKmh = 30; // Average urban speed
  const baseMinutes = (distanceKm / avgSpeedKmh) * 60;
  const buffer = 3;
  const min = Math.max(5, Math.floor(baseMinutes));
  const max = Math.ceil(baseMinutes + buffer);
  return `${min} - ${max} mins`;
}

// Initialize a map in a container element
export function initMap(
  container: HTMLElement,
  center: { lat: number; lng: number },
  zoom: number = 15
): google.maps.Map | null {
  if (typeof window === "undefined" || !(window as Window & { google?: { maps?: unknown } }).google?.maps) {
    return null;
  }

  return new google.maps.Map(container, {
    center,
    zoom,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    styles: [
      {
        featureType: "poi",
        elementType: "labels",
        stylers: [{ visibility: "off" }],
      },
      {
        featureType: "transit",
        elementType: "labels",
        stylers: [{ visibility: "off" }],
      },
    ],
  });
}

// Add a marker for the hospital
export function addHospitalMarker(
  map: google.maps.Map,
  position: { lat: number; lng: number },
  title: string,
  label: string = "H"
): google.maps.Marker {
  return new google.maps.Marker({
    position,
    map,
    title,
    label: {
      text: label,
      color: "white",
      fontWeight: "bold",
    },
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 12,
      fillColor: "#3B62AB",
      fillOpacity: 1,
      strokeColor: "white",
      strokeWeight: 3,
    },
  });
}

// Add a marker for the patient location
export function addPatientMarker(
  map: google.maps.Map,
  position: { lat: number; lng: number },
  title: string
): google.maps.Marker {
  return new google.maps.Marker({
    position,
    map,
    title,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 10,
      fillColor: "#2C471E",
      fillOpacity: 1,
      strokeColor: "#DAE9C6",
      strokeWeight: 2,
    },
  });
}

// Draw a route between patient and hospital
export function drawRoute(
  map: google.maps.Map,
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<google.maps.DirectionsResult | null> {
  return new Promise((resolve) => {
    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: "#3B62AB",
        strokeWeight: 4,
        strokeOpacity: 0.8,
      },
    });

    directionsService.route(
      {
        origin,
        destination,
        travelMode: "DRIVING",
      },
      (result, status) => {
        if (status === "OK" && result) {
          directionsRenderer.setDirections(result);
          resolve(result);
        } else {
          resolve(null);
        }
      }
    );
  });
}

// Get distance and duration from directions result
export function getRouteInfo(result: google.maps.DirectionsResult): {
  distance_km: number;
  duration_minutes: number;
  distance_text: string;
  duration_text: string;
} | null {
  if (!result.routes[0]?.legs[0]) return null;

  const leg = result.routes[0].legs[0];
  return {
    distance_km: leg.distance?.value ? leg.distance.value / 1000 : 0,
    duration_minutes: leg.duration?.value ? Math.ceil(leg.duration.value / 60) : 0,
    distance_text: leg.distance?.text || "",
    duration_text: leg.duration?.text || "",
  };
}

// Get list of known location suggestions for autocomplete
export function getKnownLocationSuggestions(query: string): Array<{ label: string; lat: number; lng: number }> {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return [];

  return Object.entries(KNOWN_LOCATIONS)
    .filter(([key]) => key.includes(lowerQuery))
    .slice(0, 8)
    .map(([key, value]) => ({
      label: value.formatted,
      lat: value.lat,
      lng: value.lng,
    }));
}
