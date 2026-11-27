import { cn } from "@/lib/utils";

export function AssetChip({
  asset,
  className,
  size = "sm",
}: {
  asset: string;
  className?: string;
  size?: "xs" | "sm";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-white/10 bg-white/[0.045] font-mono font-medium uppercase tracking-[0.06em] text-foreground/85",
        size === "xs" ? "px-1.5 py-[1px] text-[9.5px]" : "px-2 py-0.5 text-[10px]",
        className,
      )}
    >
      {asset}
    </span>
  );
}

export function AssetChips({
  assets,
  size = "sm",
  max = 3,
  className,
}: {
  assets: string[];
  size?: "xs" | "sm";
  max?: number;
  className?: string;
}) {
  const visible = assets.slice(0, max);
  const rest = assets.length - visible.length;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {visible.map((asset) => (
        <AssetChip key={asset} asset={asset} size={size} />
      ))}
      {rest > 0 && (
        <span className="font-mono text-[9.5px] text-muted-foreground">+{rest}</span>
      )}
    </span>
  );
}
