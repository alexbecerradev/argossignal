import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-border bg-secondary text-foreground",
        outline: "border-border bg-transparent text-muted-foreground",
        muted: "border-transparent bg-white/[0.045] text-muted-foreground",
        brand: "border-brand/30 bg-brand/10 text-brand-soft",
        bull: "border-bull/25 bg-bull/10 text-bull",
        bear: "border-bear/25 bg-bear/10 text-bear",
        neutral: "border-white/10 bg-white/[0.04] text-flat",
        impact1: "border-impact-1/30 bg-impact-1/10 text-impact-1",
        impact2: "border-impact-2/35 bg-impact-2/10 text-impact-2",
        impact3: "border-impact-3/40 bg-impact-3/10 text-impact-3",
        teal: "border-[#5fd6be]/25 bg-[#5fd6be]/10 text-[#7ee8d2]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
