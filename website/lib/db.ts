import "server-only";
import type { Pool, PoolClient, QueryResultRow } from "pg";
import { makePool } from "./pool.mjs";

const g = globalThis as unknown as { rrPool?: Pool };
// Created on first use, so `next build` does not need a database.
export const pool = () => (g.rrPool ??= makePool());

export async function q<T extends QueryResultRow = any>(sql: string, args: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(sql, args)).rows;
}
export async function one<T extends QueryResultRow = any>(sql: string, args: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(sql, args))[0];
}
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
