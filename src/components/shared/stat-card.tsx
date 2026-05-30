import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Panel } from "../ui/panel";
import { cn, formatPercent } from "@/lib/utils";

export function StatCard({
  label,
  value,
  meta,
  trend,
  icon,
}: {
  label: string;
  value: string;
  meta: string;
  trend?: number;
  icon?: ReactNode;
}) {
  return (
    <Panel className="h-full space-y-5 rounded-[24px] p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
          {label}
        </div>
        {icon}
      </div>
      <div className="space-y-2">
        <div className="font-[var(--font-heading)] text-3xl font-semibold text-white">
          {value}
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--foreground-soft)]">
          {typeof trend === "number" ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs",
                trend >= 0
                  ? "bg-[rgba(103,232,181,0.1)] text-[var(--success)]"
                  : "bg-[rgba(255,127,152,0.1)] text-[var(--danger)]",
              )}
            >
              {trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {formatPercent(trend)}
            </span>
          ) : null}
          <span>{meta}</span>
        </div>
      </div>
    </Panel>
  );
}
