import { ArrowUpRight, Radio } from "lucide-react";
import { AssetChip } from "@/components/shared/AssetChip";
import { ImpactBadge } from "@/components/shared/ImpactBadge";
import { SentimentIndicator } from "@/components/shared/SentimentIndicator";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import { eventTypeLabel } from "@/lib/format";

/**
 * Visual de la sección de clasificación: el recorrido de una noticia.
 * Es la misma pieza visual que el usuario ve en /feed, reducida a su mínima expresión.
 */
export function PipelineVisual({ className }: { className?: string }) {
  const t = useT();
  const locale = useLocale();

  const steps = [
    {
      index: "01",
      title: t.home.sections.ingest.stepIngest,
      meta: t.home.sections.ingest.metaIngest,
    },
    {
      index: "02",
      title: t.home.sections.ingest.stepClassify,
      meta: t.home.sections.ingest.metaClassify,
    },
    {
      index: "03",
      title: t.home.sections.ingest.stepPublished,
      meta: t.home.sections.ingest.metaPublished,
    },
  ];

  return (
    <div className={className}>
      <div className="surface overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
          <span className="micro-label">{t.home.sections.ingest.cardTitle}</span>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60">
            {t.home.sections.ingest.cardRange}
          </span>
        </div>

        <ol className="relative space-y-2.5 p-4">
          <span
            className="absolute bottom-9 left-[26px] top-9 w-px bg-gradient-to-b from-brand/60 via-border to-border/40"
            aria-hidden="true"
          />

          {steps.map((step) => (
            <li key={step.index} className="relative flex gap-3">
              <span
                className="relative z-10 mt-3 grid size-[13px] shrink-0 place-items-center rounded-full border border-brand/50 bg-ink-950"
                aria-hidden="true"
              >
                <span className="size-1 rounded-full bg-brand" />
              </span>

              <div className="min-w-0 flex-1 rounded-lg border border-border/70 bg-ink-950/40 p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-brand/90">
                    {step.index} · {step.title}
                  </span>
                  <span className="truncate font-mono text-[9px] text-muted-foreground/60">
                    {step.meta}
                  </span>
                </div>

                {step.index === "01" && (
                  <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-foreground/90">
                    {t.home.sections.ingest.headline}
                  </p>
                )}

                {step.index === "02" && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                    <AssetChip asset="BTC" size="xs" />
                    <AssetChip asset="ETH" size="xs" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                      {eventTypeLabel("macro", locale)}
                    </span>
                    <SentimentIndicator sentiment="bullish" />
                    <ImpactBadge level={3} size="sm" withLabel={false} className="ml-auto" />
                  </div>
                )}

                {step.index === "03" && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9.5px]">
                    <span className="inline-flex items-center gap-1 text-muted-foreground/70">
                      +1h:
                      <span className="font-medium text-bull">
                        <span aria-hidden="true">▲</span> +0.8%
                      </span>
                    </span>
                    <span className="text-muted-foreground/30" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-brand/20 bg-brand/[0.06] px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-brand/90">
                      <Radio className="size-2.5" aria-hidden="true" />
                      {t.home.sections.ingest.measureNow}
                    </span>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="flex items-center gap-2 border-t border-border/60 bg-white/[0.012] px-4 py-2.5">
          <ArrowUpRight className="size-3 text-brand/70" aria-hidden="true" />
          <p className="text-[10px] leading-relaxed text-muted-foreground/70">
            {t.home.sections.ingest.cardFooter}
          </p>
        </div>
      </div>
    </div>
  );
}
