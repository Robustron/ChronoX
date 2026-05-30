import { BookingStatus, FocusLabel, TokenStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { getTokenExplorerUrl } from "../lib/blockchain-config";
import type {
  BookingModel,
  BookingPaymentRecord,
  ChainActivityRecord,
  DemoContext,
  DemoSession,
  ProviderCardModel,
  ProviderDashboardModel,
  ReviewRecord,
  SeekerSummary,
  TimeTokenModel,
} from "../types/domain";
import { DEMO_SIMULATION_INTERVAL_SECONDS, DEFAULT_SEEKER_EMAIL } from "../lib/demo-config";
import { computeRateChange } from "./pricing";

function focusEnumToLabel(label: FocusLabel) {
  switch (label) {
    case FocusLabel.PEAK_FLOW:
      return "Peak Flow";
    case FocusLabel.HIGH_FOCUS:
      return "High Focus";
    case FocusLabel.STABLE:
      return "Stable";
    default:
      return "Low Focus";
  }
}

function serializeReview(review: {
  id: string;
  rating: number;
  text: string;
  createdAt: Date;
  seeker: {
    name: string;
  };
}): ReviewRecord {
  return {
    id: review.id,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt.toISOString(),
    seekerName: review.seeker.name,
  };
}

function serializeEscrowEvent(event: {
  id: string;
  eventType:
    | "ORDER_CREATED"
    | "FUNDS_CAPTURED"
    | "HELD_IN_ESCROW"
    | "PAYOUT_RELEASED"
    | "PLATFORM_FEE_CAPTURED"
    | "REFUND_ISSUED";
  amountCents: number;
  note: string | null;
  createdAt: Date;
}) {
  return {
    id: event.id,
    eventType: event.eventType,
    amountCents: event.amountCents,
    note: event.note,
    createdAt: event.createdAt.toISOString(),
  };
}

function serializePayment(payment: {
  id: string;
  gateway: "RAZORPAY_SIMULATED";
  currencyCode: string;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  subtotalAmountCents: number;
  platformFeeBps: number;
  platformFeeAmountCents: number;
  providerPayoutCents: number;
  escrowHeldAmountCents: number;
  status: "ORDER_CREATED" | "HELD_IN_ESCROW" | "RELEASED_TO_PROVIDER" | "REFUNDED" | "FAILED";
  heldAt: Date | null;
  releasedAt: Date | null;
  refundedAt: Date | null;
  escrowEvents: Array<{
    id: string;
    eventType:
      | "ORDER_CREATED"
      | "FUNDS_CAPTURED"
      | "HELD_IN_ESCROW"
      | "PAYOUT_RELEASED"
      | "PLATFORM_FEE_CAPTURED"
      | "REFUND_ISSUED";
    amountCents: number;
    note: string | null;
    createdAt: Date;
  }>;
}): BookingPaymentRecord {
  return {
    id: payment.id,
    gateway: payment.gateway,
    currencyCode: payment.currencyCode,
    gatewayOrderId: payment.gatewayOrderId,
    gatewayPaymentId: payment.gatewayPaymentId,
    subtotalAmountCents: payment.subtotalAmountCents,
    platformFeeBps: payment.platformFeeBps,
    platformFeeAmountCents: payment.platformFeeAmountCents,
    providerPayoutCents: payment.providerPayoutCents,
    escrowHeldAmountCents: payment.escrowHeldAmountCents,
    status: payment.status,
    heldAt: payment.heldAt?.toISOString() ?? null,
    releasedAt: payment.releasedAt?.toISOString() ?? null,
    refundedAt: payment.refundedAt?.toISOString() ?? null,
    events: payment.escrowEvents.map(serializeEscrowEvent),
  };
}

function serializeChainActivity(event: {
  id: string;
  bookingId: string | null;
  eventType: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
  chainStatus: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
  txHash: string | null;
  createdAt: Date;
}, token: {
  id: string;
  slotStart: Date;
  slotEnd: Date;
}, providerName?: string, seekerName?: string): ChainActivityRecord {
  return {
    id: event.id,
    tokenId: token.id,
    bookingId: event.bookingId,
    eventType: event.eventType,
    chainStatus: event.chainStatus,
    txHash: event.txHash,
    createdAt: event.createdAt.toISOString(),
    tokenSlotStart: token.slotStart.toISOString(),
    tokenSlotEnd: token.slotEnd.toISOString(),
    providerName,
    seekerName,
  };
}

function sortChainActivity(events: ChainActivityRecord[], limit = 12) {
  return [...events]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, limit);
}

function serializeToken(token: {
  id: string;
  providerId: string;
  slotStart: Date;
  slotEnd: Date;
  durationMinutes: number;
  focusScoreSnapshot: number;
  currentRateCents: number;
  status: TokenStatus;
  tokenStandard: "ERC1155";
  chainStatus: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
  chainId: number | null;
  contractAddress: string | null;
  onchainTokenId: string | null;
  metadataUri: string | null;
  reservationHash: string | null;
  ledgerEvents: Array<{
    id: string;
    bookingId: string | null;
    eventType: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
    chainStatus: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
    txHash: string | null;
    createdAt: Date;
  }>;
}): TimeTokenModel {
  return {
    id: token.id,
    providerId: token.providerId,
    slotStart: token.slotStart.toISOString(),
    slotEnd: token.slotEnd.toISOString(),
    durationMinutes: token.durationMinutes,
    focusScoreSnapshot: token.focusScoreSnapshot,
    currentRateCents: token.currentRateCents,
    status: token.status,
    blockchain: {
      tokenStandard: token.tokenStandard,
      chainStatus: token.chainStatus,
      chainId: token.chainId,
      contractAddress: token.contractAddress,
      onchainTokenId: token.onchainTokenId,
      metadataUri: token.metadataUri,
      reservationHash: token.reservationHash,
      explorerUrl: getTokenExplorerUrl(token.onchainTokenId),
    },
    ledgerEvents: sortChainActivity(
      token.ledgerEvents.map((event) => serializeChainActivity(event, token)),
      6,
    ),
  };
}

function serializeBooking(booking: {
  id: string;
  providerId: string;
  serviceCategory: string;
  status: BookingStatus;
  requestedAt: Date;
  acceptedAt: Date | null;
  completedAt: Date | null;
  slotStart: Date;
  slotEnd: Date;
  slotCount: number;
  durationMinutes: number;
  requestedRateCents: number;
  finalChargedAmountCents: number | null;
  seekerId: string;
  payment:
    | {
        id: string;
        gateway: "RAZORPAY_SIMULATED";
        currencyCode: string;
        gatewayOrderId: string;
        gatewayPaymentId: string | null;
        subtotalAmountCents: number;
        platformFeeBps: number;
        platformFeeAmountCents: number;
        providerPayoutCents: number;
        escrowHeldAmountCents: number;
        status: "ORDER_CREATED" | "HELD_IN_ESCROW" | "RELEASED_TO_PROVIDER" | "REFUNDED" | "FAILED";
        heldAt: Date | null;
        releasedAt: Date | null;
        refundedAt: Date | null;
        escrowEvents: Array<{
          id: string;
          eventType:
            | "ORDER_CREATED"
            | "FUNDS_CAPTURED"
            | "HELD_IN_ESCROW"
            | "PAYOUT_RELEASED"
            | "PLATFORM_FEE_CAPTURED"
            | "REFUND_ISSUED";
          amountCents: number;
          note: string | null;
          createdAt: Date;
        }>;
      }
    | null;
  seeker: {
    name: string;
  };
  provider: {
    name: string;
    title: string;
  };
  review:
    | {
        id: string;
        rating: number;
        text: string;
        createdAt: Date;
        seeker: {
          name: string;
        };
      }
    | null;
}): BookingModel {
  return {
    id: booking.id,
    providerId: booking.providerId,
    providerName: booking.provider.name,
    providerTitle: booking.provider.title,
    seekerId: booking.seekerId,
    seekerName: booking.seeker.name,
    serviceCategory: booking.serviceCategory,
    status: booking.status,
    requestedAt: booking.requestedAt.toISOString(),
    acceptedAt: booking.acceptedAt?.toISOString() ?? null,
    completedAt: booking.completedAt?.toISOString() ?? null,
    slotStart: booking.slotStart.toISOString(),
    slotEnd: booking.slotEnd.toISOString(),
    slotCount: booking.slotCount,
    durationMinutes: booking.durationMinutes,
    requestedRateCents: booking.requestedRateCents,
    finalChargedAmountCents: booking.finalChargedAmountCents,
    payment: booking.payment ? serializePayment(booking.payment) : null,
    review: booking.review ? serializeReview(booking.review) : null,
  };
}

function serializeProvider(provider: {
  id: string;
  name: string;
  title: string;
  category: string;
  expertiseTags: string;
  bio: string;
  availabilitySummary: string;
  profileImage: string;
  baseRateCents: number;
  currentRateCents: number;
  previousRateCents: number;
  rating: number;
  totalSessions: number;
  demandIndex: number;
  reputationFactor: number;
  biometrics: {
    sleepScore: number;
    heartRate: number;
    heartRateVariability: number;
    exerciseScore: number;
    screenTimeHours: number;
    sleepHours: number;
    focusScore: number;
    focusLabel: FocusLabel;
    fatigueTrend: number;
    recoveryTrend: number;
    strainTrend: number;
    updatedAt: Date;
  } | null;
  tokens?: Array<{
    id: string;
    providerId: string;
    slotStart: Date;
    slotEnd: Date;
    durationMinutes: number;
    focusScoreSnapshot: number;
    currentRateCents: number;
    status: TokenStatus;
    tokenStandard: "ERC1155";
    chainStatus: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
    chainId: number | null;
    contractAddress: string | null;
    onchainTokenId: string | null;
    metadataUri: string | null;
    reservationHash: string | null;
    ledgerEvents: Array<{
      id: string;
      bookingId: string | null;
      eventType: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
      chainStatus: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
      txHash: string | null;
      createdAt: Date;
    }>;
  }>;
  reviews?: Array<{
    id: string;
    rating: number;
    text: string;
    createdAt: Date;
    seeker: {
      name: string;
    };
  }>;
  rateHistory?: Array<{
    createdAt: Date;
    dynamicRateCents: number;
    focusScore: number;
  }>;
}): ProviderCardModel {
  const biometrics = provider.biometrics;
  const rateHistory = provider.rateHistory ?? [];

  return {
    id: provider.id,
    name: provider.name,
    title: provider.title,
    category: provider.category,
    expertiseTags: provider.expertiseTags.split("|").filter(Boolean),
    bio: provider.bio,
    availabilitySummary: provider.availabilitySummary,
    profileImage: provider.profileImage,
    baseRateCents: provider.baseRateCents,
    currentRateCents: provider.currentRateCents,
    previousRateCents: provider.previousRateCents,
    rating: provider.rating,
    totalSessions: provider.totalSessions,
    demandIndex: provider.demandIndex,
    reputationFactor: provider.reputationFactor,
    biometrics: {
      sleepScore: biometrics?.sleepScore ?? 0,
      heartRate: biometrics?.heartRate ?? 0,
      heartRateVariability: biometrics?.heartRateVariability ?? 0,
      exerciseScore: biometrics?.exerciseScore ?? 0,
      screenTimeHours: biometrics?.screenTimeHours ?? 0,
      sleepHours: biometrics?.sleepHours ?? 0,
      focusScore: biometrics?.focusScore ?? 0,
      focusLabel: biometrics ? focusEnumToLabel(biometrics.focusLabel) : "Stable",
      fatigueTrend: biometrics?.fatigueTrend ?? 0,
      recoveryTrend: biometrics?.recoveryTrend ?? 0,
      strainTrend: biometrics?.strainTrend ?? 0,
      updatedAt: biometrics?.updatedAt.toISOString() ?? new Date().toISOString(),
    },
    activeTokenCount: (provider.tokens ?? []).filter((token) => token.status === TokenStatus.ACTIVE)
      .length,
    rateTrend: computeRateChange(provider.currentRateCents, provider.previousRateCents),
    reviews: (provider.reviews ?? []).map(serializeReview),
    rateHistory: rateHistory.map((point) => ({
      timestamp: point.createdAt.toISOString(),
      dynamicRateCents: point.dynamicRateCents,
      focusScore: point.focusScore,
    })),
  };
}

export async function getDemoContext(session: DemoSession | null = null): Promise<DemoContext> {
  const seeker = await prisma.seeker.findUnique({
    where: {
      email: DEFAULT_SEEKER_EMAIL,
    },
  });

  const providers = await prisma.provider.findMany({
    orderBy: {
      rating: "desc",
    },
    select: {
      id: true,
      name: true,
      title: true,
    },
  });

  return {
    seekerId: session?.role === "SEEKER" ? session.seekerId ?? seeker?.id ?? "" : seeker?.id ?? "",
    seekerName:
      session?.role === "SEEKER" ? session.seekerName ?? seeker?.name ?? "Demo Seeker" : seeker?.name ?? "Demo Seeker",
    session,
    providerOptions: providers,
    defaultProviderId:
      session?.role === "PROVIDER"
        ? session.providerId ?? providers[0]?.id ?? ""
        : providers[0]?.id ?? "",
    simulationIntervalSeconds: DEMO_SIMULATION_INTERVAL_SECONDS,
  };
}

export async function getMarketplaceProviders() {
  const providers = await prisma.provider.findMany({
    include: {
      biometrics: true,
      tokens: {
        where: {
          status: TokenStatus.ACTIVE,
        },
        include: {
          ledgerEvents: {
            orderBy: {
              createdAt: "desc",
            },
          },
        },
        orderBy: {
          slotStart: "asc",
        },
      },
      reviews: {
        include: {
          seeker: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 3,
      },
      rateHistory: {
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      },
    },
    orderBy: [
      {
        rating: "desc",
      },
      {
        currentRateCents: "desc",
      },
    ],
  });

  return providers.map(serializeProvider);
}

export async function getProviderDetail(providerId: string) {
  const provider = await prisma.provider.findUnique({
    where: {
      id: providerId,
    },
    include: {
      biometrics: true,
      tokens: {
        include: {
          ledgerEvents: {
            orderBy: {
              createdAt: "desc",
            },
          },
        },
        orderBy: {
          slotStart: "asc",
        },
        where: {
          status: {
            in: [TokenStatus.ACTIVE, TokenStatus.BOOKED, TokenStatus.COMPLETED],
          },
        },
      },
      reviews: {
        include: {
          seeker: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      rateHistory: {
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      },
    },
  });

  if (!provider) {
    return null;
  }

  return {
    ...serializeProvider(provider),
    tokens: provider.tokens.map(serializeToken),
  };
}

export async function getSeekerSummary(seekerId: string): Promise<SeekerSummary | null> {
  const seeker = await prisma.seeker.findUnique({
    where: {
      id: seekerId,
    },
    include: {
      savedProviders: true,
      reviews: {
        include: {
          seeker: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      bookings: {
        include: {
          provider: {
            select: {
              name: true,
              title: true,
            },
          },
          seeker: {
            select: {
              name: true,
            },
          },
          review: {
            include: {
              seeker: {
                select: {
                  name: true,
                },
              },
            },
          },
          payment: {
            include: {
              escrowEvents: {
                orderBy: {
                  createdAt: "asc",
                },
              },
            },
          },
          tokens: {
            include: {
              ledgerEvents: {
                orderBy: {
                  createdAt: "desc",
                },
              },
            },
          },
        },
        orderBy: {
          requestedAt: "desc",
        },
      },
    },
  });

  if (!seeker) {
    return null;
  }

  return {
    id: seeker.id,
    name: seeker.name,
    email: seeker.email,
    savedProviderIds: seeker.savedProviders.map((saved) => saved.providerId),
    activeBookings: seeker.bookings
      .filter((booking) => booking.status !== BookingStatus.COMPLETED)
      .map(serializeBooking),
    completedBookings: seeker.bookings
      .filter((booking) => booking.status === BookingStatus.COMPLETED)
      .map(serializeBooking),
    reviewHistory: seeker.reviews.map(serializeReview),
    chainActivity: sortChainActivity(
      seeker.bookings.flatMap((booking) =>
        booking.tokens.flatMap((token) =>
          token.ledgerEvents.map((event) =>
            serializeChainActivity(event, token, booking.provider.name, booking.seeker.name),
          ),
        ),
      ),
    ),
  };
}

export async function getProviderDashboard(
  providerId: string,
): Promise<ProviderDashboardModel | null> {
  const provider = await prisma.provider.findUnique({
    where: {
      id: providerId,
    },
    include: {
      biometrics: true,
      tokens: {
        include: {
          ledgerEvents: {
            orderBy: {
              createdAt: "desc",
            },
          },
        },
        orderBy: {
          slotStart: "asc",
        },
      },
      reviews: {
        include: {
          seeker: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      rateHistory: {
        orderBy: {
          createdAt: "desc",
        },
        take: 16,
      },
      bookings: {
        include: {
          provider: {
            select: {
              name: true,
              title: true,
            },
          },
          seeker: {
            select: {
              name: true,
            },
          },
          review: {
            include: {
              seeker: {
                select: {
                  name: true,
                },
              },
            },
          },
          payment: {
            include: {
              escrowEvents: {
                orderBy: {
                  createdAt: "asc",
                },
              },
            },
          },
        },
        orderBy: {
          requestedAt: "desc",
        },
      },
    },
  });

  if (!provider) {
    return null;
  }

  return {
    ...serializeProvider(provider),
    tokens: provider.tokens.map(serializeToken),
    pendingBookings: provider.bookings
      .filter((booking) => booking.status === BookingStatus.PENDING)
      .map(serializeBooking),
    activeBookings: provider.bookings
      .filter((booking) => booking.status === BookingStatus.ACCEPTED || booking.status === BookingStatus.IN_PROGRESS)
      .map(serializeBooking),
    completedBookings: provider.bookings
      .filter((booking) => booking.status === BookingStatus.COMPLETED)
      .map(serializeBooking),
    chainActivity: sortChainActivity(
      provider.tokens.flatMap((token) =>
        token.ledgerEvents.map((event) =>
          serializeChainActivity(event, token, provider.name),
        ),
      ),
      18,
    ),
  };
}
