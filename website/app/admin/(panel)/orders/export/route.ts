import { requireAdmin } from "@/lib/auth";
import { statusName } from "@/lib/admin";
import { findOrders } from "@/lib/order-query";
import type { Status } from "@/lib/types";
// A leading quote stops spreadsheet programs running customer text as a formula.
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
export async function GET(r: Request) {
  await requireAdmin();
  const p = new URL(r.url).searchParams, rows = await findOrders({ status: p.get("status") ?? "", q: p.get("q") ?? "" }, 10000);
  const out = [["رقم الطلب", "التاريخ", "الحالة", "الاسم", "الهاتف", "المحافظة", "العنوان", "المنتجات", "الإجمالي بالجنيه", "ملاحظات"],
    ...rows.map((o) => [o.number, new Date(o.created_at).toISOString(), statusName[o.status as Status], o.name, o.phone, o.governorate, o.address, o.items, o.total_minor === null ? "" : (o.total_minor / 100).toFixed(2), o.notes])];
  return new Response("\ufeff" + out.map((l) => l.map(cell).join(",")).join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="royal-rondy-orders.csv"', "cache-control": "no-store" } });
}
