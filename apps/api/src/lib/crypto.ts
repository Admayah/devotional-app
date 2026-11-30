import { createHmac, createHash, randomInt } from "node:crypto";

const HMAC_KEY = process.env["OTP_HMAC_KEY"] ?? "dev-hmac-key-change-in-production";
const PEPPER = process.env["PHONE_PEPPER"] ?? "dev-pepper-change-in-production";

/** Deterministic HMAC-SHA256 hex of a phone number for DB lookup (no PII in index). */
export function hashPhone(e164: string): string {
  return createHmac("sha256", PEPPER).update(e164).digest("hex");
}

/** HMAC-SHA256 hex of an OTP code for storage (never store plaintext). */
export function hashOtp(code: string): string {
  return createHmac("sha256", HMAC_KEY).update(code).digest("hex");
}

/** SHA-256 hex of a refresh token for DB lookup. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Generate a random 6-digit OTP. */
export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Constant-time string comparison to prevent timing attacks. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
