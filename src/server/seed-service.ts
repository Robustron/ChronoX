import {
  BookingStatus,
  FocusLabel,
  TokenChainStatus,
  TokenLedgerEventType,
  TokenStatus,
  type PrismaClient,
} from "@prisma/client";
import { computeFocusScore } from "./focus";
import { computeDynamicRate, computeQuarterHourCharge } from "./pricing";
import { PROVIDER_SEEDS, SEEKER_SEED } from "./demo-data";
import { ensureSeedAccounts } from "./account-service";
import {
  buildPreparedTokenProjection,
  buildReservationHash,
  buildSimulatedTxHash,
  createLedgerEvent,
} from "./blockchain/token-projection";
import { syncProviderTokens } from "./tokens";
import { backfillEscrowPayments } from "./payments";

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

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function chainStatusFromTokenStatus(status: TokenStatus) {
  switch (status) {
    case TokenStatus.ACTIVE:
      return TokenChainStatus.MINTED;
    case TokenStatus.BOOKED:
      return TokenChainStatus.RESERVED;
    case TokenStatus.COMPLETED:
      return TokenChainStatus.CONSUMED;
    case TokenStatus.EXPIRED:
      return TokenChainStatus.VOIDED;
    default:
      return TokenChainStatus.PREPARED;
  }
}

function ledgerEventTypeFromChainStatus(status: TokenChainStatus) {
  switch (status) {
    case TokenChainStatus.RESERVED:
      return TokenLedgerEventType.RESERVED;
    case TokenChainStatus.CONSUMED:
      return TokenLedgerEventType.CONSUMED;
    case TokenChainStatus.VOIDED:
      return TokenLedgerEventType.VOIDED;
    case TokenChainStatus.MINTED:
      return TokenLedgerEventType.MINTED;
    default:
      return TokenLedgerEventType.PREPARED;
  }
}

async function backfillBlockchainLayer(prisma: PrismaClient) {
  const tokens = await prisma.timeToken.findMany({
    include: {
      provider: {
        select: {
          id: true,
          name: true,
          title: true,
          category: true,
        },
      },
      booking: {
        select: {
          seekerId: true,
        },
      },
    },
  });

  for (const token of tokens) {
    const chainStatus = chainStatusFromTokenStatus(token.status);
    const projection = buildPreparedTokenProjection({
      tokenId: token.id,
      providerId: token.providerId,
      providerName: token.provider.name,
      providerTitle: token.provider.title,
      providerCategory: token.provider.category,
      slotStart: token.slotStart,
      slotEnd: token.slotEnd,
      durationMinutes: token.durationMinutes,
      focusScoreSnapshot: token.focusScoreSnapshot,
      currentRateCents: token.currentRateCents,
      status: token.status,
      chainStatus,
    });

    await prisma.timeToken.update({
      where: {
        id: token.id,
      },
      data: {
        ...projection,
        reservationHash:
          token.status === TokenStatus.BOOKED && token.bookingId && token.booking?.seekerId
            ? buildReservationHash({
                tokenId: token.id,
                bookingId: token.bookingId,
                seekerId: token.booking.seekerId,
                providerId: token.providerId,
              })
            : null,
        reservedAt:
          token.status === TokenStatus.BOOKED ? token.reservedAt ?? token.updatedAt : null,
        consumedAt:
          token.status === TokenStatus.COMPLETED ? token.consumedAt ?? token.updatedAt : null,
        voidedAt:
          token.status === TokenStatus.EXPIRED ? token.voidedAt ?? token.updatedAt : null,
      },
    });

    const existingLedgerEventCount = await prisma.tokenLedgerEvent.count({
      where: {
        tokenId: token.id,
      },
    });

    const mintedLedgerEventCount = await prisma.tokenLedgerEvent.count({
      where: {
        tokenId: token.id,
        eventType: TokenLedgerEventType.MINTED,
      },
    });

    const missingTxEvents = await prisma.tokenLedgerEvent.findMany({
      where: {
        tokenId: token.id,
        txHash: null,
      },
      select: {
        id: true,
        bookingId: true,
        eventType: true,
      },
    });

    for (const event of missingTxEvents) {
      await prisma.tokenLedgerEvent.update({
        where: {
          id: event.id,
        },
        data: {
          txHash: buildSimulatedTxHash({
            tokenId: token.id,
            bookingId: event.bookingId,
            eventType: event.eventType,
            entropy: event.id,
          }),
        },
      });
    }

    if (existingLedgerEventCount === 0) {
      if (chainStatus === TokenChainStatus.MINTED) {
        await prisma.tokenLedgerEvent.create({
          data: createLedgerEvent({
            tokenId: token.id,
            bookingId: token.bookingId,
            eventType: TokenLedgerEventType.PREPARED,
            chainStatus: TokenChainStatus.PREPARED,
            payload: {
              providerId: token.providerId,
              source: "backfill",
            },
          }),
        });
      }

      await prisma.tokenLedgerEvent.create({
        data: createLedgerEvent({
          tokenId: token.id,
          bookingId: token.bookingId,
          eventType: ledgerEventTypeFromChainStatus(chainStatus),
          chainStatus,
          payload: {
            providerId: token.providerId,
            source: "backfill",
          },
        }),
      });
    }

    if (chainStatus === TokenChainStatus.MINTED && mintedLedgerEventCount === 0) {
      await prisma.tokenLedgerEvent.create({
        data: createLedgerEvent({
          tokenId: token.id,
          bookingId: token.bookingId,
          eventType: TokenLedgerEventType.MINTED,
          chainStatus: TokenChainStatus.MINTED,
          payload: {
            providerId: token.providerId,
            source: "backfill",
          },
        }),
      });
    }
  }
}

async function syncSeedProfiles(prisma: PrismaClient) {
  await prisma.seeker.updateMany({
    where: {
      id: SEEKER_SEED.id,
    },
    data: {
      name: SEEKER_SEED.name,
      email: SEEKER_SEED.email,
    },
  });

  await prisma.userAccount.updateMany({
    where: {
      seekerId: SEEKER_SEED.id,
    },
    data: {
      name: SEEKER_SEED.name,
      email: SEEKER_SEED.email,
    },
  });

  for (const providerSeed of PROVIDER_SEEDS) {
    const existingProvider = await prisma.provider.findUnique({
      where: {
        id: providerSeed.id,
      },
      include: {
        biometrics: true,
      },
    });

    if (!existingProvider) {
      continue;
    }

    const currentBiometrics = existingProvider.biometrics
      ? {
          sleepScore: existingProvider.biometrics.sleepScore,
          heartRate: existingProvider.biometrics.heartRate,
          heartRateVariability: existingProvider.biometrics.heartRateVariability,
          exerciseScore: existingProvider.biometrics.exerciseScore,
          screenTimeHours: existingProvider.biometrics.screenTimeHours,
          sleepHours: existingProvider.biometrics.sleepHours,
        }
      : providerSeed.biometrics;
    const focus = computeFocusScore(currentBiometrics);
    const currentRateCents = computeDynamicRate({
      baseRateCents: providerSeed.baseRateCents,
      focusScore: focus.focusScore,
      demandIndex: providerSeed.demandIndex,
      reputationFactor: providerSeed.reputationFactor,
    });

    await prisma.provider.update({
      where: {
        id: providerSeed.id,
      },
      data: {
        name: providerSeed.name,
        title: providerSeed.title,
        category: providerSeed.category,
        expertiseTags: providerSeed.expertiseTags.join("|"),
        bio: providerSeed.bio,
        availabilitySummary: providerSeed.availabilitySummary,
        profileImage: providerSeed.profileImage,
        baseRateCents: providerSeed.baseRateCents,
        currentRateCents,
        previousRateCents: providerSeed.baseRateCents,
        rating: providerSeed.rating,
        totalSessions: providerSeed.totalSessions,
        demandIndex: providerSeed.demandIndex,
        reputationFactor: providerSeed.reputationFactor,
      },
    });

    await prisma.userAccount.updateMany({
      where: {
        providerId: providerSeed.id,
      },
      data: {
        name: providerSeed.name,
        email: providerSeed.accountEmail,
      },
    });
  }
}

export async function seedDatabase(prisma: PrismaClient) {
  const existingProviders = await prisma.provider.count();
  if (existingProviders > 0) {
    await syncSeedProfiles(prisma);
    await backfillBlockchainLayer(prisma);
    await backfillEscrowPayments(prisma);
    await ensureSeedAccounts(prisma);
    return;
  }

  await prisma.seeker.create({
    data: SEEKER_SEED,
  });

  for (const provider of PROVIDER_SEEDS) {
    const focus = computeFocusScore(provider.biometrics);
    const currentRateCents = computeDynamicRate({
      baseRateCents: provider.baseRateCents,
      focusScore: focus.focusScore,
      demandIndex: provider.demandIndex,
      reputationFactor: provider.reputationFactor,
    });

    await prisma.provider.create({
      data: {
        id: provider.id,
        name: provider.name,
        title: provider.title,
        category: provider.category,
        expertiseTags: provider.expertiseTags.join("|"),
        bio: provider.bio,
        availabilitySummary: provider.availabilitySummary,
        profileImage: provider.profileImage,
        baseRateCents: provider.baseRateCents,
        currentRateCents,
        previousRateCents: provider.baseRateCents,
        rating: provider.rating,
        totalSessions: provider.totalSessions,
        demandIndex: provider.demandIndex,
        reputationFactor: provider.reputationFactor,
        biometrics: {
          create: {
            baselineSleepScore: provider.biometrics.sleepScore,
            baselineHeartRate: provider.biometrics.heartRate,
            baselineHeartRateVariability: provider.biometrics.heartRateVariability,
            baselineExerciseScore: provider.biometrics.exerciseScore,
            baselineScreenTimeHours: provider.biometrics.screenTimeHours,
            baselineSleepHours: provider.biometrics.sleepHours,
            ...provider.biometrics,
            fatigueTrend: 0,
            recoveryTrend: 0,
            strainTrend: 0,
            focusScore: focus.focusScore,
            focusLabel: labelToEnum(focus.focusLabel),
          },
        },
        rateHistory: {
          create: {
            id: `${provider.id}-snapshot-initial`,
            dynamicRateCents: currentRateCents,
            previousRateCents: provider.baseRateCents,
            focusScore: focus.focusScore,
          },
        },
      },
    });

    await syncProviderTokens({
      providerId: provider.id,
      dynamicRateCents: currentRateCents,
      focusScore: focus.focusScore,
    });
  }

  await prisma.savedProvider.createMany({
    data: [
      {
        seekerId: SEEKER_SEED.id,
        providerId: PROVIDER_SEEDS[0].id,
      },
      {
        seekerId: SEEKER_SEED.id,
        providerId: PROVIDER_SEEDS[4].id,
      },
    ],
  });

  const completedBookingId = "booking-seeded-completed";
  const pendingBookingId = "booking-seeded-pending";
  const completedProvider = PROVIDER_SEEDS[4];
  const pendingProvider = PROVIDER_SEEDS[1];

  const completedSlotStart = hoursFromNow(-4);
  const completedSlotEnd = hoursFromNow(-3.75);
  const pendingSlotStart = hoursFromNow(4);
  const pendingSlotEnd = hoursFromNow(4.25);

  await prisma.booking.create({
    data: {
      id: completedBookingId,
      seekerId: SEEKER_SEED.id,
      providerId: completedProvider.id,
      serviceCategory: completedProvider.category,
      slotStart: completedSlotStart,
      slotEnd: completedSlotEnd,
      slotCount: 1,
      durationMinutes: 15,
      requestedRateCents: completedProvider.baseRateCents,
      finalChargedAmountCents: computeQuarterHourCharge(
        completedProvider.baseRateCents,
        1,
      ),
      status: BookingStatus.COMPLETED,
      acceptedAt: hoursFromNow(-5),
      completedAt: hoursFromNow(-3.7),
      review: {
        create: {
          id: "review-seeded-1",
          seekerId: SEEKER_SEED.id,
          providerId: completedProvider.id,
          rating: 5,
          text: "Tight strategic advice, incredibly crisp synthesis, and exactly the right level of challenge.",
        },
      },
      tokens: {
        create: {
          id: "token-seeded-completed",
          providerId: completedProvider.id,
          slotStart: completedSlotStart,
          slotEnd: completedSlotEnd,
          durationMinutes: 15,
          focusScoreSnapshot: 84,
          currentRateCents: completedProvider.baseRateCents,
          status: TokenStatus.COMPLETED,
          ...buildPreparedTokenProjection({
            tokenId: "token-seeded-completed",
            providerId: completedProvider.id,
            providerName: completedProvider.name,
            providerTitle: completedProvider.title,
            providerCategory: completedProvider.category,
            slotStart: completedSlotStart,
            slotEnd: completedSlotEnd,
            durationMinutes: 15,
            focusScoreSnapshot: 84,
            currentRateCents: completedProvider.baseRateCents,
            status: TokenStatus.COMPLETED,
            chainStatus: TokenChainStatus.CONSUMED,
          }),
          consumedAt: hoursFromNow(-3.7),
        },
      },
    },
  });

  await prisma.tokenLedgerEvent.create({
    data: createLedgerEvent({
      tokenId: "token-seeded-completed",
      bookingId: completedBookingId,
      eventType: TokenLedgerEventType.CONSUMED,
      chainStatus: TokenChainStatus.CONSUMED,
      payload: {
        providerId: completedProvider.id,
        source: "seed",
      },
    }),
  });

  await prisma.booking.create({
    data: {
      id: pendingBookingId,
      seekerId: SEEKER_SEED.id,
      providerId: pendingProvider.id,
      serviceCategory: pendingProvider.category,
      slotStart: pendingSlotStart,
      slotEnd: pendingSlotEnd,
      slotCount: 1,
      durationMinutes: 15,
      requestedRateCents: pendingProvider.baseRateCents,
      status: BookingStatus.PENDING,
    },
  });

  const seededPendingToken = await prisma.timeToken.findFirst({
    where: {
      providerId: pendingProvider.id,
      status: TokenStatus.ACTIVE,
      slotStart: {
        gte: new Date(),
      },
    },
    orderBy: {
      slotStart: "asc",
    },
  });

  if (seededPendingToken) {
    await prisma.timeToken.update({
      where: {
        id: seededPendingToken.id,
      },
      data: {
        status: TokenStatus.BOOKED,
        bookingId: pendingBookingId,
        chainStatus: TokenChainStatus.RESERVED,
        reservedAt: new Date(),
        reservationHash: buildReservationHash({
          tokenId: seededPendingToken.id,
          bookingId: pendingBookingId,
          seekerId: SEEKER_SEED.id,
          providerId: pendingProvider.id,
        }),
      },
    });

    await prisma.tokenLedgerEvent.create({
      data: createLedgerEvent({
        tokenId: seededPendingToken.id,
        bookingId: pendingBookingId,
        eventType: TokenLedgerEventType.RESERVED,
        chainStatus: TokenChainStatus.RESERVED,
        payload: {
          providerId: pendingProvider.id,
          source: "seed",
        },
      }),
    });

    await prisma.booking.update({
      where: {
        id: pendingBookingId,
      },
      data: {
        slotStart: seededPendingToken.slotStart,
        slotEnd: seededPendingToken.slotEnd,
        requestedRateCents: seededPendingToken.currentRateCents,
      },
    });
  }

  await prisma.provider.update({
    where: {
      id: completedProvider.id,
    },
    data: {
      totalSessions: {
        increment: 1,
      },
    },
  });

  await ensureSeedAccounts(prisma);
  await backfillEscrowPayments(prisma);
}
