import { createHash, randomUUID } from "node:crypto";
import { TokenChainStatus, TokenLedgerEventType, TokenStandard, TokenStatus } from "@prisma/client";
import { getPublicBlockchainConfig } from "@/lib/blockchain-config";

export interface TokenProjectionInput {
  tokenId: string;
  providerId: string;
  providerName: string;
  providerTitle: string;
  providerCategory: string;
  slotStart: Date;
  slotEnd: Date;
  durationMinutes: number;
  focusScoreSnapshot: number;
  currentRateCents: number;
  status: TokenStatus;
  chainStatus?: TokenChainStatus;
}

export interface ReservationHashInput {
  tokenId: string;
  bookingId: string;
  seekerId: string;
  providerId: string;
}

function getAppOrigin(origin?: string) {
  const fallbackOrigin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!origin) {
    return fallbackOrigin;
  }

  try {
    const parsed = new URL(origin);
    if (parsed.hostname === "0.0.0.0") {
      return fallbackOrigin;
    }
    return parsed.origin;
  } catch {
    return fallbackOrigin;
  }
}

function toHexDigest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function deriveOnchainTokenId(providerId: string, slotStart: Date) {
  const digest = toHexDigest(`${providerId}:${slotStart.toISOString()}`);
  return BigInt(`0x${digest}`).toString(10);
}

export function buildTokenMetadataUri(tokenId: string, origin?: string) {
  return `${getAppOrigin(origin)}/api/tokens/${tokenId}/metadata`;
}

export function buildTokenImageUri(tokenId: string, origin?: string) {
  return `${getAppOrigin(origin)}/api/tokens/${tokenId}/image`;
}

export function buildReservationHash(input: ReservationHashInput) {
  return `0x${toHexDigest(
    [input.tokenId, input.bookingId, input.seekerId, input.providerId].join(":"),
  )}`;
}

export function buildSimulatedTxHash(input: {
  tokenId: string;
  bookingId?: string | null;
  eventType: TokenLedgerEventType;
  entropy?: string;
}) {
  return `0x${toHexDigest(
    [input.eventType, input.tokenId, input.bookingId ?? "", input.entropy ?? randomUUID()].join(":"),
  )}`;
}

export function buildTokenMetadata(input: TokenProjectionInput, origin?: string) {
  const config = getPublicBlockchainConfig();
  const onchainTokenId = deriveOnchainTokenId(input.providerId, input.slotStart);

  return {
    name: `${input.providerName} - ${input.slotStart.toISOString()}`,
    description:
      "CronoX time token representing the next premium 15-minute expert slot, priced on the provider's current focus state.",
    external_url: `${getAppOrigin(origin)}/seeker/providers/${input.providerId}`,
    image: buildTokenImageUri(input.tokenId, origin),
    animation_url: null,
    background_color: "070b14",
    attributes: [
      { trait_type: "Provider", value: input.providerName },
      { trait_type: "Provider Title", value: input.providerTitle },
      { trait_type: "Category", value: input.providerCategory },
      { trait_type: "Duration Minutes", value: input.durationMinutes, display_type: "number" },
      { trait_type: "Focus Score", value: input.focusScoreSnapshot, display_type: "number" },
      { trait_type: "Hourly Rate Cents", value: input.currentRateCents, display_type: "number" },
      { trait_type: "Booking Status", value: input.status },
      { trait_type: "Chain Status", value: input.chainStatus ?? TokenChainStatus.PREPARED },
      { trait_type: "Network", value: config.chainName },
      { trait_type: "Token Standard", value: TokenStandard.ERC1155 },
    ],
    properties: {
      tokenId: input.tokenId,
      onchainTokenId,
      providerId: input.providerId,
      slotStart: input.slotStart.toISOString(),
      slotEnd: input.slotEnd.toISOString(),
      durationMinutes: input.durationMinutes,
      focusScoreSnapshot: input.focusScoreSnapshot,
      currentRateCents: input.currentRateCents,
      status: input.status,
      chainStatus: input.chainStatus ?? TokenChainStatus.PREPARED,
      tokenStandard: TokenStandard.ERC1155,
      chainId: config.chainId,
      contractAddress: config.contractAddress,
    },
  };
}

export function buildPreparedTokenProjection(input: TokenProjectionInput, origin?: string) {
  const config = getPublicBlockchainConfig();
  const onchainTokenId = deriveOnchainTokenId(input.providerId, input.slotStart);
  const metadataUri = buildTokenMetadataUri(input.tokenId, origin);
  const metadata = buildTokenMetadata(input, origin);

  return {
    tokenStandard: TokenStandard.ERC1155,
    chainStatus: input.chainStatus ?? TokenChainStatus.PREPARED,
    chainId: config.chainId,
    contractAddress: config.contractAddress,
    onchainTokenId,
    metadataUri,
    metadataJson: JSON.stringify(metadata),
  };
}

export function createLedgerEvent(params: {
  tokenId: string;
  bookingId?: string | null;
  eventType: TokenLedgerEventType;
  chainStatus: TokenChainStatus;
  payload: Record<string, unknown>;
}) {
  const id = `ledger-${randomUUID()}`;

  return {
    id,
    tokenId: params.tokenId,
    bookingId: params.bookingId ?? null,
    eventType: params.eventType,
    chainStatus: params.chainStatus,
    txHash: buildSimulatedTxHash({
      tokenId: params.tokenId,
      bookingId: params.bookingId,
      eventType: params.eventType,
      entropy: id,
    }),
    payloadJson: JSON.stringify({
      ...params.payload,
      chainMode: "shadow",
      simulated: true,
    }),
  };
}
