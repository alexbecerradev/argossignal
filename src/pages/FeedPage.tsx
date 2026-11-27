import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ExternalLink,
  FilterX,
  Loader2,
  Rss,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { AssetChips } from "@/components/shared/AssetChip";
import { ImpactBadge } from "@/components/shared/ImpactBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { SentimentIndicator } from "@/components/shared/SentimentIndicator";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/hooks/useAsync";
import { useDebouncedValue, useNow } from "@/hooks/useNow";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import {
  EVENT_TYPES,
  MARKET_ASSETS,
  SENTIMENTS,
  getEvents,
  type Event,
  type EventType,
  type ImpactLevel,
  type Sentiment,
} from "@/lib/data";
import {
  eventTypeLabel,
  formatConfidence,
  formatDateTime,
  formatSignedPct,
  impactLabel,
  relativeTime,
  sentimentLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

export function FeedPage() {
  const t = useT();
  const locale = useLocale();
  const now = useNow(30_000);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [asset, setAsset] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [sentiment, setSentiment] = useState("all");
  const [minImpact, setMinImpact] = useState("all");

  const effectiveFilters = useMemo(
    () => ({
      asset: asset === "all" ? undefined : asset,
      event_type: eventType === "all" ? undefined : (eventType as EventType),
      sentiment: sentiment === "all" ? undefined : (sentiment as Sentiment),
      min_impact: minImpact === "all" ? undefined : (Number(minImpact) as ImpactLevel),
      search: debouncedSearch.trim() ? debouncedSearch.trim() : undefined,
      locale,
    }),
    [asset, eventType, sentiment, minImpact, debouncedSearch, locale],
  );

  const filterKey = JSON.stringify(effectiveFilters);

  const { data, loading, error, reload } = useAsync(
    () => getEvents({ ...effectiveFilters, limit: PAGE_SIZE, offset: 0 }),
    [filterKey],
  );

  const [extra, setExtra] = useState<Event[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const activeKeyRef = useRef(filterKey);

  useEffect(() => {
    activeKeyRef.current = filterKey;
    setExtra([]);
    setExhausted(false);
    setMoreError(null);
    setLoadingMore(false);
  }, [filterKey]);

  const firstPage = data ?? [];
  const events = [...firstPage, ...extra];
  const hasMore = !exhausted && firstPage.length === PAGE_SIZE;
  const isInitialLoading = loading && data === null;
  const isFiltered =
    asset !== "all" ||
    eventType !== "all" ||
    sentiment !== "all" ||
    minImpact !== "all" ||
    search.trim() !== "";
  const searchPending = search !== debouncedSearch;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    const key = filterKey;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const next = await getEvents({
        ...effectiveFilters,
        limit: PAGE_SIZE,
        offset: events.length,
      });
      if (activeKeyRef.current !== key) return;
      setExtra((previous) => [...previous, ...next]);
      if (next.length < PAGE_SIZE) setExhausted(true);
    } catch (loadError) {
      if (activeKeyRef.current === key) {
        setMoreError(
          loadError instanceof Error ? loadError.message : t.feed.moreError,
        );
      }
    } finally {
      setLoadingMore(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setAsset("all");
    setEventType("all");
    setSentiment("all");
    setMinImpact("all");
  }

  const impactLegend: Array<{ level: ImpactLevel; text: string }> = [
    { level: 3, text: t.feed.legend[3] },
    { level: 2, text: t.feed.legend[2] },
    { level: 1, text: t.feed.legend[1] },
  ];

  return (
    <>
      <PageHeader
        index="02"
        eyebrow={t.feed.eyebrow}
        title={
          <>
            {t.feed.titleBefore}
            <span className="text-brand">{t.feed.titleHighlight}</span>
          </>
        }
        description={t.feed.description}
        aside={
          <div className="surface w-full rounded-xl p-4 lg:w-[286px]">
            <div className="flex items-center gap-2">
              <Sparkles className="size-3.5 text-brand" aria-hidden="true" />
              <span className="micro-label">{t.feed.legendTitle}</span>
            </div>
            <div className="mt-3 space-y-2">
              {impactLegend.map((item) => (
                <div key={item.level} className="flex items-center justify-between gap-3">
                  <ImpactBadge level={item.level} />
                  <span className="text-right text-[10px] text-muted-foreground">{item.text}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-border/60 pt-2.5 text-[10px] leading-relaxed text-muted-foreground/80">
              {t.feed.legendNote}
            </p>
          </div>
        }
      />

      <div className="container py-7">
        <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8">
          <aside className="h-fit lg:sticky lg:top-24">
            <div className="surface rounded-xl">
              <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                <span className="micro-label">{t.feed.filters}</span>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-brand"
                  >
                    <FilterX className="size-3" aria-hidden="true" />
                    {t.common.clear}
                  </button>
                )}
              </div>

              <div className="space-y-3.5 p-4">
                <div>
                  <label htmlFor="feed-search" className="micro-label mb-1.5 block">
                    {t.feed.search}
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/70"
                      aria-hidden="true"
                    />
                    <Input
                      id="feed-search"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder={t.feed.searchPlaceholder}
                      className="h-9 pl-8 pr-8 text-[12px]"
                      autoComplete="off"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label={t.feed.clearSearch}
                        className="absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
                      >
                        {searchPending ? (
                          <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <X className="size-3" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <FilterSelect label={t.feed.asset} value={asset} onChange={setAsset}>
                  <SelectItem value="all">{t.feed.allAssets}</SelectItem>
                  {MARKET_ASSETS.map((ticker) => (
                    <SelectItem key={ticker} value={ticker}>
                      {ticker}
                    </SelectItem>
                  ))}
                </FilterSelect>

                <FilterSelect label={t.feed.eventType} value={eventType} onChange={setEventType}>
                  <SelectItem value="all">{t.feed.allTypes}</SelectItem>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {eventTypeLabel(type, locale)}
                    </SelectItem>
                  ))}
                </FilterSelect>

                <FilterSelect label={t.feed.sentiment} value={sentiment} onChange={setSentiment}>
                  <SelectItem value="all">{t.feed.allSentiments}</SelectItem>
                  {SENTIMENTS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {sentimentLabel(value, locale)}
                    </SelectItem>
                  ))}
                </FilterSelect>

                <FilterSelect label={t.feed.minImpact} value={minImpact} onChange={setMinImpact}>
                  <SelectItem value="all">{t.feed.allLevels}</SelectItem>
                  {([1, 2, 3] as const).map((level) => (
                    <SelectItem key={level} value={String(level)}>
                      {t.common.levelOption(level, impactLabel(level, locale))}
                    </SelectItem>
                  ))}
                </FilterSelect>
              </div>

              <div className="border-t border-border/60 px-4 py-3">
                <p className="text-[10px] leading-relaxed text-muted-foreground/75">
                  {t.feed.modelNote}
                </p>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-brand" />
                  <span className="relative inline-flex size-1.5 animate-pulse-dot rounded-full bg-brand" />
                </span>
                <h2 className="font-display text-sm font-semibold tracking-tight">
                  {t.feed.recent}
                </h2>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {isInitialLoading ? "—" : events.length} {t.feed.loadedSuffix}
                </span>
              </div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.13em] text-muted-foreground/70">
                {t.feed.newestFirst}
              </p>
            </div>

            {error ? (
              <ErrorState
                title={t.feed.errorTitle}
                message={error}
                onRetry={reload}
              />
            ) : isInitialLoading ? (
              <FeedSkeleton />
            ) : events.length === 0 ? (
              <EmptyState
                icon={<Rss className="size-6" aria-hidden="true" />}
                title={t.feed.emptyTitle}
                description={t.feed.emptyDesc}
                action={
                  <Button variant="outline" onClick={resetFilters}>
                    {t.feed.clearFilters}
                  </Button>
                }
              />
            ) : (
              <div
                aria-busy={loading || loadingMore}
                className={cn(
                  "space-y-3 transition-opacity duration-200",
                  loading && "opacity-60",
                )}
              >
                {events.map((event, index) => (
                  <FeedCard
                    key={event.id}
                    event={event}
                    now={now}
                    className="animate-fade-up"
                    style={{ animationDelay: `${Math.min(index, 5) * 35}ms` }}
                  />
                ))}

                {moreError && (
                  <div
                    role="alert"
                    className="flex flex-col items-start justify-between gap-3 rounded-lg border border-bear/25 bg-bear/[0.05] px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <p className="text-xs text-bear/90">{moreError}</p>
                    <Button size="sm" variant="outline" onClick={loadMore}>
                      {t.feed.retryLoadMore}
                    </Button>
                  </div>
                )}

                <div className="flex flex-col items-center gap-2 pt-3">
                  {hasMore ? (
                    <Button
                      variant="outline"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="w-full border-dashed sm:w-auto sm:min-w-[180px]"
                    >
                      {loadingMore ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      {loadingMore ? t.feed.loadingMore : t.feed.loadMore}
                    </Button>
                  ) : (
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/60">
                      {t.feed.end}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div>
      <span className="micro-label mb-1.5 block">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </div>
  );
}

function MoveValue({ label, value }: { label: string; value: number | null }) {
  const t = useT();

  if (value === null) {
    return (
      <span className="inline-flex items-center gap-1">
        <span className="text-muted-foreground/70">{label}:</span>
        <span className="text-muted-foreground/60">{t.common.measuring}</span>
      </span>
    );
  }
  const positive = value >= 0;
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-muted-foreground/70">{label}:</span>
      <span className={cn("font-medium", positive ? "text-bull" : "text-bear")}>
        <span aria-hidden="true">{positive ? "▲" : "▼"}</span>{" "}
        <span className="sr-only">{positive ? t.common.up : t.common.down} </span>
        {formatSignedPct(value)}
      </span>
    </span>
  );
}

function MeasuredMoves({ event }: { event: Event }) {
  const t = useT();
  const measured = event.move_1h_pct !== null || event.move_24h_pct !== null;

  if (!measured) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-brand/20 bg-brand/[0.06] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.11em] text-brand/90">
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-brand" />
          <span className="relative inline-flex size-1.5 animate-pulse-dot rounded-full bg-brand" />
        </span>
        {t.common.measuring}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-border/70 bg-ink-950/50 px-2 py-1 font-mono text-[9.5px]">
      <MoveValue label="+1h" value={event.move_1h_pct} />
      <span className="text-muted-foreground/30" aria-hidden="true">
        ·
      </span>
      <MoveValue label="+24h" value={event.move_24h_pct} />
    </div>
  );
}

function FeedCard({
  event,
  now,
  className,
  style,
}: {
  event: Event;
  now: number;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useT();
  const locale = useLocale();

  return (
    <article
      style={style}
      className={cn(
        "surface group relative overflow-hidden rounded-xl p-4 transition-colors hover:border-white/[0.16] sm:p-5",
        className,
      )}
    >
      {event.impact_predicted === 3 && (
        <span
          className="absolute inset-y-4 left-0 w-px bg-gradient-to-b from-transparent via-impact-3/80 to-transparent"
          aria-hidden="true"
        />
      )}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-foreground/65">
          {event.source}
        </span>
        <span className="size-[3px] rounded-full bg-muted-foreground/40" aria-hidden="true" />
        <time
          dateTime={event.published_at}
          className="font-mono text-[10px] text-muted-foreground"
          title={formatDateTime(event.published_at, locale)}
        >
          {relativeTime(event.published_at, locale, now)}
        </time>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground/60 sm:inline">
            {t.feed.confidence} {formatConfidence(event.confidence)}
          </span>
          <ImpactBadge level={event.impact_predicted} />
        </div>
      </div>

      <h3 className="mt-2.5 font-display text-[15.5px] font-semibold leading-snug tracking-[-0.01em] text-foreground sm:text-[17px]">
        <a
          href={event.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline transition-colors hover:text-brand"
        >
          {event.title}
          <ExternalLink
            className="ml-1.5 inline size-3 -translate-y-px opacity-30 transition-opacity group-hover:opacity-70"
            aria-hidden="true"
          />
          <span className="sr-only">{t.feed.opensNewTab}</span>
        </a>
      </h3>

      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
        {event.summary}
      </p>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-border/60 pt-3">
        <AssetChips assets={event.assets} size="xs" />
        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden="true" />
        <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {eventTypeLabel(event.event_type, locale)}
        </span>
        <SentimentIndicator sentiment={event.sentiment} />
        <div className="ml-auto">
          <MeasuredMoves event={event} />
        </div>
      </div>

      <span className="sr-only">
        {t.feed.srSummary(
          impactLabel(event.impact_predicted, locale),
          eventTypeLabel(event.event_type, locale),
        )}
      </span>
    </article>
  );
}

function FeedSkeleton() {
  const t = useT();

  return (
    <div className="space-y-3" role="status" aria-label={t.feed.loadingAria}>
      {[0, 1, 2, 3].map((card) => (
        <div key={card} className="surface rounded-xl p-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-2.5 w-40" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="mt-3.5 h-5 w-[92%]" />
          <Skeleton className="mt-2 h-4 w-3/4" />
          <Skeleton className="mt-3 h-3 w-full" />
          <div className="mt-4 flex items-center gap-2 border-t border-border/50 pt-3">
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="ml-auto h-5 w-28" />
          </div>
        </div>
      ))}
      <span className="sr-only">{t.feed.loadingSr}</span>
    </div>
  );
}
