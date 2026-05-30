import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { DemoSession, DemoSessionRole } from "../types/domain";
import {
  DEMO_SESSION_COOKIE,
  DEMO_SESSION_MAX_AGE_SECONDS,
  DEMO_SESSION_VERSION,
  encodeDemoSessionPayload,
  parseDemoSessionValue,
} from "./demo-session";

function getSessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SESSION_SECRET must be set in production.");
  }

  return "chronox-local-dev-secret";
}

function signPayload(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function verifySignedSessionValue(value?: string | null) {
  if (!value) {
    return null;
  }

  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== DEMO_SESSION_VERSION) {
    return parseDemoSessionValue(value);
  }

  const payload = parts[1];
  const signature = parts[2];
  const expectedSignature = signPayload(payload);

  if (signature.length !== expectedSignature.length) {
    return null;
  }

  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return null;
  }

  return parseDemoSessionValue(value);
}

export async function getDemoSession() {
  const cookieStore = await cookies();
  return verifySignedSessionValue(cookieStore.get(DEMO_SESSION_COOKIE)?.value ?? null);
}

export async function setDemoSession(session: DemoSession) {
  const cookieStore = await cookies();
  const payload = encodeDemoSessionPayload(session);
  const value = `${DEMO_SESSION_VERSION}.${payload}.${signPayload(payload)}`;

  cookieStore.set(DEMO_SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEMO_SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearDemoSession() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);
}

export async function requireDemoSession(role?: DemoSessionRole) {
  const session = await getDemoSession();
  if (!session) {
    return null;
  }

  if (role && session.role !== role) {
    return null;
  }

  return session;
}
