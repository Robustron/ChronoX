export type FocusLabel = "Low Focus" | "Stable" | "High Focus" | "Peak Flow";
export type TokenStatus = "ACTIVE" | "BOOKED" | "COMPLETED" | "EXPIRED";
export type TokenStandard = "ERC1155";
export type TokenChainStatus = "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
export type TokenLedgerEventType = "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED";
export type DemoSessionRole = "SEEKER" | "PROVIDER";
export type PaymentGateway = "RAZORPAY_SIMULATED";
export type PaymentStatus =
  | "ORDER_CREATED"
  | "HELD_IN_ESCROW"
  | "RELEASED_TO_PROVIDER"
  | "REFUNDED"
  | "FAILED";
export type EscrowEventType =
  | "ORDER_CREATED"
  | "FUNDS_CAPTURED"
  | "HELD_IN_ESCROW"
  | "PAYOUT_RELEASED"
  | "PLATFORM_FEE_CAPTURED"
  | "REFUND_ISSUED";
export type BookingStatus =
  | "PENDING"
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface BiometricSnapshot {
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
  updatedAt: string;
}

export interface RatePoint {
  timestamp: string;
  dynamicRateCents: number;
  focusScore: number;
}

export interface ReviewRecord {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  seekerName: string;
}

export interface ChainActivityRecord {
  id: string;
  tokenId: string;
  bookingId?: string | null;
  eventType: TokenLedgerEventType;
  chainStatus: TokenChainStatus;
  txHash: string | null;
  createdAt: string;
  tokenSlotStart: string;
  tokenSlotEnd: string;
  providerName?: string;
  seekerName?: string;
}

export interface EscrowEventRecord {
  id: string;
  eventType: EscrowEventType;
  amountCents: number;
  note?: string | null;
  createdAt: string;
}

export interface BookingPaymentRecord {
  id: string;
  gateway: PaymentGateway;
  currencyCode: string;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  subtotalAmountCents: number;
  platformFeeBps: number;
  platformFeeAmountCents: number;
  providerPayoutCents: number;
  escrowHeldAmountCents: number;
  status: PaymentStatus;
  heldAt?: string | null;
  releasedAt?: string | null;
  refundedAt?: string | null;
  events: EscrowEventRecord[];
}

export interface ProviderCardModel {
  id: string;
  name: string;
  title: string;
  category: string;
  expertiseTags: string[];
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
  biometrics: BiometricSnapshot;
  activeTokenCount: number;
  rateTrend: number;
  reviews: ReviewRecord[];
  rateHistory: RatePoint[];
}

export interface TimeTokenModel {
  id: string;
  providerId: string;
  slotStart: string;
  slotEnd: string;
  durationMinutes: number;
  focusScoreSnapshot: number;
  currentRateCents: number;
  status: TokenStatus;
  blockchain: {
    tokenStandard: TokenStandard;
    chainStatus: TokenChainStatus;
    chainId: number | null;
    contractAddress: string | null;
    onchainTokenId: string | null;
    metadataUri: string | null;
    reservationHash: string | null;
    explorerUrl: string | null;
  };
  ledgerEvents: ChainActivityRecord[];
}

export interface BookingModel {
  id: string;
  providerId: string;
  providerName: string;
  providerTitle: string;
  seekerId: string;
  seekerName: string;
  serviceCategory: string;
  status: BookingStatus;
  requestedAt: string;
  acceptedAt?: string | null;
  completedAt?: string | null;
  slotStart: string;
  slotEnd: string;
  slotCount: number;
  durationMinutes: number;
  requestedRateCents: number;
  finalChargedAmountCents?: number | null;
  payment?: BookingPaymentRecord | null;
  review?: ReviewRecord | null;
}

export interface SeekerSummary {
  id: string;
  name: string;
  email: string;
  savedProviderIds: string[];
  activeBookings: BookingModel[];
  completedBookings: BookingModel[];
  reviewHistory: ReviewRecord[];
  chainActivity: ChainActivityRecord[];
}

export interface ProviderDashboardModel extends ProviderCardModel {
  tokens: TimeTokenModel[];
  pendingBookings: BookingModel[];
  activeBookings: BookingModel[];
  completedBookings: BookingModel[];
  chainActivity: ChainActivityRecord[];
}

export interface DemoSession {
  role: DemoSessionRole;
  accountId: string;
  email: string;
  createdAt: string;
  isDemo: boolean;
  seekerId?: string;
  seekerName?: string;
  providerId?: string;
  providerName?: string;
}

export interface DemoContext {
  seekerId: string;
  seekerName: string;
  session: DemoSession | null;
  providerOptions: Array<{
    id: string;
    name: string;
    title: string;
  }>;
  defaultProviderId: string;
  simulationIntervalSeconds: number;
}
