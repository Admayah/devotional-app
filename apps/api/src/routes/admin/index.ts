import type { FastifyInstance } from "fastify";

export async function adminRoutes(app: FastifyInstance) {
  /** GET /v1/admin/dashboard */
  app.get("/dashboard", async (_req, reply) => reply.send({
    today: null,
    next7Days: [],
    awaitingReview: [],
    coverage: { en: 0 },
  }));

  /** GET /v1/admin/devotionals */
  app.get("/devotionals", async (_req, reply) => reply.send({ data: [], total: 0, page: 1 }));

  /** POST /v1/admin/devotionals */
  app.post("/devotionals", async (_req, reply) => reply.status(201).send({ id: "new-dev-id" }));

  /** GET /v1/admin/devotionals/:id */
  app.get("/devotionals/:id", async (_req, reply) =>
    reply.status(404).send({ error: { code: "not_found", message: "Not found" } }));

  /** PATCH /v1/admin/devotionals/:id */
  app.patch("/devotionals/:id", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/admin/devotionals/:id/submit */
  app.post("/devotionals/:id/submit", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/admin/devotionals/:id/send-back */
  app.post("/devotionals/:id/send-back", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/admin/devotionals/:id/schedule */
  app.post("/devotionals/:id/schedule", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/admin/devotionals/:id/unschedule */
  app.post("/devotionals/:id/unschedule", async (_req, reply) => reply.send({ ok: true }));

  /** GET /v1/admin/scripture/lookup */
  app.get("/scripture/lookup", async (req, reply) => {
    const { ref, translation } = req.query as { ref?: string; translation?: string };
    if (!ref) return reply.status(400).send({ error: { code: "missing_ref", message: "ref required" } });
    return reply.send({ ref, translation: translation ?? "KJV", verses: [], text: "" });
  });

  /** GET/PATCH /v1/admin/devotionals/:id/versions/:lang */
  app.get("/devotionals/:id/versions/:lang", async (_req, reply) => reply.send(null));
  app.patch("/devotionals/:id/versions/:lang", async (_req, reply) => reply.send({ ok: true }));

  /** Staff team routes */
  app.get("/team", async (_req, reply) => reply.send([]));
  app.patch("/team/:id", async (_req, reply) => reply.send({ ok: true }));
  app.post("/team/:id/deactivate", async (_req, reply) => reply.send({ ok: true }));
  app.post("/team/:id/reactivate", async (_req, reply) => reply.send({ ok: true }));

  /** GET /v1/admin/voices */
  app.get("/voices", async (_req, reply) => reply.send([]));

  /** GET/POST/DELETE /v1/admin/pronunciations */
  app.get("/pronunciations", async (_req, reply) => reply.send([]));
  app.post("/pronunciations", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.delete("/pronunciations/:id", async (_req, reply) => reply.send({ ok: true }));

  /** CSV import */
  app.post("/imports", async (_req, reply) => reply.status(201).send({ id: "new-import-id", report: null }));
  app.post("/imports/:id/confirm", async (_req, reply) => reply.send({ ok: true }));

  /** Invites */
  app.post("/invites", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.post("/invites/:token/accept", async (_req, reply) => reply.send({ ok: true }));

  /** Revision history */
  app.get("/devotionals/:id/revisions", async (_req, reply) => reply.send([]));
  app.post("/revisions/:rid/restore", async (_req, reply) => reply.send({ ok: true }));

  /** Narration */
  app.post("/devotionals/:id/versions/:lang/narrate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/devotionals/:id/versions/:lang/translate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/devotionals/:id/versions/:lang/approve-text", async (_req, reply) => reply.send({ ok: true }));
  app.get("/tracks/:id", async (_req, reply) => reply.status(404).send({ error: { code: "not_found", message: "Not found" } }));
  app.patch("/tracks/:id/lines/:lineId", async (_req, reply) => reply.send({ ok: true }));
  app.post("/tracks/:id/lines/:lineId/regenerate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/tracks/:id/lines/:lineId/recording", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/tracks/:id/approve", async (_req, reply) => reply.send({ ok: true }));
}
