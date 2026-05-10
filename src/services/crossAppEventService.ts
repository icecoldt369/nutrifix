import type { LoggedMeal } from '../types';

const BRIDGE_KEY = 'mw_bridge_mindwave_harbor';
const EVENT_NAME = 'iris-nutrition-logged';

interface BridgeEvent {
  type: string;
  payload: unknown;
  timestamp: string;
  source: string;
}

function readBridge(): BridgeEvent[] {
  try {
    return JSON.parse(localStorage.getItem(BRIDGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function writeBridge(events: BridgeEvent[]) {
  localStorage.setItem(BRIDGE_KEY, JSON.stringify(events.slice(-200))); // cap at 200
}

export function emitNutritionLog(meal: LoggedMeal) {
  const event: BridgeEvent = {
    type: 'nutrition_log',
    payload: {
      meal_description: `${meal.product.name}${meal.product.brand ? ` (${meal.product.brand})` : ''} — ${meal.mealType}`,
      meal_time:        meal.loggedAt,
      tags:             [meal.mealType, 'veggie-tracker'],
      nutrition: {
        calories: meal.product.nutrition.calories * meal.servings,
        protein:  meal.product.nutrition.protein  * meal.servings,
        carbs:    meal.product.nutrition.carbs    * meal.servings,
        fat:      meal.product.nutrition.fat      * meal.servings,
      },
    },
    timestamp: new Date().toISOString(),
    source:    'veggie-tracker',
  };

  const events = readBridge();
  events.push(event);
  writeBridge(events);

  // Dispatch DOM event for any listening tabs/windows
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: event }));
}
