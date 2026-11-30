export interface EmailAdapter {
  sendMagicLink(to: string, link: string, name?: string): Promise<void>;
  sendInvite(to: string, role: string, link: string): Promise<void>;
  sendSendback(to: string, devotionalTitle: string, note: string): Promise<void>;
}

export class FakeEmailAdapter implements EmailAdapter {
  async sendMagicLink(to: string, link: string): Promise<void> {
    console.log(`[FAKE EMAIL] Magic link to ${to}: ${link}`);
  }
  async sendInvite(to: string, role: string, link: string): Promise<void> {
    console.log(`[FAKE EMAIL] Invite to ${to} as ${role}: ${link}`);
  }
  async sendSendback(to: string, title: string, note: string): Promise<void> {
    console.log(`[FAKE EMAIL] Send-back to ${to} for "${title}": ${note}`);
  }
}

export function createEmailAdapter(): EmailAdapter {
  const provider = process.env["EMAIL_PROVIDER"] ?? "fake";
  if (provider === "fake") return new FakeEmailAdapter();
  throw new Error(`Unknown email provider: ${provider}`);
}
