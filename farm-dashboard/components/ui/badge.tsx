import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium font-mono",
  {
    variants: {
      variant: {
        moss: "bg-moss-50 text-moss-700 border border-moss-100",
        ochre: "bg-ochre-100 text-ochre-600 border border-ochre-300/60",
        clay: "bg-clay-300/15 text-clay-700 border border-clay-300/40",
        neutral: "bg-paper text-ink-soft border border-paper-line",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
