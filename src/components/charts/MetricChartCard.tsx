import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import type { MarketSnapshot, SnapshotRange } from "@/lib/data";
import { formatClock, formatDateShort, formatDateTime } from "@/lib/format";
import type { Locale } from "@/i18n/locale";

interface MetricTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number | string }>;
  label?: number | string;
  format: (value: number | null) => string;
  locale: Locale;
}

function MetricTooltip({ active, payload, label, format, locale }: MetricTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const raw = payload[0]?.value;
  const value = typeof raw === "number" ? raw : null;

  return (
    <div className="chart-tooltip">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">
        {formatDateTime(label ?? null, locale)}
      </p>
      <p className="mt-1 font-mono text-[13px] font-medium text-foreground">{format(value)}</p>
    </div>
  );
}

export interface MetricChartConfig {
  key: "fear_greed" | "btc_dominance" | "funding_btc" | "oi_btc";
  label: string;
  color: string;
  format: (value: number | null) => string;
  axisFormat: (value: number) => string;
  hint?: string;
  axisWidth?: number;
}

interface MetricChartCardProps {
  config: MetricChartConfig;
  latest: MarketSnapshot | null;
  range: SnapshotRange;
  onRangeChange: (range: SnapshotRange) => void;
  data: MarketSnapshot[];
}

export function MetricChartCard({
  config,
  latest,
  range,
  onRangeChange,
  data,
}: MetricChartCardProps) {
  const locale = useLocale();
  const t = useT();
  const points = data
    .map((snapshot) => ({
      t: new Date(snapshot.ts).getTime(),
      value: snapshot[config.key],
    }))
    .filter((point) => point.value !== null) as Array<{ t: number; value: number }>;

  const values = points.map((point) => point.value);
  const min = values.length ? Math.min(...values) : null;
  const max = values.length ? Math.max(...values) : null;
  const current = latest ? latest[config.key] : null;
  const gradientId = `metric-gradient-${config.key}`;

  const summary =
    points.length > 0
      ? t.chart.summary(
          config.label,
          config.format(min),
          config.format(max),
          config.format(current),
          points.length,
        )
      : t.chart.summaryEmpty(config.label);

  const tickFormatter = (value: number) =>
    range === "24h" ? formatClock(value, locale) : formatDateShort(value, locale);

  return (
    <div className="surface rounded-xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="micro-label">{config.label}</span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            {current === null ? (
              <span className="text-sm text-muted-foreground">{t.chart.unavailable}</span>
            ) : (
              <span className="num font-display text-[22px] font-semibold leading-none text-foreground">
                {config.format(current)}
              </span>
            )}
          </div>
          {config.hint && (
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground/70">{config.hint}</p>
          )}
        </div>

        <div
          className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-border bg-ink-950/70 p-0.5"
          role="group"
          aria-label={t.chart.rangeAria(config.label)}
        >
          {(["24h", "7d"] as SnapshotRange[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={range === option}
              onClick={() => onRangeChange(option)}
              className={
                range === option
                  ? "rounded-[5px] bg-white/[0.09] px-1.5 py-1 font-mono text-[9px] uppercase tracking-[0.06em] text-foreground ring-1 ring-inset ring-white/10"
                  : "rounded-[5px] px-1.5 py-1 font-mono text-[9px] uppercase tracking-[0.06em] text-muted-foreground transition-colors hover:text-foreground"
              }
            >
              {option === "24h" ? t.chart.range24 : t.chart.range7}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 h-[184px]" role="img" aria-label={summary}>
        {points.length === 0 ? (
          <div className="grid h-full place-items-center rounded-lg border border-dashed border-border/70">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
              {t.chart.noData}
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={config.color} stopOpacity={0.26} />
                  <stop offset="100%" stopColor={config.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 5" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={tickFormatter}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                tickCount={4}
              />
              <YAxis
                width={config.axisWidth ?? 52}
                tickLine={false}
                axisLine={false}
                domain={["auto", "auto"]}
                tickFormatter={config.axisFormat}
                tickCount={4}
              />
              <Tooltip
                cursor={{ stroke: "rgba(255,255,255,0.16)", strokeDasharray: "3 3" }}
                content={<MetricTooltip format={config.format} locale={locale} />}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={config.color}
                strokeWidth={1.7}
                fill={`url(#${gradientId})`}
                dot={false}
                activeDot={{ r: 3, fill: config.color, stroke: "#080a0b", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/60">
        <span>
          {t.chart.min} {min === null ? "—" : config.format(min)} · {t.chart.max}{" "}
          {max === null ? "—" : config.format(max)}
        </span>
        <span>{t.chart.points(points.length)}</span>
      </div>
    </div>
  );
}

export function Sparkline({ values, color }: { values: Array<number | null>; color: string }) {
  const points = values
    .filter((value): value is number => value !== null)
    .map((value, index) => ({ index, value }));

  if (points.length < 2) {
    return <div className="h-11 rounded border-b border-dashed border-border/60" aria-hidden="true" />;
  }

  return (
    <div className="h-11" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 3, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.24} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.4}
            fill={`url(#spark-${color.replace("#", "")})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
