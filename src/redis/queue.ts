import { config } from "../config.js";
import { getRedis } from "./client.js";

export type PayJob = {
  orderId: number;
  paymentId: string;
  storeId: number;
};

export async function enqueuePayJob(job: PayJob): Promise<void> {
  await getRedis().rpush(config.payQueueKey, JSON.stringify(job));
}

export async function dequeuePayJob(timeoutSeconds = 5): Promise<PayJob | null> {
  const result = await getRedis().blpop(config.payQueueKey, timeoutSeconds);
  if (!result) {
    return null;
  }
  return JSON.parse(result[1]) as PayJob;
}

export function counterKey(storeId: number, queueDay: string): string {
  return `store:${storeId}:queue:${queueDay}`;
}

export async function getCounter(storeId: number, queueDay: string): Promise<number> {
  const val = await getRedis().get(counterKey(storeId, queueDay));
  return val ? Number(val) : 0;
}
