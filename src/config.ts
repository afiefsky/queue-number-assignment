import "dotenv/config";

export const config = {
  httpPort: Number(process.env.HTTP_PORT ?? 8081),
  databaseUrl: process.env.DATABASE_URL ?? "",
  redisUrl: process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
  queueDayTz: process.env.QUEUE_DAY_TZ ?? "Asia/Jakarta",
  payQueueKey: "queue:pay_jobs",
};
