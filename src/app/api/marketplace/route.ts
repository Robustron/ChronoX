import { NextResponse } from "next/server";
import { getMarketplaceProviders } from "../../../server/queries";

export async function GET() {
  const providers = await getMarketplaceProviders();
  return NextResponse.json(providers);
}
