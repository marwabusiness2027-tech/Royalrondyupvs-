import { notFound } from "next/navigation";
import { AForm } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { statuses, statusName } from "@/lib/admin";
import { one } from "@/lib/db";
import { dayTime, money, waLink } from "@/lib/format";
import { getOrderItems } from "@/lib/orders";
import { changeStatus, priceOrder } from "../../../actions";
export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params, o = /^[0-9a-f-]{36}$/.test(id) ? await one("select * from orders where id=$1", [id]) : undefined;
  if (!o) notFound();
  const items = await getOrderItems(id), p = (n: number | null) => (n === null ? "" : String(n / 100));
  return <><p><a href="/admin/orders">الطلبات</a></p><div className="head"><h1>طلب رقم {String(o.number)}</h1><span className="dim">{dayTime(o.created_at)}</span></div>
    <div className="grid2"><section><h2>العميل</h2><dl className="kv"><dt>الاسم</dt><dd>{o.name}</dd><dt>الهاتف</dt><dd>{o.phone && <><a href={`tel:${o.phone}`} dir="ltr">{o.phone}</a> <a href={waLink("2" + o.phone, `مرحبًا ${o.name}، بخصوص طلبك رقم ${o.number} من Royal Rondy.`)} target="_blank" rel="noopener">واتساب</a></>}</dd><dt>المحافظة</dt><dd>{o.governorate}</dd><dt>العنوان</dt><dd>{o.address}</dd>{o.notes && <><dt>ملاحظات</dt><dd>{o.notes}</dd></>}</dl></section>
      <section><h2>حالة الطلب</h2><AForm action={changeStatus} button="تحديث الحالة"><input type="hidden" name="id" value={id} /><label>الحالة<select name="status" defaultValue={o.status}>{statuses.map((s) => <option key={s} value={s}>{statusName[s]}</option>)}</select></label><p className="dim">إلغاء الطلب يعيد الكمية إلى المخزون. التقييم يُتاح للعميل بعد «تم التسليم».</p></AForm></section></div>
    <section><h2>المنتجات والأسعار</h2><AForm action={priceOrder} button="حفظ الأسعار"><input type="hidden" name="id" value={id} /><div className="scroll"><table><thead><tr><th>المنتج</th><th>الكمية</th><th>سعر القطعة بالجنيه</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><td>{i.name_ar}</td><td>{i.qty}</td><td><input name={"unit:" + i.id} defaultValue={p(i.unit_minor)} inputMode="decimal" aria-label={`سعر ${i.name_ar}`} dir="ltr" /></td></tr>)}<tr><td colSpan={2}>الشحن</td><td><input name="shipping" defaultValue={p(o.shipping_minor)} inputMode="decimal" aria-label="سعر الشحن" dir="ltr" /></td></tr></tbody></table></div><p className="total">الإجمالي: <b>{o.total_minor === null ? "أكمل الأسعار" : money(o.total_minor, "ar")}</b></p></AForm></section></>;
}
