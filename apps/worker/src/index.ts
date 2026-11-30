import "dotenv/config";
import { Worker, Queue } from "bullmq";
import IORedis from "ioredis";

const REDIS_URL = process.env["REDIS_URL"] ?? "redis://localhost:6379";

const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });

export const queues = {
  narration: new Queue("narration", { connection }),
  translation: new Queue("translation", { connection }),
  pushNotify: new Queue("push-notify", { connection }),
  csvImport: new Queue("csv-import", { connection }),
} as const;

function createWorker(name: string, handler: (job: { name: string; data: unknown }) => Promise<void>) {
  return new Worker(
    name,
    async (job) => {
      await handler(job);
    },
    { connection },
  );
}

const narrationWorker = createWorker("narration", async (job) => {
  console.log("[narration] job", job.name, job.data);
});

const translationWorker = createWorker("translation", async (job) => {
  console.log("[translation] job", job.name, job.data);
});

const pushWorker = createWorker("push-notify", async (job) => {
  console.log("[push-notify] job", job.name, job.data);
});

const csvWorker = createWorker("csv-import", async (job) => {
  console.log("[csv-import] job", job.name, job.data);
});

const workers = [narrationWorker, translationWorker, pushWorker, csvWorker];

process.on("SIGTERM", async () => {
  await Promise.all(workers.map((w) => w.close()));
  await connection.quit();
  process.exit(0);
});

console.log("[worker] started — listening on queues:", Object.keys(queues).join(", "));
