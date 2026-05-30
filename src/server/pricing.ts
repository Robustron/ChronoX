export function computeDynamicRate({
  baseRateCents,
  focusScore,
  demandIndex,
  reputationFactor,
}: {
  baseRateCents: number;
  focusScore: number;
  demandIndex: number;
  reputationFactor: number;
}) {
  const focusMultiplier = 0.8 + focusScore / 200;
  const demandMultiplier = Math.max(0.94, Math.min(1.24, demandIndex));
  const reputationMultiplier = Math.max(0.96, Math.min(1.2, reputationFactor));

  return Math.round(
    baseRateCents * focusMultiplier * demandMultiplier * reputationMultiplier,
  );
}

export function computeRateChange(currentRateCents: number, previousRateCents: number) {
  if (previousRateCents === 0) {
    return 0;
  }

  return ((currentRateCents - previousRateCents) / previousRateCents) * 100;
}

export function computeQuarterHourCharge(hourlyRateCents: number, slotCount: number) {
  return Math.round((hourlyRateCents / 4) * slotCount);
}

export const PLATFORM_FEE_BPS = Number(process.env.CRONOX_PLATFORM_FEE_BPS ?? 250) || 250;

export function computePlatformFee(amountCents: number, feeBps = PLATFORM_FEE_BPS) {
  return Math.round((amountCents * feeBps) / 10_000);
}

export function computeEscrowBreakdown(amountCents: number, feeBps = PLATFORM_FEE_BPS) {
  const platformFeeAmountCents = computePlatformFee(amountCents, feeBps);
  const providerPayoutCents = Math.max(0, amountCents - platformFeeAmountCents);

  return {
    subtotalAmountCents: amountCents,
    platformFeeBps: feeBps,
    platformFeeAmountCents,
    providerPayoutCents,
    escrowHeldAmountCents: amountCents,
  };
}
