import { useId, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import {
  mergeWeekDaysWithLogs,
  NUTRITION_CHART_CONFIG,
  utcTodayYmd,
  WEEKLY_NUTRITION_DATA,
} from '@/constants/weeklyNutritionData';
import { D } from '@/design';
import type { DailyLog } from '@/types';

type AxisTickPayload = { value?: string };

type AxisTickProps = {
  x: string | number;
  y: string | number;
  payload: AxisTickPayload;
};

function DayTick({ x, y, payload, emphasized }: AxisTickProps & { emphasized: boolean }) {
  return (
    <text
      x={Number(x)}
      y={Number(y) + 15}
      textAnchor="middle"
      fill={emphasized ? 'var(--text-primary)' : 'var(--text-muted)'}
      fontSize={10}
      fontWeight={emphasized ? 600 : 400}
    >
      {payload.value ?? ''}
    </text>
  );
}

export function WeeklyNutritionCharts({
  logs,
  dailyCalorieGoal,
  dailyProteinGoal,
  dailyCarbsGoal,
  weekIndex = 0,
}: {
  logs: Record<string, DailyLog>;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyCarbsGoal: number;
  weekIndex?: number;
}) {
  const fillSuffix = useId().replace(/:/g, '');
  const fillGradientId = `nutritionCaloriesFill-${fillSuffix}`;

  const week = WEEKLY_NUTRITION_DATA.weeks[weekIndex] ?? WEEKLY_NUTRITION_DATA.weeks[0]!;

  const data = useMemo(
    () => mergeWeekDaysWithLogs(logs, weekIndex),
    [logs, weekIndex],
  );

  const todayKey = utcTodayYmd();
  const todayRow = data.findIndex((r) => r.dateKey === todayKey);
  const selectedLabel = todayRow >= 0 ? data[todayRow]!.dayLabel : undefined;

  const calCeil =
    Math.max(
      dailyCalorieGoal,
      ...data.map((r) => r.calories),
      1200,
    ) * 1.12;

  const macroCeilRaw = Math.max(
    dailyProteinGoal,
    dailyCarbsGoal,
    ...data.map((r) => r.protein),
    ...data.map((r) => r.carbs),
    50,
  );
  const macroCeil = Math.ceil(macroCeilRaw * 1.18 / 10) * 10;

  const strokeCal = String(NUTRITION_CHART_CONFIG.calories.color);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      <div>
        <div style={{ ...D.label, marginBottom: 6 }}>Weekly Nutrition Analysis</div>
        <div style={{ ...D.h3, marginBottom: 20 }}>Nutrition Stats</div>
      </div>

      {/* Calories — area */}
      <div style={D.cardFlat}>
        <div style={{ ...D.label, marginBottom: 4 }}>
          Calories (kcal) — {week.label}
        </div>
        <div style={{ ...D.hint, marginBottom: 16 }}>
          Filled monotone area · Dashed horizontal line — daily calorie goal
        </div>
        <ChartContainer config={NUTRITION_CHART_CONFIG}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={fillGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--nutrition-calories-fill-start)" stopOpacity={1} />
                <stop offset="100%" stopColor="var(--nutrition-calories-fill-end)" stopOpacity={1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,0,0,0.06)" vertical={false} />
            <XAxis
              dataKey="dayLabel"
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={(props) => (
                <DayTick
                  {...(props as AxisTickProps)}
                  emphasized={
                    selectedLabel != null && String(props.payload?.value ?? '') === selectedLabel
                  }
                />
              )}
              tickMargin={4}
              height={32}
            />
            <YAxis
              hide={false}
              width={42}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              domain={[0, Math.ceil(calCeil / 100) * 100]}
            />
            <ReferenceLine
              y={dailyCalorieGoal}
              stroke="rgba(0,0,0,0.2)"
              strokeDasharray="4 4"
            />
            <ChartTooltip
              cursor={{ strokeDasharray: '4 4' }}
              content={({ active, payload, label }) => (
                <ChartTooltipContent active={active} payload={payload ?? []} label={label} />
              )}
            />
            <Area
              type="monotone"
              dataKey="calories"
              name="calories"
              stroke={strokeCal}
              strokeWidth={2}
              fill={`url(#${fillGradientId})`}
              fillOpacity={1}
              dot={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>

      {/* Protein & carbs — lines */}
      <div style={D.cardFlat}>
        <div style={{ ...D.label, marginBottom: 4 }}>
          Protein &amp; Carbs (g) — {week.label}
        </div>
        <div style={{ ...D.hint, marginBottom: 16 }}>
          Two monotone lines (no dots) · Today&apos;s day label is emphasised on the axis
        </div>
        <ChartContainer config={NUTRITION_CHART_CONFIG}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,0,0,0.06)" vertical={false} />
            <XAxis
              dataKey="dayLabel"
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={(props) => (
                <DayTick
                  {...(props as AxisTickProps)}
                  emphasized={
                    selectedLabel != null && String(props.payload?.value ?? '') === selectedLabel
                  }
                />
              )}
              tickMargin={4}
              height={32}
            />
            <YAxis
              width={42}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              domain={[0, macroCeil]}
            />
            <ReferenceLine
              y={dailyProteinGoal}
              stroke={String(NUTRITION_CHART_CONFIG.protein.color)}
              strokeDasharray="3 6"
              strokeOpacity={0.35}
            />
            <ReferenceLine
              y={dailyCarbsGoal}
              stroke={String(NUTRITION_CHART_CONFIG.carbs.color)}
              strokeDasharray="3 6"
              strokeOpacity={0.35}
            />
            <ChartTooltip
              content={({ active, payload, label }) => (
                <ChartTooltipContent active={active} payload={payload ?? []} label={label} />
              )}
            />
            <Line
              type="monotone"
              dataKey="protein"
              name="protein"
              stroke={String(NUTRITION_CHART_CONFIG.protein.color)}
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="carbs"
              name="carbs"
              stroke={String(NUTRITION_CHART_CONFIG.carbs.color)}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: 14 }}>
          {(['protein', 'carbs'] as const).map((key) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 20, height: 3, background: String(NUTRITION_CHART_CONFIG[key].color) }} />
              <span style={{ ...D.hint }}>{NUTRITION_CHART_CONFIG[key].label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
