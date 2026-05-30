import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-full text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(123,228,255,0.45)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-[rgba(122,140,255,0.95)] to-[rgba(123,228,255,0.95)] px-5 py-3 text-slate-950 shadow-[0_18px_45px_rgba(122,140,255,0.28)] hover:-translate-y-0.5 hover:shadow-[0_22px_55px_rgba(122,140,255,0.33)]",
        secondary:
          "border border-[rgba(167,180,255,0.22)] bg-[rgba(11,16,29,0.72)] px-5 py-3 text-white hover:border-[rgba(123,228,255,0.35)] hover:bg-[rgba(18,27,48,0.92)]",
        ghost:
          "px-4 py-2 text-[var(--foreground-soft)] hover:bg-white/5 hover:text-white",
      },
      size: {
        default: "h-11",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-6 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      ref={ref}
      {...props}
    />
  ),
);

Button.displayName = "Button";
