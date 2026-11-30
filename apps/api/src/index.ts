import "dotenv/config";
import Fastify from "fastify";
import { sql } from "drizzle-orm";
import fastifyCookie from "@fastify/cookie";
import fastifyJwt from "@fastify/jwt";
import fastifyCors from "@fastify/cors";
import fastifyHelmet from "@fastify/helmet";
import fastifyRateLimit from "@fastify/rate-limit";
import { db } from "./db/index.js";
import { readerAuthRoutes } from "./routes/reader/auth.js";
import { readerRoutes } from "./routes/reader/index.js";
import { adminAuthRoutes } from "./routes/admin/auth.js";
import { adminRoutes } from "./routes/admin/index.js";
import { publicRoutes } from "./routes/public/index.js";

const PORT = Number(process.env["API_PORT"] ?? 3000);
const HOST = process.env["API_HOST"] ?? "0.0.0.0";
const JWT_SECRET = process.env["JWT_SECRET"] ?? "dev-secret";

const isProd = process.env["NODE_ENV"] === "production";
const app = Fastify({
  logger: isProd
    ? { level: "info" }
    : { level: "debug", transport: { target: "pino-pretty" } },
});

// ── Plugins ───────────────────────────────────────────────────────────────────

await app.register(fastifyHelmet, { contentSecurityPolicy: false });
await app.register(fastifyCors, {
  origin: process.env["PUBLIC_URL"] ? [process.env["PUBLIC_URL"]] : true,
  credentials: true,
});
await app.register(fastifyCookie);
await app.register(fastifyJwt, { secret: JWT_SECRET });
await app.register(fastifyRateLimit, {
  max: 120,
  timeWindow: "1 minute",
});

// ── Routes ────────────────────────────────────────────────────────────────────

await app.register(readerAuthRoutes, { prefix: "/v1/auth" });
await app.register(readerRoutes, { prefix: "/v1" });
await app.register(adminAuthRoutes, { prefix: "/v1/admin/auth" });
await app.register(adminRoutes, { prefix: "/v1/admin" });
await app.register(publicRoutes, { prefix: "/" });

// ── Health ────────────────────────────────────────────────────────────────────

app.get("/health", async () => {
  try {
    await db.execute(sql`SELECT 1`);
    return { status: "ok", db: "ok" };
  } catch {
    return { status: "ok", db: "error" };
  }
});

// ── Start ─────────────────────────────────────────────────────────────────────

try {
  await app.listen({ port: PORT, host: HOST });
  console.log(`API listening on ${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
