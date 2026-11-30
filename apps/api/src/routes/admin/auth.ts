import type { FastifyInstance } from "fastify";

export async function adminAuthRoutes(app: FastifyInstance) {
  /** POST /v1/admin/auth/magic-link */
  app.post("/magic-link", async (_req, reply) => {
    // Always 202 (don't reveal whether the email exists)
    return reply.status(202).send({ ok: true });
  });

  /** GET /v1/admin/auth/magic-link/verify */
  app.get("/magic-link/verify", async (req, reply) => {
    const { token } = req.query as { token?: string };
    if (!token) return reply.status(400).send({ error: { code: "missing_token", message: "Missing token" } });
    // Phase 1: validate token hash, sign session cookie
    return reply.redirect("/");
  });

  /** POST /v1/admin/auth/sign-out */
  app.post("/sign-out", async (_req, reply) => reply.send({ ok: true }));
}
