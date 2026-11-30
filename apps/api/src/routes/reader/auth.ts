import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { OtpRequestSchema, OtpVerifySchema } from "@devotional/types";

const DEV_OTP = "123456";

export async function readerAuthRoutes(app: FastifyInstance) {
  /** POST /v1/auth/otp/request */
  app.post("/otp/request", {
    schema: { body: OtpRequestSchema },
  }, async (req, reply) => {
    const { phone } = OtpRequestSchema.parse(req.body);
    // In production: validate phone with libphonenumber, hash, check rate limit, send SMS
    // In dev: always accept, log code
    app.log.info({ phone }, "OTP requested (dev mode — code is 123456)");
    return reply.status(202).send({ message: "Code sent" });
  });

  /** POST /v1/auth/otp/verify */
  app.post("/otp/verify", {
    schema: { body: OtpVerifySchema },
  }, async (req, reply) => {
    const { phone, code } = OtpVerifySchema.parse(req.body);

    const isDevMode = process.env["NODE_ENV"] !== "production";
    const isValid = isDevMode ? code === DEV_OTP : false; // Real check in Phase 1

    if (!isValid) {
      return reply.status(401).send({
        error: { code: "otp_invalid", message: "That code isn't right. Try again." },
      });
    }

    const accessToken = app.jwt.sign({ sub: "dev-reader-id", type: "reader" }, { expiresIn: "15m" });

    return reply.send({
      accessToken,
      isNew: true,
      hasProfile: false,
    });
  });

  /** POST /v1/auth/refresh */
  app.post("/refresh", async (_req, reply) => {
    return reply.status(501).send({ error: { code: "not_implemented", message: "Phase 1" } });
  });

  /** POST /v1/auth/sign-out */
  app.post("/sign-out", async (_req, reply) => {
    return reply.send({ ok: true });
  });
}
