import { parsePhoneNumber, isValidPhoneNumber } from "libphonenumber-js";

export function normalizePhone(raw: string): string {
  if (!isValidPhoneNumber(raw)) {
    throw new Error("Invalid phone number");
  }
  return parsePhoneNumber(raw).format("E.164");
}

export function guessCountry(e164: string): string | null {
  try {
    const parsed = parsePhoneNumber(e164);
    return parsed.country ?? null;
  } catch {
    return null;
  }
}
