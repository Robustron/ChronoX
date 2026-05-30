import { NextResponse } from "next/server";
import { getProviderDetail } from "../../../../server/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ providerId: string }> },
) {
  const { providerId } = await context.params;
  const provider = await getProviderDetail(providerId);

  if (!provider) {
    return NextResponse.json({ error: "Provider not found." }, { status: 404 });
  }

  return NextResponse.json(provider);
}
