import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile, LoggedMeal, DailyLog, NutritionInfo } from '../types';
import type { ScanInputType, MealGoal, EnergyLevel } from '../services/mealAdvisorService';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

// ─── Ingredient inventory ─────────────────────────────────────────────────────

export interface IngredientInventory {
  items: string[];
  lastUpdated: string | null;
  source: ScanInputType | null;
}

// ─── Lifestyle profile ────────────────────────────────────────────────────────

export interface LifestyleProfile {
  mealAdvisorSessions: number;
  recentGoals: MealGoal[];          // last 20 goal selections (flat list)
  goalFrequency: Record<string, number>; // goal → times selected
  lastEnergyLevel: EnergyLevel;
  lastUpdated: string | null;
  preferredFoods: string[];         // foods that appeared in liked meals
}

const DEFAULT_LIFESTYLE: LifestyleProfile = {
  mealAdvisorSessions: 0,
  recentGoals:         [],
  goalFrequency:       {},
  lastEnergyLevel:     'medium',
  lastUpdated:         null,
  preferredFoods:      [],
};

const DEFAULT_INVENTORY: IngredientInventory = {
  items:        [],
  lastUpdated:  null,
  source:       null,
};

// ─── Store interface ──────────────────────────────────────────────────────────

interface NutritionStore {
  profile:             UserProfile | null;
  logs:                Record<string, DailyLog>; // keyed by YYYY-MM-DD
  ingredientInventory: IngredientInventory;
  lifestyleProfile:    LifestyleProfile;

  // Existing actions
  setProfile:   (p: UserProfile) => void;
  patchProfile: (updates: Partial<UserProfile>) => void;
  addMeal:      (meal: LoggedMeal) => void;
  removeMeal:   (date: string, mealId: string) => void;
  getTodayTotals: () => NutritionInfo;
  getTodayMeals:  () => LoggedMeal[];

  // Ingredient inventory
  setIngredientInventory: (items: string[], source: ScanInputType) => void;
  clearIngredientInventory: () => void;

  // Lifestyle tracking
  recordMealAdvisorSession: (opts: {
    goals:       MealGoal[];
    energyLevel: EnergyLevel;
    likedFoods?: string[];
  }) => void;
}

const DEFAULT_NUTRITION: NutritionInfo = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

export const useNutritionStore = create<NutritionStore>()(
  persist(
    (set, get) => ({
      profile:             null,
      logs:                {},
      ingredientInventory: DEFAULT_INVENTORY,
      lifestyleProfile:    DEFAULT_LIFESTYLE,

      // ── Existing ─────────────────────────────────────────────────────────────
      setProfile: (profile) => set({ profile }),

      patchProfile: (updates) =>
        set((state) => {
          if (!state.profile) return state;
          return { profile: { ...state.profile, ...updates } };
        }),

      addMeal: (meal) =>
        set((state) => {
          const date = todayKey();
          const existing = state.logs[date] ?? { date, meals: [] };
          return {
            logs: {
              ...state.logs,
              [date]: { ...existing, meals: [...existing.meals, meal] },
            },
          };
        }),

      removeMeal: (date, mealId) =>
        set((state) => {
          const log = state.logs[date];
          if (!log) return state;
          return {
            logs: {
              ...state.logs,
              [date]: { ...log, meals: log.meals.filter((m) => m.id !== mealId) },
            },
          };
        }),

      getTodayMeals: () => {
        const log = get().logs[todayKey()];
        return log?.meals ?? [];
      },

      getTodayTotals: () => {
        const meals = get().getTodayMeals();
        return meals.reduce<NutritionInfo>(
          (acc, meal) => ({
            calories: acc.calories + meal.product.nutrition.calories * meal.servings,
            protein:  acc.protein  + meal.product.nutrition.protein  * meal.servings,
            carbs:    acc.carbs    + meal.product.nutrition.carbs    * meal.servings,
            fat:      acc.fat      + meal.product.nutrition.fat      * meal.servings,
            fiber:    acc.fiber    + (meal.product.nutrition.fiber ?? 0) * meal.servings,
          }),
          { ...DEFAULT_NUTRITION },
        );
      },

      // ── Ingredient inventory ───────────────────────────────────────────────
      setIngredientInventory: (items, source) =>
        set({
          ingredientInventory: {
            items,
            source,
            lastUpdated: new Date().toISOString(),
          },
        }),

      clearIngredientInventory: () =>
        set({ ingredientInventory: DEFAULT_INVENTORY }),

      // ── Lifestyle tracking ─────────────────────────────────────────────────
      recordMealAdvisorSession: ({ goals, energyLevel, likedFoods = [] }) =>
        set((state) => {
          const lp = state.lifestyleProfile;

          // Build updated goal frequency
          const freq = { ...lp.goalFrequency };
          goals.forEach((g) => { freq[g] = (freq[g] ?? 0) + 1; });

          // Keep last 20 goal selections
          const recent = [...lp.recentGoals, ...goals].slice(-20) as MealGoal[];

          // Merge preferred foods (deduplicate, cap at 30)
          const preferred = [...new Set([...lp.preferredFoods, ...likedFoods])].slice(-30);

          return {
            lifestyleProfile: {
              mealAdvisorSessions: lp.mealAdvisorSessions + 1,
              recentGoals:         recent,
              goalFrequency:       freq,
              lastEnergyLevel:     energyLevel,
              lastUpdated:         new Date().toISOString(),
              preferredFoods:      preferred,
            },
          };
        }),
    }),
    { name: 'veggie-tracker-store' },
  ),
);
