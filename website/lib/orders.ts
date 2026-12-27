import "server-only";
import { createHmac } from "node:crypto";
import { q, one, tx } from "./db";
import type { Status } from "./types";
import type { OrderInput } from "./validation";

export class OrderError extends Error { constructor(public code: "unavailable" | "stock") { super(code); } }

/** Prices, names and stock always come from the database, never from the browser. */
export async function createOrder(o: OrderInput): Promise<string> {
  const found = await one("select token from orders where request_id=$1", [o.request_id]);
  if (found) return found.token;
  const token = await tx(async (c) => {
    // Locked in id order so two orders can never deadlock or oversell.
    const ids = o.items.map((i) => i.id).sort();
    const products = (await c.query("select * from products where id=any($1::uuid[]) and active order by id for update", [ids])).rows;
    if (products.length !== ids.length) throw new OrderError("unavailable");
    let items: number | null = 0;
    const lines = products.map((p) => {
      const qty = o.items.find((i) => i.id === p.id)!.qty;
      if (p.stock !== null && p.stock < qty) throw new OrderError("stock");
      items = items === null || p.price_minor === null ? null : items + p.price_minor * qty;
      return { p, qty };
    });
    const s = (await c.query("select value from settings where key='shipping_minor' and value<>''")).rows[0];
    const shipping = s ? Number(s.value) : null;
    const customer = (await c.query(
      `insert into customers(phone,name,governorate,address) values($1,$2,$3,$4)
       on conflict(phone) do update set name=$2, governorate=$3, address=$4, updated_at=now() returning id`,
      [o.phone, o.name, o.governorate, o.address])).rows[0];
    const order = (await c.query(
      `insert into orders(request_id,customer_id,name,phone,governorate,address,notes,locale,items_minor,shipping_minor,total_minor)
       values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id,token`,
      [o.request_id, customer.id, o.name, o.phone, o.governorate, o.address, o.notes, o.locale, items, shipping,
        items === null || shipping === null ? null : items + shipping])).rows[0];
    for (const { p, qty } of lines) {
      await c.query("insert into order_items(order_id,product_id,name_ar,name_en,qty,unit_minor,took_stock) values($1,$2,$3,$4,$5,$6,$7)",
        [order.id, p.id, p.name_ar, p.name_en, qty, p.price_minor, p.stock !== null]);
      if (p.stock !== null) await c.query("update products set stock=stock-$2, updated_at=now() where id=$1", [p.id, qty]);
    }
    return order.token as string;
  }).catch(async (e) => {
    // The same form sent twice at once: hand back the first order.
    if (e.code === "23505") { const f = await one("select token from orders where request_id=$1", [o.request_id]); if (f) return f.token as string; }
    throw e;
  });
  return token;
}

/** Cancelling puts tracked stock back; reopening a cancelled order takes it again. */
export async function setStatus(id: string, status: Status) {
  await tx(async (c) => {
    const o = (await c.query("select status from orders where id=$1 for update", [id])).rows[0];
    if (!o || o.status === status) return;
    const sign = status === "cancelled" ? 1 : o.status === "cancelled" ? -1 : 0;
    if (sign) {
      const lines = (await c.query("select product_id,qty from order_items where order_id=$1 and took_stock and product_id is not null order by product_id", [id])).rows;
      for (const l of lines) {
        const r = await c.query("update products set stock=stock+$2, updated_at=now() where id=$1 and (stock is null or stock+$2>=0)", [l.product_id, sign * l.qty]);
        if (!r.rowCount) throw new OrderError("stock");
      }
    }
    await c.query("update orders set status=$2, updated_at=now() where id=$1", [id, status]);
  });
}

export const getOrderItems = (orderId: string) => q("select * from order_items where order_id=$1 order by name_ar", [orderId]);

/** Optional link to an outside order system. Failure never affects the customer. */
export async function sendWebhook(event: "order.created" | "order.status", where: { token?: string; id?: string }) {
  const url = process.env.ORDER_WEBHOOK_URL;
  if (!url) return;
  try {
    const o = await one("select id,number,status,name,phone,governorate,address,notes,items_minor,shipping_minor,total_minor,created_at from orders where token=$1 or id=$2", [where.token ?? null, where.id ?? null]);
    if (!o) return;
    const items = (await getOrderItems(o.id)).map((i) => ({ name: i.name_ar, qty: i.qty, unit_minor: i.unit_minor }));
    const body = JSON.stringify({ event, currency: "EGP", order: { ...o, items } });
    const sig = createHmac("sha256", process.env.ORDER_WEBHOOK_SECRET ?? "").update(body).digest("hex");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-royal-rondy-signature": sig }, body, signal: AbortSignal.timeout(8000) });
    if (!r.ok) console.error("order webhook answered", r.status);
  } catch (e) { console.error("order webhook failed", (e as Error).name); }
}
