import type { FastifyInstance } from "fastify";
import { eq, and, lte, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { CreateReadEventSchema } from "@devotional/types";
import { computeStreak } from "@devotional/streak";
import { db } from "../../db/index.js";
import { readers, devotionals, versions, readEvents, streakState } from "../../db/schema.js";
import { requireReader } from "../../plugins/requireReader.js";

export async function readerRoutes(app: FastifyInstance) {
  // All routes in this plugin require a valid reader JWT
  app.addHook("preHandler", requireReader);

  // ── Today ─────────────────────────────────────────────────────────────────

  app.get("/today", async (req, reply) => {
    const readerId = req.readerId;
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD in server tz

    // 1. Find today's scheduled devotional + reader's preferred language version
    const reader = await db.query.readers.findFirst({
      where: eq(readers.id, readerId),
    });
    const lang = reader?.readingLang ?? "en";

    const devotional = await db.query.devotionals.findFirst({
      where: and(
        eq(devotionals.date, today),
        eq(devotionals.status, "scheduled"),
      ),
      with: {
        versions: {
          where: (v, { eq: eqFn, or }) =>
            or(eqFn(v.lang, lang), eqFn(v.lang, "en")),
        },
      },
    });

    // 2. Check if already read today
    let isRead = false;
    let readAt: string | null = null;
    if (devotional) {
      const existing = await db.query.readEvents.findFirst({
        where: and(
          eq(readEvents.readerId, readerId),
          eq(readEvents.devotionalId, devotional.id),
        ),
      });
      if (existing) {
        isRead = true;
        readAt = existing.clientTime.toISOString();
      }
    }

    // 3. Compute streak
    const streak = await _getStreak(readerId, today);

    // 4. Format response
    let devotionalOut = null;
    if (devotional) {
      const v = devotional.versions.find((x) => x.lang === lang) ?? devotional.versions[0];
      if (v) {
        devotionalOut = {
          id: devotional.id,
          date: devotional.date,
          lang: v.lang,
          title: v.title,
          scriptureRef: v.scriptureRef,
          scriptureText: v.scriptureText,
          reflection: v.reflection,
          prayer: v.prayer,
          shareLine: v.shareLine,
        };
      }
    }

    return reply.send({
      devotional: devotionalOut,
      readState: { isRead, readAt, source: null },
      streak,
      localDate: today,
    });
  });

  // ── Devotional by date ────────────────────────────────────────────────────

  app.get("/devotionals/:date", async (req, reply) => {
    const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.params);
    const readerId = req.readerId;

    const reader = await db.query.readers.findFirst({ where: eq(readers.id, readerId) });
    const lang = reader?.readingLang ?? "en";

    const devotional = await db.query.devotionals.findFirst({
      where: and(
        eq(devotionals.date, date),
        eq(devotionals.status, "scheduled"),
      ),
      with: {
        versions: {
          where: (v, { eq: eqFn, or }) => or(eqFn(v.lang, lang), eqFn(v.lang, "en")),
        },
      },
    });

    if (!devotional) {
      return reply.status(404).send({ error: { code: "not_found", message: "No devotional for that date." } });
    }

    const v = devotional.versions.find((x) => x.lang === lang) ?? devotional.versions[0];
    if (!v) {
      return reply.status(404).send({ error: { code: "not_found", message: "No devotional for that date." } });
    }

    const existing = await db.query.readEvents.findFirst({
      where: and(eq(readEvents.readerId, readerId), eq(readEvents.devotionalId, devotional.id)),
    });

    return reply.send({
      id: devotional.id,
      date: devotional.date,
      lang: v.lang,
      title: v.title,
      scriptureRef: v.scriptureRef,
      scriptureText: v.scriptureText,
      reflection: v.reflection,
      prayer: v.prayer,
      shareLine: v.shareLine,
      isRead: !!existing,
    });
  });

  // ── Devotionals list ──────────────────────────────────────────────────────

  app.get("/devotionals", async (req, reply) => {
    const { limit = "20", before } = z.object({
      limit: z.string().optional(),
      before: z.string().optional(),
    }).parse(req.query);

    const rows = await db.query.devotionals.findMany({
      where: and(
        eq(devotionals.status, "scheduled"),
        before ? lte(devotionals.date, before) : undefined,
      ),
      limit: Math.min(Number(limit), 50),
      orderBy: [desc(devotionals.date)],
    });

    return reply.send(rows.map((d) => ({ id: d.id, date: d.date })));
  });

  app.get("/devotionals/search", async (_req, reply) => reply.send([]));

  // ── Reads ─────────────────────────────────────────────────────────────────

  app.post("/reads", {
    schema: { body: CreateReadEventSchema },
  }, async (req, reply) => {
    const readerId = req.readerId;
    const { devotionalId, localDate, clientTime, source } = CreateReadEventSchema.parse(req.body);

    // Idempotent — ignore if already recorded
    const existing = await db.query.readEvents.findFirst({
      where: and(eq(readEvents.readerId, readerId), eq(readEvents.devotionalId, devotionalId)),
    });

    if (!existing) {
      await db.insert(readEvents).values({
        readerId,
        devotionalId,
        localDate,
        clientTime: new Date(clientTime),
        source: source ?? "read",
      });
    }

    return reply.status(201).send({ ok: true });
  });

  // ── Streak ────────────────────────────────────────────────────────────────

  app.get("/streak", async (req, reply) => {
    const today = new Date().toISOString().slice(0, 10);
    return reply.send(await _getStreak(req.readerId, today));
  });

  // ── Profile ───────────────────────────────────────────────────────────────

  app.get("/me", async (req, reply) => {
    const reader = await db.query.readers.findFirst({
      where: eq(readers.id, req.readerId),
    });
    if (!reader) return reply.status(404).send({ error: { code: "not_found", message: "Reader not found." } });

    return reply.send({
      id: reader.id,
      country: reader.country,
      timezone: reader.timezone,
      readingLang: reader.readingLang,
      listeningLang: reader.listeningLang,
      reminderEnabled: reader.reminderEnabled,
      reminderTime: reader.reminderTime ?? undefined,
      appearance: reader.appearance,
      textSize: reader.textSize,
    });
  });

  app.patch("/me", async (req, reply) => {
    const body = z.object({
      timezone: z.string().optional(),
      readingLang: z.string().optional(),
      listeningLang: z.string().optional(),
      reminderEnabled: z.boolean().optional(),
      reminderTime: z.string().optional(),
      appearance: z.enum(["system", "light", "dark"]).optional(),
      textSize: z.enum(["standard", "large"]).optional(),
    }).parse(req.body);

    // Runtime-filter undefined before passing to Drizzle (exactOptionalPropertyTypes)
    const patch = Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined));
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
    await db.update(readers).set(patch as any).where(eq(readers.id, req.readerId));
    return reply.send({ ok: true });
  });

  // ── Bookmarks ─────────────────────────────────────────────────────────────

  app.get("/bookmarks", async (_req, reply) => reply.send([]));
  app.put("/bookmarks/:devotionalId", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.delete("/bookmarks/:devotionalId", async (_req, reply) => reply.send({ ok: true }));

  // ── Shares ────────────────────────────────────────────────────────────────

  app.post("/shares", async (_req, reply) => reply.send({
    id: "dev-share-id",
    url: `${process.env["PUBLIC_URL"] ?? "http://localhost:5173"}/s/dev-share-id`,
  }));
  app.post("/share-events", async (_req, reply) => reply.status(201).send({ ok: true }));

  // ── Misc ──────────────────────────────────────────────────────────────────

  app.get("/languages/availability", async (_req, reply) => reply.send({ en: true }));
  app.post("/push/subscribe", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.delete("/push/subscribe", async (_req, reply) => reply.send({ ok: true }));
  app.post("/me/delete/request", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/me/delete/confirm", async (_req, reply) => reply.send({ ok: true }));
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function _getStreak(readerId: string, today: string) {
  // Pull all scheduled devotional dates up to today
  const devotionalDays = await db
    .select({ date: devotionals.date })
    .from(devotionals)
    .where(and(eq(devotionals.status, "scheduled"), lte(devotionals.date, today)))
    .orderBy(devotionals.date);

  // Pull all read events for this reader
  const reads = await db
    .select({ localDate: sql<string>`${readEvents.localDate}`, devotionalId: readEvents.devotionalId, clientTime: readEvents.clientTime })
    .from(readEvents)
    .where(eq(readEvents.readerId, readerId))
    .orderBy(readEvents.clientTime);

  return computeStreak(
    today,
    devotionalDays.map((d) => ({ date: d.date })),
    reads.map((r) => ({
      localDate: r.localDate,
      clientTime: r.clientTime.toISOString(),
      devotionalId: r.devotionalId,
    })),
  );
}
