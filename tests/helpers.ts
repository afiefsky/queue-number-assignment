import "dotenv/config";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { buildApp } from "../src/server.ts";
import { startWorkerLoop, type WorkerHandle } from "../src/worker.ts";
import { getPool, pingDb } from "../src/db/pool.ts";
import { getRedis, pingRedis } from "../src/redis/client.ts";
import { config } from "../src/config.ts";
import { queueDayForNow } from "../src/services/queue-day.ts";
import { counterKey } from "../src/redis/queue.ts";

export async function requireInfra(): Promise<void> {
  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL not set");
  }
  const [db, redis] = await Promise.all([
    pingDb().catch(() => false),
    pingRedis().catch(() => false),
  ]);
  if (!db || !redis) {
    throw new Error("MySQL or Redis not available");
  }
}

export async function resetData(): Promise<void> {
  const pool = getPool();
  await pool.execute(`SET FOREIGN_KEY_CHECKS = 0`);
  await pool.execute(`TRUNCATE TABLE orders`);
  await pool.execute(`SET FOREIGN_KEY_CHECKS = 1`);

  const day = queueDayForNow();
  const redis = getRedis();
  await redis.del(config.payQueueKey);
  await redis.del(counterKey(1, day));
}

export async function pollOrder(
  app: FastifyInstance,
  orderId: number,
  timeoutMs = 10_000,
): Promise<{ queue_number: number | null }> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await app.inject({ method: "GET", url: `/orders/${orderId}` });
    const body = res.json() as { data: { queue_number: number | null } };
    if (body.data.queue_number != null) {
      return body.data;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`timeout waiting for queue number on order ${orderId}`);
}

let sharedApp: FastifyInstance;
let sharedWorker: WorkerHandle;

export function useTestServer() {
  beforeAll(async () => {
    await requireInfra();
    sharedApp = await buildApp();
    await sharedApp.ready();
    sharedWorker = startWorkerLoop();
  });

  beforeEach(async () => {
    await resetData();
  });

  afterAll(async () => {
    await sharedWorker.stop();
    await sharedApp.close();
  });

  return () => sharedApp;
}
