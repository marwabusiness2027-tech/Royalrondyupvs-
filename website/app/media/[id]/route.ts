import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { one } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = /^[0-9a-f-]{36}$/.test(id) ? await one("select mime,bytes,is_public from media where id=$1", [id]) : undefined;
  if (!m || (!m.is_public && !(await auth().api.getSession({ headers: await headers() })))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.bytes), { headers: {
    "content-type": m.mime, "x-content-type-options": "nosniff",
    "cache-control": m.is_public ? "public, max-age=31536000, immutable" : "private, no-store" } });
}
