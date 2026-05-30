"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { RatePoint } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

export function RateTrendChart({ points }: { points: RatePoint[] }) {
  const chartData = [...points].reverse().map((point) => ({
    timestamp: new Date(point.timestamp).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    }),
    rate: point.dynamicRateCents / 100,
    focus: point.focusScore,
  }));

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="cronox-rate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7be4ff" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#7a8cff" stopOpacity={0.08} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tick={{ fill: "rgba(232,236,255,0.65)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(10,14,27,0.96)",
              border: "1px solid rgba(167,180,255,0.18)",
              borderRadius: "18px",
              color: "#fff",
            }}
            formatter={(value) => [
              formatCurrency(Number(value ?? 0) * 100),
              "Hourly Rate",
            ]}
          />
          <Area
            type="monotone"
            dataKey="rate"
            stroke="#7be4ff"
            strokeWidth={2}
            fill="url(#cronox-rate)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
