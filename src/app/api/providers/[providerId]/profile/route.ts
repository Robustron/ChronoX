import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { updateProviderProfile } from "../../../../../server/actions";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ providerId: string }> },
) {
  const session = await requireDemoSession("PROVIDER");
  if (!session?.providerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = await request.json();
    const { providerId } = await context.params;
    const provider = await updateProviderProfile(providerId, payload, session.providerId);
    return NextResponse.json(provider);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to update provider profile.",
      },
      { status: 400 },
    );
  }
}
