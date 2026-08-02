import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getPool } from "./pool.js";
import type { OrderRow } from "../types.js";

type OrderPacket = OrderRow & RowDataPacket;

function mapRow(row: OrderPacket): OrderRow {
  return {
    ...row,
    queue_day: row.queue_day ? String(row.queue_day).slice(0, 10) : null,
  };
}

export async function insertOrder(storeId: number): Promise<number> {
  const [result] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO orders (store_id) VALUES (?)`,
    [storeId],
  );
  return result.insertId;
}

export async function findOrderById(id: number): Promise<OrderRow | null> {
  const [rows] = await getPool().execute<OrderPacket[]>(
    `SELECT id, store_id, status, queue_number, queue_day, payment_id,
            created_at, paid_at, queued_at
     FROM orders WHERE id = ?`,
    [id],
  );
  if (rows.length === 0) {
    return null;
  }
  return mapRow(rows[0]);
}

export async function findOrderByPaymentId(paymentId: string): Promise<OrderRow | null> {
  const [rows] = await getPool().execute<OrderPacket[]>(
    `SELECT id, store_id, status, queue_number, queue_day, payment_id,
            created_at, paid_at, queued_at
     FROM orders WHERE payment_id = ?`,
    [paymentId],
  );
  if (rows.length === 0) {
    return null;
  }
  return mapRow(rows[0]);
}

export async function claimPayment(
  orderId: number,
  paymentId: string,
): Promise<boolean> {
  const [result] = await getPool().execute<ResultSetHeader>(
    `UPDATE orders SET payment_id = ?
     WHERE id = ? AND status = 'pending_payment' AND payment_id IS NULL`,
    [paymentId, orderId],
  );
  return result.affectedRows === 1;
}

export async function assignQueueNumber(
  orderId: number,
  queueNumber: number,
  queueDay: string,
): Promise<boolean> {
  const [result] = await getPool().execute<ResultSetHeader>(
    `UPDATE orders
     SET status = 'paid', queue_number = ?, queue_day = ?,
         paid_at = COALESCE(paid_at, NOW()), queued_at = NOW()
     WHERE id = ? AND queue_number IS NULL`,
    [queueNumber, queueDay, orderId],
  );
  return result.affectedRows === 1;
}

export async function storeExists(storeId: number): Promise<boolean> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT 1 FROM stores WHERE id = ? LIMIT 1`,
    [storeId],
  );
  return rows.length > 0;
}
