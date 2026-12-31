import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const g = globalThis as unknown as { __pool?: Pool };
const pool = () => {
  if (!g.__pool) {
    g.__pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Serverless hosts run many small copies of the app, so each keeps few connections.
      max: process.env.SITE_ID || process.env.VERCEL ? 3 : 10,
      // Long enough for a sleeping hosted database to wake up.
      connectionTimeoutMillis: 10_000,
    });
    g.__pool.on("error", (e) => console.error("Database connection error:", e.message));
  }
  return g.__pool;
};

export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(sql, params)).rows;
}

export async function transaction<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
