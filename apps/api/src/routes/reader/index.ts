import type { FastifyInstance } from "fastify";

export async function readerRoutes(app: FastifyInstance) {
  /** GET /v1/today */
  app.get("/today", async (_req, reply) => {
    // Phase 1: return a stub today response with sample data
    return reply.send({
      devotional: null,
      readState: { isRead: false, readAt: null, source: null },
      streak: {
        current: 0, longest: 0, startedOn: null,
        graceUsedThisWeek: false, graceUsedOn: null,
        thisWeek: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() - (new Date().getDay() - i) * 86400000).toISOString().slice(0, 10),
          dayOfWeek: i,
          status: "none",
        })),
        status: "new",
      },
      localDate: new Date().toISOString().slice(0, 10),
    });
  });

  /** GET /v1/devotionals */
  app.get("/devotionals", async (_req, reply) => reply.send([]));

  /** GET /v1/devotionals/search */
  app.get("/devotionals/search", async (_req, reply) => reply.send([]));

  /** GET /v1/devotionals/:date */
  app.get("/devotionals/:date", async (_req, reply) =>
    reply.status(404).send({ error: { code: "not_found", message: "Not found" } }));

  /** POST /v1/reads */
  app.post("/reads", async (_req, reply) => reply.status(201).send({ ok: true }));

  /** GET /v1/streak */
  app.get("/streak", async (_req, reply) => reply.send({
    current: 0, longest: 0, startedOn: null,
    graceUsedThisWeek: false, graceUsedOn: null,
    thisWeek: [], status: "new",
  }));

  /** GET /v1/me */
  app.get("/me", async (_req, reply) => reply.send({
    id: "dev-reader-id",
    timezone: "Africa/Lagos",
    readingLang: "en",
    listeningLang: "en",
    reminderEnabled: false,
    appearance: "system",
    textSize: "standard",
  }));

  /** PATCH /v1/me */
  app.patch("/me", async (_req, reply) => reply.send({ ok: true }));

  /** GET /v1/bookmarks */
  app.get("/bookmarks", async (_req, reply) => reply.send([]));

  /** PUT /v1/bookmarks/:id */
  app.put("/bookmarks/:devotionalId", async (_req, reply) => reply.status(201).send({ ok: true }));

  /** DELETE /v1/bookmarks/:id */
  app.delete("/bookmarks/:devotionalId", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/shares */
  app.post("/shares", async (_req, reply) => reply.send({
    id: "dev-share-id",
    url: `${process.env["PUBLIC_URL"] ?? "http://localhost:5173"}/s/dev-share-id`,
  }));

  /** POST /v1/share-events */
  app.post("/share-events", async (_req, reply) => reply.status(201).send({ ok: true }));

  /** GET /v1/languages/availability */
  app.get("/languages/availability", async (_req, reply) => reply.send({ en: true }));

  /** POST /v1/push/subscribe */
  app.post("/push/subscribe", async (_req, reply) => reply.status(201).send({ ok: true }));

  /** DELETE /v1/push/subscribe */
  app.delete("/push/subscribe", async (_req, reply) => reply.send({ ok: true }));

  /** POST /v1/me/delete/request */
  app.post("/me/delete/request", async (_req, reply) => reply.status(202).send({ ok: true }));

  /** POST /v1/me/delete/confirm */
  app.post("/me/delete/confirm", async (_req, reply) => reply.send({ ok: true }));
}
