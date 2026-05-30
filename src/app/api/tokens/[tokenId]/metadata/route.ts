import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildTokenMetadata } from "@/server/blockchain/token-projection";

export async function GET(
  request: Request,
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

  const origin = new URL(request.url).origin;
  const metadata = buildTokenMetadata(
    {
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
      chainStatus: token.chainStatus,
    },
    origin,
  );

  return NextResponse.json(metadata);
}
