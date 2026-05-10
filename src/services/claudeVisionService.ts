import type { FoodProduct, NutritionInfo } from '../types';

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL   = 'claude-haiku-4-5-20251001';

function nodeAnthropicKey(): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  const v = p?.env?.ANTHROPIC_API_KEY;
  return typeof v === 'string' ? v.trim() : '';
}

export function getApiKey(): string {
  if (typeof localStorage !== 'undefined') {
    const fromLs = localStorage.getItem('veggie_tracker_api_key') ?? '';
    if (fromLs) return fromLs;
  }
  return nodeAnthropicKey();
}

export function setApiKey(key: string) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem('veggie_tracker_api_key', key);
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

async function callClaude(prompt: string, imageBase64?: string, imageMime?: string): Promise<string> {
  const key = getApiKey();
  if (!key) throw new Error('No API key set. Go to Settings to add your Anthropic API key.');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const content: any[] = [];
  if (imageBase64 && imageMime) {
    content.push({ type: 'image', source: { type: 'base64', media_type: imageMime, data: imageBase64 } });
  }
  content.push({ type: 'text', text: prompt });

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'x-api-key':         key,
      'anthropic-version': '2023-06-01',
      'content-type':      'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: 'user', content }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: { message?: string } }).error?.message ?? `API error ${res.status}`);
  }
  const data = await res.json();
  return data.content?.[0]?.text ?? '';
}

function safeJson<T>(text: string): T | null {
  try {
    const match = text.match(/```json\s*([\s\S]*?)```/) ?? text.match(/(\{[\s\S]*\})/);
    return JSON.parse(match ? match[1] : text) as T;
  } catch { return null; }
}

// ─── Identify food from a photo ──────────────────────────────────────────────
export interface IdentifiedFood {
  name: string;
  estimatedCalories: number;
  estimatedProtein: number;
  estimatedCarbs: number;
  estimatedFat: number;
  estimatedFiber: number;
  portionDescription: string;
  isVegetarian: boolean;
  isVegan: boolean;
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

export async function identifyFoodFromImage(base64: string, mime: string, userNotes?: string): Promise<IdentifiedFood> {
  const prompt = `You are a nutrition expert. Analyze this food image and provide nutritional estimates.
${userNotes ? `User notes: ${userNotes}` : ''}

Return ONLY valid JSON in this exact format:
\`\`\`json
{
  "name": "dish/food name",
  "estimatedCalories": 0,
  "estimatedProtein": 0,
  "estimatedCarbs": 0,
  "estimatedFat": 0,
  "estimatedFiber": 0,
  "portionDescription": "e.g. 1 bowl ~300g",
  "isVegetarian": true,
  "isVegan": false,
  "confidence": "high|medium|low",
  "notes": "brief observation about the food"
}
\`\`\`
All values in grams or kcal. Estimate for visible portion size.`;

  const text = await callClaude(prompt, base64, mime);
  const result = safeJson<IdentifiedFood>(text);
  if (!result) throw new Error('Could not parse food identification response');
  return result;
}

export function identifiedFoodToProduct(f: IdentifiedFood): FoodProduct {
  const nutrition: NutritionInfo = {
    calories: f.estimatedCalories,
    protein:  f.estimatedProtein,
    carbs:    f.estimatedCarbs,
    fat:      f.estimatedFat,
    fiber:    f.estimatedFiber,
  };
  return {
    id:          `photo-${Date.now()}`,
    name:        f.name,
    servingSize: 100,
    servingUnit: f.portionDescription,
    nutrition,
    isVegetarian: f.isVegetarian,
    isVegan:      f.isVegan,
  };
}

// ─── Analyse fridge/shelf photo ───────────────────────────────────────────────
export interface FridgeInventory {
  items: { name: string; category: string; estimatedQuantity: string }[];
  vegetarianScore: number; // 0-100
  missingStagleItems: string[];
  summary: string;
}

export async function analyseFridgePhoto(base64: string, mime: string): Promise<FridgeInventory> {
  const prompt = `You are a vegetarian nutritionist. Analyse this fridge or shelf photo.

Return ONLY valid JSON:
\`\`\`json
{
  "items": [
    { "name": "item name", "category": "protein|dairy|produce|grain|condiment|other", "estimatedQuantity": "e.g. half full, 3 items" }
  ],
  "vegetarianScore": 85,
  "missingStagleItems": ["lentils", "leafy greens"],
  "summary": "2-sentence overview of what you see and vegetarian balance"
}
\`\`\``;

  const text = await callClaude(prompt, base64, mime);
  const result = safeJson<FridgeInventory>(text);
  if (!result) throw new Error('Could not parse fridge analysis');
  return result;
}

// ─── Parse grocery receipt ────────────────────────────────────────────────────
export interface ReceiptItem {
  name: string;
  price?: number;
  isVegetarian: boolean;
  category: string;
}

export interface ParsedReceipt {
  items: ReceiptItem[];
  totalSpend?: number;
  vegetarianPercentage: number;
  nonVegItems: string[];
  date?: string;
}

export async function parseReceiptImage(base64: string, mime: string): Promise<ParsedReceipt> {
  const prompt = `Extract grocery items from this receipt image. Classify each as vegetarian or not.

Return ONLY valid JSON:
\`\`\`json
{
  "items": [
    { "name": "item name", "price": 2.99, "isVegetarian": true, "category": "produce|dairy|protein|grain|snack|beverage|other" }
  ],
  "totalSpend": 0,
  "vegetarianPercentage": 90,
  "nonVegItems": ["chicken breast"],
  "date": "YYYY-MM-DD or null"
}
\`\`\``;

  const text = await callClaude(prompt, base64, mime);
  const result = safeJson<ParsedReceipt>(text);
  if (!result) throw new Error('Could not parse receipt');
  return result;
}

// ─── Extract blood test values ────────────────────────────────────────────────
export interface BloodTestResult {
  vitaminB12?: number;   // pg/mL
  iron?: number;         // ug/dL
  ferritin?: number;     // ng/mL
  calcium?: number;      // mg/dL
  vitaminD?: number;     // ng/mL
  folate?: number;       // ng/mL
  zinc?: number;         // ug/dL
  haemoglobin?: number;  // g/dL
  testDate?: string;
  interpretation: string;
  vegetarianRisks: string[];
}

export async function extractBloodTestResults(base64: string, mime: string): Promise<BloodTestResult> {
  const prompt = `Extract blood test / lab results from this document. Focus on nutrients relevant to vegetarians.

Return ONLY valid JSON:
\`\`\`json
{
  "vitaminB12": null,
  "iron": null,
  "ferritin": null,
  "calcium": null,
  "vitaminD": null,
  "folate": null,
  "zinc": null,
  "haemoglobin": null,
  "testDate": null,
  "interpretation": "brief plain-English summary of key findings",
  "vegetarianRisks": ["e.g. B12 is below optimal range"]
}
\`\`\`
Use null for values not found. Do NOT make medical diagnoses — describe observations only.`;

  const text = await callClaude(prompt, base64, mime);
  const result = safeJson<BloodTestResult>(text);
  if (!result) throw new Error('Could not parse blood test results');
  return result;
}

// ─── AI daily food summary + recommendations ──────────────────────────────────
export interface AIAdvice {
  summary: string;
  nutritionScore: number; // 0-100
  strengths: string[];
  improvements: string[];
  recipes: { name: string; why: string; keyIngredients: string[]; difficulty: 'easy' | 'medium' }[];
  quickSwaps: { current: string; swap: string; benefit: string }[];
}

export async function getDailyAdvice(
  meals: { name: string; calories: number; protein: number; carbs: number; fat: number }[],
  profile: {
    dietType: string;
    healthGoal: string;
    dailyCalories: number;
    allergens: string[];
    goalNarrative?: string;
    weightGoalInsights?: {
      summary: string;
      sentiment: string;
      sentimentConfidence: number;
      tailoringHints: string[];
    } | null;
  },
  pantryItems?: string[],
): Promise<AIAdvice> {
  const mealSummary = meals.map((m) => `- ${m.name} (${m.calories} kcal, P:${m.protein}g C:${m.carbs}g F:${m.fat}g)`).join('\n') || '(no meals logged yet)';

  const allergenLine =
    profile.allergens.length === 0
      ? 'Allergens: none reported (no known allergies selected).'
      : `Allergens to avoid: ${profile.allergens.join(', ')}`;

  let journeyBlock = '';
  if (profile.goalNarrative || profile.weightGoalInsights) {
    const lines = ['', 'Personal journey (honour tone and pacing from Kimi cues):'];
    if (profile.goalNarrative) {
      lines.push('In their own words (verbatim, between <<< and >>>):', '<<<', profile.goalNarrative, '>>>');
    }
    if (profile.weightGoalInsights) {
      const w = profile.weightGoalInsights;
      lines.push(
        `Kimi summary: ${w.summary}`,
        `Sentiment (${(w.sentimentConfidence * 100).toFixed(0)}% confidence): ${w.sentiment}`,
        'Tailor every recommendation using these coaching hints:',
        ...w.tailoringHints.map((h) => `- ${h}`),
      );
    }
    journeyBlock = lines.join('\n');
  }

  const prompt = `You are a vegetarian nutrition coach. Analyse this person's day and give actionable advice.

Diet type: ${profile.dietType}
Health goal: ${profile.healthGoal}
Daily calorie target: ${profile.dailyCalories} kcal
${allergenLine}
${pantryItems?.length ? `Pantry items available: ${pantryItems.join(', ')}` : ''}${journeyBlock}

Meals eaten today:
${mealSummary}

Return ONLY valid JSON:
\`\`\`json
{
  "summary": "2-3 sentence friendly overview of the day",
  "nutritionScore": 75,
  "strengths": ["what they did well"],
  "improvements": ["specific actionable improvements"],
  "recipes": [
    {
      "name": "Recipe name",
      "why": "why this fits their day/goal",
      "keyIngredients": ["ingredient1", "ingredient2"],
      "difficulty": "easy"
    }
  ],
  "quickSwaps": [
    { "current": "white rice", "swap": "quinoa", "benefit": "adds complete protein" }
  ]
}
\`\`\`
Keep advice practical, warm, and vegetarian-friendly. Max 3 recipes, 3 swaps.`;

  const text = await callClaude(prompt);
  const result = safeJson<AIAdvice>(text);
  if (!result) throw new Error('Could not parse AI advice');
  return result;
}
