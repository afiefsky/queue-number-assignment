import type { FastifyInstance } from "fastify";
import { AppError } from "../errors.js";
import * as orderService from "../services/order.js";

export async function registerOrderRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: { store_id?: number } }>("/orders", async (req, reply) => {
    try {
      const storeId = Number(req.body?.store_id);
      const order = await orderService.createOrder(storeId);
      return reply.status(201).send({ data: order });
    } catch (err) {
      return handleError(reply, err);
    }
  });

  app.get<{ Params: { id: string } }>("/orders/:id", async (req, reply) => {
    try {
      const id = Number(req.params.id);
      if (!id || id <= 0) {
        return reply.status(400).send({ error: "invalid order id" });
      }
      const order = await orderService.getOrder(id);
      return reply.send({ data: order });
    } catch (err) {
      return handleError(reply, err);
    }
  });

  app.post<{ Params: { id: string }; Body: { payment_id?: string } }>(
    "/orders/:id/pay",
    async (req, reply) => {
      try {
        const id = Number(req.params.id);
        if (!id || id <= 0) {
          return reply.status(400).send({ error: "invalid order id" });
        }
        const paymentId = req.body?.payment_id ?? "";
        const result = await orderService.payOrder(id, paymentId);
        return reply.status(202).send({ data: result });
      } catch (err) {
        return handleError(reply, err);
      }
    },
  );
}

function handleError(reply: import("fastify").FastifyReply, err: unknown) {
  if (err instanceof AppError) {
    return reply.status(err.statusCode).send({ error: err.message });
  }
  console.error(err);
  return reply.status(500).send({ error: "internal server error" });
}
