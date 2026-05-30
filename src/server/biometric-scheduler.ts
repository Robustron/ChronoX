import { BookingStatus, FocusLabel, TokenStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { DEMO_SIMULATION_INTERVAL_SECONDS } from "../lib/demo-config";
import { simulateBiometricStep, ensureProviderBaselines, getSimulationMode } from "./biometric-simulator";
import { emitChronoxEvent } from "./realtime";
import { syncProviderTokens } from "./tokens";

function labelToEnum(label: string): FocusLabel {
  if (label === "Peak Flow") {
    return FocusLabel.PEAK_FLOW;
  }

  if (label === "High Focus") {
    return FocusLabel.HIGH_FOCUS;
  }

  if (label === "Stable") {
    return FocusLabel.STABLE;
  }

  return FocusLabel.LOW_FOCUS;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export async function runBiometricSimulationCycle() {
  await ensureProviderBaselines();

  const providers = await prisma.provider.findMany({
    include: {
      biometrics: true,
      bookings: {
        where: {
          status: {
            in: [BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS],
          },
        },
        select: {
          id: true,
          slotStart: true,
          slotEnd: true,
        },
      },
    },
  });

  const updatedProviderIds: string[] = [];

  for (const provider of providers) {
    const biometrics = provider.biometrics;
    if (!biometrics) {
      continue;
    }

    const now = new Date();
    const activeSessions = provider.bookings.filter(
      (booking) => booking.slotStart <= now && booking.slotEnd >= now,
    );
    const activeSessionCount = activeSessions.length;
    const activeSessionMinutesElapsed = activeSessions.reduce((sum, booking) => {
      const elapsedMs = now.getTime() - booking.slotStart.getTime();
      return sum + Math.max(0, elapsedMs / 60_000);
    }, 0);
    const averageSessionProgress =
      activeSessions.length > 0
        ? activeSessions.reduce((sum, booking) => {
            const durationMs = Math.max(1, booking.slotEnd.getTime() - booking.slotStart.getTime());
            const elapsedMs = clamp(now.getTime() - booking.slotStart.getTime(), 0, durationMs);
            return sum + elapsedMs / durationMs;
          }, 0) / activeSessions.length
        : 0;

    const result = simulateBiometricStep({
      ...provider,
      biometrics,
    }, {
      activeSessionCount,
      activeSessionMinutesElapsed,
      averageSessionProgress,
    });

    await prisma.provider.update({
      where: {
        id: provider.id,
      },
      data: {
        previousRateCents: provider.currentRateCents,
        currentRateCents: result.currentRateCents,
        biometrics: {
          update: {
            baselineSleepScore: result.baseline.sleepScore,
            baselineHeartRate: result.baseline.heartRate,
            baselineHeartRateVariability: result.baseline.heartRateVariability,
            baselineExerciseScore: result.baseline.exerciseScore,
            baselineScreenTimeHours: result.baseline.screenTimeHours,
            baselineSleepHours: result.baseline.sleepHours,
            sleepScore: result.nextBiometrics.sleepScore,
            heartRate: result.nextBiometrics.heartRate,
            heartRateVariability: result.nextBiometrics.heartRateVariability,
            exerciseScore: result.nextBiometrics.exerciseScore,
            screenTimeHours: result.nextBiometrics.screenTimeHours,
            sleepHours: result.nextBiometrics.sleepHours,
            fatigueTrend: result.nextBiometrics.fatigueTrend,
            recoveryTrend: result.nextBiometrics.recoveryTrend,
            strainTrend: result.nextBiometrics.strainTrend,
            focusScore: result.focus.focusScore,
            focusLabel: labelToEnum(result.focus.focusLabel),
          },
        },
        rateHistory: {
          create: {
            id: `snapshot-${provider.id}-${Date.now()}`,
            dynamicRateCents: result.currentRateCents,
            previousRateCents: provider.currentRateCents,
            focusScore: result.focus.focusScore,
          },
        },
      },
    });

    const latestSnapshotIds = await prisma.rateSnapshot.findMany({
      where: {
        providerId: provider.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 18,
      select: {
        id: true,
      },
    });

    await prisma.rateSnapshot.deleteMany({
      where: {
        providerId: provider.id,
        id: {
          notIn: latestSnapshotIds.map((snapshot) => snapshot.id),
        },
      },
    });

    await syncProviderTokens({
      providerId: provider.id,
      dynamicRateCents: result.currentRateCents,
      focusScore: result.focus.focusScore,
    });

    const refreshedTokens = await prisma.timeToken.findMany({
      where: {
        providerId: provider.id,
        status: {
          in: [TokenStatus.ACTIVE, TokenStatus.BOOKED, TokenStatus.COMPLETED],
        },
      },
      orderBy: {
        slotStart: "asc",
      },
    });

    const activeTokens = refreshedTokens.filter((token) => token.status === TokenStatus.ACTIVE);
    updatedProviderIds.push(provider.id);

    emitChronoxEvent({
      type: "provider.biometric.updated",
      payload: {
        ...result.biometricPayload,
        providerId: provider.id,
        activeTokenCount: activeTokens.length,
      },
    });

    emitChronoxEvent({
      type: "provider.rate.updated",
      payload: {
        ...result.ratePayload,
        providerId: provider.id,
      },
    });

    emitChronoxEvent({
      type: "provider.tokens.updated",
      payload: {
        providerId: provider.id,
        providerName: provider.name,
        activeTokenCount: activeTokens.length,
        nextActiveTokenStart: activeTokens[0]?.slotStart.toISOString() ?? null,
        statuses: refreshedTokens.map((token) => token.status),
        chainStatuses: refreshedTokens.map((token) => token.chainStatus),
      },
    });
  }

  emitChronoxEvent({
    type: "simulator.tick.completed",
    payload: {
      mode: getSimulationMode(DEMO_SIMULATION_INTERVAL_SECONDS),
      intervalSeconds: DEMO_SIMULATION_INTERVAL_SECONDS,
      providerIds: updatedProviderIds,
      occurredAt: new Date().toISOString(),
    },
  });
}
