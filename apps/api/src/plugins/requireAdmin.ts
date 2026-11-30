import type { FastifyRequest, FastifyReply } from "fastify";

declare module "fastify" {
  interface FastifyRequest {
    staffId: string | null;
  }
}

const IS_DEV = process.env["NODE_ENV"] !== "production";

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
  const auth = req.headers["authorization"];

  if (!auth?.startsWith("Bearer ")) {
    if (IS_DEV) { req.staffId = null; return; }
    return reply.status(401).send({ error: { code: "unauthorized", message: "Sign in required." } });
  }

  try {
    const payload = await req.jwtVerify<{ sub: string; type: string }>();
    if (payload.type !== "admin") throw new Error("Wrong token type");
    req.staffId = payload.sub;
  } catch {
    if (IS_DEV) { req.staffId = null; return; }
    return reply.status(401).send({ error: { code: "token_invalid", message: "Token expired or invalid." } });
  }
}
