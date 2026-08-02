import { describe, expect, it } from "vitest";
import { pollOrder, useTestServer } from "../helpers.ts";

describe("Scenario 1 - no number before payment", () => {
  const app = useTestServer();

  it("creates order without queue number", async () => {
    const res = await app().inject({
      method: "POST",
      url: "/orders",
      payload: { store_id: 1 },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as {
      data: { status: string; queue_number: number | null };
    };
    expect(body.data.status).toBe("pending_payment");
    expect(body.data.queue_number).toBeNull();
  });
});

describe("Scenario 2 - number after payment", () => {
  const app = useTestServer();

  it("assigns queue number 1 after pay", async () => {
    const create = await app().inject({
      method: "POST",
      url: "/orders",
      payload: { store_id: 1 },
    });
    const orderId = (create.json() as { data: { id: number } }).data.id;

    const pay = await app().inject({
      method: "POST",
      url: `/orders/${orderId}/pay`,
      payload: { payment_id: "pay-a" },
    });
    expect(pay.statusCode).toBe(202);

    const order = await pollOrder(app(), orderId);
    expect(order.queue_number).toBe(1);
  });
});

describe("Scenario 3 - sequential numbers", () => {
  const app = useTestServer();

  it("assigns 1, 2, 3 for sequential pays", async () => {
    const ids: number[] = [];
    for (let i = 0; i < 3; i++) {
      const create = await app().inject({
        method: "POST",
        url: "/orders",
        payload: { store_id: 1 },
      });
      ids.push((create.json() as { data: { id: number } }).data.id);
    }

    for (let i = 0; i < 3; i++) {
      const pay = await app().inject({
        method: "POST",
        url: `/orders/${ids[i]}/pay`,
        payload: { payment_id: `pay-seq-${i}` },
      });
      expect(pay.statusCode).toBe(202);
    }

    const numbers: number[] = [];
    for (const id of ids) {
      const order = await pollOrder(app(), id);
      numbers.push(order.queue_number!);
    }
    numbers.sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3]);
  });
});

describe("Scenario 4 - duplicate payment idempotency", () => {
  const app = useTestServer();

  it("does not double increment for same payment_id", async () => {
    const create = await app().inject({
      method: "POST",
      url: "/orders",
      payload: { store_id: 1 },
    });
    const orderId = (create.json() as { data: { id: number } }).data.id;

    const pay1 = await app().inject({
      method: "POST",
      url: `/orders/${orderId}/pay`,
      payload: { payment_id: "pay-x" },
    });
    expect(pay1.statusCode).toBe(202);

    const pay2 = await app().inject({
      method: "POST",
      url: `/orders/${orderId}/pay`,
      payload: { payment_id: "pay-x" },
    });
    expect(pay2.statusCode).toBe(202);

    const order = await pollOrder(app(), orderId);
    expect(order.queue_number).toBe(1);
  });
});

describe("Scenario 5 - pay before create", () => {
  const app = useTestServer();

  it("returns 404", async () => {
    const res = await app().inject({
      method: "POST",
      url: "/orders/99999/pay",
      payload: { payment_id: "pay-missing" },
    });
    expect(res.statusCode).toBe(404);
  });
});

describe("Scenario 6 - double pay different payment ids", () => {
  const app = useTestServer();

  it("rejects second pay with different payment_id", async () => {
    const create = await app().inject({
      method: "POST",
      url: "/orders",
      payload: { store_id: 1 },
    });
    const orderId = (create.json() as { data: { id: number } }).data.id;

    const pay1 = await app().inject({
      method: "POST",
      url: `/orders/${orderId}/pay`,
      payload: { payment_id: "pay-1" },
    });
    expect(pay1.statusCode).toBe(202);

    const pay2 = await app().inject({
      method: "POST",
      url: `/orders/${orderId}/pay`,
      payload: { payment_id: "pay-2" },
    });
    expect(pay2.statusCode).toBe(409);

    const order = await pollOrder(app(), orderId);
    expect(order.queue_number).toBe(1);
  });
});
