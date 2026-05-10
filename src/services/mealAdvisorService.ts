import { getKimiApiKey, getKimiModel } from './kimiGoalService.js';

const KIMI_CHAT_URL = 'https://api.moonshot.ai/v1/chat/completions';

// ─── Gemini helpers — used for ALL image analysis ─────────────────────────────

/** Read a process.env var safely from both Node and browser contexts. */
function nodeEnv(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  const v = p?.env?.[name];
  return typeof v === 'string' ? v.trim() : '';
}

function getGeminiApiKey(): string {
  return nodeEnv('GEMINI_API_KEY');
}

function getGeminiModel(): string {
  return nodeEnv('GEMINI_MODEL') || 'gemini-2.5-flash';
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

/**
 * Send a prompt + inline base64 image to Gemini and return the text response.
 * Gemini supports inline_data natively — no file-upload step required.
 */
async function callGeminiVision(prompt: string, base64: string, mime: string): Promise<string> {
  const key = getGeminiApiKey();
  if (!key || key === 'your-gemini-api-key-here') {
    throw new Error('Set GEMINI_API_KEY in .env to use AI image features.');
  }

  const model = getGeminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { inline_data: { mime_type: mime, data: base64 } },
          { text: prompt },
        ],
      }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `Gemini API error ${res.status}`);
  }

  const data = (await res.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  return text;
}

// ─── Internal helpers (mirror kimiGoalService pattern) ────────────────────────
interface KimiChoiceMessage { content?: string | { text?: string }[]; }
interface KimiResponse { choices?: { message?: KimiChoiceMessage }[]; }

function extractText(content: KimiChoiceMessage['content']): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  return content.map((b) => (typeof b === 'object' && b && 'text' in b ? String(b.text) : '')).join('\n');
}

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
  return raw + (inString ? '"' : '') + stack.reverse().join('');
}

function safeJson<T>(text: string): T | null {
  const stripped =
    text.match(/```json\s*([\s\S]*?)```/)?.[1] ??
    text.match(/```\s*([\s\S]*?)```/)?.[1] ??
    text;

  try { return JSON.parse(stripped) as T; } catch { /* fall through */ }

  const blockMatch = stripped.match(/(\{[\s\S]*\}|\[[\s\S]*\])/s);
  if (blockMatch) {
    try { return JSON.parse(blockMatch[1]) as T; } catch { /* fall through */ }
  }

  const start = stripped.search(/[{[]/);
  if (start !== -1) {
    try { return JSON.parse(repairTruncatedJson(stripped.slice(start))) as T; } catch { /* give up */ }
  }

  return null;
}


async function callKimiChat(systemPrompt: string, userPrompt: string): Promise<string> {
  const key = getKimiApiKey();
  if (!key) throw new Error('Set MOONSHOT_API_KEY in .env to use AI features.');

  const res = await fetch(KIMI_CHAT_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: getKimiModel(),
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `API error ${res.status}`);
  }
  const data = (await res.json()) as KimiResponse;
  return extractText(data.choices?.[0]?.message?.content);
}

// ─── Exported types ───────────────────────────────────────────────────────────

export type ScanInputType = 'fridge' | 'shelf' | 'receipt' | 'blood' | 'manual';

export type MealGoal =
  | 'high-protein'
  | 'iron-boost'
  | 'weight-gain'
  | 'low-effort'
  | 'under-15-mins'
  | 'vegetarian'
  | 'low-calorie'
  | 'high-fiber';

export type EnergyLevel = 'low' | 'medium' | 'high';

export interface ShelfItem {
  name: string;
  healthScore: number;       // 1–10
  category: string;
  compatibilityNote: string;
}

export interface ShelfAnalysis {
  items: ShelfItem[];
  overallHealthScore: number;
  recommendedPickup: string[];
  summary: string;
}

export interface BloodDeficiency {
  nutrient: string;
  level: 'low' | 'normal' | 'high';
  value?: string;
}

export interface BloodReportAnalysis {
  deficiencies: BloodDeficiency[];
  priorityNutrients: string[];
  dietaryRecommendations: string[];
  summary: string;
}

export interface MealRecommendation {
  name: string;
  emoji: string;
  prepTime: number;          // minutes
  calories: number;
  protein: number;
  iron?: number;             // mg
  convenienceScore: number;  // 1–10
  nutritionalReasoning: string;
  goalAlignment: string;
  ingredients: string[];
  missingIngredients: string[];
  quickSteps: string[];
}

export interface NutritionalGap {
  nutrient: string;
  severity: 'mild' | 'moderate' | 'high';
  suggestion: string;
}

export interface MealAdvisorResult {
  recommendations: MealRecommendation[];
  nutritionalGaps: NutritionalGap[];
  personalizedNote: string;
  shoppingList: string[];
}

export interface MealAdvisorInput {
  ingredients: string[];
  goals: MealGoal[];
  energyLevel: EnergyLevel;
  bloodDeficiencies?: string[];
  preferredFoods?: string[];
}

// ─── Grocery shelf / fridge scan (Gemini vision) ─────────────────────────────

export async function analyzeShelfPhoto(base64: string, mime: string): Promise<ShelfAnalysis> {
  const prompt = `You are a nutritionist analysing a photo of a grocery store shelf or fridge. Identify all visible food products.

Return ONLY valid JSON (no markdown fences):
{
  "items": [
    { "name": "product name", "healthScore": 7, "category": "grain|protein|dairy|produce|snack|condiment|beverage|other", "compatibilityNote": "short note on nutrition value" }
  ],
  "overallHealthScore": 6,
  "recommendedPickup": ["item1", "item2"],
  "summary": "2-sentence overview of the contents"
}
healthScore: 1 (junk food) to 10 (highly nutritious). List up to 15 items.`;

  const text = await callGeminiVision(prompt, base64, mime);
  const result = safeJson<ShelfAnalysis>(text);
  if (!result) throw new Error('Could not parse shelf analysis. Try a clearer photo.');
  return result;
}

// ─── Grocery receipt OCR (Gemini vision — single-step, no Files API needed) ───

export async function analyzeReceiptPhoto(base64: string, mime: string): Promise<ShelfAnalysis> {
  const prompt = `You are a nutrition expert reading a grocery receipt image. OCR all text and extract every food or drink item purchased.

Rules:
- Include ALL food and beverage products (produce, dairy, meat alternatives, snacks, tins, frozen food, drinks, condiments)
- Skip non-food lines: tax, VAT, bag charges, loyalty points, store name, date, cashier, totals, discounts, card numbers
- Expand receipt abbreviations sensibly (e.g. "ORG SPNCH" → "Organic Spinach")
- Assign healthScore 1–10 (1 = junk, 10 = very nutritious)
- category must be one of: grain, protein, dairy, produce, snack, condiment, beverage, other

Return ONLY valid JSON (no markdown fences):
{
  "items": [
    { "name": "product name", "healthScore": 7, "category": "produce", "compatibilityNote": "brief nutrition note" }
  ],
  "overallHealthScore": 7,
  "recommendedPickup": [],
  "summary": "2-sentence summary of the shop"
}`;

  const text = await callGeminiVision(prompt, base64, mime);
  const result = safeJson<ShelfAnalysis>(text);
  if (!result) {
    return {
      items: [],
      overallHealthScore: 0,
      recommendedPickup: [],
      summary: 'Receipt text could not be read. Tip: lay the receipt flat on a dark surface, shoot straight down with good lighting, and make sure the full receipt is in frame.',
    };
  }
  return result;
}

// ─── Blood report scan (Gemini vision) ───────────────────────────────────────

export async function analyzeBloodReport(base64: string, mime: string): Promise<BloodReportAnalysis> {
  const prompt = `You are a nutritionist reviewing a blood test report image. OCR the text and extract only nutritional/dietary markers.

Look for: Hemoglobin, Ferritin, Iron, Vitamin D, Vitamin B12, Folate, Zinc, Calcium, Magnesium, Glucose, etc.

Return ONLY valid JSON (no markdown fences):
{
  "deficiencies": [
    { "nutrient": "Iron", "level": "low", "value": "65 mcg/dL" }
  ],
  "priorityNutrients": ["iron", "vitamin D"],
  "dietaryRecommendations": ["increase leafy greens", "add legumes"],
  "summary": "2-sentence dietary summary based solely on nutritional markers"
}
Only use "low", "normal", or "high" for level. Conservative: if unclear, say "normal". No medical advice.`;

  const text = await callGeminiVision(prompt, base64, mime);
  const result = safeJson<BloodReportAnalysis>(text);
  if (!result) throw new Error('Could not parse blood report. Try a clearer photo or type your deficiencies manually.');
  return result;
}

// ─── Extract ingredients from free text ──────────────────────────────────────

export async function extractIngredientsFromText(rawText: string): Promise<string[]> {
  const key = getKimiApiKey();
  if (!key) {
    // No API key — simple comma/newline split fallback
    return rawText.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
  }

  const text = await callKimiChat(
    'You extract food ingredient lists from unstructured text.',
    `Extract a clean list of food ingredients from this text: "${rawText}"
Return ONLY a JSON array of strings: ["ingredient1", "ingredient2"]
Normalise names (e.g. "2 eggs" → "eggs", "half an onion" → "onion"). No quantities, no duplicates.`,
  );

  const result = safeJson<string[]>(text);
  return result ?? rawText.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
}

// ─── Meal recommendation engine ───────────────────────────────────────────────

const GOAL_LABELS: Record<MealGoal, string> = {
  'high-protein':   'maximise protein intake',
  'iron-boost':     'boost iron levels through diet',
  'weight-gain':    'increase caloric intake for healthy weight gain',
  'low-effort':     'minimal prep, assembly-only meals',
  'under-15-mins':  'meals ready in under 15 minutes',
  'vegetarian':     'fully vegetarian — no meat or fish',
  'low-calorie':    'low calorie, nutrient-dense meals',
  'high-fiber':     'high fibre for digestive health',
};

const ENERGY_LABELS: Record<EnergyLevel, string> = {
  low:    'very low energy — needs simple assembly meals only, no cooking',
  medium: 'moderate energy — can cook for up to 30 mins',
  high:   'high energy — willing to cook a proper meal',
};

export async function recommendMeals(input: MealAdvisorInput): Promise<MealAdvisorResult> {
  const goalText     = input.goals.map((g) => `• ${GOAL_LABELS[g]}`).join('\n') || '• balanced nutrition';
  const energyText   = ENERGY_LABELS[input.energyLevel];
  const ingredients  = input.ingredients.join(', ') || 'no ingredients specified';
  const deficiency   = input.bloodDeficiencies?.length
    ? `Blood deficiencies to address: ${input.bloodDeficiencies.join(', ')}.`
    : '';

  const systemPrompt = `You are a pragmatic nutrition advisor who prioritises convenience and realistic execution.
You never suggest complex recipes when someone is tired or short on time.
Always be specific, practical, and empathetic. Recommend meals that can actually be made with what's available.`;

  const userPrompt = `Available ingredients: ${ingredients}

User goals:
${goalText}

User energy level: ${energyText}
${deficiency}

Recommend exactly 3 meals using the available ingredients. Be concise — keep quickSteps to 3 steps max.

Return ONLY valid JSON (no markdown fences):
{
  "recommendations": [
    {
      "name": "Meal name",
      "emoji": "🍳",
      "prepTime": 8,
      "calories": 350,
      "protein": 22,
      "iron": null,
      "convenienceScore": 9,
      "nutritionalReasoning": "One sentence.",
      "goalAlignment": "One sentence.",
      "ingredients": ["egg", "bread"],
      "missingIngredients": [],
      "quickSteps": ["Step 1", "Step 2", "Step 3"]
    }
  ],
  "nutritionalGaps": [
    { "nutrient": "Iron", "severity": "moderate", "suggestion": "Add spinach or lentils" }
  ],
  "personalizedNote": "One encouraging sentence.",
  "shoppingList": ["spinach"]
}
Rules:
- convenienceScore 1–10 (10 = easiest)
- prepTime in minutes (integer)
- calories and protein as numbers only
- quickSteps: max 3 short steps
- Rank from most convenient to least
- If energy is low, all meals under 10 mins, no cooking required
- missingIngredients: only items NOT in the available list above`;

  const text = await callKimiChat(systemPrompt, userPrompt);
  const result = safeJson<MealAdvisorResult>(text);
  if (!result) throw new Error('Could not generate recommendations. Please try again.');
  return result;
}
