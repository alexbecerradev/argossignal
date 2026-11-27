import { useLocale, useT } from "@/i18n/LocaleProvider";
import type { ImpactLevel } from "@/lib/data";
import { impactLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ImpactStyle {
  wrap: string;
  dot: string;
  text: string;
}

const STYLES: Record<ImpactLevel, ImpactStyle> = {
  1: {
    wrap: "border-impact-1/30 bg-impact-1/[0.08]",
    dot: "bg-impact-1",
    text: "text-impact-1",
  },
  2: {
    wrap: "border-impact-2/35 bg-impact-2/[0.08]",
    dot: "bg-impact-2",
    text: "text-impact-2",
  },
  3: {
    wrap: "border-impact-3/40 bg-impact-3/[0.1]",
    dot: "bg-impact-3",
    text: "text-impact-3",
  },
};

const FALLBACK_STYLE: ImpactStyle = {
  wrap: "border-border/70 bg-white/[0.03]",
  dot: "bg-muted-foreground/40",
  text: "text-muted-foreground",
};

interface ImpactBadgeProps {
  /** La DB puede devolver null o un valor fuera de 1..3. Nunca debe crashear. */
  level: number | null | undefined;
  size?: "sm" | "md";
  className?: string;
  withLabel?: boolean;
}

function isImpactLevel(value: number | null | undefined): value is ImpactLevel {
  return value === 1 || value === 2 || value === 3;
}

export function ImpactBadge({ level, size = "sm", className, withLabel = true }: ImpactBadgeProps) {
  const locale = useLocale();
  const t = useT();
  const normalized = isImpactLevel(level) ? level : null;
  const styles = normalized === null ? FALLBACK_STYLE : STYLES[normalized];
  const label = impactLabel(normalized, locale);
  const filled = normalized ?? 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-mono uppercase tracking-[0.1em]",
        size === "sm" ? "px-1.5 py-[3px] text-[9.5px]" : "px-2 py-1 text-[10px]",
        styles.wrap,
        className,
      )}
      aria-label={
        normalized === null ? t.a11y.impactUnclassified : t.a11y.impactLevel(label, normalized)
      }
    >
      <span className="flex items-center gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn(
              "rounded-full",
              size === "sm" ? "size-1" : "size-1.5",
              step <= filled ? styles.dot : "bg-white/15",
            )}
          />
        ))}
      </span>
      {withLabel && <span className={styles.text}>{label}</span>}
    </span>
  );
}
