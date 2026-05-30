import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium tracking-[0.12em] uppercase",
  {
    variants: {
      variant: {
        muted: "border-white/10 bg-white/5 text-[var(--foreground-soft)]",
        accent: "border-[rgba(123,228,255,0.22)] bg-[rgba(123,228,255,0.12)] text-[var(--accent-cyan)]",
        success: "border-[rgba(103,232,181,0.22)] bg-[rgba(103,232,181,0.12)] text-[var(--success)]",
        warning: "border-[rgba(246,193,119,0.22)] bg-[rgba(246,193,119,0.12)] text-[var(--warning)]",
        danger: "border-[rgba(255,127,152,0.22)] bg-[rgba(255,127,152,0.12)] text-[var(--danger)]",
      },
    },
    defaultVariants: {
      variant: "muted",
    },
  },
);

interface BadgeProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
