import type { ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-center justify-center rounded-xl px-6 py-16 text-center",
        className,
      )}
    >
      <div className="relative grid size-14 place-items-center rounded-full border border-border bg-white/[0.025] text-brand/80">
        <span className="absolute inset-0 rounded-full border border-brand/10" aria-hidden="true" />
        {icon}
      </div>
      <h2 className="mt-5 font-display text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
  className,
}: {
  title: string;
  message: string;
  onRetry: () => void;
  className?: string;
}) {
  const t = useT();

  return (
    <div
      role="alert"
      className={cn(
        "surface flex flex-col items-center justify-center rounded-xl border-bear/25 px-6 py-16 text-center",
        className,
      )}
    >
      <div className="grid size-14 place-items-center rounded-full border border-bear/25 bg-bear/[0.07] text-bear">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-display text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry} className="mt-6">
        <RotateCw className="size-3.5" aria-hidden="true" />
        {t.common.retry}
      </Button>
    </div>
  );
}
