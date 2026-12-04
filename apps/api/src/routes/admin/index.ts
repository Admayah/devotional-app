import type { FastifyInstance } from "fastify";
import { eq, and, desc, asc, count, gte, lte, ne } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../../db/index.js";
import { devotionals, versions, revisions, readers, staffUsers, staffInvites } from "../../db/schema.js";
import { requireAdmin } from "../../plugins/requireAdmin.js";
import { createLlmAdapter } from "../../adapters/llm.js";
import { getSeasonContext } from "../../lib/season.js";
import { hashToken } from "../../lib/crypto.js";
import { mailer } from "../../lib/mailer.js";

const llm = createLlmAdapter();

const PAGE_SIZE = 20;
const VALID_STATUSES = ["draft", "in_review", "scheduled"] as const;
type DevoStatus = (typeof VALID_STATUSES)[number];

function isValidStatus(s: string): s is DevoStatus {
  return (VALID_STATUSES as readonly string[]).includes(s);
}

export async function adminRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireAdmin);

  // ── Dashboard ─────────────────────────────────────────────────────────────

  app.get("/dashboard", async (_req, reply) => {
    const today = new Date().toISOString().slice(0, 10);
    const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // Monday of current week
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    const weekStart = monday.toISOString().slice(0, 10);

    const [upcoming, [awaitingRow], [publishedRow], [readerRow]] = await Promise.all([
      db.query.devotionals.findMany({
        where: and(
          eq(devotionals.status, "scheduled"),
          gte(devotionals.date, today),
          lte(devotionals.date, in7Days),
        ),
        with: {
          versions: {
            where: (v, { eq: eqFn }) => eqFn(v.lang, "en"),
          },
        },
        orderBy: [asc(devotionals.date)],
      }),
      db.select({ count: count() }).from(devotionals).where(eq(devotionals.status, "in_review")),
      db.select({ count: count() }).from(devotionals).where(
        and(eq(devotionals.status, "scheduled"), gte(devotionals.date, weekStart), lte(devotionals.date, today)),
      ),
      db.select({ count: count() }).from(readers),
    ]);

    return reply.send({
      today: upcoming.find((d) => d.date === today) ?? null,
      next7Days: upcoming.map((d) => ({
        id: d.id, date: d.date, status: d.status,
        title: d.versions[0]?.title ?? null,
      })),
      awaitingReview: Number(awaitingRow?.count ?? 0),
      publishedThisWeek: Number(publishedRow?.count ?? 0),
      activeReaders: Number(readerRow?.count ?? 0),
    });
  });

  // ── Devotionals list ──────────────────────────────────────────────────────

  app.get("/devotionals", async (req, reply) => {
    const q = req.query as { page?: string; status?: string };
    const pageNum = Math.max(1, Number(q.page ?? 1));
    const offset = (pageNum - 1) * PAGE_SIZE;
    const statusFilter = q.status && isValidStatus(q.status) ? q.status : undefined;

    const whereClause = statusFilter ? eq(devotionals.status, statusFilter) : undefined;

    const [rows, [totalRow]] = await Promise.all([
      db.query.devotionals.findMany({
        where: whereClause,
        with: { versions: { where: (v, { eq: eqFn }) => eqFn(v.lang, "en") } },
        orderBy: [desc(devotionals.date)],
        limit: PAGE_SIZE,
        offset,
      }),
      db.select({ count: count() }).from(devotionals).where(whereClause),
    ]);

    return reply.send({
      data: rows.map((r) => ({
        id: r.id,
        date: r.date,
        status: r.status,
        title: r.versions[0]?.title || undefined,
      })),
      total: Number(totalRow?.count ?? 0),
      page: pageNum,
    });
  });

  // ── Create devotional ─────────────────────────────────────────────────────

  app.post("/devotionals", async (req, reply) => {
    const body = req.body as Record<string, string | undefined>;
    const {
      date, title = "", scriptureRef = "", translationCode = "KJV",
      scriptureText = "", reflection = "", prayer = "", shareLine = "", note,
    } = body;

    if (!date) return reply.status(400).send({ error: { code: "missing_date", message: "date is required." } });

    const rows = await db.insert(devotionals).values({
      date,
      status: "draft",
      createdBy: req.staffId,
    }).returning({ id: devotionals.id });

    const devo = rows[0];
    if (!devo) return reply.status(500).send({ error: { code: "insert_failed", message: "Failed to create." } });

    await db.insert(versions).values({
      devotionalId: devo.id,
      lang: "en",
      title,
      scriptureRef,
      translationCode,
      scriptureText,
      reflection,
      prayer,
      shareLine,
    });

    await db.insert(revisions).values({
      devotionalId: devo.id,
      authorStaffId: req.staffId,
      action: "created",
      note: note ?? null,
    });

    return reply.status(201).send({ id: devo.id });
  });

  // ── Auto-generate devotional ──────────────────────────────────────────────

  app.post("/devotionals/generate", async (req, reply) => {
    const body = (req.body ?? {}) as { date?: string; translationCode?: string };
    const targetDate = body.date ? new Date(body.date) : new Date();
    const translationCode = body.translationCode ?? "KJV";
    const dateStr = targetDate.toISOString().slice(0, 10);

    const ctx = getSeasonContext(targetDate);

    try {
      const generated = await llm.generate({
        date: dateStr,
        season: ctx.season,
        seasonDetail: ctx.seasonDetail,
        dayOfWeek: ctx.dayOfWeek,
        translationCode,
      });

      return reply.send({
        ...generated,
        date: dateStr,
        translationCode,
        season: ctx.season,
        seasonDetail: ctx.seasonDetail,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Generation failed";
      return reply.status(500).send({ error: { code: "generation_failed", message } });
    }
  });

  // ── Get devotional ────────────────────────────────────────────────────────

  app.get("/devotionals/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const devo = await db.query.devotionals.findFirst({
      where: eq(devotionals.id, id),
      with: { versions: true },
    });
    if (!devo) return reply.status(404).send({ error: { code: "not_found", message: "Not found." } });

    return reply.send({
      id: devo.id,
      date: devo.date,
      status: devo.status,
      versions: devo.versions.map((v) => ({
        lang: v.lang,
        title: v.title,
        scriptureRef: v.scriptureRef,
        translationCode: v.translationCode,
        scriptureText: v.scriptureText,
        reflection: v.reflection,
        prayer: v.prayer,
        shareLine: v.shareLine,
        textStatus: v.textStatus,
      })),
    });
  });

  // ── Update devotional ─────────────────────────────────────────────────────

  app.patch("/devotionals/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = req.body as Record<string, string | undefined>;
    const now = new Date();

    if (body.date) {
      await db.update(devotionals)
        .set({ date: body.date, updatedAt: now })
        .where(eq(devotionals.id, id));
    }

    await db.insert(versions).values({
      devotionalId: id,
      lang: "en",
      title: body.title ?? "",
      scriptureRef: body.scriptureRef ?? "",
      translationCode: body.translationCode ?? "KJV",
      scriptureText: body.scriptureText ?? "",
      reflection: body.reflection ?? "",
      prayer: body.prayer ?? "",
      shareLine: body.shareLine ?? "",
      updatedAt: now,
    }).onConflictDoUpdate({
      target: [versions.devotionalId, versions.lang],
      set: {
        title: body.title ?? "",
        scriptureRef: body.scriptureRef ?? "",
        translationCode: body.translationCode ?? "KJV",
        scriptureText: body.scriptureText ?? "",
        reflection: body.reflection ?? "",
        prayer: body.prayer ?? "",
        shareLine: body.shareLine ?? "",
        updatedAt: now,
      },
    });

    await db.insert(revisions).values({
      devotionalId: id,
      authorStaffId: req.staffId,
      action: "saved",
    });

    return reply.send({ ok: true });
  });

  // ── Workflow transitions ───────────────────────────────────────────────────

  app.post("/devotionals/:id/submit", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { note } = (req.body ?? {}) as { note?: string };

    await db.update(devotionals)
      .set({ status: "in_review", submittedNote: note ?? null, updatedAt: new Date() })
      .where(eq(devotionals.id, id));

    await db.insert(revisions).values({
      devotionalId: id,
      authorStaffId: req.staffId,
      action: "submitted",
      note: note ?? null,
    });

    return reply.send({ ok: true });
  });

  app.post("/devotionals/:id/send-back", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { note } = (req.body ?? {}) as { note?: string };

    await db.update(devotionals)
      .set({ status: "draft", sendbackNote: note ?? null, updatedAt: new Date() })
      .where(eq(devotionals.id, id));

    await db.insert(revisions).values({
      devotionalId: id,
      authorStaffId: req.staffId,
      action: "sent_back",
      note: note ?? null,
    });

    return reply.send({ ok: true });
  });

  app.post("/devotionals/:id/schedule", async (req, reply) => {
    const { id } = req.params as { id: string };
    const now = new Date();

    await db.update(devotionals)
      .set({ status: "scheduled", scheduledAt: now, updatedAt: now })
      .where(eq(devotionals.id, id));

    await db.insert(revisions).values({
      devotionalId: id,
      authorStaffId: req.staffId,
      action: "scheduled",
    });

    return reply.send({ ok: true });
  });

  app.post("/devotionals/:id/unschedule", async (req, reply) => {
    const { id } = req.params as { id: string };
    const now = new Date();

    await db.update(devotionals)
      .set({ status: "draft", scheduledAt: null, updatedAt: now })
      .where(eq(devotionals.id, id));

    await db.insert(revisions).values({
      devotionalId: id,
      authorStaffId: req.staffId,
      action: "unscheduled",
    });

    return reply.send({ ok: true });
  });

  // ── Revision history ──────────────────────────────────────────────────────

  app.get("/devotionals/:id/revisions", async (req, reply) => {
    const { id } = req.params as { id: string };
    const rows = await db.query.revisions.findMany({
      where: eq(revisions.devotionalId, id),
      orderBy: [desc(revisions.createdAt)],
    });
    return reply.send(rows.map((r) => ({
      id: r.id, action: r.action, note: r.note, createdAt: r.createdAt,
    })));
  });

  // ── Stubs (Phase 3+) ──────────────────────────────────────────────────────

  app.get("/devotionals/:id/versions/:lang", async (_req, reply) => reply.send(null));
  app.patch("/devotionals/:id/versions/:lang", async (_req, reply) => reply.send({ ok: true }));

  // ── Team ──────────────────────────────────────────────────────────────────

  app.get("/team", async (_req, reply) => {
    const members = await db.query.staffUsers.findMany({
      where: ne(staffUsers.status, "deactivated"),
      orderBy: [asc(staffUsers.createdAt)],
    });
    return reply.send(members.map((m) => ({
      id: m.id, email: m.email, name: m.name, role: m.role,
      status: m.status, lastActiveAt: m.lastActiveAt,
    })));
  });

  app.post("/team/:id/deactivate", async (req, reply) => {
    const { id } = req.params as { id: string };
    if (id === req.staffId) {
      return reply.status(400).send({ error: { code: "self_deactivate", message: "You cannot deactivate yourself." } });
    }
    await db.update(staffUsers).set({ status: "deactivated" }).where(eq(staffUsers.id, id));
    return reply.send({ ok: true });
  });

  app.post("/team/:id/reactivate", async (req, reply) => {
    const { id } = req.params as { id: string };
    await db.update(staffUsers).set({ status: "active" }).where(eq(staffUsers.id, id));
    return reply.send({ ok: true });
  });

  // ── Invites ───────────────────────────────────────────────────────────────

  app.post("/invites", async (req, reply) => {
    const body = req.body as { email?: string; role?: string };
    const email = body.email?.toLowerCase().trim();
    const role = body.role as "writer" | "editor" | "admin" | undefined;

    if (!email) return reply.status(400).send({ error: { code: "missing_email", message: "Email required." } });
    if (!role || !["writer", "editor", "admin"].includes(role)) {
      return reply.status(400).send({ error: { code: "invalid_role", message: "Role must be writer, editor, or admin." } });
    }

    const existing = await db.query.staffUsers.findFirst({ where: eq(staffUsers.email, email) });
    if (existing) {
      return reply.status(409).send({ error: { code: "already_exists", message: "A staff member with that email already exists." } });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await db.insert(staffInvites).values({
      email, role, tokenHash,
      ...(req.staffId != null ? { invitedBy: req.staffId } : {}),
      expiresAt,
    });

    const BACKOFFICE_URL = process.env["BACKOFFICE_URL"] ?? "http://localhost:5174";
    const link = `${BACKOFFICE_URL}/accept-invite?token=${token}`;
    app.log.info(`[invite] ${email} → ${link}`);

    const inviter = req.staffId
      ? await db.query.staffUsers.findFirst({ where: eq(staffUsers.id, req.staffId) })
      : undefined;
    await mailer.sendInvite(email, role, link, inviter?.name ?? undefined);

    return reply.status(201).send({ ok: true, ...(process.env["NODE_ENV"] !== "production" ? { _devToken: token } : {}) });
  });

  app.get("/voices", async (_req, reply) => reply.send([]));
  app.get("/pronunciations", async (_req, reply) => reply.send([]));
  app.post("/pronunciations", async (_req, reply) => reply.status(201).send({ ok: true }));
  app.delete("/pronunciations/:id", async (_req, reply) => reply.send({ ok: true }));

  app.get("/scripture/lookup", async (req, reply) => {
    const { ref, translation } = req.query as { ref?: string; translation?: string };
    if (!ref) return reply.status(400).send({ error: { code: "missing_ref", message: "ref required." } });
    return reply.send({ ref, translation: translation ?? "KJV", verses: [], text: "" });
  });

  app.post("/imports", async (_req, reply) => reply.status(201).send({ id: crypto.randomUUID(), report: null }));
  app.post("/imports/:id/confirm", async (_req, reply) => reply.send({ ok: true }));

  app.post("/revisions/:rid/restore", async (_req, reply) => reply.send({ ok: true }));

  app.post("/devotionals/:id/versions/:lang/narrate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/devotionals/:id/versions/:lang/translate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/devotionals/:id/versions/:lang/approve-text", async (_req, reply) => reply.send({ ok: true }));
  app.get("/tracks/:id", async (_req, reply) => reply.status(404).send({ error: { code: "not_found", message: "Not found." } }));
  app.patch("/tracks/:id/lines/:lineId", async (_req, reply) => reply.send({ ok: true }));
  app.post("/tracks/:id/lines/:lineId/regenerate", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/tracks/:id/lines/:lineId/recording", async (_req, reply) => reply.status(202).send({ ok: true }));
  app.post("/tracks/:id/approve", async (_req, reply) => reply.send({ ok: true }));
}
