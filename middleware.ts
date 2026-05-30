import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  DEMO_SESSION_VERSION,
  parseDemoSessionValue,
} from "./src/lib/demo-session";

function getPortalHome(session: ReturnType<typeof parseDemoSessionValue>) {
  if (!session) {
    return "/auth";
  }

  if (session.role === "PROVIDER") {
    return "/provider";
  }

  return "/seeker";
}

function getSessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (secret) {
    return secret;
  }

  return "chronox-local-dev-secret";
}

function toBase64Url(buffer: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

async function verifySession(value?: string | null) {
  if (!value) {
    return null;
  }

  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== DEMO_SESSION_VERSION) {
    return parseDemoSessionValue(value);
  }

  const payload = parts[1];
  const signature = parts[2];
  const secret = getSessionSecret();

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signedBuffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  const expectedSignature = toBase64Url(signedBuffer);

  if (signature !== expectedSignature) {
    return null;
  }

  return parseDemoSessionValue(value);
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(DEMO_SESSION_COOKIE)?.value ?? null);

  if (pathname === "/auth") {
    if (session) {
      return NextResponse.redirect(new URL(getPortalHome(session), request.url));
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/seeker")) {
    if (!session || session.role !== "SEEKER") {
      const redirectUrl = new URL("/auth", request.url);
      redirectUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(redirectUrl);
    }
  }

  if (pathname.startsWith("/provider")) {
    if (!session || session.role !== "PROVIDER") {
      const redirectUrl = new URL("/auth", request.url);
      redirectUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/auth", "/seeker/:path*", "/provider/:path*"],
};
