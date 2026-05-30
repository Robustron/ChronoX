import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { getProviderDashboard } from "../../../../server/queries";

export async function GET() {
  const session = await requireDemoSession("PROVIDER");
  if (!session?.providerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const dashboard = await getProviderDashboard(session.providerId);

  if (!dashboard) {
    return NextResponse.json({ error: "Provider not found." }, { status: 404 });
  }

  return NextResponse.json(dashboard);
}
