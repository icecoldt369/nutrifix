import type { GoalSentiment, WeightGoalInsights } from '../types/journeyGoal.js';

/** OpenAI-compatible Kimi endpoint (Moonshot). */
const KIMI_CHAT_URL = 'https://api.moonshot.ai/v1/chat/completions';
const DEFAULT_MODEL = 'moonshot-v1-32k';

const LS_KEY = 'veggie_tracker_kimi_api_key';

/** Read env in Node (`tsx`/server) without referencing `process` (keeps DOM-only tsconfig happy). */
function nodeEnv(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  const v = p?.env?.[name];
  return typeof v === 'string' ? v.trim() : '';
}

function envMoonshotKey(): string {
  const vite =
    typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : undefined;
  if (vite && typeof vite.MOONSHOT_API_KEY === 'string' && vite.MOONSHOT_API_KEY.trim()) {
    return vite.MOONSHOT_API_KEY.trim();
  }
  if (
    vite &&
    typeof vite.VITE_MOONSHOT_API_KEY === 'string' &&
    vite.VITE_MOONSHOT_API_KEY.trim()
  ) {
    return vite.VITE_MOONSHOT_API_KEY.trim();
  }
  return nodeEnv('MOONSHOT_API_KEY') || nodeEnv('VITE_MOONSHOT_API_KEY');
}

/**
 * Moonshot API key: prefers `.env` (`MOONSHOT_API_KEY` or `VITE_MOONSHOT_API_KEY`).
 * If unset, uses a key saved via Settings (`localStorage`).
 */
export function getKimiApiKey(): string {
  const fromEnv = envMoonshotKey();
  if (fromEnv) return fromEnv;
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(LS_KEY)?.trim() ?? '';
  }
  return '';
}

export function setKimiApiKey(key: string): void {
  if (typeof localStorage === 'undefined') return;
  const trimmed = key.trim();
  if (trimmed) localStorage.setItem(LS_KEY, trimmed);
  else localStorage.removeItem(LS_KEY);
}

export function hasKimiApiKey(): boolean {
  return !!getKimiApiKey();
}

/** Model id: `.env` `KIMI_MODEL`, else moonshot default. */
export function getKimiModel(): string {
  const fromVite =
    typeof import.meta !== 'undefined' ? envString(import.meta.env?.KIMI_MODEL) : '';
  return fromVite || nodeEnv('KIMI_MODEL') || DEFAULT_MODEL;
}

/** True when `.env` defines a Moonshot key (it takes priority over Settings). */
export function isMoonshotKeyFromEnv(): boolean {
  const env = envMoonshotKey();
  if (!env) return false;
  return getKimiApiKey() === env;
}

function envString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

interface KimiChoiceMessage {
  content?: string | { text?: string }[];
}

interface KimiResponse {
  choices?: { message?: KimiChoiceMessage }[];
}

function extractText(content: KimiChoiceMessage['content']): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  const parts = content.map((block) => (typeof block === 'object' && block && 'text' in block ? String(block.text) : ''));
  return parts.join('\n');
}

/**
 * Walk through a JSON string and append any missing closing brackets/braces
 * so a response that was cut off mid-stream can still be parsed.
 */
function repairTruncatedJson(raw: string): string {
  const stack: string[] = [];
  let inString = false;
  let escape = false;

  for (const ch of raw) {
    if (escape)              { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true;  continue; }
    if (ch === '"')          { inString = !inString; continue; }
    if (inString)            continue;
    if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    if ((ch === '}' || ch === ']') && stack.length) stack.pop();
  }

  // Close any dangling string then close all open containers
  return raw + (inString ? '"' : '') + stack.reverse().join('');
}

function safeJson<T>(text: string): T | null {
  // Strip markdown fences if present
  const stripped =
    text.match(/```json\s*([\s\S]*?)```/)?.[1] ??
    text.match(/```\s*([\s\S]*?)```/)?.[1] ??
    text;

  // 1. Try verbatim parse
  try { return JSON.parse(stripped) as T; } catch { /* fall through */ }

  // 2. Isolate the outermost { … } or [ … ] block
  const blockMatch = stripped.match(/(\{[\s\S]*\}|\[[\s\S]*\])/s);
  if (blockMatch) {
    try { return JSON.parse(blockMatch[1]) as T; } catch { /* fall through */ }
  }

  // 3. Try to repair a truncated response
  const start = stripped.search(/[{[]/);
  if (start !== -1) {
    try { return JSON.parse(repairTruncatedJson(stripped.slice(start))) as T; } catch { /* give up */ }
  }

  return null;
}

/**
 * Summarise the user's own-words goal, run light sentiment analysis, and return
 * coaching hints so the Claude advisor can tailor tone and recommendations.
 */
export async function analyzeGoalNarrative(userText: string): Promise<WeightGoalInsights> {
  const key = getKimiApiKey();
  if (!key)
    throw new Error(
      'Add MOONSHOT_API_KEY to .env (restart dev server after changes) or save a Moonshot key in Settings.',
    );

  const trimmed = userText.trim();
  if (trimmed.length < 12) throw new Error('Please write a bit more about your goal (at least a sentence).');

  const sentimentEnum: GoalSentiment[] = [
    'hopeful',
    'motivated',
    'neutral',
    'uncertain',
    'anxious',
    'frustrated',
  ];

  const prompt = `You are a supportive nutrition-coaching assistant (not a medical provider).
Read the user's own words about their weight, eating habits, or health journey.

Tasks:
1) Write a concise 2–3 sentence summary of what they're trying to achieve and how they're feeling about it (no clinical diagnosis).
2) Pick ONE primary sentiment label that best fits their tone overall.
3) Give sentimentConfidence between 0 and 1 (how sure you are of that label).
4) Provide tailoringHints: 3–5 short bullets telling another coach how to speak to THIS user (pace, reassurance, specificity, pitfalls to avoid, what to emphasize). These must be actionable for meal and habit advice—not therapy.

Sentiment MUST be exactly one of: ${sentimentEnum.join(', ')}

Return ONLY JSON (no markdown):
{
  "summary": "…",
  "sentiment": "…",
  "sentimentConfidence": 0.75,
  "tailoringHints": ["…", "…"]
}

User message between <<< and >>>:
<<<
${trimmed}
>>>`;

  const res = await fetch(KIMI_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: getKimiModel(),
      temperature: 0.3,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg =
      (err as { error?: { message?: string }; message?: string }).error?.message ??
      (err as { message?: string }).message ??
      `Kimi API error ${res.status}`;
    throw new Error(msg);
  }

  const data = (await res.json()) as KimiResponse;
  const text = extractText(data.choices?.[0]?.message?.content);
  const parsed = safeJson<{
    summary: string;
    sentiment: string;
    sentimentConfidence: number;
    tailoringHints: string[];
  }>(text);

  if (!parsed?.summary || !parsed.tailoringHints?.length) {
    throw new Error('Could not parse Kimi response. Try again or check your API key/model access.');
  }

  const sentiment = sentimentEnum.includes(parsed.sentiment as GoalSentiment)
    ? (parsed.sentiment as GoalSentiment)
    : 'neutral';

  const confidence = Math.min(1, Math.max(0, Number(parsed.sentimentConfidence) || 0.5));

  return {
    summary: parsed.summary.trim(),
    sentiment,
    sentimentConfidence: confidence,
    tailoringHints: parsed.tailoringHints.map((h) => h.trim()).filter(Boolean),
    analyzedAt: new Date().toISOString(),
  };
}

// ─── Daily nutrition advice (Advisor page) ───────────────────────────────────
export interface AIAdvice {
  summary: string;
  nutritionScore: number;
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
  const key = getKimiApiKey();
  if (!key)
    throw new Error('Add MOONSHOT_API_KEY to .env (restart dev server) to enable the Advisor.');

  const mealSummary =
    meals.map((m) => `- ${m.name} (${m.calories} kcal, P:${m.protein}g C:${m.carbs}g F:${m.fat}g)`)
      .join('\n') || '(no meals logged yet)';

  const allergenLine =
    profile.allergens.length === 0
      ? 'Allergens: none (no known allergies).'
      : `Allergens to avoid: ${profile.allergens.join(', ')}`;

  const journeyLines: string[] = [];
  if (profile.goalNarrative || profile.weightGoalInsights) {
    journeyLines.push('', 'Personal journey context (match tone and pace):');
    if (profile.goalNarrative)
      journeyLines.push('User wrote:', '<<<', profile.goalNarrative, '>>>');
    if (profile.weightGoalInsights) {
      const w = profile.weightGoalInsights;
      journeyLines.push(
        `Kimi summary: ${w.summary}`,
        `Sentiment: ${w.sentiment} (${(w.sentimentConfidence * 100).toFixed(0)}% confidence)`,
        'Coaching hints:',
        ...w.tailoringHints.map((h) => `- ${h}`),
      );
    }
  }

  const prompt = `You are a warm, supportive vegetarian nutrition coach. Analyse this person's day and give practical, encouraging advice.

Diet type: ${profile.dietType}
Health goal: ${profile.healthGoal}
Daily calorie target: ${profile.dailyCalories} kcal
${allergenLine}
${pantryItems?.length ? `Pantry available: ${pantryItems.join(', ')}` : ''}${journeyLines.join('\n')}

Meals today:
${mealSummary}

Return ONLY valid JSON — no markdown fences:
{
  "summary": "2-3 warm, encouraging sentences about today",
  "nutritionScore": 75,
  "strengths": ["specific thing they did well"],
  "improvements": ["one actionable, positive improvement"],
  "recipes": [
    { "name": "Recipe", "why": "why it fits", "keyIngredients": ["x","y"], "difficulty": "easy" }
  ],
  "quickSwaps": [
    { "current": "white rice", "swap": "quinoa", "benefit": "adds complete protein" }
  ]
}
Max 3 recipes, 3 swaps. Keep all language body-positive and non-restrictive.`;

  const res = await fetch(KIMI_CHAT_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: getKimiModel(),
      temperature: 0.4,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg =
      (err as { error?: { message?: string }; message?: string }).error?.message ??
      (err as { message?: string }).message ??
      `Kimi API error ${res.status}`;
    throw new Error(msg);
  }

  const data = (await res.json()) as KimiResponse;
  const text = extractText(data.choices?.[0]?.message?.content);
  const result = safeJson<AIAdvice>(text);
  if (!result) throw new Error('Could not parse Kimi advice response. Try again.');
  return result;
}

// ─── Text-only nutrition estimator (no image needed) ─────────────────────────
/**
 * Ask Kimi to estimate nutrition for a named food item using only text.
 * Useful as a fallback when barcode lookup fails or receipt items need logging.
 */
export async function estimateNutritionByName(
  foodName: string,
  portionHint?: string,
): Promise<IdentifiedFood> {
  const key = getKimiApiKey();
  if (!key) throw new Error('Set MOONSHOT_API_KEY in .env to use AI nutrition estimation.');

  const portion = portionHint ? `Portion: ${portionHint}.` : '';

  const prompt = `You are a nutrition expert. Estimate nutritional values for the following food item.
Food: "${foodName}"
${portion}

Return ONLY valid JSON (no markdown):
{
  "name": "exact food name",
  "estimatedCalories": 0,
  "estimatedProtein": 0,
  "estimatedCarbs": 0,
  "estimatedFat": 0,
  "estimatedFiber": 0,
  "portionDescription": "e.g. 1 serving ~100g",
  "isVegetarian": true,
  "isVegan": false,
  "confidence": "medium",
  "notes": "brief note about the estimate"
}
All values in grams or kcal per typical single serving. Confidence: high/medium/low.`;

  const res = await fetch(KIMI_CHAT_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: getKimiModel(),
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } }).error?.message ?? `Kimi API error ${res.status}`,
    );
  }
  const data = (await res.json()) as KimiResponse;
  const text = extractText(data.choices?.[0]?.message?.content);
  const result = safeJson<IdentifiedFood>(text);
  if (!result) throw new Error('Could not estimate nutrition. Try again or log manually.');
  return result;
}

// ─── Vision helpers ───────────────────────────────────────────────────────────

/** Upload a base64 image to Moonshot's Files API and return the file_id. */
async function uploadKimiImage(base64: string, mime: string, key: string): Promise<string> {
  const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });

  const form = new FormData();
  form.append('file', blob, `image.${ext}`);
  form.append('purpose', 'file-extract');

  const up = await fetch('https://api.moonshot.ai/v1/files', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!up.ok) {
    const e = await up.json().catch(() => ({}));
    throw new Error(
      (e as { error?: { message?: string } }).error?.message ?? `Image upload failed (${up.status})`,
    );
  }
  const { id } = await up.json() as { id: string };
  return id;
}

async function callKimiVision(prompt: string, base64: string, mime: string): Promise<string> {
  const key = getKimiApiKey();
  if (!key) throw new Error('Set MOONSHOT_API_KEY in .env to use AI image features.');

  // Moonshot requires images to be uploaded via the Files API first;
  // data: URIs are not supported directly.
  const fileId = await uploadKimiImage(base64, mime, key);

  try {
    const res = await fetch(KIMI_CHAT_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: getKimiModel(),
        temperature: 0.2,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `file://${fileId}` } },
            { type: 'text', text: prompt },
          ],
        }],
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        (err as { error?: { message?: string } }).error?.message ?? `Kimi API error ${res.status}`,
      );
    }
    const data = (await res.json()) as KimiResponse;
    return extractText(data.choices?.[0]?.message?.content);
  } finally {
    // Best-effort cleanup — don't surface a delete failure to the user.
    fetch(`https://api.moonshot.ai/v1/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${key}` },
    }).catch(() => undefined);
  }
}

// ─── Vision: identify food from photo ────────────────────────────────────────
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

export async function identifyFoodFromImage(
  base64: string, mime: string, userNotes?: string,
): Promise<IdentifiedFood> {
  const prompt = `You are a nutrition expert. Analyse this food image.
${userNotes ? `User notes: ${userNotes}` : ''}

Return ONLY valid JSON (no markdown):
{
  "name": "food name",
  "estimatedCalories": 0,
  "estimatedProtein": 0,
  "estimatedCarbs": 0,
  "estimatedFat": 0,
  "estimatedFiber": 0,
  "portionDescription": "e.g. 1 bowl ~300g",
  "isVegetarian": true,
  "isVegan": false,
  "confidence": "high",
  "notes": "brief observation"
}
All values in grams or kcal. Estimate for visible portion.`;

  const text = await callKimiVision(prompt, base64, mime);
  const result = safeJson<IdentifiedFood>(text);
  if (!result) throw new Error('Could not parse food identification. Try a clearer photo.');
  return result;
}

// ─── Vision: fridge / shelf inventory ────────────────────────────────────────
export interface FridgeInventory {
  items: { name: string; category: string; estimatedQuantity: string }[];
  vegetarianScore: number;
  missingStagleItems: string[];
  summary: string;
}

export async function analyseFridgePhoto(base64: string, mime: string): Promise<FridgeInventory> {
  const prompt = `You are a vegetarian nutritionist. Analyse this fridge or shelf photo.

Return ONLY valid JSON (no markdown):
{
  "items": [
    { "name": "item", "category": "protein|dairy|produce|grain|condiment|other", "estimatedQuantity": "e.g. half full" }
  ],
  "vegetarianScore": 85,
  "missingStagleItems": ["lentils", "leafy greens"],
  "summary": "2-sentence overview"
}`;

  const text = await callKimiVision(prompt, base64, mime);
  const result = safeJson<FridgeInventory>(text);
  if (!result) throw new Error('Could not parse fridge analysis. Try a clearer photo.');
  return result;
}

// ─── Vision: grocery receipt ──────────────────────────────────────────────────
export interface ParsedReceipt {
  items: { name: string; price?: number; isVegetarian: boolean; category: string }[];
  totalSpend?: number;
  vegetarianPercentage: number;
  nonVegItems: string[];
  date?: string;
}

export async function parseReceiptImage(base64: string, mime: string): Promise<ParsedReceipt> {
  const prompt = `Extract grocery items from this receipt. Classify each as vegetarian or not.

Return ONLY valid JSON (no markdown):
{
  "items": [
    { "name": "item", "price": 2.99, "isVegetarian": true, "category": "produce|dairy|protein|grain|snack|beverage|other" }
  ],
  "totalSpend": 0,
  "vegetarianPercentage": 90,
  "nonVegItems": [],
  "date": "YYYY-MM-DD or null"
}`;

  const text = await callKimiVision(prompt, base64, mime);
  const result = safeJson<ParsedReceipt>(text);
  if (!result) throw new Error('Could not parse receipt. Try a clearer photo.');
  return result;
}
