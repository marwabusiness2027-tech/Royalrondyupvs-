import { requireAdmin } from "@/lib/auth";
import { statusName } from "@/lib/admin";
import { getAllProducts, getSettings } from "@/lib/data";
import { one, q } from "@/lib/db";
import { dayTime, money } from "@/lib/format";
import type { Status } from "@/lib/types";

export default async function Overview() {
  await requireAdmin();
  const [k, days, top, latest, products, s] = await Promise.all([
    one(`select coalesce(sum(total_minor) filter (where status='delivered' and created_at>now()-interval '30 days'),0)::bigint::float sales,
      count(*) filter (where status='delivered' and created_at>now()-interval '30 days')::int delivered,
      count(*) filter (where created_at>now()-interval '30 days')::int orders, count(*) filter (where status='new')::int fresh,
      count(*) filter (where total_minor is null and status<>'cancelled')::int unpriced from orders`),
    q(`select d::date::text d, count(o.id)::int n from generate_series((now() at time zone 'Africa/Cairo')::date-29,(now() at time zone 'Africa/Cairo')::date,'1 day') d
      left join orders o on (o.created_at at time zone 'Africa/Cairo')::date=d::date and o.status<>'cancelled' group by d order by d`),
    q(`select i.name_ar, sum(i.qty)::int n from order_items i join orders o on o.id=i.order_id where o.status<>'cancelled' and o.created_at>now()-interval '30 days' group by 1 order by 2 desc limit 5`),
    q("select id,number,name,status,total_minor,created_at from orders order by created_at desc limit 6"), getAllProducts(), getSettings()]);
  const max = Math.max(1, ...days.map((d) => d.n)), topMax = Math.max(1, ...top.map((t) => t.n));
  const todo = [
    !s.whatsapp && ["أضف رقم واتساب ليظهر زر الطلب", "/admin/content"], !(s.facebook || s.instagram || s.tiktok) && ["أضف روابط فيسبوك وإنستجرام وتيك توك", "/admin/content"], !s.shipping_minor && ["حدد سعر الشحن", "/admin/content"],
    ...products.filter((p) => p.active && p.price_minor === null).map((p) => [`حدد سعر ${p.name_ar}`, `/admin/products/${p.id}`]), ...products.filter((p) => p.active && !p.photos.length).map((p) => [`ارفع الصور الحقيقية: ${p.name_ar}`, `/admin/products/${p.id}`]),
    ...products.filter((p) => p.active && p.stock !== null && p.stock <= 5).map((p) => [`${p.name_ar}: المتبقي ${p.stock}`, `/admin/products/${p.id}`]),
    k!.unpriced > 0 && [`${k!.unpriced} طلب بدون سعر نهائي`, "/admin/orders"]].filter(Boolean) as [string, string][];
  return <><h1>نظرة عامة</h1>
    <dl className="kpi"><div className="big"><dt>مبيعات تم تسليمها، آخر 30 يومًا</dt><dd>{money(k!.sales, "ar")}</dd></div><div><dt>طلبات تنتظر التأكيد</dt><dd><a href="/admin/orders?status=new">{k!.fresh}</a></dd></div><div><dt>كل الطلبات، آخر 30 يومًا</dt><dd>{k!.orders}</dd></div><div><dt>طلبات تم تسليمها</dt><dd>{k!.delivered}</dd></div></dl>
    {todo.length > 0 && <section className="todo"><h2>يحتاج إلى إجراء</h2><ul>{todo.map(([t, h]) => <li key={t}><a href={h}>{t}</a></li>)}</ul></section>}
    <div className="grid2"><section><h2>الطلبات يوميًا</h2><p className="dim">أعلى يوم: {max} طلب</p><div className="bars" role="img" aria-label={`عدد الطلبات في آخر 30 يومًا، أعلى يوم ${max}`}>{days.map((d) => <i key={d.d} title={`${d.d}: ${d.n}`} style={{ height: `${(d.n / max) * 100}%` }} />)}</div><p className="axis"><span>{days[0].d}</span><span>{days.at(-1)!.d}</span></p></section>
      <section><h2>الأكثر طلبًا</h2>{top.length ? top.map((t) => <div className="hb" key={t.name_ar}><span>{t.name_ar}</span><b>{t.n}</b><i style={{ width: `${(t.n / topMax) * 100}%` }} /></div>) : <p className="dim">لا توجد طلبات في هذه الفترة.</p>}</section></div>
    <section><h2>أحدث الطلبات</h2>{latest.length ? <div className="scroll"><table><tbody>{latest.map((o) => <tr key={o.id}><td><a href={`/admin/orders/${o.id}`}>#{o.number}</a></td><td>{o.name}</td><td><span className={"st " + o.status}>{statusName[o.status as Status]}</span></td><td>{o.total_minor === null ? "بدون سعر" : money(o.total_minor, "ar")}</td><td className="dim">{dayTime(o.created_at)}</td></tr>)}</tbody></table></div> : <p className="dim">ستظهر الطلبات هنا فور وصولها.</p>}</section></>;
}
