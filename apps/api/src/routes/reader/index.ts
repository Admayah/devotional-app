import type { FastifyInstance } from "fastify";
import { randomBytes } from "node:crypto";
import { eq, and, lte, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { CreateReadEventSchema, CreateShareSchema } from "@devotional/types";
import { computeStreak } from "@devotional/streak";
import { db } from "../../db/index.js";
import {
  readers, devotionals, versions, readEvents, streakState,
  bookmarks, shares, shareEvents,
} from "../../db/schema.js";
import { requireReader } from "../../plugins/requireReader.js";

export async function readerRoutes(app: FastifyInstance) {
  // All routes in this plugin require a valid reader JWT
  app.addHook("preHandler", requireReader);

  // ── Today ─────────────────────────────────────────────────────────────────

  app.get("/today", async (req, reply) => {
    const readerId = req.readerId;
    const today = new Date().toISOString().slice(0, 10);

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

    const streak = await _getStreak(readerId, today);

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

    const bookmarked = await db.query.bookmarks.findFirst({
      where: and(eq(bookmarks.readerId, readerId), eq(bookmarks.devotionalId, devotional.id)),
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
      isBookmarked: !!bookmarked,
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

    const patch = Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined));
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
    await db.update(readers).set(patch as any).where(eq(readers.id, req.readerId));
    return reply.send({ ok: true });
  });

  // ── Bookmarks ─────────────────────────────────────────────────────────────

  app.get("/bookmarks", async (req, reply) => {
    const readerId = req.readerId;
    const readerRow = await db.query.readers.findFirst({ where: eq(readers.id, readerId) });
    const lang = readerRow?.readingLang ?? "en";

    const rows = await db.query.bookmarks.findMany({
      where: eq(bookmarks.readerId, readerId),
      with: {
        devotional: {
          with: {
            versions: {
              where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, lang), eqFn(v.lang, "en")),
            },
          },
        },
      },
      orderBy: [desc(bookmarks.createdAt)],
    });

    return reply.send(
      rows.map((b) => {
        const devVersions = b.devotional?.versions ?? [];
        const v = devVersions.find((x) => x.lang === lang) ?? devVersions[0];
        return {
          devotionalId: b.devotionalId,
          date: b.devotional?.date ?? "",
          title: v?.title ?? "",
          scriptureRef: v?.scriptureRef ?? "",
          createdAt: b.createdAt.toISOString(),
        };
      }),
    );
  });

  app.put("/bookmarks/:devotionalId", async (req, reply) => {
    const { devotionalId } = z.object({ devotionalId: z.string().uuid() }).parse(req.params);
    await db.insert(bookmarks).values({ readerId: req.readerId, devotionalId }).onConflictDoNothing();
    return reply.status(201).send({ ok: true });
  });

  app.delete("/bookmarks/:devotionalId", async (req, reply) => {
    const { devotionalId } = z.object({ devotionalId: z.string().uuid() }).parse(req.params);
    await db.delete(bookmarks).where(
      and(eq(bookmarks.readerId, req.readerId), eq(bookmarks.devotionalId, devotionalId)),
    );
    return reply.send({ ok: true });
  });

  // ── Shares ────────────────────────────────────────────────────────────────

  app.post("/shares", async (req, reply) => {
    const body = CreateShareSchema.parse(req.body);
    const id = randomBytes(5).toString("base64url");
    const PUBLIC_URL = process.env["PUBLIC_URL"] ?? "http://localhost:5173";
    await db.insert(shares).values({
      id,
      devotionalId: body.devotionalId,
      lang: body.lang,
      style: body.style,
      format: body.format,
      referrerHash: null,
    });
    return reply.send({ id, url: `${PUBLIC_URL}/s/${id}` });
  });

  app.post("/share-events", async (req, reply) => {
    const body = z.object({
      shareId: z.string().optional(),
      target: z.string(),
      style: z.enum(["terracotta", "ivory", "night"]).optional(),
      format: z.enum(["story", "square"]).optional(),
    }).parse(req.body);
    await db.insert(shareEvents).values({
      shareId: body.shareId ?? null,
      readerId: req.readerId,
      target: body.target,
      style: body.style ?? null,
      format: body.format ?? null,
    });
    return reply.status(201).send({ ok: true });
  });

  // ── Misc ──────────────────────────────────────────────────────────────────

  app.get("/languages/availability", async (_req, reply) => reply.send({ en: true }));
  app.post("/push/subscribe", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.delete("/push/subscribe", async (_req, reply) => reply.send({ ok: true }));
  app.post("/me/delete/request", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/me/delete/confirm", async (_req, reply) => reply.send({ ok: true }));
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function _getStreak(readerId: string, today: string) {
  const devotionalDays = await db
    .select({ date: devotionals.date })
    .from(devotionals)
    .where(and(eq(devotionals.status, "scheduled"), lte(devotionals.date, today)))
    .orderBy(devotionals.date);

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
