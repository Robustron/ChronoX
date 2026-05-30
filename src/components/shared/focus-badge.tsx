import { Activity } from "lucide-react";
import { Badge } from "../ui/badge";
import type { FocusLabel } from "@/types/domain";

const variantMap: Record<FocusLabel, "danger" | "warning" | "success" | "accent"> = {
  "Low Focus": "danger",
  Stable: "warning",
  "High Focus": "success",
  "Peak Flow": "accent",
};

export function FocusBadge({
  label,
  score,
  animate = false,
}: {
  label: FocusLabel;
  score?: number;
  animate?: boolean;
}) {
  return (
    <Badge variant={variantMap[label]} className={animate ? "focus-pulse" : ""}>
      <Activity className="mr-2 h-3.5 w-3.5" />
      {label}
      {typeof score === "number" ? ` · ${score}` : ""}
    </Badge>
  );
}
