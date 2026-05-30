import { NextResponse } from "next/server";
import { getPublicBlockchainConfig } from "@/lib/blockchain-config";
import { chronoxTimeTokenAbi } from "@/lib/blockchain/cronox-time-token-abi";

export async function GET() {
  return NextResponse.json({
    ...getPublicBlockchainConfig(),
    abi: chronoxTimeTokenAbi,
  });
}
