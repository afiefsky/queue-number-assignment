import mysql from "mysql2/promise";
import { config } from "../config.js";

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    if (!config.databaseUrl) {
      throw new Error("DATABASE_URL is required");
    }
    pool = mysql.createPool({
      uri: config.databaseUrl,
      connectionLimit: 25,
      waitForConnections: true,
    });
  }
  return pool;
}

export async function pingDb(): Promise<boolean> {
  const p = getPool();
  const conn = await p.getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
