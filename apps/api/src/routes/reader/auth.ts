import type { FastifyInstance, FastifyReply } from "fastify";
import { randomUUID } from "node:crypto";
import { eq, and, gt, isNull } from "drizzle-orm";
import { OtpRequestSchema, OtpVerifySchema } from "@devotional/types";
import { db } from "../../db/index.js";
import { readers, otpChallenges, readerSessions } from "../../db/schema.js";
import { hashPhone, hashOtp, hashToken, generateOtp, safeEqual } from "../../lib/crypto.js";
import { normalizePhone, guessCountry } from "../../lib/phone.js";
import { createSmsAdapter } from "../../adapters/sms.js";

const IS_DEV = process.env["NODE_ENV"] !== "production";
const DEV_OTP = "123456";
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;
const APP_NAME = process.env["APP_NAME"] ?? "Daily Word";
const PUBLIC_URL = process.env["PUBLIC_URL"] ?? "http://localhost:5173";

const sms = createSmsAdapter();

export async function readerAuthRoutes(app: FastifyInstance) {
  /** POST /v1/auth/otp/request */
  app.post("/otp/request", {
    config: { rateLimit: { max: 5, timeWindow: "10 minutes" } },
    schema: { body: OtpRequestSchema },
  }, async (req, reply) => {
    const { phone: rawPhone, purpose } = OtpRequestSchema.parse(req.body);

    let e164: string;
    try {
      e164 = normalizePhone(rawPhone);
    } catch {
      return reply.status(422).send({
        error: { code: "phone_invalid", message: "That phone number doesn't look right." },
      });
    }

    const phoneHash = hashPhone(e164);
    const code = IS_DEV ? DEV_OTP : generateOtp();
    const codeHash = hashOtp(code);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await db.insert(otpChallenges).values({
      phoneHash,
      codeHash,
      purpose,
      expiresAt,
    });

    await sms.sendOtp(e164, code, APP_NAME, new URL(PUBLIC_URL).hostname);

    return reply.status(202).send({ message: "Code sent" });
  });

  /** POST /v1/auth/otp/verify */
  app.post("/otp/verify", {
    config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },
    schema: { body: OtpVerifySchema },
  }, async (req, reply) => {
    const { phone: rawPhone, code, deviceLabel } = OtpVerifySchema.parse(req.body);

    let e164: string;
    try {
      e164 = normalizePhone(rawPhone);
    } catch {
      return reply.status(422).send({
        error: { code: "phone_invalid", message: "That phone number doesn't look right." },
      });
    }

    const phoneHash = hashPhone(e164);

    // In dev mode bypass DB lookup and always accept 123456
    if (IS_DEV && code === DEV_OTP) {
      return _issueTokens(app, reply, phoneHash, e164, deviceLabel);
    }

    const challenge = await db.query.otpChallenges.findFirst({
      where: and(
        eq(otpChallenges.phoneHash, phoneHash),
        eq(otpChallenges.purpose, "sign_in"),
        isNull(otpChallenges.consumedAt),
        gt(otpChallenges.expiresAt, new Date()),
      ),
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    } as Parameters<typeof db.query.otpChallenges.findFirst>[0]);

    if (!challenge) {
      return reply.status(401).send({
        error: { code: "otp_expired", message: "That code has expired. Request a new one." },
      });
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
      return reply.status(429).send({
        error: { code: "otp_locked", message: "Too many attempts. Request a new code." },
      });
    }

    const submittedHash = hashOtp(code);
    if (!safeEqual(submittedHash, challenge.codeHash)) {
      await db.update(otpChallenges)
        .set({ attempts: challenge.attempts + 1 })
        .where(eq(otpChallenges.id, challenge.id));

      return reply.status(401).send({
        error: { code: "otp_invalid", message: "That code isn't right. Try again." },
      });
    }

    await db.update(otpChallenges)
      .set({ consumedAt: new Date() })
      .where(eq(otpChallenges.id, challenge.id));

    return _issueTokens(app, reply, phoneHash, e164, deviceLabel);
  });

  /** POST /v1/auth/refresh */
  app.post("/refresh", async (req, reply) => {
    const refreshToken = req.cookies["rt"];
    if (!refreshToken) {
      return reply.status(401).send({ error: { code: "no_token", message: "No refresh token." } });
    }

    const tokenHash = hashToken(refreshToken);
    const session = await db.query.readerSessions.findFirst({
      where: and(
        eq(readerSessions.refreshTokenHash, tokenHash),
        isNull(readerSessions.revokedAt),
      ),
    });

    if (!session) {
      return reply.status(401).send({ error: { code: "session_invalid", message: "Session not found." } });
    }

    const accessToken = app.jwt.sign(
      { sub: session.readerId, type: "reader", sid: session.id },
      { expiresIn: "15m" },
    );

    await db.update(readerSessions)
      .set({ lastSeenAt: new Date() })
      .where(eq(readerSessions.id, session.id));

    return reply.send({ accessToken });
  });

  /** POST /v1/auth/sign-out */
  app.post("/sign-out", async (req, reply) => {
    const refreshToken = req.cookies["rt"];
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await db.update(readerSessions)
        .set({ revokedAt: new Date() })
        .where(eq(readerSessions.refreshTokenHash, tokenHash));
    }
    return reply
      .clearCookie("rt", { path: "/v1/auth/refresh" })
      .send({ ok: true });
  });
}

async function _issueTokens(
  app: FastifyInstance,
  reply: FastifyReply,
  phoneHash: string,
  e164: string,
  deviceLabel?: string,
) {
  // Find or create reader
  let reader = await db.query.readers.findFirst({
    where: eq(readers.phoneHash, phoneHash),
  });

  const isNew = !reader;
  if (!reader) {
    const country = guessCountry(e164);
    const [created] = await db.insert(readers).values({
      phoneHash,
      phoneEnc: e164, // Phase 2: encrypt at rest
      country,
    }).returning();
    reader = created!;
  }

  const readerId = reader.id;
  const refreshToken = randomUUID();
  const refreshTokenHash = hashToken(refreshToken);

  await db.insert(readerSessions).values({
    readerId,
    refreshTokenHash,
    deviceLabel: deviceLabel ?? null,
  });

  const accessToken = app.jwt.sign(
    { sub: readerId, type: "reader" },
    { expiresIn: "15m" },
  );

  reply.setCookie("rt", refreshToken, {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "strict",
    path: "/v1/auth/refresh",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });

  return reply.send({
    accessToken,
    isNew,
    hasProfile: !isNew,
  });
}
