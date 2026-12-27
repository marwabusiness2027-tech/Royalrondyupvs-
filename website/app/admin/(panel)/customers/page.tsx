import { Confirm } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dayTime, money } from "@/lib/format";
import { normalisePhone } from "@/lib/validation";
import { eraseCustomer } from "../../actions";
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const f = await searchParams, s = (f.q ?? "").trim().slice(0, 80), page = Math.max(1, parseInt(f.page ?? "1") || 1);
  const rows = await q(`select c.*, count(*) over()::int total_rows, count(o.id)::int n, coalesce(sum(o.total_minor) filter (where o.status='delivered'),0)::float spent, max(o.created_at) last
    from customers c left join orders o on o.customer_id=c.id where c.phone not like 'deleted-%' and ($1='' or c.name ilike '%'||$2||'%' or ($3<>'' and c.phone like '%'||$3||'%')) group by c.id order by last desc nulls last limit 25 offset $4`, [s, s.replace(/[\\%_]/g, "\\$&"), normalisePhone(s), (page - 1) * 25]);
  const pages = Math.ceil((rows[0]?.total_rows ?? 0) / 25), url = (n: number) => `/admin/customers?${new URLSearchParams({ q: s, page: String(n) })}`;
  return <><h1>العملاء</h1><div className="tools"><form><input name="q" defaultValue={s} placeholder="الاسم أو الهاتف" aria-label="بحث في العملاء" /><button className="b">بحث</button></form></div>
    {rows.length ? <div className="scroll"><table><thead><tr><th>العميل</th><th>المحافظة</th><th>الطلبات</th><th>مشتريات تم تسليمها</th><th>آخر طلب</th><th /></tr></thead><tbody>{rows.map((c) => <tr key={c.id}><td><a href={`/admin/orders?q=${c.phone}`}>{c.name}</a><br /><span dir="ltr" className="dim">{c.phone}</span></td><td>{c.governorate}</td><td>{c.n}</td><td>{money(c.spent, "ar")}</td><td className="dim">{c.last && dayTime(c.last)}</td><td><Confirm action={eraseCustomer} id={c.id} label="حذف البيانات" ask="يُحذف الاسم والهاتف والعنوان نهائيًا، وتبقى أرقام المبيعات." /></td></tr>)}</tbody></table></div> : <p className="none">لا يوجد عملاء مطابقون.</p>}
    {pages > 1 && <p className="pager">{page > 1 && <a href={url(page - 1)}>السابق</a>}<span>صفحة {page} من {pages}</span>{page < pages && <a href={url(page + 1)}>التالي</a>}</p>}</>;
}
