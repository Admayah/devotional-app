import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { shares, devotionals, versions } from "../../db/schema.js";
import { generateOgImage } from "../../lib/ogImage.js";

export async function publicRoutes(app: FastifyInstance) {
  /** GET /v1/public/devotionals/:date */
  app.get("/v1/public/devotionals/:date", async (req, reply) => {
    const { date } = req.params as { date: string };
    const { lang } = req.query as { lang?: string };
    // Phase 1: return stub
    return reply.status(404).send({ error: { code: "not_found", message: `No devotional for ${date} in ${lang ?? "en"}` } });
  });

  /** GET /s/:shareId — server-rendered shared-link page */
  app.get("/s/:shareId", async (req, reply) => {
    const { shareId } = req.params as { shareId: string };
    const appName = process.env["APP_NAME"] ?? "Daily Word";
    const PUBLIC_URL = process.env["PUBLIC_URL"] ?? "http://localhost:5173";

    const share = await db.query.shares.findFirst({ where: eq(shares.id, shareId) });
    if (!share) return reply.status(404).send("Not found");

    const lang = share.lang;
    const devotional = await db.query.devotionals.findFirst({
      where: eq(devotionals.id, share.devotionalId),
      with: {
        versions: { where: (v, { or, eq: eqFn }) => or(eqFn(v.lang, lang), eqFn(v.lang, "en")) },
      },
    });

    const v = devotional?.versions.find((x) => x.lang === lang) ?? devotional?.versions[0];
    const title = v?.title ?? appName;
    const description = v?.shareLine ?? `Read today's devotional on ${appName}`;

    const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — ${appName}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="/og/${shareId}.png">
<meta property="og:url" content="${PUBLIC_URL}/s/${shareId}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<p>${title}</p>
<p>${description}</p>
<a href="${PUBLIC_URL}/welcome?ref=${shareId}">Get the free app</a>
</body>
</html>`;
    return reply.type("text/html").send(html);
  });

  /** GET /og/:shareId.png */
  app.get("/og/:file", async (req, reply) => {
    const { file } = req.params as { file: string };
    const shareId = file.replace(/\.png$/i, "");

    const share = await db.query.shares.findFirst({ where: eq(shares.id, shareId) });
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

    const appName = process.env["APP_NAME"] ?? "Daily Word";
    const style = (["terracotta", "ivory", "night"] as const).includes(share.style as "terracotta" | "ivory" | "night")
      ? (share.style as "terracotta" | "ivory" | "night")
      : "terracotta";

    const png = await generateOgImage({
      style,
      appName,
      scriptureRef: v?.scriptureRef ?? "",
      title: v?.title ?? appName,
      shareLine: v?.shareLine ?? v?.title ?? "",
    });

    return reply
      .header("Content-Type", "image/png")
      .header("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600")
      .send(png);
  });
}
