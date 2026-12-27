"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { one, q } from "@/lib/db";
import { fileOf, ImageError, saveImage } from "@/lib/media";
import { createOrder, OrderError, sendWebhook } from "@/lib/orders";
import { allow } from "@/lib/ratelimit";
import { orderSchema, reviewSchema } from "@/lib/validation";

export type FormState = { error?: string; fields?: string[]; ok?: boolean };

export async function placeOrder(_: FormState, f: FormData): Promise<FormState> {
  const items = [...f.entries()].filter(([k, v]) => k.startsWith("qty:") && Number(v) > 0).map(([k, v]) => ({ id: k.slice(4), qty: Number(v) }));
  const parsed = orderSchema.safeParse({ ...Object.fromEntries(["request_id", "locale", "name", "phone", "governorate", "address", "notes"].map((k) => [k, f.get(k) ?? ""])), items });
  if (!parsed.success) return { error: "form", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  let token: string;
  try {
    if (!(await allow("order", 6, 30))) return { error: "rate" };
    token = await createOrder(parsed.data);
  } catch (e) {
    if (e instanceof OrderError) return { error: e.code };
    console.error("order failed", e instanceof Error ? e.name : "unknown");
    return { error: "server" };
  }
  after(() => sendWebhook("order.created", { token }));
  redirect(`/${parsed.data.locale}/order/${token}`);
}

export async function sendReview(_: FormState, f: FormData): Promise<FormState> {
  const p = reviewSchema.safeParse(Object.fromEntries(f));
  if (!p.success) return { error: "form" };
  if (!(await allow("review", 10, 30))) return { error: "rate" };
  const r = p.data;
  const order = await one(`select o.id, exists(select 1 from reviews where order_id=o.id and product_id=$3) dup from orders o join order_items i on i.order_id=o.id
    where o.number=$1 and o.phone=$2 and i.product_id=$3 and o.status='delivered'`, [r.number, r.phone, r.product_id]);
  if (!order) return { error: "match" };
  if (order.dup) return { error: "dup" };
  try {
    const photo = fileOf(f, "photo");
    const media = photo ? await saveImage(photo, false) : null;
    await q("insert into reviews(product_id,order_id,name,rating,body,media_id) values($1,$2,$3,$4,$5,$6)", [r.product_id, order.id, r.name, r.rating, r.body, media]);
  } catch (e: any) {
    if (e instanceof ImageError) return { error: "image" };
    if (e.code === "23505") return { error: "dup" };
    throw e;
  }
  return { ok: true };
}
