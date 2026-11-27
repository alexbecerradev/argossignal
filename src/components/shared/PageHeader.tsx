import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  index: string;
  eyebrow: string;
  title: ReactNode;
  description: string;
  aside?: ReactNode;
  className?: string;
}

export function PageHeader({ index, eyebrow, title, description, aside, className }: PageHeaderProps) {
  return (
    <div className={cn("relative overflow-hidden border-b border-border/60", className)}>
      <div className="pointer-events-none absolute inset-0 grid-overlay opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 -top-40 size-[420px] rounded-full bg-brand/[0.045] blur-3xl" aria-hidden="true" />

      <div className="container relative pb-8 pt-9 md:pb-10 md:pt-12">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="h-px w-7 bg-brand/70" aria-hidden="true" />
              <span className="micro-label text-brand/90">
                {index} <span className="text-muted-foreground/50">/</span> {eyebrow}
              </span>
            </div>
            <h1 className="balance mt-4 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[38px] lg:text-[40px]">
              {title}
            </h1>
            <p className="mt-3.5 max-w-xl text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">
              {description}
            </p>
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
      </div>
    </div>
  );
}
