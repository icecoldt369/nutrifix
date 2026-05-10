export type VegetarianType =
  | 'vegan'
  | 'lacto-vegetarian'
  | 'ovo-vegetarian'
  | 'lacto-ovo-vegetarian'
  | 'pescatarian';

export type HealthGoal = 'weight-loss' | 'muscle-gain' | 'general-health' | 'energy-boost';

import type { WeightGoalInsights } from './journeyGoal';
export type { GoalSentiment, WeightGoalInsights } from './journeyGoal';

export interface Allergen {
  id: string;
  label: string;
}

export interface UserProfile {
  name: string;
  dietType: VegetarianType;
  allergens: string[];
  healthGoal: HealthGoal;
  dailyCalories: number;
  dailyProtein: number;   // grams
  dailyCarbs: number;     // grams
  dailyFat: number;       // grams
  dailyFiber: number;     // grams
  goalNarrative?: string;
  weightGoalInsights?: WeightGoalInsights | null;
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar?: number;
  sodium?: number;
  calcium?: number;
  iron?: number;
  vitaminB12?: number;
}

export interface FoodProduct {
  id: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  servingSize: number;   // grams
  servingUnit: string;
  nutrition: NutritionInfo;
  isVegetarian?: boolean;
  isVegan?: boolean;
  allergens?: string[];
}

export interface LoggedMeal {
  id: string;
  product: FoodProduct;
  servings: number;
  loggedAt: string; // ISO8601
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  meals: LoggedMeal[];
}
