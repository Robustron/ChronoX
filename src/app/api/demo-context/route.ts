import { NextResponse } from "next/server";
import { getDemoSession } from "@/lib/demo-session-server";
import { getDemoContext } from "../../../server/queries";

export async function GET() {
  const session = await getDemoSession();
  const context = await getDemoContext(session);
  return NextResponse.json(context);
}
