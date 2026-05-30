import { Radio } from "lucide-react";
import { cn } from "@/lib/utils";

export function LiveIndicator({
  label = "Realtime",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-[rgba(123,228,255,0.18)] bg-[rgba(123,228,255,0.08)] px-3 py-1 text-xs uppercase tracking-[0.18em] text-[var(--accent-cyan)]",
        className,
      )}
    >
      <Radio className="h-3.5 w-3.5" />
      {label}
    </div>
  );
}
