import { notFound } from "next/navigation";
import { AForm } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { getProductById } from "@/lib/data";
import { deletePhoto, firstPhoto, saveProduct } from "../../../actions";
export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params, fresh = id === "new", p: any = fresh ? {} : /^[0-9a-f-]{36}$/.test(id) ? await getProductById(id) : undefined;
  if (!p) notFound();
  const pair = (k: string, label: string, kind: "in" | "area" | "list" = "in") => <div className="two">{(["ar", "en"] as const).map((l) => { const v = p[`${k}_${l}`], c = { name: `${k}_${l}`, dir: l === "ar" ? "rtl" as const : "ltr" as const, defaultValue: kind === "list" ? (v ?? []).join("\n") : v ?? "" }; return <label key={l}>{label} ({l === "ar" ? "عربي" : "إنجليزي"}){kind === "in" ? <input {...c} required={k === "name"} /> : <textarea {...c} rows={kind === "list" ? 5 : 4} />}{kind === "list" && <small>كل نقطة في سطر</small>}</label>; })}</div>;
  const pounds = (n?: number | null) => (n == null ? "" : String(n / 100));
  return <><p><a href="/admin/products">المنتجات</a></p><h1>{fresh ? "منتج جديد" : p.name_ar}</h1>{(await searchParams).saved && <p className="good" role="status">تمت إضافة المنتج.</p>}
    {!fresh && p.photos.length > 0 && <section><h2>الصور</h2><div className="photos">{p.photos.map(({ id: m }: { id: string }, i: number) => <div key={m}><img src={`/media/${m}`} alt="" />{i > 0 ? <form action={firstPhoto}><input type="hidden" name="id" value={m} /><button className="t">اجعلها الرئيسية</button></form> : <span className="dim">الرئيسية</span>}<form action={deletePhoto}><input type="hidden" name="id" value={m} /><button className="t redt">حذف الصورة</button></form></div>)}</div></section>}
    <section><AForm action={saveProduct} button="حفظ المنتج"><input type="hidden" name="id" value={p.id ?? ""} /><input type="hidden" name="stock_was" value={p.stock ?? ""} />
      {pair("name", "الاسم")}<div className="three"><label>السعر بالجنيه<input name="price" defaultValue={pounds(p.price_minor)} inputMode="decimal" dir="ltr" /><small>اتركه فارغًا إن لم يُحدد بعد</small></label><label>السعر قبل الخصم<input name="compare" defaultValue={pounds(p.compare_minor)} inputMode="decimal" dir="ltr" /><small>اختياري، ويجب أن يكون سعرًا سابقًا حقيقيًا</small></label><label>المخزون<input name="stock" defaultValue={p.stock ?? ""} inputMode="numeric" dir="ltr" /><small>اتركه فارغًا لعدم التتبع</small></label></div>
      {pair("size", "الحجم")}{pair("summary", "وصف مختصر", "area")}{pair("description", "الوصف الكامل", "area")}{pair("features", "المميزات", "list")}{pair("uses", "الاستخدامات", "list")}{pair("howto", "خطوات الاستخدام", "list")}
      <p className="tip">تجنب وعود العلاج أو الشفاء في الوصف ما لم تكن مدعومة بأدلة سريرية على المنتج نفسه وموافقة الجهة التنظيمية.</p>
      <div className="three"><label>رابط الصفحة<input name="slug" defaultValue={p.slug} required dir="ltr" placeholder="bee-venom-cream" /></label><label>الترتيب<input name="sort" defaultValue={p.sort ?? 10} inputMode="numeric" dir="ltr" /></label><label>إضافة صور جديدة<input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" /></label></div>
      {!fresh && p.image && <label>العرض ثلاثي الأبعاد<select name="model" defaultValue={p.model}><option value="jar">برطمان الكريم</option><option value="bottle">زجاجة الزيت</option><option value="none">بدون، اعرض الصور فقط</option></select></label>}
      <label className="check"><input type="checkbox" name="active" defaultChecked={p.active ?? true} />ظاهر في المتجر</label></AForm></section></>;
}
