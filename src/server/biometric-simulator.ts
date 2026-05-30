import { prisma } from "../lib/prisma";
import { DEMO_SIMULATION_INTERVAL_SECONDS } from "../lib/demo-config";
import { computeFocusScore, toFocusLabel } from "./focus";
import { computeDynamicRate, computeRateChange } from "./pricing";
import type {
  BaselineBiometricProfile,
  ProviderBiometricUpdatedPayload,
  ProviderRateUpdatedPayload,
  SimulationMode,
} from "./event-definitions";

export interface ProviderWorkloadContext {
  activeSessionCount?: number;
  activeSessionMinutesElapsed?: number;
  averageSessionProgress?: number;
  completedSessionMinutes?: number;
}

export const BIOMETRIC_RANGES = {
  sleepScore: { min: 62, max: 97 },
  heartRate: { min: 52, max: 82 },
  heartRateVariability: { min: 34, max: 92 },
  exerciseScore: { min: 45, max: 96 },
  screenTimeHours: { min: 3.2, max: 9.5 },
  sleepHours: { min: 5.9, max: 8.9 },
} as const;

export function getSimulationMode(
  intervalSeconds = DEMO_SIMULATION_INTERVAL_SECONDS,
): SimulationMode {
  return intervalSeconds >= 900 ? "production" : "demo";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function driftToward(current: number, target: number, easing: number, min: number, max: number) {
  return clamp(current + (target - current) * easing, min, max);
}

function roundMetric(value: number, decimals = 0) {
  return decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value);
}

function ensureBaseline(biometrics: {
  baselineSleepScore: number;
  baselineHeartRate: number;
  baselineHeartRateVariability: number;
  baselineExerciseScore: number;
  baselineScreenTimeHours: number;
  baselineSleepHours: number;
  sleepScore: number;
  heartRate: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
}): BaselineBiometricProfile {
  return {
    sleepScore: biometrics.baselineSleepScore || biometrics.sleepScore,
    heartRate: biometrics.baselineHeartRate || biometrics.heartRate,
    heartRateVariability:
      biometrics.baselineHeartRateVariability || biometrics.heartRateVariability,
    exerciseScore: biometrics.baselineExerciseScore || biometrics.exerciseScore,
    screenTimeHours: biometrics.baselineScreenTimeHours || biometrics.screenTimeHours,
    sleepHours: biometrics.baselineSleepHours || biometrics.sleepHours,
  };
}

function buildCorrelatedTargets({
  baseline,
  sleepScore,
  heartRateVariability,
  exerciseScore,
  screenTimeHours,
  sleepHours,
  fatigueTrend,
  recoveryTrend,
  strainTrend,
  workload,
}: {
  baseline: BaselineBiometricProfile;
  sleepScore: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
  fatigueTrend: number;
  recoveryTrend: number;
  strainTrend: number;
  workload?: ProviderWorkloadContext;
}) {
  const activeLoad = clamp(workload?.activeSessionCount ?? 0, 0, 3);
  const elapsedLoad = clamp((workload?.activeSessionMinutesElapsed ?? 0) / 15, 0, 4);
  const progressLoad = clamp(workload?.averageSessionProgress ?? 0, 0, 1);
  const completedLoad = clamp((workload?.completedSessionMinutes ?? 0) / 15, 0, 4);
  const workloadPressure = clamp(
    activeLoad * 0.18 + elapsedLoad * 0.14 + progressLoad * 0.18 + completedLoad * 0.32,
    0,
    1,
  );

  const fatiguePressure = clamp(
    fatigueTrend * 0.58 +
      Math.max(0, screenTimeHours - baseline.screenTimeHours) * 0.18 -
      (sleepHours - baseline.sleepHours) * 0.45 -
      (sleepScore - baseline.sleepScore) * 0.02 +
      workloadPressure * 0.42 +
      randomBetween(-0.18, 0.18),
    -1,
    1,
  );

  const recoveryMomentum = clamp(
    recoveryTrend * 0.56 +
      (sleepScore - baseline.sleepScore) * 0.024 +
      (heartRateVariability - baseline.heartRateVariability) * 0.02 +
      (exerciseScore - baseline.exerciseScore) * 0.015 -
      Math.max(0, screenTimeHours - baseline.screenTimeHours) * 0.08 +
      workloadPressure * -0.25 +
      randomBetween(-0.16, 0.16),
    -1,
    1,
  );

  const strainMomentum = clamp(
    strainTrend * 0.52 +
    fatiguePressure * 0.42 -
      recoveryMomentum * 0.28 +
      workloadPressure * 0.34 +
      randomBetween(-0.14, 0.14),
    -1,
    1,
  );

  const screenTarget = clamp(
    baseline.screenTimeHours +
      fatiguePressure * 1.2 -
      recoveryMomentum * 0.45 +
      workloadPressure * 0.68,
    BIOMETRIC_RANGES.screenTimeHours.min,
    BIOMETRIC_RANGES.screenTimeHours.max,
  );

  const sleepHoursTarget = clamp(
    baseline.sleepHours + recoveryMomentum * 0.45 - fatiguePressure * 0.32,
    BIOMETRIC_RANGES.sleepHours.min,
    BIOMETRIC_RANGES.sleepHours.max,
  );

  const sleepScoreTarget = clamp(
    baseline.sleepScore + recoveryMomentum * 12 - fatiguePressure * 9 - workloadPressure * 5.2,
    BIOMETRIC_RANGES.sleepScore.min,
    BIOMETRIC_RANGES.sleepScore.max,
  );

  const heartRateTarget = clamp(
    baseline.heartRate +
      strainMomentum * 4.8 +
      (screenTarget - baseline.screenTimeHours) * 0.8 +
      workloadPressure * 3.2,
    BIOMETRIC_RANGES.heartRate.min,
    BIOMETRIC_RANGES.heartRate.max,
  );

  const hrvTarget = clamp(
    baseline.heartRateVariability +
      recoveryMomentum * 9 -
      strainMomentum * 6.2 -
      (screenTarget - baseline.screenTimeHours) * 1.8 -
      workloadPressure * 5.6,
    BIOMETRIC_RANGES.heartRateVariability.min,
    BIOMETRIC_RANGES.heartRateVariability.max,
  );

  const exerciseTarget = clamp(
    baseline.exerciseScore +
      recoveryMomentum * 5.5 -
      fatiguePressure * 3.4 -
      workloadPressure * 2.5,
    BIOMETRIC_RANGES.exerciseScore.min,
    BIOMETRIC_RANGES.exerciseScore.max,
  );

  return {
    fatiguePressure,
    recoveryMomentum,
    strainMomentum,
    sleepScoreTarget,
    heartRateTarget,
    hrvTarget,
    exerciseTarget,
    screenTarget,
    sleepHoursTarget,
  };
}

function buildProviderUpdateResult(provider: {
  name: string;
  baseRateCents: number;
  currentRateCents: number;
  demandIndex: number;
  reputationFactor: number;
}, baseline: BaselineBiometricProfile, nextBiometrics: {
  sleepScore: number;
  heartRate: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
  fatigueTrend: number;
  recoveryTrend: number;
  strainTrend: number;
}) {
  const focus = computeFocusScore(nextBiometrics);
  const currentRateCents = computeDynamicRate({
    baseRateCents: provider.baseRateCents,
    focusScore: focus.focusScore,
    demandIndex: provider.demandIndex,
    reputationFactor: provider.reputationFactor,
  });

  const ratePayload: ProviderRateUpdatedPayload = {
    providerId: "",
    providerName: provider.name,
    mode: getSimulationMode(),
    focusScore: focus.focusScore,
    focusLabel: toFocusLabel(focus.focusScore),
    currentRateCents,
    previousRateCents: provider.currentRateCents,
    deltaPercent: computeRateChange(currentRateCents, provider.currentRateCents),
  };

  const biometricPayload: ProviderBiometricUpdatedPayload = {
    providerId: "",
    providerName: provider.name,
    mode: getSimulationMode(),
    focusScore: focus.focusScore,
    focusLabel: toFocusLabel(focus.focusScore),
    currentRateCents,
    previousRateCents: provider.currentRateCents,
    biometrics: {
      sleepScore: nextBiometrics.sleepScore,
      heartRate: nextBiometrics.heartRate,
      heartRateVariability: nextBiometrics.heartRateVariability,
      exerciseScore: nextBiometrics.exerciseScore,
      screenTimeHours: nextBiometrics.screenTimeHours,
      sleepHours: nextBiometrics.sleepHours,
    },
    baseline,
    activeTokenCount: 0,
  };

  return {
    baseline,
    nextBiometrics,
    focus,
    currentRateCents,
    ratePayload,
    biometricPayload,
  };
}

export async function ensureProviderBaselines() {
  const biometrics = await prisma.providerBiometric.findMany({
    where: {
      OR: [
        { baselineSleepScore: 0 },
        { baselineHeartRate: 0 },
        { baselineHeartRateVariability: 0 },
        { baselineExerciseScore: 0 },
        { baselineScreenTimeHours: 0 },
        { baselineSleepHours: 0 },
      ],
    },
  });

  for (const snapshot of biometrics) {
    await prisma.providerBiometric.update({
      where: {
        id: snapshot.id,
      },
      data: {
        baselineSleepScore: snapshot.sleepScore,
        baselineHeartRate: snapshot.heartRate,
        baselineHeartRateVariability: snapshot.heartRateVariability,
        baselineExerciseScore: snapshot.exerciseScore,
        baselineScreenTimeHours: snapshot.screenTimeHours,
        baselineSleepHours: snapshot.sleepHours,
      },
    });
  }
}

export function simulateBiometricStep(provider: {
  name: string;
  baseRateCents: number;
  currentRateCents: number;
  demandIndex: number;
  reputationFactor: number;
  biometrics: {
    baselineSleepScore: number;
    baselineHeartRate: number;
    baselineHeartRateVariability: number;
    baselineExerciseScore: number;
    baselineScreenTimeHours: number;
    baselineSleepHours: number;
    sleepScore: number;
    heartRate: number;
    heartRateVariability: number;
    exerciseScore: number;
    screenTimeHours: number;
    sleepHours: number;
    fatigueTrend: number;
    recoveryTrend: number;
    strainTrend: number;
  };
}, workload?: ProviderWorkloadContext) {
  const baseline = ensureBaseline(provider.biometrics);
  const targets = buildCorrelatedTargets({
    baseline,
    ...provider.biometrics,
    workload,
  });

  const nextBiometrics = {
    sleepScore: roundMetric(
      driftToward(
        provider.biometrics.sleepScore,
        targets.sleepScoreTarget,
        0.48,
        BIOMETRIC_RANGES.sleepScore.min,
        BIOMETRIC_RANGES.sleepScore.max,
      ),
    ),
    heartRate: roundMetric(
      driftToward(
        provider.biometrics.heartRate,
        targets.heartRateTarget,
        0.42,
        BIOMETRIC_RANGES.heartRate.min,
        BIOMETRIC_RANGES.heartRate.max,
      ),
    ),
    heartRateVariability: roundMetric(
      driftToward(
        provider.biometrics.heartRateVariability,
        targets.hrvTarget,
        0.44,
        BIOMETRIC_RANGES.heartRateVariability.min,
        BIOMETRIC_RANGES.heartRateVariability.max,
      ),
    ),
    exerciseScore: roundMetric(
      driftToward(
        provider.biometrics.exerciseScore,
        targets.exerciseTarget,
        0.36,
        BIOMETRIC_RANGES.exerciseScore.min,
        BIOMETRIC_RANGES.exerciseScore.max,
      ),
    ),
    screenTimeHours: roundMetric(
      driftToward(
        provider.biometrics.screenTimeHours,
        targets.screenTarget,
        0.34,
        BIOMETRIC_RANGES.screenTimeHours.min,
        BIOMETRIC_RANGES.screenTimeHours.max,
      ),
      1,
    ),
    sleepHours: roundMetric(
      driftToward(
        provider.biometrics.sleepHours,
        targets.sleepHoursTarget,
        0.38,
        BIOMETRIC_RANGES.sleepHours.min,
        BIOMETRIC_RANGES.sleepHours.max,
      ),
      1,
    ),
    fatigueTrend: roundMetric(targets.fatiguePressure, 2),
    recoveryTrend: roundMetric(targets.recoveryMomentum, 2),
    strainTrend: roundMetric(targets.strainMomentum, 2),
  };

  return buildProviderUpdateResult(provider, baseline, nextBiometrics);
}

export function applyCompletedSessionImpact(provider: {
  name: string;
  baseRateCents: number;
  currentRateCents: number;
  demandIndex: number;
  reputationFactor: number;
  biometrics: {
    baselineSleepScore: number;
    baselineHeartRate: number;
    baselineHeartRateVariability: number;
    baselineExerciseScore: number;
    baselineScreenTimeHours: number;
    baselineSleepHours: number;
    sleepScore: number;
    heartRate: number;
    heartRateVariability: number;
    exerciseScore: number;
    screenTimeHours: number;
    sleepHours: number;
    fatigueTrend: number;
    recoveryTrend: number;
    strainTrend: number;
  };
}, durationMinutes: number) {
  const baseline = ensureBaseline(provider.biometrics);
  const loadUnits = clamp(durationMinutes / 15, 0.75, 4);

  const nextBiometrics = {
    sleepScore: roundMetric(
      clamp(
        provider.biometrics.sleepScore - loadUnits * 1.4 + randomBetween(-0.6, 0.6),
        BIOMETRIC_RANGES.sleepScore.min,
        BIOMETRIC_RANGES.sleepScore.max,
      ),
    ),
    heartRate: roundMetric(
      clamp(
        provider.biometrics.heartRate + loadUnits * 2 + randomBetween(-0.4, 1.1),
        BIOMETRIC_RANGES.heartRate.min,
        BIOMETRIC_RANGES.heartRate.max,
      ),
    ),
    heartRateVariability: roundMetric(
      clamp(
        provider.biometrics.heartRateVariability - loadUnits * 3.2 + randomBetween(-1.2, 0.6),
        BIOMETRIC_RANGES.heartRateVariability.min,
        BIOMETRIC_RANGES.heartRateVariability.max,
      ),
    ),
    exerciseScore: roundMetric(
      clamp(
        provider.biometrics.exerciseScore - loadUnits * 1.1 + randomBetween(-0.5, 0.5),
        BIOMETRIC_RANGES.exerciseScore.min,
        BIOMETRIC_RANGES.exerciseScore.max,
      ),
    ),
    screenTimeHours: roundMetric(
      clamp(
        provider.biometrics.screenTimeHours + loadUnits * 0.3 + randomBetween(0.03, 0.1),
        BIOMETRIC_RANGES.screenTimeHours.min,
        BIOMETRIC_RANGES.screenTimeHours.max,
      ),
      1,
    ),
    sleepHours: roundMetric(
      clamp(
        provider.biometrics.sleepHours - loadUnits * 0.05 + randomBetween(-0.04, 0.02),
        BIOMETRIC_RANGES.sleepHours.min,
        BIOMETRIC_RANGES.sleepHours.max,
      ),
      1,
    ),
    fatigueTrend: roundMetric(clamp(provider.biometrics.fatigueTrend + loadUnits * 0.16, -1, 1), 2),
    recoveryTrend: roundMetric(clamp(provider.biometrics.recoveryTrend - loadUnits * 0.12, -1, 1), 2),
    strainTrend: roundMetric(clamp(provider.biometrics.strainTrend + loadUnits * 0.2, -1, 1), 2),
  };

  return buildProviderUpdateResult(provider, baseline, nextBiometrics);
}
