import { useMemo, useState, type ReactNode } from "react";
import { CalendarX2, ExternalLink, Loader2, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { AssetChip } from "@/components/shared/AssetChip";
import { Countdown } from "@/components/shared/Countdown";
import { ImpactBadge } from "@/components/shared/ImpactBadge";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/hooks/useAsync";
import { useNow } from "@/hooks/useNow";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import {
  CALENDAR_CATEGORIES,
  MARKET_ASSETS,
  getCalendarEvents,
  type CalendarEvent,
  type CalendarRange,
  type ImpactLevel,
} from "@/lib/data";
import {
  categoryLabel,
  formatClock,
  formatDateShort,
  impactLabel,
  localDayKey,
  monthShort,
  timezoneInfo,
  weekdayName,
} from "@/lib/format";
import { cn } from "@/lib/utils";

interface DayGroup {
  key: string;
  date: Date;
  events: CalendarEvent[];
}

function groupByDay(events: CalendarEvent[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const event of events) {
    const date = new Date(event.scheduled_at);
    const key = localDayKey(date);
    const existing = groups.get(key);
    if (existing) {
      existing.events.push(event);
    } else {
      groups.set(key, { key, date, events: [event] });
    }
  }
  return Array.from(groups.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
}

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <span className="block font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground/80">
        {label}
      </span>
      {children}
    </div>
  );
}

export function CalendarPage() {
  const t = useT();
  const locale = useLocale();
  const now = useNow(30_000);
  const [range, setRange] = useState<CalendarRange>("7d");
  const [asset, setAsset] = useState("all");
  const [category, setCategory] = useState("all");
  const [minImpact, setMinImpact] = useState("all");

  const ranges = useMemo(
    () => [
      { value: "today" as const, label: t.calendar.rangeToday },
      { value: "7d" as const, label: t.calendar.range7d },
      { value: "30d" as const, label: t.calendar.range30d },
    ],
    [t],
  );

  const { data, loading, error, reload } = useAsync(
    () =>
      getCalendarEvents({
        range,
        asset: asset === "all" ? undefined : asset,
        category: category === "all" ? undefined : category,
        min_impact: minImpact === "all" ? undefined : (Number(minImpact) as ImpactLevel),
        locale,
      }),
    [range, asset, category, minImpact, locale],
  );

  const events = data ?? [];
  const groups = useMemo(() => groupByDay(events), [events]);
  const nextEvent = events[0];
  const highImpactCount = events.filter((event) => event.impact === 3).length;
  const tz = timezoneInfo(locale, now);
  const isFiltered = asset !== "all" || category !== "all" || minImpact !== "all";
  const isInitialLoading = loading && data === null;

  function resetFilters() {
    setAsset("all");
    setCategory("all");
    setMinImpact("all");
  }

  return (
    <>
      <PageHeader
        index="01"
        eyebrow={t.calendar.eyebrow}
        title={
          <>
            {t.calendar.titleBefore}
            <span className="text-brand">{t.calendar.titleHighlight}</span>
          </>
        }
        description={t.calendar.description}
        aside={
          <div className="surface w-full rounded-xl p-4 lg:w-[300px]">
            <div className="flex items-center justify-between gap-2">
              <span className="micro-label">{t.calendar.next}</span>
              {nextEvent ? <ImpactBadge level={nextEvent.impact} /> : null}
            </div>
            {isInitialLoading ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="mt-3 h-6 w-24" />
              </div>
            ) : nextEvent ? (
              <>
                <p className="mt-2 line-clamp-2 font-display text-sm font-medium leading-snug text-foreground">
                  {nextEvent.title}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <div className="flex items-center gap-2">
                    <AssetChip asset={nextEvent.asset} />
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {formatClock(nextEvent.scheduled_at, locale)}
                    </span>
                  </div>
                  <Countdown target={nextEvent.scheduled_at} now={now} />
                </div>
              </>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {t.calendar.noNext}
              </p>
            )}
          </div>
        }
      />

      <div className="z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl lg:sticky lg:top-16">
        <div className="container py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="space-y-1">
                <span className="hidden font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground/80 sm:block">
                  {t.calendar.range}
                </span>
                <Segmented
                  options={ranges}
                  value={range}
                  onChange={setRange}
                  ariaLabel={t.calendar.rangeAria}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <FilterField label={t.calendar.asset}>
                  <Select value={asset} onValueChange={setAsset}>
                    <SelectTrigger aria-label={t.calendar.filterAssetAria} className="sm:w-[116px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.calendar.all}</SelectItem>
                      {MARKET_ASSETS.map((ticker) => (
                        <SelectItem key={ticker} value={ticker}>
                          {ticker}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label={t.calendar.category}>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger
                      aria-label={t.calendar.filterCategoryAria}
                      className="sm:w-[142px]"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.calendar.allFeminine}</SelectItem>
                      {CALENDAR_CATEGORIES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {categoryLabel(value, locale)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label={t.calendar.minImpact}>
                  <Select value={minImpact} onValueChange={setMinImpact}>
                    <SelectTrigger
                      aria-label={t.calendar.filterImpactAria}
                      className="sm:w-[124px]"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.calendar.all}</SelectItem>
                      {([1, 2, 3] as const).map((level) => (
                        <SelectItem key={level} value={String(level)}>
                          {t.common.levelOption(level, impactLabel(level, locale))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 xl:justify-end">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {loading && data !== null && (
                  <Loader2 className="size-3 animate-spin text-brand" aria-hidden="true" />
                )}
                <span>
                  <span className="text-foreground">
                    {isInitialLoading ? "—" : events.length}
                  </span>{" "}
                  {t.calendar.resultsSuffix}
                </span>
                {highImpactCount > 0 && (
                  <span className="hidden text-muted-foreground/70 sm:inline">
                    · {highImpactCount} {t.calendar.highImpactSuffix}
                  </span>
                )}
              </div>
              {isFiltered && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1.5">
                  <RotateCcw className="size-3" aria-hidden="true" />
                  {t.common.clear}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container py-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {isFiltered ? t.calendar.filtered : t.calendar.full}{" "}
            <span className="text-muted-foreground/60">·</span>{" "}
            <span className="text-foreground/80">{t.calendar.rangeText[range]}</span>
          </p>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
            {t.calendar.localTime} · {tz.label} {tz.offset}
          </p>
        </div>

        {error ? (
          <ErrorState
            title={t.calendar.errorTitle}
            message={error}
            onRetry={reload}
          />
        ) : isInitialLoading ? (
          <CalendarSkeleton />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<CalendarX2 className="size-6" aria-hidden="true" />}
            title={t.calendar.emptyTitle}
            description={
              isFiltered
                ? t.calendar.emptyFiltered
                : t.calendar.emptyPlain
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {range !== "30d" && (
                  <Button variant="outline" onClick={() => setRange("30d")}>
                    {t.calendar.see30}
                  </Button>
                )}
                {isFiltered && (
                  <Button variant="ghost" onClick={resetFilters}>
                    {t.calendar.removeFilters}
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div
            aria-busy={loading}
            className={cn(
              "space-y-7 transition-opacity duration-200",
              loading && "opacity-55",
            )}
          >
            {groups.map((group) => (
              <section
                key={group.key}
                aria-label={t.calendar.groupAria(formatDateShort(group.date, locale))}
              >
                <DayHeader group={group} now={now} />

                <div className="surface overflow-hidden rounded-xl">
                  <div className="hidden grid-cols-[80px_92px_minmax(0,1fr)_132px_88px_150px] items-center gap-4 border-b border-border/60 bg-white/[0.018] px-4 py-2.5 md:grid">
                    {t.calendar.columns.map((label, index) => (
                      <span
                        key={label}
                        className={cn(
                          "font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground/80",
                          index === 5 && "text-right",
                        )}
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  {group.events.map((event) => (
                    <CalendarRow key={event.id} event={event} now={now} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function DayHeader({ group, now }: { group: DayGroup; now: number }) {
  const t = useT();
  const locale = useLocale();
  const today = new Date(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isToday = localDayKey(today) === group.key;
  const isTomorrow = localDayKey(tomorrow) === group.key;
  const heading = isToday
    ? t.calendar.today
    : isTomorrow
      ? t.calendar.tomorrow
      : weekdayName(group.date, locale);

  return (
    <header className="mb-2.5 flex items-center gap-3 px-1">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-ink-900 font-display text-lg font-semibold tabular-nums text-foreground">
        {group.date.getDate()}
      </span>
      <div className="min-w-0">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-sm font-semibold tracking-tight text-foreground">{heading}</h2>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            {monthShort(group.date, locale)}
          </span>
        </div>
        <p className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.13em] text-muted-foreground/70">
          {group.events.length}{" "}
          {group.events.length === 1 ? t.calendar.eventSingular : t.calendar.eventPlural}
        </p>
      </div>
      <div className="ml-auto hidden h-px max-w-[180px] flex-1 bg-gradient-to-r from-border/80 to-transparent sm:block" />
    </header>
  );
}

function CalendarRow({ event, now }: { event: CalendarEvent; now: number }) {
  const t = useT();
  const locale = useLocale();
  const isCritical = event.impact === 3;
  const sourceLabel = t.calendar.openSource(event.title);

  return (
    <>
      {/* Escritorio */}
      <div
        className={cn(
          "group hidden grid-cols-[80px_92px_minmax(0,1fr)_132px_88px_150px] items-center gap-4 border-b border-l-2 border-border/50 px-4 py-3 transition-colors last:border-b-0 md:grid",
          isCritical
            ? "border-l-impact-3 bg-impact-3/[0.035] hover:bg-impact-3/[0.06]"
            : "border-l-transparent hover:bg-white/[0.022]",
        )}
      >
        <span className="num font-mono text-[12px] text-foreground/90">
          {formatClock(event.scheduled_at, locale)}
        </span>
        <AssetChip asset={event.asset} />
        <div className="min-w-0">
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-[13px] font-medium text-foreground transition-colors hover:text-brand"
            title={event.title}
          >
            {event.title}
          </a>
          {isCritical && (
            <span className="mt-1 inline-flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-impact-3/90">
              <span className="size-1 rounded-full bg-impact-3" aria-hidden="true" />
              {t.calendar.critical}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <span className="inline-block max-w-full truncate rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">
            {categoryLabel(event.category, locale)}
          </span>
        </div>
        <ImpactBadge level={event.impact} />
        <div className="flex items-center justify-end gap-1.5">
          <Countdown target={event.scheduled_at} now={now} />
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={sourceLabel}
            className="grid size-6 place-items-center rounded text-muted-foreground/50 transition-colors hover:bg-white/[0.06] hover:text-brand"
          >
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Móvil */}
      <div
        className={cn(
          "border-b border-l-2 border-border/50 p-3.5 transition-colors last:border-b-0 md:hidden",
          isCritical ? "border-l-impact-3 bg-impact-3/[0.035]" : "border-l-transparent",
        )}
      >
        <div className="flex gap-3">
          <div className="w-[70px] shrink-0">
            <div className="num font-mono text-[11px] text-foreground/90">
              {formatClock(event.scheduled_at, locale)}
            </div>
            <Countdown
              target={event.scheduled_at}
              now={now}
              showIcon={false}
              className="mt-1 block text-[9px] leading-tight"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <AssetChip asset={event.asset} size="xs" />
              <span className="truncate font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                {categoryLabel(event.category, locale)}
              </span>
              <ImpactBadge level={event.impact} size="sm" withLabel={false} className="ml-auto" />
            </div>
            <a
              href={event.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 block text-[13px] font-medium leading-snug text-foreground"
            >
              {event.title}
            </a>
            {isCritical && (
              <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.13em] text-impact-3/90">
                <span className="size-1 rounded-full bg-impact-3" aria-hidden="true" />
                {t.calendar.highImpact}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function CalendarSkeleton() {
  const t = useT();

  return (
    <div className="space-y-7" aria-label={t.calendar.loadingAria} role="status">
      {[0, 1].map((group) => (
        <div key={group}>
          <div className="mb-2.5 flex items-center gap-3 px-1">
            <Skeleton className="size-10 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
          <div className="surface divide-y divide-border/50 overflow-hidden rounded-xl">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-4 p-4">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-5 w-11" />
                <Skeleton className="h-3.5 flex-1" />
                <Skeleton className="hidden h-5 w-16 sm:block" />
                <Skeleton className="h-5 w-14" />
              </div>
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">{t.calendar.loadingSr}</span>
    </div>
  );
}
