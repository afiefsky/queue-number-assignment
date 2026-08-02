import { describe, expect, it } from "vitest";
import { getCounter } from "../../src/redis/queue.ts";
import { queueDayForNow } from "../../src/services/queue-day.ts";
import { pollOrder, requireInfra, resetData, useTestServer } from "../helpers.ts";

describe("Race 1 - N orders pay at once", () => {
  const app = useTestServer();
  const N = 500;

  it(`assigns unique numbers 1..${N}`, async () => {
    await requireInfra();
    const ids: number[] = [];

    for (let i = 0; i < N; i++) {
      const create = await app().inject({
        method: "POST",
        url: "/orders",
        payload: { store_id: 1 },
      });
      ids.push((create.json() as { data: { id: number } }).data.id);
    }

    await Promise.all(
      ids.map((id, i) =>
        app().inject({
          method: "POST",
          url: `/orders/${id}/pay`,
          payload: { payment_id: `race1-pay-${i}` },
        }),
      ),
    );

    const numbers: number[] = [];
    for (const id of ids) {
      const order = await pollOrder(app(), id, 30_000);
      numbers.push(order.queue_number!);
    }

    numbers.sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: N }, (_, i) => i + 1));

    const day = queueDayForNow();
    const counter = await getCounter(1, day);
    expect(counter).toBe(N);
  });
});

describe("Race 2 - same order concurrent duplicate pays", () => {
  const app = useTestServer();

  it("increments counter once", async () => {
    await requireInfra();
    await resetData();

    const create = await app().inject({
      method: "POST",
      url: "/orders",
      payload: { store_id: 1 },
    });
    const orderId = (create.json() as { data: { id: number } }).data.id;

    const results = await Promise.all(
      Array.from({ length: 100 }, () =>
        app().inject({
          method: "POST",
          url: `/orders/${orderId}/pay`,
          payload: { payment_id: "race2-same" },
        }),
      ),
    );

    for (const res of results) {
      expect([202, 409]).toContain(res.statusCode);
    }

    const order = await pollOrder(app(), orderId);
    expect(order.queue_number).toBe(1);

    const day = queueDayForNow();
    const counter = await getCounter(1, day);
    expect(counter).toBe(1);
  });
});

describe("Race 3 - multiple workers", () => {
  const app = useTestServer();
  const N = 200;

  it("assigns unique numbers with competing workers", async () => {
    await requireInfra();
    const { startWorkerLoop } = await import("../../src/worker.ts");
    const worker2 = startWorkerLoop();

    try {
      const ids: number[] = [];
      for (let i = 0; i < N; i++) {
        const create = await app().inject({
          method: "POST",
          url: "/orders",
          payload: { store_id: 1 },
        });
        ids.push((create.json() as { data: { id: number } }).data.id);
      }

      await Promise.all(
        ids.map((id, i) =>
          app().inject({
            method: "POST",
            url: `/orders/${id}/pay`,
            payload: { payment_id: `race3-pay-${i}` },
          }),
        ),
      );

      const numbers: number[] = [];
      for (const id of ids) {
        const order = await pollOrder(app(), id, 30_000);
        numbers.push(order.queue_number!);
      }

      expect(new Set(numbers).size).toBe(N);
      numbers.sort((a, b) => a - b);
      expect(numbers).toEqual(Array.from({ length: N }, (_, i) => i + 1));
    } finally {
      await worker2.stop();
    }
  });
});
