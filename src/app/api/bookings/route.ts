import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { createBooking } from "../../../server/actions";

export async function POST(request: Request) {
  const session = await requireDemoSession("SEEKER");
  if (!session?.seekerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = await request.json();
    const booking = await createBooking({
      ...payload,
      seekerId: session.seekerId,
    });
    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to create booking.",
      },
      { status: 400 },
    );
  }
}
