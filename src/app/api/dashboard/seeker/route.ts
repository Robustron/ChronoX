import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { getSeekerSummary } from "../../../../server/queries";

export async function GET() {
  const session = await requireDemoSession("SEEKER");
  if (!session?.seekerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const summary = await getSeekerSummary(session.seekerId);

  if (!summary) {
    return NextResponse.json({ error: "Seeker not found." }, { status: 404 });
  }

  return NextResponse.json(summary);
}
