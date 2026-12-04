const RESEND_API_KEY = process.env["RESEND_API_KEY"];
const FROM = process.env["EMAIL_FROM"] ?? "Daily Word <noreply@daily-word.app>";

async function send(to: string, subject: string, html: string): Promise<void> {
  if (!RESEND_API_KEY) {
    console.warn(`[mailer] RESEND_API_KEY not set — skipping email to ${to}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM, to: [to], subject, html }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend error ${res.status}: ${body}`);
  }
}

export const mailer = {
  sendMagicLink: (to: string, link: string) =>
    send(
      to,
      "Your Daily Word sign-in link",
      `<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 20px;color:#1a1209">
  <h2 style="font-size:1.3rem;margin-bottom:8px">Sign in to Daily Word</h2>
  <p style="color:#6b5744;margin-bottom:28px">Click the button below to sign in. This link expires in 15 minutes.</p>
  <a href="${link}" style="display:inline-block;background:#c1603a;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:0.95rem">Sign in →</a>
  <p style="margin-top:24px;font-size:0.8rem;color:#9a8775">Or copy this link: ${link}</p>
  <p style="margin-top:16px;font-size:0.75rem;color:#9a8775">If you didn't request this, you can ignore this email.</p>
</body>
</html>`,
    ),

  sendInvite: (to: string, role: string, link: string, inviterName?: string) =>
    send(
      to,
      "You've been invited to Daily Word",
      `<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 20px;color:#1a1209">
  <h2 style="font-size:1.3rem;margin-bottom:8px">You're invited to Daily Word</h2>
  <p style="color:#6b5744;margin-bottom:8px">
    ${inviterName ? `${inviterName} has invited you` : "You've been invited"} to join the Daily Word team as a <strong>${role}</strong>.
  </p>
  <p style="color:#6b5744;margin-bottom:28px">Click below to create your account. This invite expires in 7 days.</p>
  <a href="${link}" style="display:inline-block;background:#c1603a;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:0.95rem">Accept invite →</a>
  <p style="margin-top:24px;font-size:0.8rem;color:#9a8775">Or copy this link: ${link}</p>
  <p style="margin-top:16px;font-size:0.75rem;color:#9a8775">If you weren't expecting this invite, you can ignore this email.</p>
</body>
</html>`,
    ),
};
