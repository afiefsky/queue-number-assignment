import * as repo from "../db/order-repo.js";
import { badRequest, conflict, notFound } from "../errors.js";
import { enqueuePayJob } from "../redis/queue.js";
import { toOrderResponse, type OrderResponse } from "../types.js";

export async function createOrder(storeId: number): Promise<OrderResponse> {
  if (!storeId || storeId <= 0) {
    throw badRequest("store_id is required");
  }
  const exists = await repo.storeExists(storeId);
  if (!exists) {
    throw notFound("store not found");
  }
  const id = await repo.insertOrder(storeId);
  const order = await repo.findOrderById(id);
  if (!order) {
    throw notFound("order not found");
  }
  return toOrderResponse(order);
}

export async function getOrder(id: number): Promise<OrderResponse> {
  const order = await repo.findOrderById(id);
  if (!order) {
    throw notFound("order not found");
  }
  return toOrderResponse(order);
}

export async function payOrder(
  orderId: number,
  paymentId: string,
): Promise<{ status: string; order?: OrderResponse }> {
  if (!paymentId?.trim()) {
    throw badRequest("payment_id is required");
  }

  const order = await repo.findOrderById(orderId);
  if (!order) {
    throw notFound("order not found");
  }

  const byPayment = await repo.findOrderByPaymentId(paymentId);
  if (byPayment) {
    if (byPayment.id === orderId) {
      return { status: "queued", order: toOrderResponse(byPayment) };
    }
    throw conflict("payment_id already used");
  }

  if (order.status === "paid" || order.queue_number != null) {
    throw conflict("order already paid");
  }

  if (order.payment_id && order.payment_id !== paymentId) {
    throw conflict("order already has a different payment");
  }

  if (order.payment_id === paymentId) {
    return { status: "queued", order: toOrderResponse(order) };
  }

  const claimed = await repo.claimPayment(orderId, paymentId);
  if (!claimed) {
    const latest = await repo.findOrderById(orderId);
    if (!latest) {
      throw notFound("order not found");
    }
    if (latest.payment_id === paymentId) {
      return { status: "queued", order: toOrderResponse(latest) };
    }
    if (latest.status === "paid" || latest.queue_number != null) {
      throw conflict("order already paid");
    }
    if (latest.payment_id) {
      throw conflict("order already has a different payment");
    }
    throw conflict("could not claim payment");
  }

  await enqueuePayJob({
    orderId,
    paymentId,
    storeId: order.store_id,
  });

  const updated = await repo.findOrderById(orderId);
  return { status: "queued", order: updated ? toOrderResponse(updated) : undefined };
}
