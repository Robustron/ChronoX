import { NextResponse } from "next/server";
import { getPublicBlockchainConfig } from "@/lib/blockchain-config";
import { chronoxTimeTokenAbi } from "@/lib/blockchain/cronox-time-token-abi";
import { prisma } from "@/lib/prisma";
import { buildTokenMetadataUri, deriveOnchainTokenId } from "@/server/blockchain/token-projection";

export async function GET(
  _request: Request,
  context: { params: Promise<{ tokenId: string }> },
) {
  const { tokenId } = await context.params;
  const token = await prisma.timeToken.findUnique({
    where: {
      id: tokenId,
    },
    include: {
      provider: {
        select: {
          id: true,
          name: true,
          title: true,
          category: true,
        },
      },
    },
  });

  if (!token) {
    return NextResponse.json({ error: "Token not found." }, { status: 404 });
  }

  const config = getPublicBlockchainConfig();
  const onchainTokenId = token.onchainTokenId ?? deriveOnchainTokenId(token.providerId, token.slotStart);
  const metadataUri = token.metadataUri ?? buildTokenMetadataUri(token.id);
  const reservationHash = token.reservationHash ?? null;

  return NextResponse.json({
    tokenId: token.id,
    providerId: token.providerId,
    providerName: token.provider.name,
    chainStatus: token.chainStatus,
    tokenStandard: token.tokenStandard,
    onchainTokenId,
    metadataUri,
    reservationHash,
    contract: config,
    abi: chronoxTimeTokenAbi,
    relayerPayloads: {
      mint: {
        method: "mintPreparedToken",
        args: [
          config.custodyAddress,
          onchainTokenId,
          Math.floor(token.slotStart.getTime() / 1000),
          Math.floor(token.slotEnd.getTime() / 1000),
          token.durationMinutes,
          token.focusScoreSnapshot,
          token.currentRateCents,
          metadataUri,
        ],
      },
      reserve: reservationHash
        ? {
            method: "reserveToken",
            args: [onchainTokenId, config.custodyAddress, reservationHash],
          }
        : null,
      consume:
        token.chainStatus === "CONSUMED"
          ? {
              method: "consumeToken",
              args: [onchainTokenId],
            }
          : null,
    },
  });
}
