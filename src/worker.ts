import { assignQueueNumber } from "./services/assign.js";
import { dequeuePayJob } from "./redis/queue.js";
import { closePool } from "./db/pool.js";
import { closeRedis } from "./redis/client.js";
import { fileURLToPath } from "node:url";

export type WorkerHandle = {
  stop: () => Promise<void>;
};

export function startWorkerLoop(): WorkerHandle {
  let running = true;

  const loop = async () => {
    while (running) {
      try {
        const job = await dequeuePayJob(running ? 2 : 0);
        if (!job || !running) {
          continue;
        }
        await assignQueueNumber(job);
      } catch (err) {
        if (running) {
          console.error("worker error", err);
        }
      }
    }
  };

  void loop();

  return {
    async stop() {
      running = false;
    },
  };
}

async function main() {
  console.log("worker started");
  const handle = startWorkerLoop();

  const shutdown = async () => {
    await handle.stop();
    await closeRedis();
    await closePool();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
