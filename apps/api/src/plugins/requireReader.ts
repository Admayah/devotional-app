import type { FastifyRequest, FastifyReply } from "fastify";

declare module "fastify" {
  interface FastifyRequest {
    readerId: string;
  }
}

export async function requireReader(req: FastifyRequest, reply: FastifyReply) {
  const auth = req.headers["authorization"];
  if (!auth?.startsWith("Bearer ")) {
    return reply.status(401).send({ error: { code: "unauthorized", message: "Sign in required." } });
  }
  try {
    const payload = await req.jwtVerify<{ sub: string; type: string }>();
    if (payload.type !== "reader") throw new Error("Wrong token type");
    req.readerId = payload.sub;
  } catch {
    return reply.status(401).send({ error: { code: "token_invalid", message: "Token expired or invalid." } });
  }
}
