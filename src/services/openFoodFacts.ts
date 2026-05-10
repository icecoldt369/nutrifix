import type { FoodProduct, NutritionInfo } from '../types';

// ─── Open Food Facts REST API ─────────────────────────────────────────────────
// Barcode:  GET https://world.openfoodfacts.org/api/v0/product/{barcode}.json
// Search v2: GET https://world.openfoodfacts.org/api/v2/search?...
// Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/

const BASE = 'https://world.openfoodfacts.org';

// Fields to request — keeps payload small and response fast
const PRODUCT_FIELDS = [
  'id', 'code', 'product_name', 'product_name_en', 'generic_name',
  'brands', 'image_front_small_url', 'image_url',
  'serving_quantity', 'serving_quantity_unit', 'serving_size',
  'nutriments', 'labels_tags', 'allergens_tags',
].join(',');

// ─── Raw OFF product → FoodProduct ───────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProduct(p: any): FoodProduct | null {
  const name =
    p?.product_name?.trim() ||
    p?.product_name_en?.trim() ||
    p?.generic_name?.trim();
  if (!name) return null;

  const n = p.nutriments ?? {};

  // OFF stores energy both as kcal and kJ; prefer kcal field, fall back to kJ÷4.184
  const kcal100g =
    n['energy-kcal_100g'] ??
    n['energy-kcal'] ??
    (n['energy_100g'] ? n['energy_100g'] / 4.184 : 0);

  const nutrition: NutritionInfo = {
    calories:   Math.round(kcal100g),
    protein:    round1(n['proteins_100g']       ?? n['proteins']       ?? 0),
    carbs:      round1(n['carbohydrates_100g']  ?? n['carbohydrates']  ?? 0),
    fat:        round1(n['fat_100g']            ?? n['fat']            ?? 0),
    fiber:      round1(n['fiber_100g']          ?? n['fiber']          ?? 0),
    sugar:      round1(n['sugars_100g']         ?? n['sugars']         ?? 0),
    // sodium stored in g/100g in OFF — convert to mg
    sodium:     n['sodium_100g'] != null ? Math.round(n['sodium_100g'] * 1000) : 0,
    calcium:    n['calcium_100g'],
    iron:       n['iron_100g'],
    vitaminB12: n['vitamin-b12_100g'],
  };

  const tags: string[] = p.labels_tags ?? [];
  const isVegan = tags.includes('en:vegan');
  const isVegetarian = isVegan || tags.includes('en:vegetarian');

  return {
    id:          p.id ?? p.code ?? String(Date.now()),
    name,
    brand:       p.brands ? p.brands.split(',')[0].trim() : undefined,
    imageUrl:    p.image_front_small_url ?? p.image_url,
    servingSize: p.serving_quantity ?? 100,
    servingUnit: p.serving_size ?? `100${p.serving_quantity_unit ?? 'g'}`,
    nutrition,
    isVegetarian,
    isVegan,
    allergens:   (p.allergens_tags ?? []).map((a: string) => a.replace(/^en:/, '')),
  };
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

// ─── Core API functions ───────────────────────────────────────────────────────

/**
 * Look up a product by EAN-8, EAN-13, UPC-A, or any OFF-supported barcode.
 * Hits: GET /api/v0/product/{barcode}.json?fields=...
 */
export async function fetchByBarcode(barcode: string): Promise<FoodProduct | null> {
  const url = `${BASE}/api/v0/product/${encodeURIComponent(barcode.trim())}.json?fields=${PRODUCT_FIELDS}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.status !== 1) return null;
  return mapProduct(data.product);
}

/**
 * Full-text search across product names and brands.
 * Hits: GET /api/v2/search?search_terms=...&fields=...
 */
export async function searchByName(query: string, pageSize = 12): Promise<FoodProduct[]> {
  const params = new URLSearchParams({
    search_terms: query.trim(),
    fields:       PRODUCT_FIELDS,
    page_size:    String(pageSize),
    // Prefer results with complete nutrition data
    sort_by:      'unique_scans_n',
  });
  const url = `${BASE}/api/v2/search?${params}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.products ?? []).map(mapProduct).filter(Boolean) as FoodProduct[];
}

// ─── Named API object (openFoodFactsAPI.getProduct / .search) ────────────────
export const openFoodFactsAPI = {
  /**
   * Fetch a single product by barcode.
   * Returns null if not found or the product has no usable name.
   *
   * @example
   * const product = await openFoodFactsAPI.getProduct('3017620422003');
   */
  getProduct: fetchByBarcode,

  /**
   * Search for products matching a text query.
   *
   * @example
   * const results = await openFoodFactsAPI.search('oat milk');
   */
  search: searchByName,
} as const;
