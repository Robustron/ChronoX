import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAccount, createDemoProviderSession, createDemoSeekerSession } from "@/server/account-service";
import { clearDemoSession, getDemoSession, setDemoSession } from "@/lib/demo-session-server";

const demoSessionSchema = z
  .object({
    mode: z.literal("demo"),
    role: z.enum(["SEEKER", "PROVIDER"]),
    providerId: z.string().min(1).optional(),
  })
  .superRefine((value, context) => {
    if (value.role === "PROVIDER" && !value.providerId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provider selection is required for demo provider access.",
        path: ["providerId"],
      });
    }
  });

const signInSessionSchema = z.object({
  mode: z.literal("sign-in"),
  email: z.string().email(),
  password: z.string().min(8),
});

const sessionInputSchema = z.union([demoSessionSchema, signInSessionSchema]);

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
    return error.issues[0]?.message ?? "Please review the sign-in details and try again.";
  }

  return error instanceof Error ? error.message : "Unable to create session.";
}

export async function GET() {
  const session = await getDemoSession();
  return NextResponse.json(session);
}

export async function POST(request: Request) {
  try {
    const payload = sessionInputSchema.parse(await request.json());

    const session =
      payload.mode === "sign-in"
        ? await authenticateAccount(payload.email, payload.password)
        : payload.role === "SEEKER"
          ? await createDemoSeekerSession()
          : await createDemoProviderSession(payload.providerId ?? "");

    await setDemoSession(session);

    return NextResponse.json({
      session,
      redirectTo: toPortalPath(session),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: toErrorMessage(error),
      },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  await clearDemoSession();
  return NextResponse.json({ ok: true });
}
