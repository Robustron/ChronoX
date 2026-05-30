import { randomUUID } from "node:crypto";
import {
  BookingStatus,
  EscrowEventType,
  PaymentGateway,
  PaymentStatus,
  type BookingPayment,
  type PrismaClient,
} from "@prisma/client";
import { computeEscrowBreakdown } from "./pricing";

function createId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}

function buildGatewayOrderId(bookingId: string) {
  return `order_rzp_${bookingId.replace(/[^a-zA-Z0-9]/g, "").slice(-16)}_${Date.now()}`;
}

function buildGatewayPaymentId(bookingId: string) {
  return `pay_rzp_${bookingId.replace(/[^a-zA-Z0-9]/g, "").slice(-16)}_${Date.now()}`;
}

async function appendEscrowEvent(
  client: PrismaClient,
  input: {
    paymentId: string;
    bookingId: string;
    eventType: EscrowEventType;
    amountCents: number;
    note?: string;
  },
) {
  await client.escrowEvent.create({
    data: {
      id: createId("escrow-event"),
      paymentId: input.paymentId,
      bookingId: input.bookingId,
      eventType: input.eventType,
      amountCents: input.amountCents,
      note: input.note,
    },
  });
}

export async function createEscrowPaymentForBooking(
  client: PrismaClient,
  input: {
    bookingId: string;
    amountCents: number;
  },
) {
  const existing = await client.bookingPayment.findUnique({
    where: {
      bookingId: input.bookingId,
    },
  });

  if (existing) {
    return existing;
  }

  const breakdown = computeEscrowBreakdown(input.amountCents);
  const heldAt = new Date();

  const payment = await client.bookingPayment.create({
    data: {
      id: createId("payment"),
      bookingId: input.bookingId,
      gateway: PaymentGateway.RAZORPAY_SIMULATED,
      currencyCode: "INR",
      gatewayOrderId: buildGatewayOrderId(input.bookingId),
      gatewayPaymentId: buildGatewayPaymentId(input.bookingId),
      subtotalAmountCents: breakdown.subtotalAmountCents,
      platformFeeBps: breakdown.platformFeeBps,
      platformFeeAmountCents: breakdown.platformFeeAmountCents,
      providerPayoutCents: breakdown.providerPayoutCents,
      escrowHeldAmountCents: breakdown.escrowHeldAmountCents,
      status: PaymentStatus.HELD_IN_ESCROW,
      heldAt,
    },
  });

  await appendEscrowEvent(client, {
    paymentId: payment.id,
    bookingId: input.bookingId,
    eventType: EscrowEventType.ORDER_CREATED,
    amountCents: breakdown.subtotalAmountCents,
    note: "Razorpay-style order created for CronoX escrow.",
  });

  await appendEscrowEvent(client, {
    paymentId: payment.id,
    bookingId: input.bookingId,
    eventType: EscrowEventType.FUNDS_CAPTURED,
    amountCents: breakdown.subtotalAmountCents,
    note: "Seeker payment captured into the CronoX escrow rail.",
  });

  await appendEscrowEvent(client, {
    paymentId: payment.id,
    bookingId: input.bookingId,
    eventType: EscrowEventType.HELD_IN_ESCROW,
    amountCents: breakdown.escrowHeldAmountCents,
    note: "Funds held until provider completes the session.",
  });

  return payment;
}

export async function releaseEscrowForCompletedBooking(client: PrismaClient, bookingId: string) {
  const payment = await client.bookingPayment.findUnique({
    where: {
      bookingId,
    },
  });

  if (!payment) {
    throw new Error("Booking payment not found.");
  }

  if (payment.status === PaymentStatus.RELEASED_TO_PROVIDER) {
    return payment;
  }

  const releasedAt = new Date();
  const updatedPayment = await client.bookingPayment.update({
    where: {
      bookingId,
    },
    data: {
      status: PaymentStatus.RELEASED_TO_PROVIDER,
      releasedAt,
    },
  });

  await appendEscrowEvent(client, {
    paymentId: payment.id,
    bookingId,
    eventType: EscrowEventType.PAYOUT_RELEASED,
    amountCents: payment.providerPayoutCents,
    note: "Provider payout released after successful completion.",
  });

  await appendEscrowEvent(client, {
    paymentId: payment.id,
    bookingId,
    eventType: EscrowEventType.PLATFORM_FEE_CAPTURED,
    amountCents: payment.platformFeeAmountCents,
    note: "CronoX platform fee booked from escrow settlement.",
  });

  return updatedPayment;
}

function inferBookingAmountCents(booking: {
  requestedRateCents: number;
  slotCount: number;
  finalChargedAmountCents: number | null;
  tokens: Array<{
    currentRateCents: number;
  }>;
}) {
  if (typeof booking.finalChargedAmountCents === "number") {
    return booking.finalChargedAmountCents;
  }

  if (booking.tokens.length > 0) {
    return booking.tokens.reduce((sum, token) => sum + Math.round(token.currentRateCents / 4), 0);
  }

  return Math.round((booking.requestedRateCents / 4) * booking.slotCount);
}

async function ensureReleasedStateForCompletedBooking(
  client: PrismaClient,
  payment: BookingPayment,
  bookingId: string,
) {
  if (payment.status === PaymentStatus.RELEASED_TO_PROVIDER) {
    return;
  }

  await client.bookingPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      status: PaymentStatus.RELEASED_TO_PROVIDER,
      releasedAt: payment.releasedAt ?? new Date(),
    },
  });

  const payoutEventExists = await client.escrowEvent.findFirst({
    where: {
      paymentId: payment.id,
      eventType: EscrowEventType.PAYOUT_RELEASED,
    },
    select: {
      id: true,
    },
  });

  if (!payoutEventExists) {
    await appendEscrowEvent(client, {
      paymentId: payment.id,
      bookingId,
      eventType: EscrowEventType.PAYOUT_RELEASED,
      amountCents: payment.providerPayoutCents,
      note: "Provider payout backfilled from completed booking state.",
    });
  }

  const feeEventExists = await client.escrowEvent.findFirst({
    where: {
      paymentId: payment.id,
      eventType: EscrowEventType.PLATFORM_FEE_CAPTURED,
    },
    select: {
      id: true,
    },
  });

  if (!feeEventExists) {
    await appendEscrowEvent(client, {
      paymentId: payment.id,
      bookingId,
      eventType: EscrowEventType.PLATFORM_FEE_CAPTURED,
      amountCents: payment.platformFeeAmountCents,
      note: "Platform fee backfilled from completed booking state.",
    });
  }
}

export async function backfillEscrowPayments(client: PrismaClient) {
  const bookings = await client.booking.findMany({
    include: {
      payment: true,
      tokens: {
        select: {
          currentRateCents: true,
        },
      },
    },
  });

  for (const booking of bookings) {
    const amountCents = inferBookingAmountCents(booking);
    const payment =
      booking.payment ??
      (await createEscrowPaymentForBooking(client, {
        bookingId: booking.id,
        amountCents,
      }));

    if (booking.status === BookingStatus.COMPLETED) {
      await ensureReleasedStateForCompletedBooking(client, payment, booking.id);
    }
  }
}
