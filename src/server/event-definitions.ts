import type { FocusLabel, PaymentStatus, TokenChainStatus, TokenStatus } from "../types/domain";

export type SimulationMode = "production" | "demo";

export interface BaselineBiometricProfile {
  sleepScore: number;
  heartRate: number;
  heartRateVariability: number;
  exerciseScore: number;
  screenTimeHours: number;
  sleepHours: number;
}

export interface ProviderBiometricUpdatedPayload {
  providerId: string;
  providerName: string;
  mode: SimulationMode;
  focusScore: number;
  focusLabel: FocusLabel;
  currentRateCents: number;
  previousRateCents: number;
  biometrics: BaselineBiometricProfile;
  baseline: BaselineBiometricProfile;
  activeTokenCount: number;
}

export interface ProviderRateUpdatedPayload {
  providerId: string;
  providerName: string;
  mode: SimulationMode;
  focusScore: number;
  focusLabel: FocusLabel;
  currentRateCents: number;
  previousRateCents: number;
  deltaPercent: number;
}

export interface ProviderTokensUpdatedPayload {
  providerId: string;
  providerName: string;
  activeTokenCount: number;
  nextActiveTokenStart: string | null;
  statuses: TokenStatus[];
  chainStatuses: TokenChainStatus[];
}

export interface SimulationTickPayload {
  mode: SimulationMode;
  intervalSeconds: number;
  providerIds: string[];
  occurredAt: string;
}

export interface BookingLifecyclePayload {
  bookingId?: string | null;
  providerId: string;
  occurredAt: string;
}

export interface ReviewCreatedPayload {
  bookingId: string;
  providerId: string;
  occurredAt: string;
}

export interface TokenBlockchainStatusChangedPayload {
  providerId: string;
  bookingId: string | null;
  tokenIds: string[];
  chainStatus: TokenChainStatus;
  occurredAt: string;
}

export interface PaymentEscrowUpdatedPayload {
  bookingId: string;
  providerId: string;
  status: PaymentStatus;
  occurredAt: string;
}

export type ChronoxRealtimeMessage =
  | {
      type: "provider.biometric.updated";
      payload: ProviderBiometricUpdatedPayload;
    }
  | {
      type: "provider.rate.updated";
      payload: ProviderRateUpdatedPayload;
    }
  | {
      type: "provider.tokens.updated";
      payload: ProviderTokensUpdatedPayload;
    }
  | {
      type: "simulator.tick.completed";
      payload: SimulationTickPayload;
    }
  | {
      type: "booking.requested" | "booking.accepted" | "booking.completed" | "provider.profile.updated";
      payload: BookingLifecyclePayload;
    }
  | {
      type: "review.created";
      payload: ReviewCreatedPayload;
    }
  | {
      type: "token.blockchain.status.changed";
      payload: TokenBlockchainStatusChangedPayload;
    }
  | {
      type: "payment.escrow.updated";
      payload: PaymentEscrowUpdatedPayload;
    };
