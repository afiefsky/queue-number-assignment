import * as repo from "../db/order-repo.js";
import { getRedis } from "../redis/client.js";
import { counterKey, type PayJob } from "../redis/queue.js";
import { queueDayForNow } from "./queue-day.js";

export async function assignQueueNumber(job: PayJob): Promise<void> {
  const order = await repo.findOrderById(job.orderId);
  if (!order) {
    return;
  }
  if (order.queue_number != null) {
    return;
  }

  const queueDay = queueDayForNow();
  const redis = getRedis();
  const queueNumber = await redis.incr(counterKey(job.storeId, queueDay));

  try {
    await repo.assignQueueNumber(job.orderId, queueNumber, queueDay);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "ER_DUP_ENTRY") {
      console.error("duplicate queue number assigned", {
        orderId: job.orderId,
        queueNumber,
        queueDay,
      });
      return;
    }
    throw err;
  }
}
