export interface SmsAdapter {
  sendOtp(phone: string, code: string, appName: string, domain: string): Promise<void>;
}

/** Fake SMS adapter for local dev — logs the OTP and always "sends" 123456. */
export class FakeSmsAdapter implements SmsAdapter {
  async sendOtp(phone: string, code: string): Promise<void> {
    console.log(`[FAKE SMS] OTP for ${phone}: ${code} (dev code is always 123456)`);
  }
}

export function createSmsAdapter(): SmsAdapter {
  const provider = process.env["SMS_PROVIDER"] ?? "fake";
  if (provider === "fake") return new FakeSmsAdapter();
  throw new Error(`Unknown SMS provider: ${provider}. Implement adapter in src/adapters/sms.ts`);
}
