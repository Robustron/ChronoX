"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function FocusBreakdownChart({
  biometrics,
}: {
  biometrics: {
    sleepScore: number;
    heartRate: number;
    heartRateVariability: number;
    exerciseScore: number;
    screenTimeHours: number;
    sleepHours: number;
  };
}) {
  const data = [
    { metric: "Sleep", value: biometrics.sleepScore },
    { metric: "HRV", value: biometrics.heartRateVariability },
    { metric: "Exercise", value: biometrics.exerciseScore },
    { metric: "Sleep Hrs", value: biometrics.sleepHours * 12 },
    { metric: "Screen", value: Math.max(20, 100 - biometrics.screenTimeHours * 10) },
  ];

  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis
            dataKey="metric"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgba(232,236,255,0.65)", fontSize: 11 }}
          />
          <YAxis hide domain={[0, 100]} />
          <Tooltip
            contentStyle={{
              background: "rgba(10,14,27,0.96)",
              border: "1px solid rgba(167,180,255,0.18)",
              borderRadius: "18px",
              color: "#fff",
            }}
          />
          <Bar dataKey="value" fill="#7a8cff" radius={[12, 12, 6, 6]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
