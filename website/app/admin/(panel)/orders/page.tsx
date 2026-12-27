import { requireAdmin } from "@/lib/auth";
import { statuses, statusName } from "@/lib/admin";
import { dayTime, money } from "@/lib/format";
import { findOrders, type OrderFilter } from "@/lib/order-query";
import type { Status } from "@/lib/types";
export default async function Orders({ searchParams }: { searchParams: Promise<OrderFilter> }) {
  await requireAdmin();
  const f = await searchParams, page = Math.max(1, parseInt(f.page ?? "1") || 1), rows = await findOrders(f, 25, (page - 1) * 25), pages = Math.ceil((rows[0]?.total_rows ?? 0) / 25);
  const url = (o: OrderFilter) => "/admin/orders?" + new URLSearchParams(Object.entries({ status: f.status, q: f.q, ...o }).filter(([, v]) => v) as [string, string][]);
  return <><div className="head"><h1>الطلبات</h1><a className="b ghost" href={"/admin/orders/export?" + url({}).split("?")[1]}>تنزيل CSV</a></div>
    <div className="tools"><nav className="tabs"><a href={url({ status: "" })} aria-current={!f.status || undefined}>الكل</a>{statuses.map((s) => <a key={s} href={url({ status: s })} aria-current={f.status === s || undefined}>{statusName[s]}</a>)}</nav>
      <form><input type="hidden" name="status" value={f.status ?? ""} /><input name="q" defaultValue={f.q} placeholder="رقم الطلب أو الاسم أو الهاتف" aria-label="بحث في الطلبات" /><button className="b">بحث</button></form></div>
    {rows.length ? <div className="scroll"><table><thead><tr><th>الطلب</th><th>العميل</th><th>المنتجات</th><th>المحافظة</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>{rows.map((o) => <tr key={o.id}><td><a href={`/admin/orders/${o.id}`}>#{o.number}</a></td><td>{o.name}<br /><span dir="ltr" className="dim">{o.phone}</span></td><td>{o.items}</td><td>{o.governorate}</td><td>{o.total_minor === null ? "بدون سعر" : money(o.total_minor, "ar")}</td><td><span className={"st " + o.status}>{statusName[o.status as Status]}</span></td><td className="dim">{dayTime(o.created_at)}</td></tr>)}</tbody></table></div> : <p className="none">لا توجد طلبات مطابقة.</p>}
    {pages > 1 && <p className="pager">{page > 1 && <a href={url({ page: String(page - 1) })}>السابق</a>}<span>صفحة {page} من {pages}</span>{page < pages && <a href={url({ page: String(page + 1) })}>التالي</a>}</p>}</>;
}
