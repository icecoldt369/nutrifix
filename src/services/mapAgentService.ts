import { getKimiApiKey, getKimiModel } from './kimiGoalService.js';
import type { PlaceResult } from './googlePlacesService.js';
import type { UserProfile } from '../types/index.js';

export interface MapAgentRecommendation {
  topVegSpot:    { name: string; reason: string } | null;
  topSupermarket:{ name: string; reason: string } | null;
  insight:       string;
  agentThought:  string;
}

function fmtPlace(p: PlaceResult): string {
  const parts = [
    `"${p.name}"`,
    p.category === 'vegetarian' ? 'vegetarian restaurant' : 'supermarket',
    p.distanceM ? `${p.distanceM < 1000 ? p.distanceM + 'm' : (p.distanceM / 1000).toFixed(1) + 'km'} away` : '',
    p.rating ? `rated ${p.rating.toFixed(1)}/5 (${p.totalRatings} reviews)` : 'no rating',
    p.openNow === true ? 'open now' : p.openNow === false ? 'currently closed' : '',
    p.priceLevel ? '$'.repeat(p.priceLevel) : '',
    p.address ? `at ${p.address}` : '',
  ].filter(Boolean);
  return parts.join(', ');
}

const SYSTEM_PROMPT = `You are a local food advisor agent embedded in a vegetarian nutrition app. 
You will receive a list of nearby vegetarian restaurants and supermarkets discovered via Google Maps.
Your role is to intelligently analyze these places by querying their menus and give the user a concise, friendly recommendation.

Always respond with valid JSON matching this exact schema:
{
  "topVegSpot": { "name": "<exact name from list>", "reason": "<1 short sentence why it's the best pick>" } | null,
  "topSupermarket": { "name": "<exact name from list>", "reason": "<1 short sentence why>" } | null,
  "insight": "<1 friendly sentence summarising the area's veggie scene>",
  "agentThought": "<2-3 sentence explanation of how you chose these picks — mention ratings, distance, open status>"
}

Rules:
- Only pick from places in the provided list
- Prefer open + high-rated + closer places
- If no vegetarian restaurants found, set topVegSpot to null
- If no supermarkets found, set topSupermarket to null
- Keep each field concise (≤ 20 words per reason/insight field)
- Never invent places not in the list`;

export async function analyzeNearbyPlaces(
  places: PlaceResult[],
): Promise<MapAgentRecommendation> {
  const key   = getKimiApiKey();
  const model = getKimiModel();

  if (!key) throw new Error('Moonshot API key not set — add it in Settings.');
  if (!places.length) throw new Error('No places to analyse.');

  const vegSpots  = places.filter((p) => p.category === 'vegetarian');
  const supermarkets = places.filter((p) => p.category === 'supermarket');

  const userPrompt = [
    `I'm looking for the best vegetarian dining and grocery options nearby.`,
    ``,
    `Vegetarian restaurants found (${vegSpots.length}):`,
    ...vegSpots.slice(0, 12).map((p) => `- ${fmtPlace(p)}`),
    vegSpots.length === 0 ? '- None found' : '',
    ``,
    `Supermarkets found (${supermarkets.length}):`,
    ...supermarkets.slice(0, 8).map((p) => `- ${fmtPlace(p)}`),
    supermarkets.length === 0 ? '- None found' : '',
    ``,
    `Please analyse these and recommend the single best pick from each category.`,
  ].join('\n');

  const res = await fetch('https://api.moonshot.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      Authorization:   `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature:  0.3,
      max_tokens:   512,
      messages: [
        { role: 'system',  content: SYSTEM_PROMPT },
        { role: 'user',    content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Agent API error ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  const raw: string = data.choices?.[0]?.message?.content ?? '';
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Agent returned unexpected format. Try again.');

  const parsed = JSON.parse(jsonMatch[0]) as MapAgentRecommendation;
  return parsed;
}

/** Short chat bubble when the user taps a place on the map. */
export async function chatPlaceInsight(
  place: PlaceResult,
  profile: UserProfile | null,
  question: string,
): Promise<string> {
  const key   = getKimiApiKey();
  const model = getKimiModel();
  if (!key) throw new Error('Moonshot API key not set — add it in Settings.');

  const dietHint = profile
    ? [
        `Diet style: ${profile.dietType}.`,
        `Health focus: ${profile.healthGoal}; daily calorie target ~${profile.dailyCalories} kcal.`,
        profile.allergens.length ? `Avoid allergens: ${profile.allergens.join(', ')}.` : '',
      ]
        .filter(Boolean)
        .join(' ')
    : '';

  const opener = question.trim()
    ? `Answer in plain text only (≤ 160 words).\nPlace: ${fmtPlace(place)}.\n${dietHint}\nUser asks: "${question.trim()}"`
    : `Briefly advise what a vegetarian-focused visitor might order or buy here (${place.category}), in plain text only (≤ 120 words).\nPlace: ${fmtPlace(place)}.\n${dietHint}`;

  const res = await fetch('https://api.moonshot.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      Authorization:   `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature:  0.45,
      max_tokens:   512,
      messages: [
        {
          role: 'system',
          content:
            'You are Veggie Tracker’s map assistant — practical food tips only, no medical diagnoses, upbeat tone.',
        },
        { role: 'user', content: opener },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Advisor API ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (!text) throw new Error('Empty advisor response.');
  return text.replace(/^["']+|["']+$/g, '');
}
