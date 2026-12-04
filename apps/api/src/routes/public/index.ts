import type { FastifyInstance } from "fastify";
import { eq, and, gte, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { shares, devotionals, versions, staffInvites, staffUsers } from "../../db/schema.js";
import { hashToken } from "../../lib/crypto.js";
import type { OgImageOptions } from "../../lib/ogImage.js";
import { generateOgImage } from "../../lib/ogImage.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function para(text: string): string {
  if (!text.trim()) return "";
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}

function fmtDate(date: string): string {
  try {
    return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    });
  } catch {
    return date;
  }
}

// ── Share / reading page HTML ─────────────────────────────────────────────────

interface PageData {
  lang: string;
  appName: string;
  title: string;
  description: string;
  scriptureRef: string;
  translationCode: string;
  scriptureText: string;
  reflection: string;
  prayer: string;
  dateDisplay: string;
  ogImageUrl: string;
  pageUrl: string;
  appUrl: string;
}

function buildPage(d: PageData): string {
  return `<!DOCTYPE html>
<html lang="${esc(d.lang)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(d.title)} — ${esc(d.appName)}</title>
<meta name="description" content="${esc(d.description)}">
<meta property="og:title" content="${esc(d.title)}">
<meta property="og:description" content="${esc(d.description)}">
<meta property="og:image" content="${esc(d.ogImageUrl)}">
<meta property="og:url" content="${esc(d.pageUrl)}">
<meta property="og:type" content="article">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(d.title)}">
<meta name="twitter:description" content="${esc(d.description)}">
<meta name="twitter:image" content="${esc(d.ogImageUrl)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#FAF5EC;--surf:#FFF8F0;--txt:#1A1209;--muted:#6B5744;
  --acc:#C1603A;--brd:#E8DFD0;
  --serif:'Lora',Georgia,serif;--sans:'Inter',system-ui,sans-serif
}
html{font-size:17px;-webkit-text-size-adjust:100%}
body{background:var(--bg);color:var(--txt);font-family:var(--sans);line-height:1.7;min-height:100dvh;display:flex;flex-direction:column}
a{color:var(--acc);text-decoration:none}
.bar{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid var(--brd);background:var(--bg);position:sticky;top:0;z-index:10}
.bar-name{font-weight:600;font-size:.8rem;letter-spacing:.08em;text-transform:uppercase;color:var(--acc)}
.bar-date{font-size:.78rem;color:var(--muted)}
.wrap{flex:1;padding:0 20px 56px;max-width:600px;margin:0 auto;width:100%}
.hero{padding:40px 0 28px;border-bottom:1px solid var(--brd);margin-bottom:36px}
.ref-tag{font-size:.75rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:var(--acc);margin-bottom:10px}
.h1{font-family:var(--serif);font-size:clamp(1.55rem,5vw,2.1rem);font-weight:600;line-height:1.25;color:var(--txt)}
.sec{margin-bottom:36px}
.sec-label{font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:12px}
.scripture{border-left:3px solid var(--acc);padding:16px 20px;background:var(--surf);border-radius:0 8px 8px 0;font-family:var(--serif);font-style:italic;line-height:1.85}
.scripture p{margin-bottom:.5em}
.scripture p:last-child{margin-bottom:0}
.scred{font-size:.75rem;font-style:normal;font-weight:600;color:var(--acc);font-family:var(--sans);margin-top:12px}
.body p{margin-bottom:1.1em;line-height:1.75}
.body p:last-child{margin-bottom:0}
.prayer{font-family:var(--serif);font-style:italic;color:var(--muted);line-height:1.9;padding:20px 22px;border:1px solid var(--brd);border-radius:8px;background:var(--surf)}
.prayer p{margin-bottom:.8em}
.prayer p:last-child{margin-bottom:0}
.cta{margin-top:48px;padding:28px 24px;background:var(--acc);border-radius:12px;text-align:center}
.cta p{color:rgba(255,255,255,.88);font-size:.88rem;margin-bottom:16px}
.cta-btn{display:inline-block;background:#fff;color:var(--acc);font-weight:600;font-size:.93rem;padding:12px 28px;border-radius:999px}
.foot{padding:24px 20px;border-top:1px solid var(--brd);text-align:center;font-size:.75rem;color:var(--muted)}
@media(prefers-color-scheme:dark){
  :root{--bg:#1A1209;--surf:#221508;--txt:#FAF5EC;--muted:#9A8775;--brd:#3A2A1A;--acc:#E07A54}
  .cta{background:#C1603A}.cta-btn{color:#C1603A}
}
@media(min-width:600px){.wrap{padding:0 40px 64px}}
</style>
</head>
<body>
<header class="bar">
  <span class="bar-name">${esc(d.appName)}</span>
  <span class="bar-date">${esc(d.dateDisplay)}</span>
</header>
<main class="wrap">
  <div class="hero">
    <p class="ref-tag">${esc(d.scriptureRef)}</p>
    <h1 class="h1">${esc(d.title)}</h1>
  </div>
  <section class="sec" aria-label="Scripture">
    <h2 class="sec-label">Scripture</h2>
    <blockquote class="scripture">
      ${para(d.scriptureText)}
      <p class="scred">— ${esc(d.scriptureRef)}${d.translationCode ? ` (${esc(d.translationCode)})` : ""}</p>
    </blockquote>
  </section>
  <section class="sec" aria-label="Reflection">
    <h2 class="sec-label">Reflection</h2>
    <div class="body">${para(d.reflection)}</div>
  </section>
  <section class="sec" aria-label="Prayer">
    <h2 class="sec-label">Prayer</h2>
    <div class="prayer">${para(d.prayer)}</div>
  </section>
  <div class="cta">
    <p>Read every day with the ${esc(d.appName)} app — free for all</p>
    <a href="${esc(d.appUrl)}" class="cta-btn">Get the free app →</a>
  </div>
</main>
<footer class="foot">${esc(d.appName)} · daily-word.app</footer>
</body>
</html>`;
}

// ── Routes ────────────────────────────────────────────────────────────────────

void versions; // imported for Drizzle type inference

export async function publicRoutes(app: FastifyInstance) {
  const appName = process.env["APP_NAME"] ?? "Daily Word";
  const PUBLIC_URL = process.env["PUBLIC_URL"] ?? "http://localhost:5173";

  // ── GET /v1/public/devotionals/:date ───────────────────────────────────────

  app.get("/v1/public/devotionals/:date", async (req, reply) => {
    const { date } = req.params as { date: string };
    const { lang } = req.query as { lang?: string };
    const resolvedLang = lang ?? "en";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return reply.status(400).send({ error: { code: "invalid_date", message: "Date must be YYYY-MM-DD." } });
    }

    const devotional = await db.query.devotionals.findFirst({
      where: and(eq(devotionals.date, date), eq(devotionals.status, "scheduled")),
      with: {
        versions: {
          where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, resolvedLang), eqFn(v.lang, "en")),
        },
      },
    });

    if (!devotional) {
      return reply.status(404).send({ error: { code: "not_found", message: `No scheduled devotional for ${date}.` } });
    }

    const v = devotional.versions.find((x) => x.lang === resolvedLang) ?? devotional.versions[0];
    if (!v) {
      return reply.status(404).send({ error: { code: "not_found", message: `No content for ${date} in ${resolvedLang}.` } });
    }

    return reply
      .header("Cache-Control", "public, max-age=300, stale-while-revalidate=60")
      .send({
        date: devotional.date,
        lang: v.lang,
        scriptureRef: v.scriptureRef,
        translationCode: v.translationCode,
        scriptureText: v.scriptureText,
        title: v.title,
        reflection: v.reflection,
        prayer: v.prayer,
        shareLine: v.shareLine,
      });
  });

  // ── GET /d/:date — public HTML reading page ────────────────────────────────

  app.get("/d/:date", async (req, reply) => {
    const { date } = req.params as { date: string };
    const { lang } = req.query as { lang?: string };
    const resolvedLang = lang ?? "en";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return reply.status(400).type("text/html").send("<p>Invalid date.</p>");
    }

    const devotional = await db.query.devotionals.findFirst({
      where: and(eq(devotionals.date, date), eq(devotionals.status, "scheduled")),
      with: {
        versions: {
          where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, resolvedLang), eqFn(v.lang, "en")),
        },
      },
    });

    if (!devotional) return reply.status(404).type("text/html").send("<p>Not found.</p>");

    const v = devotional.versions.find((x) => x.lang === resolvedLang) ?? devotional.versions[0];
    if (!v) return reply.status(404).type("text/html").send("<p>Not found.</p>");

    return reply
      .type("text/html")
      .header("Cache-Control", "public, max-age=300, stale-while-revalidate=60")
      .send(buildPage({
        lang: v.lang,
        appName,
        title: v.title,
        description: v.shareLine ?? `Read today's devotional on ${appName}`,
        scriptureRef: v.scriptureRef,
        translationCode: v.translationCode ?? "",
        scriptureText: v.scriptureText ?? "",
        reflection: v.reflection ?? "",
        prayer: v.prayer ?? "",
        dateDisplay: fmtDate(devotional.date),
        ogImageUrl: `${PUBLIC_URL}/og/${date}.png`,
        pageUrl: `${PUBLIC_URL}/d/${date}`,
        appUrl: `${PUBLIC_URL}/welcome`,
      }));
  });

  // ── GET /s/:shareId — server-rendered shared-link page ────────────────────

  app.get("/s/:shareId", async (req, reply) => {
    const { shareId } = req.params as { shareId: string };

    const share = await db.query.shares.findFirst({ where: eq(shares.id, shareId) });
    if (!share) return reply.status(404).type("text/html").send("<p>Not found.</p>");

    const lang = share.lang;
    const devotional = await db.query.devotionals.findFirst({
      where: eq(devotionals.id, share.devotionalId),
      with: {
        versions: { where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, lang), eqFn(v.lang, "en")) },
      },
    });

    const v = devotional?.versions.find((x) => x.lang === lang) ?? devotional?.versions[0];
    if (!v || !devotional) return reply.status(404).type("text/html").send("<p>Not found.</p>");

    return reply
      .type("text/html")
      .header("Cache-Control", "public, max-age=300, stale-while-revalidate=60")
      .send(buildPage({
        lang,
        appName,
        title: v.title,
        description: v.shareLine ?? `Read today's devotional on ${appName}`,
        scriptureRef: v.scriptureRef,
        translationCode: v.translationCode ?? "",
        scriptureText: v.scriptureText ?? "",
        reflection: v.reflection ?? "",
        prayer: v.prayer ?? "",
        dateDisplay: fmtDate(devotional.date),
        ogImageUrl: `${PUBLIC_URL}/og/${shareId}.png`,
        pageUrl: `${PUBLIC_URL}/s/${shareId}`,
        appUrl: `${PUBLIC_URL}/welcome?ref=${shareId}`,
      }));
  });

  // ── GET /og/:file — OG image for shares or /d/:date pages ────────────────

  app.get("/og/:file", async (req, reply) => {
    const { file } = req.params as { file: string };
    const id = file.replace(/\.png$/i, "");

    let opts: OgImageOptions;

    if (/^\d{4}-\d{2}-\d{2}$/.test(id)) {
      // Date-based OG image — used by /d/:date pages; terracotta style, EN content
      const devotional = await db.query.devotionals.findFirst({
        where: and(eq(devotionals.date, id), eq(devotionals.status, "scheduled")),
        with: {
          versions: { where: (v, { eq: eqFn }) => eqFn(v.lang, "en") },
        },
      });
      const v = devotional?.versions[0];
      if (!v) return reply.status(404).send("Not found");
      opts = {
        style: "terracotta",
        appName,
        scriptureRef: v.scriptureRef,
        title: v.title,
        shareLine: v.shareLine ?? v.title,
      };
    } else {
      // Share-based OG image — uses the share's chosen style
      const share = await db.query.shares.findFirst({ where: eq(shares.id, id) });
      if (!share) return reply.status(404).send("Not found");

      const devotional = await db.query.devotionals.findFirst({
        where: eq(devotionals.id, share.devotionalId),
        with: {
          versions: {
            where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, share.lang), eqFn(v.lang, "en")),
          },
        },
      });

      const v = devotional?.versions.find((x) => x.lang === share.lang) ?? devotional?.versions[0];
      if (!v) return reply.status(404).send("Not found");

      const style = (["terracotta", "ivory", "night"] as const).includes(
        share.style as "terracotta" | "ivory" | "night",
      )
        ? (share.style as "terracotta" | "ivory" | "night")
        : "terracotta";

      opts = {
        style,
        appName,
        scriptureRef: v.scriptureRef,
        title: v.title,
        shareLine: v.shareLine ?? v.title,
      };
    }

    const png = await generateOgImage(opts);

    return reply
      .header("Content-Type", "image/png")
      .header("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600")
      .send(png);
  });

  // ── Invite acceptance (unauthenticated) ───────────────────────────────────

  app.get("/v1/admin/invites/:token", async (req, reply) => {
    const { token } = req.params as { token: string };
    const tokenHash = hashToken(token);
    const invite = await db.query.staffInvites.findFirst({
      where: and(
        eq(staffInvites.tokenHash, tokenHash),
        isNull(staffInvites.acceptedAt),
        gte(staffInvites.expiresAt, new Date()),
      ),
    });
    if (!invite) {
      return reply.status(404).send({ error: { code: "invalid_token", message: "Invite not found or expired." } });
    }
    return reply.send({ email: invite.email, role: invite.role });
  });

  app.post("/v1/admin/invites/:token/accept", async (req, reply) => {
    const { token } = req.params as { token: string };
    const body = req.body as { name?: string };
    const name = body.name?.trim();

    if (!name) return reply.status(400).send({ error: { code: "missing_name", message: "Name required." } });

    const tokenHash = hashToken(token);
    const invite = await db.query.staffInvites.findFirst({
      where: and(
        eq(staffInvites.tokenHash, tokenHash),
        isNull(staffInvites.acceptedAt),
        gte(staffInvites.expiresAt, new Date()),
      ),
    });

    if (!invite) {
      return reply.status(400).send({ error: { code: "invalid_token", message: "Invite not found or expired." } });
    }

    const existing = await db.query.staffUsers.findFirst({ where: eq(staffUsers.email, invite.email) });
    if (existing) {
      return reply.status(409).send({ error: { code: "already_exists", message: "Account already exists for this email." } });
    }

    await db.insert(staffUsers).values({ email: invite.email, name, role: invite.role, status: "active" });
    await db.update(staffInvites).set({ acceptedAt: new Date() }).where(eq(staffInvites.id, invite.id));

    return reply.send({ ok: true });
  });
}
