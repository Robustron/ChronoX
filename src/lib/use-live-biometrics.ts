"use client";

import { useEffect, useMemo, useState } from "react";
import type { BiometricSnapshot, FocusLabel } from "@/types/domain";

const RANGES = {
  sleepScore: { min: 62, max: 97 },
  heartRate: { min: 52, max: 82 },
  heartRateVariability: { min: 34, max: 92 },
  exerciseScore: { min: 45, max: 96 },
  screenTimeHours: { min: 3.2, max: 9.5 },
  sleepHours: { min: 5.9, max: 8.9 },
} as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function roundMetric(value: number, decimals = 0) {
  return decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value);
}

function normalizeHeartRate(heartRate: number) {
  const distance = Math.abs(heartRate - 60);
  return clamp(100 - distance * 3.1, 20, 100);
}

function normalizeHRV(hrv: number) {
  return clamp(((hrv - 25) / 65) * 100, 10, 100);
}

function normalizeScreenTime(screenTimeHours: number) {
  return clamp(100 - Math.max(0, screenTimeHours - 4) * 12, 12, 100);
}

function normalizeSleepHours(sleepHours: number) {
  return clamp(100 - Math.abs(sleepHours - 7.75) * 18, 20, 100);
}

function toFocusLabel(score: number): FocusLabel {
  if (score < 45) {
    return "Low Focus";
  }

  if (score < 67) {
    return "Stable";
  }

  if (score < 84) {
    return "High Focus";
  }

  return "Peak Flow";
}

function computeFocusScore(inputs: {
  sleepScore: number;
  heartRate: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
}) {
  const weightedScore =
    inputs.sleepScore * 0.24 +
    normalizeHRV(inputs.heartRateVariability) * 0.22 +
    normalizeHeartRate(inputs.heartRate) * 0.16 +
    inputs.exerciseScore * 0.14 +
    normalizeScreenTime(inputs.screenTimeHours) * 0.12 +
    normalizeSleepHours(inputs.sleepHours) * 0.12;

  const focusScore = Math.round(clamp(weightedScore, 0, 100));

  return {
    focusScore,
    focusLabel: toFocusLabel(focusScore),
  };
}

export interface LiveBiometricSnapshot extends BiometricSnapshot {
  pulseStrength: number;
  sessionPressure: number;
  liveHeartRate: number;
  secondsSinceServerUpdate: number;
}

export function useLiveBiometrics({
  biometrics,
  activeSessionCount,
  intervalSeconds,
}: {
  biometrics: BiometricSnapshot;
  activeSessionCount: number;
  intervalSeconds: number;
}): LiveBiometricSnapshot {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return useMemo(() => {
    const updatedAt = new Date(biometrics.updatedAt).getTime();
    const secondsSinceServerUpdate = Math.max(0, (now - updatedAt) / 1000);
    const cadenceProgress = clamp(
      secondsSinceServerUpdate / Math.max(intervalSeconds, 1),
      0,
      1.2,
    );
    const sessionPressure = clamp(
      activeSessionCount > 0
        ? 0.34 + activeSessionCount * 0.18 + cadenceProgress * 0.22
        : cadenceProgress * 0.08,
      0,
      1,
    );

    const phase = now / 1000;
    const pulseRate = activeSessionCount > 0 ? 4.4 : 2.8;
    const pulseStrength = (Math.sin(phase * pulseRate) + 1) / 2;
    const microWave = Math.sin(phase * 1.9) * 0.8 + Math.cos(phase * 1.25) * 0.55;
    const fatigueBias = biometrics.fatigueTrend * 1.6 - biometrics.recoveryTrend * 0.9;
    const strainBias = biometrics.strainTrend * 1.8 + sessionPressure * 2.1;

    const liveHeartRate = roundMetric(
      clamp(
        biometrics.heartRate +
          pulseStrength * (activeSessionCount > 0 ? 2.6 : 1.4) +
          strainBias +
          microWave,
        RANGES.heartRate.min,
        RANGES.heartRate.max,
      ),
    );

    const heartRateVariability = roundMetric(
      clamp(
        biometrics.heartRateVariability -
          sessionPressure * 2.8 -
          biometrics.strainTrend * 1.9 +
          biometrics.recoveryTrend * 1.5 -
          microWave * 1.1,
        RANGES.heartRateVariability.min,
        RANGES.heartRateVariability.max,
      ),
    );

    const sleepScore = roundMetric(
      clamp(
        biometrics.sleepScore - sessionPressure * 1.2 - Math.max(fatigueBias, 0) * 0.7,
        RANGES.sleepScore.min,
        RANGES.sleepScore.max,
      ),
    );

    const exerciseScore = roundMetric(
      clamp(
        biometrics.exerciseScore - sessionPressure * 0.75 + biometrics.recoveryTrend * 0.45,
        RANGES.exerciseScore.min,
        RANGES.exerciseScore.max,
      ),
    );

    const screenTimeHours = roundMetric(
      clamp(
        biometrics.screenTimeHours + sessionPressure * 0.08 + cadenceProgress * 0.03,
        RANGES.screenTimeHours.min,
        RANGES.screenTimeHours.max,
      ),
      1,
    );

    const sleepHours = roundMetric(
      clamp(
        biometrics.sleepHours - sessionPressure * 0.05 + biometrics.recoveryTrend * 0.02,
        RANGES.sleepHours.min,
        RANGES.sleepHours.max,
      ),
      1,
    );

    const focus = computeFocusScore({
      sleepScore,
      heartRate: liveHeartRate,
      heartRateVariability,
      exerciseScore,
      screenTimeHours,
      sleepHours,
    });

    return {
      ...biometrics,
      sleepScore,
      heartRate: liveHeartRate,
      heartRateVariability,
      exerciseScore,
      screenTimeHours,
      sleepHours,
      focusScore: focus.focusScore,
      focusLabel: focus.focusLabel,
      pulseStrength,
      sessionPressure,
      liveHeartRate,
      secondsSinceServerUpdate: roundMetric(secondsSinceServerUpdate, 0),
    };
  }, [activeSessionCount, biometrics, intervalSeconds, now]);
}
