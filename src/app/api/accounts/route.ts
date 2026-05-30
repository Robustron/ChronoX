import { NextResponse } from "next/server";
import { z } from "zod";
import { setDemoSession } from "@/lib/demo-session-server";
import { registerProviderAccount, registerSeekerAccount } from "@/server/account-service";

const createAccountSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("SEEKER"),
    name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(10).max(72),
  }),
  z.object({
    role: z.literal("PROVIDER"),
    name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(10).max(72),
    title: z.string().trim().min(2).max(80),
    category: z.string().trim().min(2).max(80),
    expertiseTags: z.array(z.string().trim().min(1).max(40)).min(2).max(6),
    bio: z.string().trim().min(60).max(420),
    availabilitySummary: z.string().trim().min(8).max(80),
    baseRateCents: z.number().int().min(20000).max(200000),
  }),
]);

function toPortalPath(session: {
  role: "SEEKER" | "PROVIDER";
  providerId?: string;
}) {
  if (session.role === "PROVIDER") {
    return "/provider";
  }

  return "/seeker";
}

function toErrorMessage(error: unknown) {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "Please review the account form and try again.";
  }

  return error instanceof Error ? error.message : "Unable to create account.";
}

export async function POST(request: Request) {
  try {
    const payload = createAccountSchema.parse(await request.json());
    const session =
      payload.role === "SEEKER"
        ? await registerSeekerAccount(payload)
        : await registerProviderAccount(payload);

    await setDemoSession(session);

    return NextResponse.json(
      {
        session,
        redirectTo: toPortalPath(session),
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: toErrorMessage(error),
      },
      { status: 400 },
    );
  }
}
