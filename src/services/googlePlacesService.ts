export interface PlaceResult {
  id: string;
  name: string;
  category: 'vegetarian' | 'supermarket';
  lat: number;
  lng: number;
  address: string;
  rating?: number;
  totalRatings?: number;
  openNow?: boolean;
  priceLevel?: number;
  photoUrl?: string;
  placeUrl: string;
  distanceM?: number;
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapResult(
  r: google.maps.places.PlaceResult,
  category: PlaceResult['category'],
  userLat: number,
  userLng: number,
): PlaceResult | null {
  const loc = r.geometry?.location;
  if (!loc || !r.place_id || !r.name) return null;

  const lat = loc.lat();
  const lng = loc.lng();

  let photoUrl: string | undefined;
  if (r.photos?.[0]) {
    photoUrl = r.photos[0].getUrl({ maxWidth: 400, maxHeight: 300 });
  }

  return {
    id: r.place_id,
    name: r.name,
    category,
    lat,
    lng,
    address: r.vicinity ?? '',
    rating: r.rating,
    totalRatings: r.user_ratings_total,
    openNow: r.opening_hours?.isOpen?.(),
    priceLevel: r.price_level,
    photoUrl,
    placeUrl: `https://www.google.com/maps/place/?q=place_id:${r.place_id}`,
    distanceM: Math.round(haversineM(userLat, userLng, lat, lng)),
  };
}

export async function searchNearbyPlaces(
  service: google.maps.places.PlacesService,
  userLat: number,
  userLng: number,
  radiusM = 3000,
): Promise<PlaceResult[]> {
  const center = new google.maps.LatLng(userLat, userLng);

  function nearbySearch(
    request: google.maps.places.PlaceSearchRequest,
    category: PlaceResult['category'],
  ): Promise<PlaceResult[]> {
    return new Promise((resolve) => {
      service.nearbySearch(request, (results, status) => {
        if (
          status !== google.maps.places.PlacesServiceStatus.OK &&
          status !== google.maps.places.PlacesServiceStatus.ZERO_RESULTS
        ) {
          resolve([]);
          return;
        }
        const mapped = (results ?? [])
          .map((r) => mapResult(r, category, userLat, userLng))
          .filter((p): p is PlaceResult => p !== null);
        resolve(mapped);
      });
    });
  }

  const [vegResults, superResults] = await Promise.all([
    nearbySearch(
      { location: center, radius: radiusM, type: 'restaurant', keyword: 'vegetarian vegan' },
      'vegetarian',
    ),
    nearbySearch(
      { location: center, radius: radiusM, type: 'supermarket' },
      'supermarket',
    ),
  ]);

  const seen = new Set<string>();
  const merged: PlaceResult[] = [];
  for (const p of [...vegResults, ...superResults]) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      merged.push(p);
    }
  }

  return merged.sort((a, b) => (a.distanceM ?? 99999) - (b.distanceM ?? 99999));
}

/**
 * Builds a Google Static Maps API image URL showing the user's location and
 * up to 20 nearby place markers (green for vegetarian, blue for supermarkets).
 */
export function buildStaticMapUrl(
  userLat: number,
  userLng: number,
  places: PlaceResult[],
  apiKey: string,
  width = 650,
  height = 320,
): string {
  const base = 'https://maps.googleapis.com/maps/api/staticmap';
  const params = new URLSearchParams({
    center:  `${userLat},${userLng}`,
    zoom:    '14',
    size:    `${width}x${height}`,
    scale:   '2',
    maptype: 'roadmap',
    style:   'feature:poi|visibility:simplified',
    key:     apiKey,
  });

  // User location — blue dot
  params.append('markers', `color:0x3b82f6|size:mid|label:U|${userLat},${userLng}`);

  // Vegetarian spots — green markers (up to 10)
  const vegSpots = places.filter((p) => p.category === 'vegetarian').slice(0, 10);
  if (vegSpots.length > 0) {
    params.append(
      'markers',
      `color:green|size:small|${vegSpots.map((p) => `${p.lat},${p.lng}`).join('|')}`,
    );
  }

  // Supermarkets — blue markers (up to 10)
  const supers = places.filter((p) => p.category === 'supermarket').slice(0, 10);
  if (supers.length > 0) {
    params.append(
      'markers',
      `color:blue|size:small|${supers.map((p) => `${p.lat},${p.lng}`).join('|')}`,
    );
  }

  return `${base}?${params.toString()}`;
}
