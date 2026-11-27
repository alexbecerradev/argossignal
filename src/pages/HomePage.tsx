import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, Crosshair, Eye, LineChart, Rss, ScanEye } from "lucide-react";
import { Link } from "react-router-dom";
import { AuditBars } from "@/components/home/AuditBars";
import { HeroPanopticon } from "@/components/home/HeroPanopticon";
import { ImpactTimeline } from "@/components/home/ImpactTimeline";
import { PipelineVisual } from "@/components/home/PipelineVisual";
import { ImpactBadge } from "@/components/shared/ImpactBadge";
import { Button } from "@/components/ui/button";
import { useAsync } from "@/hooks/useAsync";
import { useT } from "@/i18n/LocaleProvider";
import { getCalendarEvents, getEvents, getImpactByLevel } from "@/lib/data";
import { cn } from "@/lib/utils";

export function HomePage() {
  const t = useT();

  const { data } = useAsync(async () => {
    const [events, calendar, levels] = await Promise.all([
      getEvents({ limit: 200 }),
      getCalendarEvents({ range: "30d" }),
      getImpactByLevel(),
    ]);
    return { events, calendar, levels };
  }, []);

  const levels = data?.levels ?? null;
  const measured = levels?.reduce((total, row) => total + row.sample_size, 0) ?? null;
  const level1 = levels?.find((row) => row.impact_predicted === 1)?.avg_abs_move_24h ?? null;
  const level3 = levels?.find((row) => row.impact_predicted === 3)?.avg_abs_move_24h ?? null;
  const ratio = level1 && level3 && level1 > 0 ? level3 / level1 : null;

  // El diccionario expone el titular completo; el resaltado de marca arranca
  // después de la primera coma, igual en ambos idiomas.
  const titleBreak = t.home.title.indexOf(", ");
  const titleLead = titleBreak === -1 ? t.home.title : t.home.title.slice(0, titleBreak);
  const titleRest = titleBreak === -1 ? "" : t.home.title.slice(titleBreak + 2);

  const stats = [
    {
      value: data ? String(data.events.length) : "—",
      label: t.home.stats.signals,
      hint: t.home.stats.byModel,
    },
    {
      value: data ? String(data.calendar.length) : "—",
      label: t.home.stats.catalysts,
      hint: t.home.stats.next30,
    },
    {
      value: measured === null ? "—" : String(measured),
      label: t.home.stats.measured,
      hint: t.home.stats.window1h,
    },
    {
      value: ratio === null ? "—" : `${ratio.toFixed(1)}×`,
      label: t.home.stats.more,
      hint: t.home.stats.highVsLow,
    },
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0 grid-overlay opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-32 -top-24 size-[420px] rounded-full bg-brand/[0.06] blur-3xl lg:size-[620px]"
          aria-hidden="true"
        />

        <div className="container relative grid items-center gap-10 py-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:py-16">
          <div className="animate-fade-up">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-brand/80 to-transparent" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
                {t.home.eyebrow}
              </span>
              <span className="hidden rounded border border-border/80 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground sm:inline">
                {t.home.demo}
              </span>
            </div>

            <h1 className="mt-5 font-display text-[34px] font-semibold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-[44px] lg:text-[48px]">
              {titleLead},{" "}
              <span className="text-brand">{titleRest}</span>
            </h1>

            <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-muted-foreground sm:text-[15px]">
              {t.home.subtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Button asChild size="lg">
                <Link to="/calendar">
                  {t.home.ctaCatalysts}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#medicion">{t.home.ctaHow}</a>
              </Button>
            </div>

            <dl className="mt-9 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border/60 pt-6 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="num block font-display text-[26px] font-semibold leading-none text-foreground">
                      {stat.value}
                    </span>
                    <span className="mt-1.5 block text-[10.5px] leading-tight text-muted-foreground">
                      {stat.label}
                    </span>
                    <span className="mt-0.5 block font-mono text-[8.5px] uppercase tracking-[0.1em] text-muted-foreground/50">
                      {stat.hint}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            <HeroPanopticon />

            <div className="absolute bottom-[2%] right-0 hidden items-center gap-2 rounded-lg border border-border/80 bg-ink-950/85 px-2.5 py-1.5 shadow-card backdrop-blur sm:flex">
              <ImpactBadge level={3} size="sm" withLabel={false} />
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                {t.home.highImpact}
              </span>
            </div>

            <div className="absolute bottom-[2%] left-0 hidden flex-col gap-0.5 rounded-lg border border-border/80 bg-ink-950/85 px-2.5 py-1.5 shadow-card backdrop-blur sm:flex">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground/70">
                {t.home.realMove}
              </span>
              <span className="num font-mono text-[12px] font-medium text-bull">
                <span aria-hidden="true">▲</span> +3.1%
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="container space-y-16 py-14 sm:space-y-20 sm:py-16">
        <Feature
          index="01"
          icon={ScanEye}
          eyebrow={t.home.sections.ingest.eyebrow}
          title={
            <>
              {t.home.sections.ingest.titleBefore}
              <span className="text-brand">{t.home.sections.ingest.titleHighlight}</span>
            </>
          }
          body={t.home.sections.ingest.body}
          points={t.home.sections.ingest.points}
          visual={<PipelineVisual />}
        />

        <Feature
          id="medicion"
          index="02"
          icon={LineChart}
          eyebrow={t.home.sections.measure.eyebrow}
          title={
            <>
              {t.home.sections.measure.titleBefore}
              <span className="text-brand">{t.home.sections.measure.titleHighlight}</span>
            </>
          }
          body={t.home.sections.measure.body}
          points={t.home.sections.measure.points}
          visual={<ImpactTimeline />}
          reverse
        />

        <Feature
          index="03"
          icon={Crosshair}
          eyebrow={t.home.sections.audit.eyebrow}
          title={
            <>
              {t.home.sections.audit.titleBefore}
              <span className="text-brand">{t.home.sections.audit.titleHighlight}</span>
            </>
          }
          body={t.home.sections.audit.body}
          points={t.home.sections.audit.points}
          visual={<AuditBars levels={levels} />}
        />

        <section className="relative overflow-hidden rounded-2xl border border-brand/20 bg-ink-900/60 p-6 sm:p-10">
          <div
            className="pointer-events-none absolute -right-20 -top-24 size-[360px] rounded-full bg-brand/[0.08] blur-3xl"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-0 grid-overlay opacity-40" aria-hidden="true" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <Eye className="size-3.5 text-brand" aria-hidden="true" />
                <span className="micro-label text-brand/90">{t.home.closing.eyebrow}</span>
              </div>
              <h2 className="mt-3 max-w-xl font-display text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-[28px]">
                {t.home.closing.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {t.home.closing.body}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/calendar">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  {t.home.closing.calendar}
                </Link>
              </Button>
              <div className="grid grid-cols-2 gap-2.5 sm:contents">
                <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                  <Link to="/feed">
                    <Rss className="size-4" aria-hidden="true" />
                    {t.home.closing.feed}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto">
                  <Link to="/accuracy">
                    <Crosshair className="size-4" aria-hidden="true" />
                    {t.home.closing.accuracy}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function Feature({
  id,
  index,
  icon: Icon,
  eyebrow,
  title,
  body,
  points,
  visual,
  reverse = false,
}: {
  id?: string;
  index: string;
  icon: typeof Eye;
  eyebrow: string;
  title: ReactNode;
  body: string;
  points: string[];
  visual: ReactNode;
  reverse?: boolean;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 grid items-start gap-8 lg:grid-cols-2 lg:gap-14"
    >
      <div className={cn(reverse && "lg:order-2")}>
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg border border-border/80 bg-white/[0.025] text-brand">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {index} · {eyebrow}
          </span>
        </div>

        <h2 className="mt-4 font-display text-[26px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[32px]">
          {title}
        </h2>

        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">{body}</p>

        <ul className="mt-5 space-y-2">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-[13px] text-foreground/80">
              <span
                className="mt-[7px] size-1 shrink-0 rounded-full bg-brand/70"
                aria-hidden="true"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div className={cn("min-w-0", reverse && "lg:order-1")}>{visual}</div>
    </section>
  );
}
