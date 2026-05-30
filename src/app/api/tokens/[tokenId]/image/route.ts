import { prisma } from "@/lib/prisma";

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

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
          name: true,
          title: true,
          category: true,
        },
      },
    },
  });

  if (!token) {
    return new Response("Token not found.", { status: 404 });
  }

  const svg = `
    <svg width="1200" height="1200" viewBox="0 0 1200 1200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="1200" rx="48" fill="#050816"/>
      <rect x="40" y="40" width="1120" height="1120" rx="40" fill="url(#card)" stroke="rgba(255,255,255,0.12)"/>
      <circle cx="980" cy="240" r="220" fill="url(#glow)" fill-opacity="0.78"/>
      <circle cx="240" cy="1040" r="260" fill="url(#glowSecondary)" fill-opacity="0.42"/>
      <text x="104" y="168" fill="#9BA6BF" font-size="32" font-family="Arial, sans-serif" letter-spacing="4">CRONOX TIME TOKEN</text>
      <text x="104" y="280" fill="#FFFFFF" font-size="82" font-family="Arial, sans-serif" font-weight="700">${escapeXml(token.provider.name)}</text>
      <text x="104" y="348" fill="#C7D2E3" font-size="38" font-family="Arial, sans-serif">${escapeXml(token.provider.title)}</text>
      <text x="104" y="462" fill="#8FE9FF" font-size="34" font-family="Arial, sans-serif">${escapeXml(token.provider.category)}</text>
      <text x="104" y="608" fill="#9BA6BF" font-size="28" font-family="Arial, sans-serif">Slot Start</text>
      <text x="104" y="652" fill="#FFFFFF" font-size="42" font-family="Arial, sans-serif">${escapeXml(token.slotStart.toISOString())}</text>
      <text x="104" y="762" fill="#9BA6BF" font-size="28" font-family="Arial, sans-serif">Focus / Rate</text>
      <text x="104" y="806" fill="#FFFFFF" font-size="42" font-family="Arial, sans-serif">${token.focusScoreSnapshot} / ${token.currentRateCents}¢ hr</text>
      <text x="104" y="916" fill="#9BA6BF" font-size="28" font-family="Arial, sans-serif">State</text>
      <text x="104" y="960" fill="#FFFFFF" font-size="42" font-family="Arial, sans-serif">${token.chainStatus}</text>
      <defs>
        <linearGradient id="card" x1="80" y1="60" x2="1160" y2="1140" gradientUnits="userSpaceOnUse">
          <stop stop-color="#0E152B"/>
          <stop offset="0.52" stop-color="#111C37"/>
          <stop offset="1" stop-color="#07111F"/>
        </linearGradient>
        <radialGradient id="glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(980 240) rotate(90) scale(220)">
          <stop stop-color="#8B5CF6"/>
          <stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="glowSecondary" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(240 1040) rotate(90) scale(260)">
          <stop stop-color="#67E8F9"/>
          <stop offset="1" stop-color="#67E8F9" stop-opacity="0"/>
        </radialGradient>
      </defs>
    </svg>
  `.trim();

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=60",
    },
  });
}
