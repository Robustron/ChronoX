import { TokenChainStatus, TokenLedgerEventType, TokenStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { TOKEN_DURATION_MINUTES, TOKEN_HORIZON_SLOTS } from "../lib/demo-config";
import { buildPreparedTokenProjection, createLedgerEvent } from "./blockchain/token-projection";

function alignToQuarter(date: Date) {
  const aligned = new Date(date);
  aligned.setSeconds(0, 0);
  const minutes = aligned.getMinutes();
  aligned.setMinutes(minutes - (minutes % TOKEN_DURATION_MINUTES) + TOKEN_DURATION_MINUTES);
  return aligned;
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

export async function syncProviderTokens({
  providerId,
  dynamicRateCents,
  focusScore,
}: {
  providerId: string;
  dynamicRateCents: number;
  focusScore: number;
}) {
  const now = new Date();
  const firstSlot = alignToQuarter(now);
  const provider = await prisma.provider.findUnique({
    where: {
      id: providerId,
    },
    select: {
      id: true,
      name: true,
      title: true,
      category: true,
    },
  });

  if (!provider) {
    throw new Error("Provider not found for token synchronization.");
  }

  const slotStarts = Array.from({ length: TOKEN_HORIZON_SLOTS }, (_, index) =>
    addMinutes(firstSlot, index * TOKEN_DURATION_MINUTES),
  );

  for (const slotStart of slotStarts) {
    const slotEnd = addMinutes(slotStart, TOKEN_DURATION_MINUTES);
    const tokenId = `${providerId}-${slotStart.toISOString()}`;
    const existingToken = await prisma.timeToken.findUnique({
      where: {
        providerId_slotStart: {
          providerId,
          slotStart,
        },
      },
    });

    const blockchainProjection = buildPreparedTokenProjection({
      tokenId,
      providerId,
      providerName: provider.name,
      providerTitle: provider.title,
      providerCategory: provider.category,
      slotStart,
      slotEnd,
      durationMinutes: TOKEN_DURATION_MINUTES,
      focusScoreSnapshot: focusScore,
      currentRateCents: dynamicRateCents,
      status: TokenStatus.ACTIVE,
      chainStatus: TokenChainStatus.MINTED,
    });

    if (!existingToken) {
      await prisma.timeToken.create({
        data: {
          id: tokenId,
          providerId,
          slotStart,
          slotEnd,
          durationMinutes: TOKEN_DURATION_MINUTES,
          focusScoreSnapshot: focusScore,
          currentRateCents: dynamicRateCents,
          status: TokenStatus.ACTIVE,
          ...blockchainProjection,
        },
      });

      await prisma.tokenLedgerEvent.create({
        data: createLedgerEvent({
          tokenId,
          eventType: TokenLedgerEventType.PREPARED,
          chainStatus: TokenChainStatus.PREPARED,
          payload: {
            providerId,
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
          currentRateCents: dynamicRateCents,
          focusScore,
        },
      }),
    });

      await prisma.tokenLedgerEvent.create({
        data: createLedgerEvent({
          tokenId,
          eventType: TokenLedgerEventType.MINTED,
          chainStatus: TokenChainStatus.MINTED,
          payload: {
            providerId,
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            currentRateCents: dynamicRateCents,
            focusScore,
          },
        }),
      });
      continue;
    }

    if (existingToken.status !== TokenStatus.ACTIVE) {
      continue;
    }

    await prisma.timeToken.update({
      where: {
        id: existingToken.id,
      },
      data: {
        slotEnd,
        durationMinutes: TOKEN_DURATION_MINUTES,
        focusScoreSnapshot: focusScore,
        currentRateCents: dynamicRateCents,
        reservationHash: null,
        reservedAt: null,
        consumedAt: null,
        voidedAt: null,
        ...blockchainProjection,
      },
    });

    const mintedEvent = await prisma.tokenLedgerEvent.findFirst({
      where: {
        tokenId: existingToken.id,
        eventType: TokenLedgerEventType.MINTED,
      },
      select: {
        id: true,
      },
    });

    if (!mintedEvent) {
      await prisma.tokenLedgerEvent.create({
        data: createLedgerEvent({
          tokenId: existingToken.id,
          eventType: TokenLedgerEventType.MINTED,
          chainStatus: TokenChainStatus.MINTED,
          payload: {
            providerId,
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            currentRateCents: dynamicRateCents,
            focusScore,
          },
        }),
      });
    }
  }

  const expiringTokens = await prisma.timeToken.findMany({
    where: {
      providerId,
      status: TokenStatus.ACTIVE,
      OR: [
        {
          slotEnd: {
            lt: now,
          },
        },
        {
          slotStart: {
            not: firstSlot,
          },
        },
      ],
    },
  });

  for (const token of expiringTokens) {
    await prisma.timeToken.update({
      where: {
        id: token.id,
      },
      data: {
        status: TokenStatus.EXPIRED,
        chainStatus: TokenChainStatus.VOIDED,
        voidedAt: now,
      },
    });

    await prisma.tokenLedgerEvent.create({
      data: createLedgerEvent({
        tokenId: token.id,
        bookingId: token.bookingId,
        eventType: TokenLedgerEventType.VOIDED,
        chainStatus: TokenChainStatus.VOIDED,
        payload: {
          providerId,
          slotStart: token.slotStart.toISOString(),
          slotEnd: token.slotEnd.toISOString(),
          reason: "Token moved out of the current live horizon.",
        },
      }),
    });
  }
}
