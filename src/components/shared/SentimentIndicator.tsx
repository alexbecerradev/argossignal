import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import type { Sentiment } from "@/lib/data";
import { sentimentLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SentimentStyle {
  icon: typeof ArrowUpRight;
  className: string;
}

const STYLES: Record<Sentiment, SentimentStyle> = {
  bullish: { icon: ArrowUpRight, className: "text-bull" },
  bearish: { icon: ArrowDownRight, className: "text-bear" },
  neutral: { icon: Minus, className: "text-flat" },
};

const FALLBACK_STYLE: SentimentStyle = { icon: Minus, className: "text-muted-foreground" };

interface SentimentIndicatorProps {
  /** La DB puede devolver null o un sentimiento desconocido. */
  sentiment: Sentiment | null | undefined;
  showLabel?: boolean;
  className?: string;
}

function isSentiment(value: Sentiment | null | undefined): value is Sentiment {
  return value === "bullish" || value === "bearish" || value === "neutral";
}

export function SentimentIndicator({
  sentiment,
  showLabel = true,
  className,
}: SentimentIndicatorProps) {
  const locale = useLocale();
  const t = useT();
  const { icon: Icon, className: tone } = isSentiment(sentiment)
    ? STYLES[sentiment]
    : FALLBACK_STYLE;
  const label = sentimentLabel(sentiment, locale);

  return (
    <span
      className={cn("inline-flex items-center gap-1", tone, className)}
      aria-label={t.a11y.sentiment(label)}
      title={t.a11y.sentiment(label)}
    >
      <Icon className="size-3.5" aria-hidden="true" strokeWidth={2.2} />
      {showLabel && (
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">{label}</span>
      )}
    </span>
  );
}
