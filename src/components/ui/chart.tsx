/**
 * Lightweight shadcn-style chart primitives (no Tailwind) + Recharts.
 */
import * as React from 'react';
import { ResponsiveContainer } from 'recharts';
import { Tooltip as RechartsTooltip } from 'recharts';

import { cn } from '@/lib/utils';

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    color?: string;
  }
>;

const ChartContext = React.createContext<ChartConfig>({});

function useResolvedConfig(partial?: ChartConfig) {
  const parent = React.useContext(ChartContext);
  return { ...parent, ...(partial ?? {}) };
}

/** Wraps ResponsiveContainer — pass a single AreaChart / LineChart child. */
export function ChartContainer({
  id,
  className,
  style,
  config,
  children,
  chartHeight = 260,
}: React.ComponentProps<'div'> & {
  config?: ChartConfig;
  /** Inner chart height without outer padding cards */
  chartHeight?: number;
  children: React.ReactElement;
}) {
  const h = typeof style?.height === 'number' ? (style!.height as number) : chartHeight;
  const ctx = config ?? {};

  return (
    <ChartContext.Provider value={ctx}>
      <div
        id={id}
        data-slot="chart-container"
        className={cn(className)}
        style={{
          ...style,
          width: style?.width ?? '100%',
        }}
      >
        <div style={{ width: '100%', height: h, minHeight: h }}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsTooltip;

export interface TooltipPayloadItem {
  dataKey?: string | number | ((obj: unknown) => unknown);
  name?: string | number;
  /** Recharts may attach array values for some chart types */
  value?: number | string | readonly (string | number)[] | null;
  color?: string;
  fill?: string;
  payload?: Record<string, unknown>;
}

function formatTooltipValue(value: TooltipPayloadItem['value']): string {
  if (value == null) return '—';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  config: configProp,
}: {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  label?: string | number | React.ReactNode;
  config?: ChartConfig;
}) {
  const chartConfig = useResolvedConfig(configProp);
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '10px 12px',
        fontSize: 12,
        color: 'var(--text-secondary)',
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
      }}
    >
      <div style={{ ...labelStyle.row, marginBottom: 8, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
        {label != null ? <span style={labelStyle.text}>{label}</span> : null}
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {payload.map((item, i) => {
          const key =
            typeof item.dataKey === 'function'
              ? String(item.name ?? '')
              : String(item.dataKey ?? item.name ?? '');
          const conf = chartConfig[key];
          const labelText = typeof conf?.label === 'string' ? conf.label : conf?.label ?? item.name ?? key;
          const color =
            typeof item.payload === 'object' &&
            item.payload &&
            typeof (item.payload as Record<string, string | undefined>).fill === 'string'
              ? (item.payload as Record<string, string>).fill
              : typeof item.fill === 'string'
                ? item.fill
                : conf?.color ?? item.color ?? 'var(--accent)';

          return (
            <li
              key={key + i}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <span style={{ ...labelStyle.marker, background: color as string }} />
              <span style={{ flex: 1 }}>{labelText}</span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {formatTooltipValue(item.value)}
              </strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const labelStyle: Record<string, React.CSSProperties> = {
  row: { fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' },
  text: {},
  marker: {
    flexShrink: 0,
    width: 8,
    height: 8,
    borderRadius: '50%',
    display: 'inline-block',
    border: '1px solid var(--border-md)',
  },
};
