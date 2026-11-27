import { Link } from "react-router-dom";
import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <path
        d="M3.2 16C6.7 10.6 11 8 16 8s9.3 2.6 12.8 8c-3.5 5.4-7.8 8-12.8 8s-9.3-2.6-12.8-8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="1.4" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.5">
        <path d="M16 4.2v1.6M16 26.2v1.6M5.4 7.2l1.1 1.1M25.5 24.7l1.1 1.1M25.5 7.3l-1.1 1.1M6.5 24.7l-1.1 1.1" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  const t = useT();

  return (
    <Link
      to="/"
      aria-label={t.brand.homeAria}
      className={cn("group inline-flex items-center gap-2.5 rounded-md", className)}
    >
      <span className="relative grid size-9 place-items-center rounded-lg border border-brand/25 bg-brand/[0.07] text-brand shadow-[inset_0_0_18px_rgba(233,180,76,0.09)] transition-colors group-hover:border-brand/45">
        <LogoMark className="size-[22px]" />
        <span className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-inset ring-white/5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="flex items-baseline gap-1.5">
          <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-foreground">
            ARGOS
          </span>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-brand">
            Signal
          </span>
        </span>
        <span className="mt-1 hidden font-mono text-[8.5px] uppercase tracking-[0.19em] text-muted-foreground/80 sm:block">
          {t.brand.tagline}
        </span>
      </span>
    </Link>
  );
}
