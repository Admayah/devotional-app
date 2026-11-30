import type { FastifyInstance } from "fastify";
import { randomBytes } from "node:crypto";
import { eq, and, gt, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { staffUsers, staffMagicLinks } from "../../db/schema.js";
import { hashToken } from "../../lib/crypto.js";

const IS_DEV = process.env["NODE_ENV"] !== "production";
const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;
const BACKOFFICE_URL = process.env["BACKOFFICE_URL"] ?? "http://localhost:5174";

export async function adminAuthRoutes(app: FastifyInstance) {
  /** POST /v1/admin/auth/magic-link */
  app.post("/magic-link", async (req, reply) => {
    const body = req.body as { email?: string };
    const email = body.email?.toLowerCase().trim();
    if (!email) {
      return reply.status(400).send({ error: { code: "missing_email", message: "Email required." } });
    }

    let staff = await db.query.staffUsers.findFirst({ where: eq(staffUsers.email, email) });

    // Dev: auto-create admin user if none exists
    if (IS_DEV && !staff) {
      const name = email.split("@")[0] ?? "Dev Admin";
      const rows = await db.insert(staffUsers).values({ email, name, role: "admin", status: "active" }).returning();
      staff = rows[0] ?? undefined;
    }

    if (!staff || staff.status === "deactivated") {
      return reply.status(202).send({ ok: true });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS);

    await db.insert(staffMagicLinks).values({ staffId: staff.id, tokenHash, expiresAt });

    if (IS_DEV) {
      return reply.status(202).send({ ok: true, _devToken: token });
    }

    // Prod: send email here (mailer integration in Phase 3+)
    // await mailer.sendMagicLink(email, `${BACKOFFICE_URL}/magic-link?token=${token}`);
    app.log.info(`[magic-link] ${BACKOFFICE_URL}/magic-link?token=${token}`);
    return reply.status(202).send({ ok: true });
  });

  /** GET /v1/admin/auth/magic-link/verify */
  app.get("/magic-link/verify", async (req, reply) => {
    const { token } = req.query as { token?: string };
    if (!token) {
      return reply.status(400).send({ error: { code: "missing_token", message: "Token required." } });
    }

    const tokenHash = hashToken(token);
    const link = await db.query.staffMagicLinks.findFirst({
      where: and(
        eq(staffMagicLinks.tokenHash, tokenHash),
        isNull(staffMagicLinks.usedAt),
        gt(staffMagicLinks.expiresAt, new Date()),
      ),
    });

    if (!link) {
      return reply.status(400).send({ error: { code: "invalid_token", message: "Invalid or expired link." } });
    }

    await db.update(staffMagicLinks).set({ usedAt: new Date() }).where(eq(staffMagicLinks.id, link.id));

    const staff = await db.query.staffUsers.findFirst({ where: eq(staffUsers.id, link.staffId) });
    if (!staff || staff.status !== "active") {
      return reply.status(403).send({ error: { code: "inactive", message: "Account not active." } });
    }

    await db.update(staffUsers).set({ lastActiveAt: new Date() }).where(eq(staffUsers.id, staff.id));

    const jwt = await reply.jwtSign(
      { sub: staff.id, type: "admin", role: staff.role },
      { expiresIn: "7d" },
    );

    return reply.send({
      token: jwt,
      staff: { id: staff.id, email: staff.email, name: staff.name, role: staff.role },
    });
  });

  /** POST /v1/admin/auth/sign-out */
  app.post("/sign-out", async (_req, reply) => reply.send({ ok: true }));
}
