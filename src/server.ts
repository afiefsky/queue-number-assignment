import Fastify from "fastify";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { pingDb } from "./db/pool.js";
import { pingRedis } from "./redis/client.js";
import { registerOrderRoutes } from "./routes/orders.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => {
    const [database, redis] = await Promise.all([
      pingDb().catch(() => false),
      pingRedis().catch(() => false),
    ]);
    const status = database && redis ? "ok" : "degraded";
    return { status, database: database ? "up" : "down", redis: redis ? "up" : "down" };
  });

  await registerOrderRoutes(app);
  return app;
}

async function main() {
  const app = await buildApp();
  await app.listen({ port: config.httpPort, host: "0.0.0.0" });
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
