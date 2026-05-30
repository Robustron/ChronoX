import { BookingStatus, FocusLabel, TokenChainStatus, TokenLedgerEventType, TokenStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { computeFocusScore } from "./focus";
import { computeDynamicRate, computeQuarterHourCharge, computeRateChange } from "./pricing";
import { emitChronoxEvent } from "./realtime";
import { applyCompletedSessionImpact, getSimulationMode } from "./biometric-simulator";
import { buildReservationHash, createLedgerEvent } from "./blockchain/token-projection";
import { syncProviderTokens } from "./tokens";
import { createEscrowPaymentForBooking, releaseEscrowForCompletedBooking } from "./payments";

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

const bookingInputSchema = z.object({
  seekerId: z.string().min(1),
  providerId: z.string().min(1),
  tokenIds: z
    .array(z.string().min(1))
    .min(1)
    .max(1, "Only the next 15-minute token can be booked at the current focus price."),
});

const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  text: z.string().min(12).max(280),
});

const providerProfileSchema = z.object({
  name: z.string().min(2).max(60),
  title: z.string().min(2).max(60),
  category: z.string().min(2).max(50),
  expertiseTags: z.string().min(4).max(180),
  availabilitySummary: z.string().min(8).max(80),
  bio: z.string().min(40).max(400),
  baseRateCents: z.number().int().min(500000).max(20000000),
});

function ensureContiguous(tokenStarts: Date[]) {
  const fifteenMinutes = 15 * 60 * 1000;
  for (let index = 1; index < tokenStarts.length; index += 1) {
    if (tokenStarts[index].getTime() - tokenStarts[index - 1].getTime() !== fifteenMinutes) {
      throw new Error("Selected tokens must be contiguous 15-minute slots.");
    }
  }
}

async function emitProviderTokenSnapshot(providerId: string, providerName: string) {
  const tokens = await prisma.timeToken.findMany({
    where: {
      providerId,
      status: {
        in: [TokenStatus.ACTIVE, TokenStatus.BOOKED, TokenStatus.COMPLETED],
      },
    },
    orderBy: {
      slotStart: "asc",
    },
  });

  const activeTokens = tokens.filter((token) => token.status === TokenStatus.ACTIVE);

  emitChronoxEvent({
    type: "provider.tokens.updated",
    payload: {
      providerId,
      providerName,
      activeTokenCount: activeTokens.length,
      nextActiveTokenStart: activeTokens[0]?.slotStart.toISOString() ?? null,
      statuses: tokens.map((token) => token.status),
      chainStatuses: tokens.map((token) => token.chainStatus),
    },
  });

  return {
    tokens,
    activeTokens,
  };
}

export async function createBooking(input: unknown) {
  const values = bookingInputSchema.parse(input);
  const tokens = await prisma.timeToken.findMany({
    where: {
      id: {
        in: values.tokenIds,
      },
      providerId: values.providerId,
      status: TokenStatus.ACTIVE,
    },
    orderBy: {
      slotStart: "asc",
    },
  });

  if (tokens.length !== values.tokenIds.length) {
    throw new Error("One or more tokens are no longer available.");
  }

  ensureContiguous(tokens.map((token) => token.slotStart));

  const provider = await prisma.provider.findUnique({
    where: {
      id: values.providerId,
    },
  });

  if (!provider) {
    throw new Error("Provider not found.");
  }

  const requestedRateCents = Math.round(
    tokens.reduce((sum, token) => sum + token.currentRateCents, 0) / tokens.length,
  );

  const booking = await prisma.booking.create({
    data: {
      id: `booking-${Date.now()}`,
      seekerId: values.seekerId,
      providerId: values.providerId,
      serviceCategory: provider.category,
      slotStart: tokens[0].slotStart,
      slotEnd: tokens[tokens.length - 1].slotEnd,
      slotCount: tokens.length,
      durationMinutes: tokens.length * 15,
      requestedRateCents,
      status: BookingStatus.PENDING,
    },
  });

  const escrowAmountCents = tokens.reduce(
    (sum, token) => sum + computeQuarterHourCharge(token.currentRateCents, 1),
    0,
  );

  const reservationTimestamp = new Date();

  for (const token of tokens) {
    const reservationHash = buildReservationHash({
      tokenId: token.id,
      bookingId: booking.id,
      seekerId: values.seekerId,
      providerId: values.providerId,
    });

    await prisma.timeToken.update({
      where: {
        id: token.id,
      },
      data: {
        status: TokenStatus.BOOKED,
        bookingId: booking.id,
        chainStatus: TokenChainStatus.RESERVED,
        reservationHash,
        reservedAt: reservationTimestamp,
      },
    });

    await prisma.tokenLedgerEvent.create({
      data: createLedgerEvent({
        tokenId: token.id,
        bookingId: booking.id,
        eventType: TokenLedgerEventType.RESERVED,
        chainStatus: TokenChainStatus.RESERVED,
        payload: {
          providerId: values.providerId,
          seekerId: values.seekerId,
          reservationHash,
          occurredAt: reservationTimestamp.toISOString(),
        },
      }),
    });
  }

  const payment = await createEscrowPaymentForBooking(prisma, {
    bookingId: booking.id,
    amountCents: escrowAmountCents,
  });

  emitChronoxEvent({
    type: "booking.requested",
    payload: {
      providerId: values.providerId,
      bookingId: booking.id,
      occurredAt: new Date().toISOString(),
    },
  });

  emitChronoxEvent({
    type: "token.blockchain.status.changed",
    payload: {
      providerId: values.providerId,
      bookingId: booking.id,
      tokenIds: tokens.map((token) => token.id),
      chainStatus: TokenChainStatus.RESERVED,
      occurredAt: reservationTimestamp.toISOString(),
    },
  });

  emitChronoxEvent({
    type: "payment.escrow.updated",
    payload: {
      bookingId: booking.id,
      providerId: values.providerId,
      status: payment.status,
      occurredAt: reservationTimestamp.toISOString(),
    },
  });

  await emitProviderTokenSnapshot(values.providerId, provider.name);

  return booking;
}

export async function acceptBooking(bookingId: string, actorProviderId: string) {
  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
  });

  if (!existingBooking || existingBooking.providerId !== actorProviderId) {
    throw new Error("Booking not found for this provider.");
  }

  const booking = await prisma.booking.update({
    where: {
      id: bookingId,
    },
    data: {
      status: BookingStatus.ACCEPTED,
      acceptedAt: new Date(),
    },
  });

  emitChronoxEvent({
    type: "booking.accepted",
    payload: {
      providerId: booking.providerId,
      bookingId: booking.id,
      occurredAt: new Date().toISOString(),
    },
  });

  return booking;
}

export async function completeBooking(bookingId: string, actorProviderId: string) {
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
    include: {
      provider: {
        include: {
          biometrics: true,
        },
      },
      tokens: true,
    },
  });

  if (!booking) {
    throw new Error("Booking not found.");
  }

  if (booking.providerId !== actorProviderId) {
    throw new Error("Booking not found for this provider.");
  }

  if (!booking.provider.biometrics) {
    throw new Error("Provider biometrics not found.");
  }

  const providerWithBiometrics = {
    ...booking.provider,
    biometrics: booking.provider.biometrics,
  };

  const finalChargedAmountCents = booking.tokens.reduce(
    (sum, token) => sum + computeQuarterHourCharge(token.currentRateCents, 1),
    0,
  );
  const workloadImpact = applyCompletedSessionImpact(providerWithBiometrics, booking.durationMinutes);

  const completedBooking = await prisma.booking.update({
    where: {
      id: bookingId,
    },
    data: {
      status: BookingStatus.COMPLETED,
      completedAt: new Date(),
      finalChargedAmountCents,
    },
  });
  const releasedPayment = await releaseEscrowForCompletedBooking(prisma, bookingId);

  const completionTimestamp = new Date();

  for (const token of booking.tokens) {
    await prisma.timeToken.update({
      where: {
        id: token.id,
      },
      data: {
        status: TokenStatus.COMPLETED,
        chainStatus: TokenChainStatus.CONSUMED,
        consumedAt: completionTimestamp,
      },
    });

    await prisma.tokenLedgerEvent.create({
      data: createLedgerEvent({
        tokenId: token.id,
        bookingId,
        eventType: TokenLedgerEventType.CONSUMED,
        chainStatus: TokenChainStatus.CONSUMED,
        payload: {
          providerId: booking.providerId,
          occurredAt: completionTimestamp.toISOString(),
          finalChargedAmountCents,
        },
      }),
    });
  }

  await prisma.provider.update({
    where: {
      id: booking.providerId,
    },
    data: {
      previousRateCents: booking.provider.currentRateCents,
      currentRateCents: workloadImpact.currentRateCents,
      totalSessions: {
        increment: 1,
      },
      biometrics: {
        update: {
          baselineSleepScore: workloadImpact.baseline.sleepScore,
          baselineHeartRate: workloadImpact.baseline.heartRate,
          baselineHeartRateVariability: workloadImpact.baseline.heartRateVariability,
          baselineExerciseScore: workloadImpact.baseline.exerciseScore,
          baselineScreenTimeHours: workloadImpact.baseline.screenTimeHours,
          baselineSleepHours: workloadImpact.baseline.sleepHours,
          sleepScore: workloadImpact.nextBiometrics.sleepScore,
          heartRate: workloadImpact.nextBiometrics.heartRate,
          heartRateVariability: workloadImpact.nextBiometrics.heartRateVariability,
          exerciseScore: workloadImpact.nextBiometrics.exerciseScore,
          screenTimeHours: workloadImpact.nextBiometrics.screenTimeHours,
          sleepHours: workloadImpact.nextBiometrics.sleepHours,
          fatigueTrend: workloadImpact.nextBiometrics.fatigueTrend,
          recoveryTrend: workloadImpact.nextBiometrics.recoveryTrend,
          strainTrend: workloadImpact.nextBiometrics.strainTrend,
          focusScore: workloadImpact.focus.focusScore,
          focusLabel: labelToEnum(workloadImpact.focus.focusLabel),
        },
      },
      rateHistory: {
        create: {
          id: `snapshot-${booking.providerId}-${Date.now()}`,
          dynamicRateCents: workloadImpact.currentRateCents,
          previousRateCents: booking.provider.currentRateCents,
          focusScore: workloadImpact.focus.focusScore,
        },
      },
    },
  });

  await syncProviderTokens({
    providerId: booking.providerId,
    dynamicRateCents: workloadImpact.currentRateCents,
    focusScore: workloadImpact.focus.focusScore,
  });

  emitChronoxEvent({
    type: "booking.completed",
    payload: {
      providerId: booking.providerId,
      bookingId,
      occurredAt: new Date().toISOString(),
    },
  });

  emitChronoxEvent({
    type: "token.blockchain.status.changed",
    payload: {
      providerId: booking.providerId,
      bookingId,
      tokenIds: booking.tokens.map((token) => token.id),
      chainStatus: TokenChainStatus.CONSUMED,
      occurredAt: completionTimestamp.toISOString(),
    },
  });

  emitChronoxEvent({
    type: "payment.escrow.updated",
    payload: {
      bookingId,
      providerId: booking.providerId,
      status: releasedPayment.status,
      occurredAt: completionTimestamp.toISOString(),
    },
  });

  const tokenSnapshot = await emitProviderTokenSnapshot(booking.providerId, booking.provider.name);

  emitChronoxEvent({
    type: "provider.biometric.updated",
    payload: {
      ...workloadImpact.biometricPayload,
      providerId: booking.providerId,
      activeTokenCount: tokenSnapshot.activeTokens.length,
    },
  });

  emitChronoxEvent({
    type: "provider.rate.updated",
    payload: {
      ...workloadImpact.ratePayload,
      providerId: booking.providerId,
    },
  });

  return completedBooking;
}

export async function submitReview(bookingId: string, input: unknown, actorSeekerId: string) {
  const values = reviewInputSchema.parse(input);
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
    include: {
      provider: true,
      review: true,
    },
  });

  if (!booking || booking.status !== BookingStatus.COMPLETED) {
    throw new Error("Only completed bookings can be reviewed.");
  }

  if (booking.seekerId !== actorSeekerId) {
    throw new Error("Booking not found for this seeker.");
  }

  if (booking.review) {
    throw new Error("Review already exists for this booking.");
  }

  const review = await prisma.review.create({
    data: {
      id: `review-${Date.now()}`,
      bookingId,
      seekerId: booking.seekerId,
      providerId: booking.providerId,
      rating: values.rating,
      text: values.text,
    },
  });

  const nextRating =
    (booking.provider.rating * Math.max(booking.provider.totalSessions, 1) + values.rating) /
    (Math.max(booking.provider.totalSessions, 1) + 1);

  await prisma.provider.update({
    where: {
      id: booking.providerId,
    },
    data: {
      rating: Number(nextRating.toFixed(2)),
    },
  });

  emitChronoxEvent({
    type: "review.created",
    payload: {
      providerId: booking.providerId,
      bookingId,
      occurredAt: new Date().toISOString(),
    },
  });

  return review;
}

export async function updateProviderProfile(providerId: string, input: unknown, actorProviderId: string) {
  const values = providerProfileSchema.parse(input);
  if (providerId !== actorProviderId) {
    throw new Error("Unauthorized provider profile update.");
  }

  const provider = await prisma.provider.findUnique({
    where: {
      id: providerId,
    },
    include: {
      biometrics: true,
    },
  });

  if (!provider || !provider.biometrics) {
    throw new Error("Provider not found.");
  }

  const focus = computeFocusScore({
    sleepScore: provider.biometrics.sleepScore,
    heartRate: provider.biometrics.heartRate,
    heartRateVariability: provider.biometrics.heartRateVariability,
    exerciseScore: provider.biometrics.exerciseScore,
    screenTimeHours: provider.biometrics.screenTimeHours,
    sleepHours: provider.biometrics.sleepHours,
  });

  const currentRateCents = computeDynamicRate({
    baseRateCents: values.baseRateCents,
    focusScore: focus.focusScore,
    demandIndex: provider.demandIndex,
    reputationFactor: provider.reputationFactor,
  });

  const updatedProvider = await prisma.provider.update({
    where: {
      id: providerId,
    },
    data: {
      name: values.name,
      title: values.title,
      category: values.category,
      expertiseTags: values.expertiseTags,
      availabilitySummary: values.availabilitySummary,
      bio: values.bio,
      baseRateCents: values.baseRateCents,
      previousRateCents: provider.currentRateCents,
      currentRateCents,
      rateHistory: {
        create: {
          id: `snapshot-${providerId}-${Date.now()}`,
          dynamicRateCents: currentRateCents,
          previousRateCents: provider.currentRateCents,
          focusScore: focus.focusScore,
        },
      },
      biometrics: {
        update: {
          focusScore: focus.focusScore,
          focusLabel: labelToEnum(focus.focusLabel),
        },
      },
    },
  });

  await syncProviderTokens({
    providerId,
    dynamicRateCents: currentRateCents,
    focusScore: focus.focusScore,
  });

  emitChronoxEvent({
    type: "provider.profile.updated",
    payload: {
      providerId,
      bookingId: null,
      occurredAt: new Date().toISOString(),
    },
  });

  emitChronoxEvent({
    type: "provider.rate.updated",
    payload: {
      providerId,
      providerName: updatedProvider.name,
      mode: getSimulationMode(),
      focusScore: focus.focusScore,
      focusLabel: focus.focusLabel,
      currentRateCents,
      previousRateCents: provider.currentRateCents,
      deltaPercent: computeRateChange(currentRateCents, provider.currentRateCents),
    },
  });

  await emitProviderTokenSnapshot(providerId, updatedProvider.name);

  return updatedProvider;
}
