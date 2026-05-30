import type { DemoSession } from "../types/domain";

export const DEMO_SESSION_COOKIE = "chronox_auth_session";
export const DEMO_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
export const DEMO_SESSION_VERSION = "v1";

function isValidRole(role: DemoSession["role"]) {
  return role === "SEEKER" || role === "PROVIDER";
}

export function encodeDemoSessionPayload(session: DemoSession) {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

export function serializeDemoSessionValue(session: DemoSession) {
  return `${DEMO_SESSION_VERSION}.${encodeDemoSessionPayload(session)}.unsigned`;
}

export function parseDemoSessionValue(value?: string | null): DemoSession | null {
  if (!value) {
    return null;
  }

  try {
    const parts = value.split(".");
    if (parts.length === 3 && parts[0] === DEMO_SESSION_VERSION) {
      const parsed = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as DemoSession;
      return isValidRole(parsed.role) ? parsed : null;
    }

    const parsed = JSON.parse(decodeURIComponent(value)) as DemoSession;
    return isValidRole(parsed.role) ? parsed : null;
  } catch {
    return null;
  }
}
