import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { one, q } from "./db";

/** True when this visitor is still under the limit. The address is stored only as a hash. */
export async function allow(action: string, max: number, minutes: number) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = action + ":" + createHash("sha256").update((process.env.BETTER_AUTH_SECRET ?? "") + ip).digest("hex").slice(0, 32);
  const bucket = new Date(Math.floor(Date.now() / (minutes * 6e4)) * minutes * 6e4);
  const r = await one("insert into rate_limits(key,bucket) values($1,$2) on conflict(key,bucket) do update set hits=rate_limits.hits+1 returning hits", [key, bucket]);
  if (Math.random() < 0.02) await q("delete from rate_limits where bucket < now() - interval '2 days'");
  return r!.hits <= max;
}
