export type OrderStatus = "pending_payment" | "paid";

export type OrderRow = {
  id: number;
  store_id: number;
  status: OrderStatus;
  queue_number: number | null;
  queue_day: string | null;
  payment_id: string | null;
  created_at: Date;
  paid_at: Date | null;
  queued_at: Date | null;
};

export type OrderResponse = {
  id: number;
  store_id: number;
  status: OrderStatus;
  queue_number: number | null;
  queue_day: string | null;
  payment_id: string | null;
};

export function toOrderResponse(row: OrderRow): OrderResponse {
  return {
    id: row.id,
    store_id: row.store_id,
    status: row.status,
    queue_number: row.queue_number,
    queue_day: row.queue_day,
    payment_id: row.payment_id,
  };
}
