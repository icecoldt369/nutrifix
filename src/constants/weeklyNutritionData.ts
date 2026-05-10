import type { ChartConfig } from '@/components/ui/chart';
import type { DailyLog } from '@/types';

/** Matches Care Nutrition Stats styling — calorie area + dual macro lines share these semantics. */
export const NUTRITION_CHART_CONFIG = {
  calories: { label: 'Calories (kcal)', color: '#8b7355' },
  protein:  { label: 'Protein (g)', color: '#5c4d36' },
  carbs:    { label: 'Carbs (g)', color: '#c9a063' },
} satisfies ChartConfig;

export const WEEKDAY_LABELS_MON_SUN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Embedded demo curves (Mon–Sun). Logged totals override days that have meals. */
export interface WeeklyNutritionDemoDay {
  templateCalories: number;
  templateProtein: number;
  templateCarbs: number;
}

export interface WeeklyNutritionWeekStatic {
  id: string;
  label: string;
  days: readonly WeeklyNutritionDemoDay[];
}

export const WEEKLY_NUTRITION_DATA: { weeks: readonly WeeklyNutritionWeekStatic[] } = {
  weeks: [
    {
      id: 'default',
      label: 'This week',
      days: [
        { templateCalories: 1680, templateProtein: 62, templateCarbs: 198 },
        { templateCalories: 1740, templateProtein: 68, templateCarbs: 205 },
        { templateCalories: 1710, templateProtein: 71, templateCarbs: 192 },
        { templateCalories: 1790, templateProtein: 74, templateCarbs: 214 },
        { templateCalories: 1655, templateProtein: 66, templateCarbs: 188 },
        { templateCalories: 1825, templateProtein: 78, templateCarbs: 220 },
        { templateCalories: 1760, templateProtein: 70, templateCarbs: 201 },
      ],
    },
  ],
} as const;

export interface NutritionChartRow {
  dayLabel: string;
  dateKey: string;
  calories: number;
  protein: number;
  carbs: number;
}

/** UTC week Mon–Sun date keys (YYYY-MM-DD), aligned with `todayKey()` in the nutrition store. */
export function utcMondayWeekDateKeys(ref = new Date()): string[] {
  const base = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const d0 = new Date(base);
  const dow = d0.getUTCDay();
  const delta = dow === 0 ? -6 : 1 - dow;
  d0.setUTCDate(d0.getUTCDate() + delta);
  const keys: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(d0);
    d.setUTCDate(d0.getUTCDate() + i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

export function sumDailyLogTotals(log: DailyLog | undefined) {
  if (!log?.meals.length) {
    return { calories: 0, protein: 0, carbs: 0 };
  }
  return log.meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.product.nutrition.calories * m.servings,
      protein:  acc.protein  + m.product.nutrition.protein  * m.servings,
      carbs:    acc.carbs    + m.product.nutrition.carbs    * m.servings,
    }),
    { calories: 0, protein: 0, carbs: 0 },
  );
}

export function mergeWeekDaysWithLogs(
  logs: Record<string, DailyLog>,
  templateWeekIndex = 0,
  refDate = new Date(),
): NutritionChartRow[] {
  const dateKeys = utcMondayWeekDateKeys(refDate);
  const tmpl = WEEKLY_NUTRITION_DATA.weeks[templateWeekIndex];
  return dateKeys.map((dateKey, i) => {
    const dayTpl = tmpl?.days[i] ?? WEEKLY_NUTRITION_DATA.weeks[0]!.days[i]!;
    const logSlice = logs[dateKey];
    const fromLog = sumDailyLogTotals(logSlice);
    const hasLogged = !!(logSlice?.meals?.length);

    return {
      dayLabel: WEEKDAY_LABELS_MON_SUN[i]!,
      dateKey,
      calories: hasLogged ? fromLog.calories : dayTpl.templateCalories,
      protein:  hasLogged ? fromLog.protein : dayTpl.templateProtein,
      carbs:    hasLogged ? fromLog.carbs : dayTpl.templateCarbs,
    };
  });
}

export function utcTodayYmd() {
  return new Date().toISOString().slice(0, 10);
}
