import type { ImpactByLevel } from "@/lib/data";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import { formatPct, impactLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const LEVEL_COLORS: Record<number, string> = {
  1: "#8fa8b1",
  2: "#e9b44c",
  3: "#f47b73",
};

export function AuditBars({
  levels,
  className,
}: {
  levels: ImpactByLevel[] | null;
  className?: string;
}) {
  const locale = useLocale();
  const t = useT();
  const audit = t.home.sections.audit;
  const ordered = [1, 2, 3].map(
    (level) => levels?.find((row) => row.impact_predicted === level) ?? null,
  );
  const values = ordered.map((row) => row?.avg_abs_move_24h ?? 0);
  const max = Math.max(...values, 0.001);
  const level1 = ordered[0]?.avg_abs_move_24h ?? null;
  const level3 = ordered[2]?.avg_abs_move_24h ?? null;
  const ratio = level1 && level3 && level1 > 0 ? level3 / level1 : null;

  return (
    <div className={cn("surface overflow-hidden rounded-xl", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-2.5">
        <div>
          <span className="micro-label">{audit.cardTitle}</span>
          <p className="mt-0.5 text-[10px] text-muted-foreground/70">{audit.cardSubtitle}</p>
        </div>
        <div className="text-right">
          <p className="num font-display text-xl font-semibold leading-none text-brand">
            {ratio === null ? "—" : `${ratio.toFixed(1)}×`}
          </p>
          <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.1em] text-muted-foreground/60">
            {audit.levelVs}
          </p>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {ordered.map((row, index) => {
          const level = index + 1;
          const value = row?.avg_abs_move_24h ?? null;
          const width = value === null ? 0 : Math.max((value / max) * 100, 3);

          return (
            <div key={level}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-foreground/85">
                  {audit.impact(level)}
                  <span className="text-muted-foreground/70"> · {impactLabel(level, locale)}</span>
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/60">
                  n = {row?.sample_size ?? "—"}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.055]">
                  <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{
                      width: `${width}%`,
                      backgroundColor: LEVEL_COLORS[level],
                      opacity: row ? 1 : 0.25,
                    }}
                  />
                </div>
                <span className="num w-11 shrink-0 text-right font-mono text-[11px] text-foreground/90">
                  {value === null ? "—" : formatPct(value)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="border-t border-border/60 bg-white/[0.012] px-4 py-2.5 text-[10px] leading-relaxed text-muted-foreground/65">
        {audit.note}
      </p>
    </div>
  );
}
