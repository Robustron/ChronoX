import type { FocusLabel } from "../types/domain";

export interface FocusInputs {
  sleepScore: number;
  heartRate: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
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

export function toFocusLabel(score: number): FocusLabel {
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

export function computeFocusScore(inputs: FocusInputs) {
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

export function nudgeMetric(current: number, drift: number, min: number, max: number, decimals = 0) {
  const raw = clamp(current + (Math.random() * 2 - 1) * drift, min, max);
  return decimals > 0 ? Number(raw.toFixed(decimals)) : Math.round(raw);
}

export function evolveBiometrics(inputs: FocusInputs): FocusInputs {
  return {
    sleepScore: nudgeMetric(inputs.sleepScore, 5, 62, 97),
    heartRate: nudgeMetric(inputs.heartRate, 4, 52, 82),
    heartRateVariability: nudgeMetric(inputs.heartRateVariability, 6, 34, 92),
    exerciseScore: nudgeMetric(inputs.exerciseScore, 6, 45, 96),
    screenTimeHours: nudgeMetric(inputs.screenTimeHours, 0.6, 3.2, 9.5, 1),
    sleepHours: nudgeMetric(inputs.sleepHours, 0.35, 5.9, 8.9, 1),
  };
}
