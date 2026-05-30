import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { acceptBooking } from "../../../../../server/actions";

export async function POST(
  _request: Request,
  context: { params: Promise<{ bookingId: string }> },
) {
  const session = await requireDemoSession("PROVIDER");
  if (!session?.providerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { bookingId } = await context.params;
    const booking = await acceptBooking(bookingId, session.providerId);
    return NextResponse.json(booking);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to accept booking.",
      },
      { status: 400 },
    );
  }
}
