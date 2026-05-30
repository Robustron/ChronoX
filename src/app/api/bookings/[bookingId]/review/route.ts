import { NextResponse } from "next/server";
import { requireDemoSession } from "@/lib/demo-session-server";
import { submitReview } from "../../../../../server/actions";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookingId: string }> },
) {
  const session = await requireDemoSession("SEEKER");
  if (!session?.seekerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = await request.json();
    const { bookingId } = await context.params;
    const review = await submitReview(bookingId, payload, session.seekerId);
    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to submit review.",
      },
      { status: 400 },
    );
  }
}
