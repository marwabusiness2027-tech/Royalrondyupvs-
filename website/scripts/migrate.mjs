// Applies db/*.sql once each, in order, then creates the admin sign-in tables.
import { readdir, readFile } from "node:fs/promises";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../lib/auth-options.mjs";
import { makePool } from "../lib/pool.mjs";

const pool = makePool();
const c = await pool.connect();
try {
  await c.query("select pg_advisory_lock(727001)");
  await c.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  await c.query("alter table schema_migrations enable row level security");
  const done = new Set((await c.query("select name from schema_migrations")).rows.map((r) => r.name));
  const dir = new URL("../db/", import.meta.url);
  for (const f of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    await c.query("begin");
    try {
      await c.query(await readFile(new URL(f, dir), "utf8"));
      await c.query("insert into schema_migrations(name) values ($1)", [f]);
      await c.query("commit");
      console.log("applied", f);
    } catch (e) { await c.query("rollback"); throw e; }
  }
  const auth = betterAuth(authOptions(pool));
  await (await getMigrations(auth.options)).runMigrations();
  for (const t of ["user", "session", "account", "verification", "rateLimit"])
    await c.query(`alter table if exists "${t}" enable row level security`);
  console.log("database ready");
} finally {
  await c.query("select pg_advisory_unlock(727001)");
  c.release(); await pool.end();
}
