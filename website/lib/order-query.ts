import "server-only";
import { statuses } from "./admin";
import { q } from "./db";
import { normalisePhone } from "./validation";
export type OrderFilter = { status?: string; q?: string; page?: string };
export function findOrders(f: OrderFilter, limit: number, offset = 0) {
  const s = (f.q ?? "").trim().slice(0, 80), status = statuses.includes(f.status as any) ? f.status : null;
  return q(`select o.*, count(*) over()::int total_rows, (select string_agg(name_ar||' × '||qty, '، ' order by name_ar) from order_items where order_id=o.id) items
    from orders o where ($1::text is null or status=$1) and ($2='' or name ilike '%'||$3||'%' or ($4<>'' and (phone like '%'||$4||'%' or number::text=$4)))
    order by created_at desc limit $5 offset $6`, [status, s, s.replace(/[\\%_]/g, "\\$&"), normalisePhone(s), limit, offset]);
}
