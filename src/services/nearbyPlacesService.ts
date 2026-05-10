export interface NearbyPlace {
  id:           string;
  name:         string;
  category:     'vegetarian' | 'supermarket';
  lat:          number;
  lon:          number;
  distanceM?:   number;
  address?:     string;
  openingHours?: string;
  website?:     string;
  phone?:       string;
  rating?:      number;
  tags:         Record<string, string>;
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R    = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a    = Math.sin(dLat / 2) ** 2
    + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function getUserLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location access denied. Use "Quick Search" instead.'));
        } else {
          reject(new Error('Could not get precise location. Use "Quick Search" instead.'));
        }
      },
      { timeout: 8000, maximumAge: 60000, enableHighAccuracy: false }
    );
  });
}

/** IP-based location — instant, no permission required, city-level accuracy. */
export async function getLocationByIP(): Promise<{ lat: number; lon: number; city?: string }> {
  const res  = await fetch('https://ipapi.co/json/');
  if (!res.ok) throw new Error('IP location failed');
  const data = await res.json() as { latitude?: number; longitude?: number; city?: string };
  if (!data.latitude || !data.longitude) throw new Error('Could not determine your location from IP.');
  return { lat: data.latitude, lon: data.longitude, city: data.city };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function elementToPlace(el: any, userLat: number, userLon: number): NearbyPlace | null {
  const tags = el.tags ?? {};
  const lat  = el.lat ?? el.center?.lat;
  const lon  = el.lon ?? el.center?.lon;
  if (lat == null || lon == null) return null;

  const name = tags.name ?? tags['name:en'];
  if (!name) return null;

  const isSupermarket =
    tags.shop === 'supermarket' ||
    tags.shop === 'convenience' ||
    tags.shop === 'grocery' ||
    tags.shop === 'food';

  const category: NearbyPlace['category'] = isSupermarket ? 'supermarket' : 'vegetarian';

  return {
    id:           String(el.id),
    name,
    category,
    lat,
    lon,
    distanceM:    Math.round(haversineM(userLat, userLon, lat, lon)),
    tags,
    openingHours: tags.opening_hours,
    website:      tags.website,
    phone:        tags.phone,
    address:      [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']]
                    .filter(Boolean).join(' ') || undefined,
  };
}

/** Public Overpass API mirrors — tried in order until one succeeds. */
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

/** Searches for vegetarian restaurants AND supermarkets via OpenStreetMap Overpass API.
 *  Retries across multiple public mirrors on 5xx / timeout errors. */
export async function findNearbyPlaces(
  lat: number,
  lon: number,
  radiusM = 3000,
): Promise<NearbyPlace[]> {
  // Server-side timeout embedded in query (seconds)
  const QUERY_TIMEOUT = 28;

  const query = `
[out:json][timeout:${QUERY_TIMEOUT}];
(
  nwr["diet:vegetarian"~"yes|only"](around:${radiusM},${lat},${lon});
  nwr["diet:vegan"="yes"](around:${radiusM},${lat},${lon});
  nwr["cuisine"~"vegetarian|vegan"](around:${radiusM},${lat},${lon});
  nwr["shop"~"organic|health_food|supermarket|grocery"](around:${radiusM},${lat},${lon});
  nwr["shop"="convenience"]["name"](around:${radiusM},${lat},${lon});
);
out center;
`.trim();

  const body = `data=${encodeURIComponent(query)}`;
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };

  let lastError: Error | null = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 32_000); // 32 s client timeout

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        lastError = new Error(`Overpass API error (HTTP ${res.status}) from ${endpoint}`);
        // 429 / 5xx → try next mirror; 4xx that aren't rate-limit are fatal
        if (res.status < 500 && res.status !== 429) break;
        continue;
      }

      const data = await res.json();
      const seen = new Set<string>();
      const places: NearbyPlace[] = [];

      for (const el of (data.elements ?? [])) {
        const p = elementToPlace(el, lat, lon);
        if (p && !seen.has(p.id)) {
          seen.add(p.id);
          places.push(p);
        }
      }

      return places
        .sort((a, b) => (a.distanceM ?? 99999) - (b.distanceM ?? 99999))
        .slice(0, 30);

    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      lastError = new Error(
        isAbort ? `Request timed out on ${endpoint}` : String(err),
      );
      // Network error or timeout → try next mirror
    }
  }

  throw new Error(
    `Could not fetch nearby places (all mirrors failed). ${lastError?.message ?? ''} — please try again shortly.`,
  );
}
