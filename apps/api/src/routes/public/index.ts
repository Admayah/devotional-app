import type { FastifyInstance } from "fastify";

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
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${appName} — Shared Devotional</title>
<meta name="description" content="Read today's devotional on ${appName}">
<meta property="og:title" content="${appName}">
<meta property="og:description" content="Read or listen in 3 minutes…">
<meta property="og:image" content="/og/${shareId}.png">
<meta property="og:url" content="${process.env["PUBLIC_URL"] ?? "http://localhost:5173"}/s/${shareId}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<p>Shared devotional (${shareId}) — full page in Phase 3</p>
<a href="${process.env["PUBLIC_URL"] ?? "http://localhost:5173"}/welcome?ref=${shareId}">Get the free app</a>
</body>
</html>`;
    return reply.type("text/html").send(html);
  });

  /** GET /og/:shareId.png */
  app.get("/og/:file", async (_req, reply) => {
    return reply.status(404).send("OG image generation in Phase 3");
  });
}
