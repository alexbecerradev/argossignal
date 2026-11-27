import { cn } from "@/lib/utils";

export function LiveDot({
  className,
  tone = "bull",
}: {
  className?: string;
  tone?: "bull" | "brand" | "bear";
}) {
  const color = tone === "brand" ? "bg-brand" : tone === "bear" ? "bg-bear" : "bg-bull";
  return (
    <span className={cn("relative inline-flex size-1.5 shrink-0", className)} aria-hidden="true">
      <span className={cn("absolute inline-flex size-full animate-pulse-ring rounded-full", color)} />
      <span className={cn("relative inline-flex size-1.5 animate-pulse-dot rounded-full", color)} />
    </span>
  );
}
