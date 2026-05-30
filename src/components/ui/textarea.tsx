import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "min-h-28 w-full rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.9)] px-4 py-3 text-sm text-white outline-none transition focus:border-[rgba(123,228,255,0.4)]",
      className,
    )}
    {...props}
  />
));

Textarea.displayName = "Textarea";
