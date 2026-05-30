import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.9)] px-4 text-sm text-white outline-none transition focus:border-[rgba(123,228,255,0.4)]",
        className,
      )}
      {...props}
    />
  ),
);

Input.displayName = "Input";
