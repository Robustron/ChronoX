import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, expectedKey] = storedHash.split(":");
  if (!salt || !expectedKey) {
    return false;
  }

  const actualKey = scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqual(Buffer.from(actualKey, "hex"), Buffer.from(expectedKey, "hex"));
}
