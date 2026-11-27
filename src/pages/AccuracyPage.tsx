import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Equal,
  FlaskConical,
  Info,
} from "lucide-react";
import { ImpactBadge } from "@/components/shared/ImpactBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/hooks/useAsync";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import {
  getImpactByLevel,
  getImpactStats,
  type ImpactByLevel,
  type ImpactLevel,
} from "@/lib/data";
import { eventTypeLabel, formatPct, impactLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLORS = {
  oneHour: "#8fa8b1",
  day: "#e9b44c",
};

interface LevelTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
}

function LevelTick({ x = 0, y = 0, payload, levels }: LevelTickProps & { levels: ImpactByLevel[] }) {
  const t = useT();
  const level = Number(payload?.value ?? 0);
  const row = levels.find((item) => item.impact_predicted === level);

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fill="#d7dfdc"
        fontSize={11}
        fontFamily="Space Grotesk Variable, sans-serif"
      >
        {t.accuracy.levelTick(level)}
      </text>
      <text
        x={0}
        y={28}
        textAnchor="middle"
        fill="#7f8d8a"
        fontSize={9}
        fontFamily="JetBrains Mono Variable, monospace"
      >
        n = {row?.sample_size ?? 0}
      </text>
    </g>
  );
}

interface LevelTooltipProps {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number | string; name?: string; color?: string }>;
  label?: number | string;
  levels: ImpactByLevel[];
}

function LevelTooltip({ active, payload, label, levels }: LevelTooltipProps) {
  const t = useT();
  const locale = useLocale();
  if (!active || !payload || payload.length === 0) return null;
  const level = Number(label) as ImpactLevel;
  const row = levels.find((item) => item.impact_predicted === level);

  return (
    <div className="chart-tooltip min-w-[172px]">
      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
        {t.accuracy.tooltipLevel(level, impactLabel(level, locale))}
      </p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-1.5 rounded-sm"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </span>
            <span className="font-mono font-medium text-foreground">
              {formatPct(Number(item.value))}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 border-t border-border/70 pt-1.5 font-mono text-[9px] text-muted-foreground/70">
        {t.accuracy.tooltipSample(row?.sample_size ?? 0)}
      </p>
    </div>
  );
}

function HitRate({ value }: { value: number | null }) {
  const t = useT();
  if (value === null) {
    return (
      <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground/60">
        {t.accuracy.noDirection}
      </span>
    );
  }

  const pct = Math.round(value * 100);
  const tone = pct >= 60 ? "bg-bull" : pct >= 45 ? "bg-brand" : "bg-bear";
  const label = t.accuracy.hitAria(pct);

  return (
    <div className="flex items-center gap-2" title={label} aria-label={label}>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
      <span className="num font-mono text-[11px] text-foreground/90">{pct}%</span>
    </div>
  );
}

export function AccuracyPage() {
  const locale = useLocale();
  const t = useT();
  const { data, loading, error, reload } = useAsync(async () => {
    const [byLevel, stats] = await Promise.all([getImpactByLevel(), getImpactStats()]);
    return { byLevel, stats };
  }, []);

  const levels = data?.byLevel ?? [];
  const stats = data?.stats ?? [];
  const measured = levels.reduce((total, row) => total + row.sample_size, 0);
  const minSample = levels.length > 0 ? Math.min(...levels.map((row) => row.sample_size)) : 0;
  const smallSample = measured > 0 && (measured < 50 || minSample < 10);

  const level3 = levels.find((row) => row.impact_predicted === 3);
  const level1 = levels.find((row) => row.impact_predicted === 1);
  const ratio =
    level3 && level1 && level1.avg_abs_move_24h > 0
      ? level3.avg_abs_move_24h / level1.avg_abs_move_24h
      : null;

  const strongest = [...stats].sort((a, b) => b.avg_abs_move_24h - a.avg_abs_move_24h)[0];
  const chartData = levels.map((row) => ({
    level: row.impact_predicted,
    oneHour: row.avg_abs_move_1h,
    day: row.avg_abs_move_24h,
  }));

  const isInitialLoading = loading && data === null;

  return (
    <>
      <PageHeader
        index="04"
        eyebrow={t.accuracy.eyebrow}
        title={
          <>
            {t.accuracy.titleBefore}
            <span className="text-brand">{t.accuracy.titleHighlight}</span>
          </>
        }
        description={t.accuracy.description}
        aside={
          <div className="surface w-full rounded-xl p-4 lg:w-[286px]">
            <div className="flex items-center justify-between">
              <span className="micro-label">{t.accuracy.sample}</span>
              <span className="font-mono text-[9px] text-muted-foreground/70">{t.accuracy.plus1h}</span>
            </div>
            {isInitialLoading ? (
              <div className="mt-2 space-y-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-2.5 w-28" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              <>
                <p className="mt-1 num font-display text-3xl font-semibold text-foreground">
                  {measured}
                </p>
                <p className="text-[10px] text-muted-foreground">{t.accuracy.measuredSuffix}</p>
                <div className="mt-3 space-y-1.5 border-t border-border/60 pt-2.5">
                  {levels.map((row) => (
                    <div key={row.impact_predicted} className="flex items-center justify-between gap-2">
                      <ImpactBadge level={row.impact_predicted} />
                      <span className="font-mono text-[10px] text-muted-foreground">
                        n = {row.sample_size}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        }
      />

      <div className="container space-y-5 py-7">
        {error ? (
          <ErrorState
            title={t.accuracy.errorTitle}
            message={error}
            onRetry={reload}
          />
        ) : isInitialLoading ? (
          <AccuracySkeleton loadingAria={t.accuracy.loadingAria} loadingSr={t.accuracy.loadingSr} />
        ) : measured === 0 ? (
          <EmptyState
            icon={<Crosshair className="size-6" aria-hidden="true" />}
            title={t.accuracy.emptyTitle}
            description={t.accuracy.emptyDesc}
          />
        ) : (
          <>
            <Card className="relative overflow-hidden border-brand/20">
              <div
                className="pointer-events-none absolute -right-24 -top-24 size-[340px] rounded-full bg-brand/[0.07] blur-3xl"
                aria-hidden="true"
              />
              <div className="relative grid lg:grid-cols-[1.35fr_1fr]">
                <div className="p-5 sm:p-7">
                  <div className="flex items-center gap-2">
                    <Crosshair className="size-3.5 text-brand" aria-hidden="true" />
                    <span className="micro-label text-brand/90">{t.accuracy.finding}</span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <span className="num font-display text-[64px] font-semibold leading-[0.82] tracking-[-0.04em] text-brand">
                      {ratio === null ? "—" : `${ratio.toFixed(1)}×`}
                    </span>
                    <p className="max-w-md pb-1 text-sm leading-relaxed text-foreground/85">
                      {t.accuracy.ratioBefore}
                      <span className="font-medium text-foreground">{t.accuracy.ratioHighlight}</span>{" "}
                      {t.accuracy.ratioAfter}
                    </p>
                  </div>

                  <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted-foreground">
                    {t.accuracy.ratioNote}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white/[0.025] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                      <FlaskConical className="size-3 text-brand/80" aria-hidden="true" />
                      {t.accuracy.autoMeasure}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white/[0.025] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                      <CheckCircle2 className="size-3 text-bull/80" aria-hidden="true" />
                      {t.accuracy.publicData}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-px border-t border-border/60 bg-border/50 lg:border-l lg:border-t-0">
                  <div className="bg-ink-900/85 p-4">
                    <span className="micro-label">{t.accuracy.measuredEvents}</span>
                    <p className="mt-1.5 num font-display text-2xl font-semibold text-foreground">
                      {measured}
                    </p>
                    <p className="mt-0.5 text-[9.5px] text-muted-foreground">{t.accuracy.withPrice1h}</p>
                  </div>
                  <div className="bg-ink-900/85 p-4">
                    <span className="micro-label">{t.accuracy.biggestMove}</span>
                    <p className="mt-1.5 font-display text-lg font-semibold text-foreground">
                      {strongest ? eventTypeLabel(strongest.event_type, locale) : "—"}
                    </p>
                    <p className="mt-0.5 font-mono text-[9.5px] text-muted-foreground">
                      {strongest ? t.accuracy.at24h(formatPct(strongest.avg_abs_move_24h)) : t.accuracy.noData}
                    </p>
                  </div>
                  <div className="bg-ink-900/85 p-4">
                    <span className="micro-label">{t.accuracy.windows}</span>
                    <p className="mt-1.5 font-display text-lg font-semibold text-foreground">1 h · 24 h</p>
                    <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                      {t.accuracy.fromPublication}
                    </p>
                  </div>
                  <div className="bg-ink-900/85 p-4">
                    <span className="micro-label">{t.accuracy.levels}</span>
                    <p className="mt-1.5 num font-display text-2xl font-semibold text-foreground">3</p>
                    <p className="mt-0.5 text-[9.5px] text-muted-foreground">{t.accuracy.lowMidHigh}</p>
                  </div>
                </div>
              </div>
            </Card>

            {smallSample && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-brand/30 bg-brand/[0.06] p-4"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-semibold text-brand-soft">
                    {t.accuracy.warningTitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t.accuracy.warningBody(measured, minSample)}
                  </p>
                </div>
              </div>
            )}

            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="micro-label">{t.home.sections.audit.cardTitle}</span>
                  <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">
                    {t.accuracy.chartTitle}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.accuracy.chartDesc}
                  </p>
                </div>
                <div className="flex items-center gap-4" aria-label={t.accuracy.chartAria}>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">
                    <span
                      className="size-2 rounded-sm"
                      style={{ backgroundColor: COLORS.oneHour }}
                      aria-hidden="true"
                    />
                    +1 h
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">
                    <span
                      className="size-2 rounded-sm"
                      style={{ backgroundColor: COLORS.day }}
                      aria-hidden="true"
                    />
                    +24 h
                  </span>
                </div>
              </div>

              <div
                className="mt-4 h-[268px]"
                role="img"
                aria-label={t.accuracy.chartSummary(
                  formatPct(level1?.avg_abs_move_1h),
                  formatPct(level1?.avg_abs_move_24h),
                  formatPct(levels.find((row) => row.impact_predicted === 2)?.avg_abs_move_1h),
                  formatPct(levels.find((row) => row.impact_predicted === 2)?.avg_abs_move_24h),
                  formatPct(level3?.avg_abs_move_1h),
                  formatPct(level3?.avg_abs_move_24h),
                )}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 24, right: 6, left: 0, bottom: 0 }}
                    barGap={7}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 5" />
                    <XAxis
                      dataKey="level"
                      axisLine={false}
                      tickLine={false}
                      height={44}
                      tick={(props) => (
                        <LevelTick
                          x={props.x}
                          y={props.y}
                          payload={props.payload}
                          levels={levels}
                        />
                      )}
                    />
                    <YAxis
                      width={46}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value: number) => formatPct(value)}
                      tickCount={5}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.025)" }}
                      content={<LevelTooltip levels={levels} />}
                    />
                    <Bar
                      dataKey="oneHour"
                      name="+1 h"
                      fill={COLORS.oneHour}
                      radius={[3, 3, 0, 0]}
                      barSize={26}
                    >
                      <LabelList
                        dataKey="oneHour"
                        position="top"
                        fill="#a8b3b0"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono Variable, monospace"
                        formatter={(value: number) => formatPct(value)}
                      />
                    </Bar>
                    <Bar
                      dataKey="day"
                      name="+24 h"
                      fill={COLORS.day}
                      radius={[3, 3, 0, 0]}
                      barSize={26}
                    >
                      <LabelList
                        dataKey="day"
                        position="top"
                        fill="#e9b44c"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono Variable, monospace"
                        formatter={(value: number) => formatPct(value)}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground/65">
                {t.accuracy.chartNote}
              </p>
            </Card>

            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/60 p-5">
                <div>
                  <span className="micro-label">{t.accuracy.breakdown}</span>
                  <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">
                    {t.accuracy.byType}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.accuracy.byTypeDesc}
                  </p>
                </div>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground/70">
                  {t.accuracy.categories(stats.length)}
                </span>
              </div>

              <p className="px-5 pt-3 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60 sm:hidden">
                {t.accuracy.scrollHint}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <caption className="sr-only">{t.accuracy.tableCaption}</caption>
                  <thead>
                    <tr className="border-b border-border/60 bg-white/[0.015]">
                      <th scope="col" className="px-5 py-2.5 font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-muted-foreground">
                        {t.accuracy.colType}
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-muted-foreground">
                        {t.accuracy.colSample}
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-muted-foreground">
                        {t.accuracy.col1h}
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-muted-foreground">
                        {t.accuracy.col24h}
                      </th>
                      <th scope="col" className="px-5 py-2.5 font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-muted-foreground">
                        {t.accuracy.colHit}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map((row) => (
                      <tr
                        key={row.event_type}
                        className="border-b border-border/50 transition-colors last:border-b-0 hover:bg-white/[0.022]"
                      >
                        <th scope="row" className="px-5 py-3 text-[13px] font-medium text-foreground">
                          {eventTypeLabel(row.event_type, locale)}
                        </th>
                        <td className="num px-4 py-3 text-right font-mono text-[11px] text-muted-foreground">
                          {row.sample_size}
                        </td>
                        <td className="num px-4 py-3 text-right font-mono text-[11.5px] text-foreground/85">
                          {formatPct(row.avg_abs_move_1h)}
                        </td>
                        <td className="num px-4 py-3 text-right font-mono text-[11.5px] text-foreground/85">
                          {formatPct(row.avg_abs_move_24h)}
                        </td>
                        <td className="px-5 py-3">
                          <HitRate value={row.hit_rate_24h} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="border-t border-border/60 px-5 py-3 text-[10px] leading-relaxed text-muted-foreground/65">
                {t.accuracy.tableNote}
              </p>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-white/[0.025] text-brand">
                  <Info className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                    {t.accuracy.howWeMeasure}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t.accuracy.howWeMeasureDesc}
                  </p>
                </div>
              </div>

              <ol className="mt-5 grid gap-4 sm:grid-cols-3">
                {t.accuracy.steps.map((item) => (
                  <li key={item.step} className="rounded-lg border border-border/70 bg-ink-950/35 p-3.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-brand">{item.step}</span>
                    <p className="mt-1.5 font-display text-[13px] font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{item.body}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-4 flex items-start gap-2.5 border-t border-border/60 pt-3.5">
                <Equal className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {t.accuracy.correlationBefore}
                  <span className="text-foreground/85">{t.accuracy.correlationHighlight}</span>
                  {t.accuracy.correlationAfter}
                </p>
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  );
}

function AccuracySkeleton({ loadingAria, loadingSr }: { loadingAria: string; loadingSr: string }) {
  return (
    <div className="space-y-5" role="status" aria-label={loadingAria}>
      <div className="surface rounded-xl p-6">
        <Skeleton className="h-3 w-32" />
        <div className="mt-4 flex items-end gap-3">
          <Skeleton className="h-14 w-28" />
          <Skeleton className="mb-1 h-4 w-64" />
        </div>
        <Skeleton className="mt-4 h-3 w-2/3" />
      </div>
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="surface rounded-xl p-5">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="mt-4 h-[268px] w-full" />
      </div>
      <div className="surface rounded-xl p-5">
        <Skeleton className="h-4 w-40" />
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4, 5, 6].map((row) => (
            <Skeleton key={row} className="h-9 w-full" />
          ))}
        </div>
      </div>
      <span className="sr-only">{loadingSr}</span>
    </div>
  );
}
