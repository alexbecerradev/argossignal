import { Clock3 } from "lucide-react";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import { countdown } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Countdown({
  target,
  now,
  className,
  showIcon = true,
}: {
  target: string;
  now: number;
  className?: string;
  showIcon?: boolean;
}) {
  const locale = useLocale();
  const t = useT();
  const value = countdown(target, locale, now);
  if (!value) return <span className={cn("font-mono text-[10px] text-muted-foreground", className)}>—</span>;
  const imminent = value.imminent;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[10px] tabular-nums",
        imminent ? "text-brand" : "text-muted-foreground",
        className,
      )}
      title={t.time.countdownTitle(value.label)}
    >
      {showIcon && <Clock3 className="size-3" aria-hidden="true" />}
      {value.label}
    </span>
  );
}
