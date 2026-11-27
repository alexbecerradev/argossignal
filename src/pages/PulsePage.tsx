import { useState } from "react";
import { Activity, Info, TrendingDown, TrendingUp } from "lucide-react";
import { MetricChartCard, Sparkline, type MetricChartConfig } from "@/components/charts/MetricChartCard";
import { FEAR_GREED_BANDS, FearGreedGauge } from "@/components/charts/FearGreedGauge";
import { LiveDot } from "@/components/shared/LiveDot";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/hooks/useAsync";
import { useNow } from "@/hooks/useNow";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import {
  getLatestSnapshot,
  getSnapshots,
  type MarketSnapshot,
  type SnapshotRange,
} from "@/lib/data";
import {
  formatClock,
  formatFunding,
  formatPoints,
  formatSignedPct,
  formatUsdCompact,
  relativeTime,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type MetricKey = MetricChartConfig["key"];

const DEFAULT_RANGES: Record<MetricKey, SnapshotRange> = {
  fear_greed: "24h",
  btc_dominance: "24h",
  funding_btc: "24h",
  oi_btc: "24h",
};

const FEAR_GREED_KEYS = ["extremeFear", "fear", "neutral", "greed", "extremeGreed"] as const;
type FearGreedBandKey = (typeof FEAR_GREED_KEYS)[number];

function diff(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  return a - b;
}

function DeltaBadge({ value, text, title }: { value: number | null; text: string; title: string }) {
  if (value === null) return null;
  const positive = value >= 0;
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded border border-border/80 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-foreground/80"
    >
      {positive ? (
        <TrendingUp className="size-2.5 text-bull" aria-hidden="true" />
      ) : (
        <TrendingDown className="size-2.5 text-bear" aria-hidden="true" />
      )}
      {text}
    </span>
  );
}

function MetricTile({
  label,
  hint,
  value,
  helper,
  delta,
  deltaText,
  deltaTitle,
  unavailable,
  sparkline,
  color,
}: {
  label: string;
  hint: string;
  value: string | null;
  helper: string;
  delta: number | null;
  deltaText: string;
  deltaTitle: string;
  unavailable: string;
  sparkline: Array<number | null>;
  color: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="micro-label">{label}</span>
          <span title={hint} className="text-muted-foreground/50">
            <Info className="size-3" aria-hidden="true" />
          </span>
        </div>
        <DeltaBadge value={delta} text={deltaText} title={deltaTitle} />
      </div>

      <div className="mt-2.5">
        {value === null ? (
          <span className="text-sm text-muted-foreground">{unavailable}</span>
        ) : (
          <span className="num font-display text-[26px] font-semibold leading-none text-foreground">
            {value}
          </span>
        )}
      </div>

      <div className="mt-2">
        <Sparkline values={sparkline} color={color} />
      </div>
      <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground/70">{helper}</p>
    </Card>
  );
}

export function PulsePage() {
  const t = useT();
  const locale = useLocale();
  const now = useNow(30_000);
  const [ranges, setRanges] = useState<Record<MetricKey, SnapshotRange>>(DEFAULT_RANGES);

  const { data, loading, error, reload } = useAsync(async () => {
    const [latest, day, week] = await Promise.all([
      getLatestSnapshot(),
      getSnapshots("24h"),
      getSnapshots("7d"),
    ]);
    return { latest, day, week };
  }, []);

  const latest = data?.latest ?? null;
  const day = data?.day ?? [];
  const week = data?.week ?? [];
  const firstOfDay: MarketSnapshot | null = day[0] ?? null;

  const fearValue = latest?.fear_greed ?? null;
  const bandIndex =
    fearValue === null ? -1 : FEAR_GREED_BANDS.findIndex((segment) => fearValue <= segment.to);
  const resolvedBandIndex =
    bandIndex >= 0 ? bandIndex : fearValue === null ? -1 : FEAR_GREED_BANDS.length - 1;
  const bandKey: FearGreedBandKey | null =
    resolvedBandIndex >= 0 ? FEAR_GREED_KEYS[resolvedBandIndex] : null;
  const fearBand = resolvedBandIndex >= 0 ? FEAR_GREED_BANDS[resolvedBandIndex] : null;
  const band = fearBand && bandKey ? { ...fearBand, key: bandKey } : null;
  const fearDeltaRaw = diff(latest?.fear_greed, firstOfDay?.fear_greed);
  const fearDelta = fearDeltaRaw === null ? null : Math.round(fearDeltaRaw);

  const dominanceDelta = diff(latest?.btc_dominance, firstOfDay?.btc_dominance);
  const fundingDelta = diff(latest?.funding_btc, firstOfDay?.funding_btc);

  const lastOi = latest?.oi_btc ?? null;
  const firstOi = firstOfDay?.oi_btc ?? null;
  const oiDelta =
    lastOi !== null && firstOi !== null && firstOi !== 0
      ? ((lastOi - firstOi) / firstOi) * 100
      : null;

  const chartConfigs: MetricChartConfig[] = [
    {
      key: "fear_greed",
      label: t.pulse.fearIndex,
      color: "#e9b44c",
      format: (value) => (value === null ? "—" : Math.round(value).toString()),
      axisFormat: (value) => Math.round(value).toString(),
      axisWidth: 36,
    },
    {
      key: "btc_dominance",
      label: t.pulse.dominance,
      color: "#7ee8d2",
      format: (value) => (value === null ? "—" : `${value.toFixed(1)}%`),
      axisFormat: (value) => value.toFixed(1),
      hint: t.pulse.dominanceHint,
      axisWidth: 40,
    },
    {
      key: "funding_btc",
      label: t.pulse.funding,
      color: "#b7a6f5",
      format: (value) => formatFunding(value, locale),
      axisFormat: (value) => value.toFixed(3),
      hint: t.pulse.fundingHint,
      axisWidth: 52,
    },
    {
      key: "oi_btc",
      label: t.pulse.oi,
      color: "#8fa8b1",
      format: (value) => formatUsdCompact(value, locale),
      axisFormat: (value) => formatUsdCompact(value, locale).replace("$", ""),
      hint: t.pulse.oiHint,
      axisWidth: 52,
    },
  ];

  const isInitialLoading = loading && data === null;

  return (
    <>
      <PageHeader
        index="03"
        eyebrow={t.pulse.eyebrow}
        title={
          <>
            {t.pulse.titleBefore}
            <span className="text-brand">{t.pulse.titleHighlight}</span>
          </>
        }
        description={t.pulse.description}
        aside={
          <div className="surface w-full rounded-xl px-4 py-3 lg:w-[276px]">
            <div className="flex items-center gap-2">
              <LiveDot />
              <span className="micro-label">{t.pulse.updated}</span>
            </div>
            {isInitialLoading ? (
              <div className="mt-2 space-y-1.5">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-2.5 w-28" />
              </div>
            ) : latest ? (
              <>
                <p className="mt-1.5 num font-display text-xl font-semibold text-foreground">
                  {formatClock(latest.ts, locale)}
                </p>
                <p className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  {relativeTime(latest.ts, locale, now)} · {t.pulse.lastSnapshot}
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">{t.pulse.noRecent}</p>
            )}
          </div>
        }
      />

      <div className="container space-y-6 py-7">
        {error ? (
          <ErrorState
            title={t.pulse.errorTitle}
            message={error}
            onRetry={reload}
          />
        ) : isInitialLoading ? (
          <PulseSkeleton loadingAria={t.pulse.loadingAria} loadingSr={t.pulse.loadingSr} />
        ) : !latest ? (
          <EmptyState
            icon={<Activity className="size-6" aria-hidden="true" />}
            title={t.pulse.emptyTitle}
            description={t.pulse.emptyDesc}
          />
        ) : (
          <>
            <Card className="overflow-hidden">
              <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
                <div className="relative flex flex-col items-center justify-center gap-3 border-b border-border/60 p-5 sm:p-7 lg:border-b-0 lg:border-r">
                  <div className="pointer-events-none absolute inset-0 grid-overlay opacity-50" aria-hidden="true" />
                  <div className="relative flex w-full items-center justify-between">
                    <span className="micro-label">{t.pulse.fearIndex}</span>
                    <span className="rounded border border-border bg-ink-950/60 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {t.pulse.now}
                    </span>
                  </div>

                  <FearGreedGauge value={fearValue} className="relative" />

                  <div className="relative -mt-1 text-center">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="num font-display text-[54px] font-semibold leading-none text-foreground">
                        {fearValue === null ? "—" : Math.round(fearValue)}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">/ 100</span>
                    </div>
                    {band && (
                      <span
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em]"
                        style={{
                          color: band.color,
                          borderColor: `${band.color}55`,
                          backgroundColor: `${band.color}14`,
                        }}
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: band.color }}
                          aria-hidden="true"
                        />
                        {t.pulse.bands[band.key]}
                      </span>
                    )}
                    {fearDelta !== null && (
                      <p className="mt-2 font-mono text-[9.5px] text-muted-foreground">
                        <span className={fearDelta >= 0 ? "text-bull" : "text-bear"}>
                          {fearDelta >= 0 ? "▲" : "▼"} {formatPoints(fearDelta)} {t.common.points}
                        </span>{" "}
                        {t.pulse.vs24}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-5 p-5 sm:p-7">
                  <div>
                    <span className="micro-label">{t.pulse.reading}</span>
                    <h2 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-foreground">
                      {band ? t.pulse.bands[band.key] : t.pulse.noReading}
                    </h2>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                      {band ? t.pulse.readings[band.key] : t.pulse.noReadingDesc}
                    </p>
                  </div>

                  <div className="space-y-0.5" aria-label={t.pulse.scaleAria}>
                    {FEAR_GREED_BANDS.map((segment, index) => {
                      const key = FEAR_GREED_KEYS[index];
                      const active = key === band?.key;
                      return (
                        <div
                          key={key}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors",
                            active && "bg-white/[0.045] ring-1 ring-inset ring-white/[0.06]",
                          )}
                        >
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: segment.color }}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              "flex-1 text-[11px]",
                              active ? "font-medium text-foreground" : "text-muted-foreground",
                            )}
                          >
                            {t.pulse.bands[key]}
                          </span>
                          <span className="font-mono text-[9px] text-muted-foreground/60">
                            {segment.from}–{segment.to}
                          </span>
                          {active && (
                            <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-brand">
                              {t.pulse.now}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="border-t border-border/60 pt-3 text-[10px] leading-relaxed text-muted-foreground/65">
                    {t.pulse.indexNote}
                  </p>
                </div>
              </div>
            </Card>

            <div className="grid gap-3 sm:grid-cols-3">
              <MetricTile
                label={t.pulse.dominance}
                hint={t.pulse.dominanceHint}
                value={
                  latest.btc_dominance === null ? null : `${latest.btc_dominance.toFixed(1)}%`
                }
                helper={t.pulse.dominanceHelper}
                delta={dominanceDelta}
                deltaText={
                  dominanceDelta === null
                    ? ""
                    : `${dominanceDelta >= 0 ? "+" : ""}${dominanceDelta.toFixed(2)} pp`
                }
                deltaTitle={t.pulse.deltaTitle}
                unavailable={t.common.unavailable}
                sparkline={day.map((snapshot) => snapshot.btc_dominance)}
                color="#7ee8d2"
              />
              <MetricTile
                label={t.pulse.funding}
                hint={t.pulse.fundingHint}
                value={formatFunding(latest.funding_btc, locale)}
                helper={t.pulse.fundingHelper}
                delta={fundingDelta}
                deltaText={
                  fundingDelta === null
                    ? ""
                    : `${fundingDelta >= 0 ? "+" : ""}${fundingDelta.toFixed(3)} pp`
                }
                deltaTitle={t.pulse.deltaTitle}
                unavailable={t.common.unavailable}
                sparkline={day.map((snapshot) => snapshot.funding_btc)}
                color="#b7a6f5"
              />
              <MetricTile
                label={t.pulse.oi}
                hint={t.pulse.oiHint}
                value={formatUsdCompact(latest.oi_btc, locale)}
                helper={t.pulse.oiHelper}
                delta={oiDelta}
                deltaText={oiDelta === null ? "" : formatSignedPct(oiDelta, 1)}
                deltaTitle={t.pulse.deltaTitle}
                unavailable={t.common.unavailable}
                sparkline={day.map((snapshot) => snapshot.oi_btc)}
                color="#8fa8b1"
              />
            </div>

            <section aria-label={t.pulse.evolution}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="micro-label">{t.pulse.series}</span>
                  <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">
                    {t.pulse.evolution}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.pulse.evolutionDesc}
                  </p>
                </div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground/60">
                  {t.pulse.points24(day.length)} · {t.pulse.points7(week.length)}
                </p>
              </div>

              <div className="grid gap-3 xl:grid-cols-2">
                {chartConfigs.map((config) => (
                  <MetricChartCard
                    key={config.key}
                    config={config}
                    latest={latest}
                    range={ranges[config.key]}
                    onRangeChange={(range) =>
                      setRanges((previous) => ({ ...previous, [config.key]: range }))
                    }
                    data={ranges[config.key] === "24h" ? day : week}
                  />
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground/60">
                {t.pulse.gapNote}
              </p>
            </section>
          </>
        )}
      </div>
    </>
  );
}

function PulseSkeleton({ loadingAria, loadingSr }: { loadingAria: string; loadingSr: string }) {
  return (
    <div className="space-y-6" role="status" aria-label={loadingAria}>
      <div className="surface rounded-xl p-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col items-center gap-4">
            <div className="h-32 w-60 rounded-t-full border-[10px] border-b-0 border-white/[0.05]" />
            <Skeleton className="h-12 w-24" />
            <Skeleton className="h-6 w-28" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="space-y-2 pt-3">
              {[0, 1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-7 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <div key={card} className="surface rounded-xl p-4">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="mt-3 h-7 w-20" />
            <Skeleton className="mt-4 h-11 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="surface rounded-xl p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-2 h-6 w-20" />
            <Skeleton className="mt-4 h-[184px] w-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">{loadingSr}</span>
    </div>
  );
}
