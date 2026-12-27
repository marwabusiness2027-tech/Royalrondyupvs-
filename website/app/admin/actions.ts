"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { auth, requireAdmin } from "@/lib/auth";
import { one, q, tx } from "@/lib/db";
import { editable } from "@/lib/dict";
import { fileOf, ImageError, saveImage } from "@/lib/media";
import { OrderError, sendWebhook, setStatus } from "@/lib/orders";
import { normalisePhone } from "@/lib/validation";

export type AdminState = { error?: string; ok?: string };
const id = (f: FormData, k = "id") => z.uuid().parse(f.get(k));
const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? "").trim().slice(0, max);
const lines = (f: FormData, k: string) => str(f, k).split("\n").map((x) => x.trim()).filter(Boolean);
/** "149.50" pounds -> 14950 piastres; empty -> null; anything else -> undefined. */
const pounds = (v: string) => (v === "" ? null : /^\d{1,7}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : undefined);
const link = (v: string) => { try { return new URL(v).protocol === "https:"; } catch { return false; } };

export async function signIn(_: AdminState, f: FormData): Promise<AdminState> {
  // Through the HTTP handler, so better-auth's rate limit applies.
  const h = await headers(), base = process.env.SITE_URL || "http://localhost:3000";
  const r = await auth().handler(new Request(`${base}/api/auth/sign-in/email`, { method: "POST",
    headers: { "content-type": "application/json", origin: new URL(base).origin, "x-forwarded-for": h.get("x-forwarded-for") ?? "127.0.0.1", "user-agent": h.get("user-agent") ?? "" },
    body: JSON.stringify({ email: str(f, "email", 200), password: String(f.get("password") ?? "") }) }));
  if (r.status === 429) return { error: "محاولات كثيرة. انتظر خمس دقائق ثم أعد المحاولة." };
  if (!r.ok) return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." };
  const { cookies } = await import("next/headers"), jar = await cookies();
  for (const c of r.headers.getSetCookie()) {
    const [pair] = c.split(";"), i = pair.indexOf("="), age = /max-age=(\d+)/i.exec(c)?.[1];
    jar.set(pair.slice(0, i), decodeURIComponent(pair.slice(i + 1)), { httpOnly: true, sameSite: "lax", path: "/", secure: base.startsWith("https://"), ...(age && { maxAge: Number(age) }) });
  }
  redirect("/admin");
}
export async function signOut() { await auth().api.signOut({ headers: await headers() }); redirect("/admin/login"); }

export async function changeStatus(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const order = id(f), status = z.enum(["new", "confirmed", "shipped", "delivered", "cancelled"]).parse(f.get("status"));
  try { await setStatus(order, status); } catch (e) { if (e instanceof OrderError) return { error: "المخزون لا يكفي لإعادة فتح هذا الطلب." }; throw e; }
  after(() => sendWebhook("order.status", { id: order }));
  revalidatePath("/admin", "layout");
  return { ok: "تم تحديث الحالة." };
}
/** For orders placed before a price was announced. */
export async function priceOrder(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const order = id(f), ship = pounds(str(f, "shipping"));
  const units = [...f.entries()].filter(([k]) => k.startsWith("unit:")).map(([k, v]) => [z.uuid().parse(k.slice(5)), pounds(String(v).trim())] as const);
  if (ship === undefined || units.some(([, v]) => v === undefined)) return { error: "اكتب الأسعار بالأرقام، مثل 150 أو 149.50." };
  await tx(async (c) => {
    for (const [i, v] of units) await c.query("update order_items set unit_minor=$3 where id=$1 and order_id=$2", [i, order, v]);
    await c.query(`update orders o set shipping_minor=$2, items_minor=s.sum, total_minor=s.sum+$2, updated_at=now()
      from (select case when bool_or(unit_minor is null) then null else sum(unit_minor*qty)::int end sum from order_items where order_id=$1) s where o.id=$1`, [order, ship]);
  });
  revalidatePath("/admin", "layout");
  return { ok: "تم حفظ الأسعار." };
}

export async function saveProduct(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const pid = str(f, "id"), slug = str(f, "slug", 80).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "رابط الصفحة يقبل حروفًا إنجليزية صغيرة وأرقامًا وشرطات فقط." };
  if (!str(f, "name_ar") || !str(f, "name_en")) return { error: "اكتب اسم المنتج بالعربية والإنجليزية." };
  const price = pounds(str(f, "price")), compare = pounds(str(f, "compare")), st = str(f, "stock");
  if (price === undefined || compare === undefined) return { error: "اكتب السعر بالأرقام، مثل 150 أو 149.50." };
  if (st && !/^\d{1,6}$/.test(st)) return { error: "المخزون رقم صحيح، أو اتركه فارغًا لعدم التتبع." };
  const v: Record<string, unknown> = { slug, price_minor: price, compare_minor: compare, stock: st ? Number(st) : null, active: f.get("active") === "on", sort: Number(str(f, "sort")) || 0 };
  for (const k of ["name", "size", "summary", "description"]) for (const l of ["ar", "en"]) v[`${k}_${l}`] = str(f, `${k}_${l}`);
  for (const k of ["features", "uses", "howto"]) for (const l of ["ar", "en"]) v[`${k}_${l}`] = lines(f, `${k}_${l}`);
  const model = str(f, "model"); if (["none", "jar", "bottle"].includes(model)) v.model = model;
  // Column names come from the fixed lists above, never from the form.
  const cols = Object.keys(v), args = Object.values(v);
  let saved: string;
  try {
    const old = str(f, "stock_was");
    if (pid) {
      // Orders may have come in while the form was open: apply only the change the admin made.
      if (st && old && /^\d+$/.test(old)) { const i = cols.indexOf("stock"); args[i] = Number(st) - Number(old); }
      const set = cols.map((c, i) => (c === "stock" && st && old ? `stock=greatest(0,coalesce(stock,0)+$${i + 2})` : `${c}=$${i + 2}`));
      await q(`update products set ${set.join(",")}, updated_at=now() where id=$1`, [z.uuid().parse(pid), ...args]); saved = pid;
    } else saved = (await one(`insert into products(${cols.join(",")}) values(${cols.map((_, i) => `$${i + 1}`).join(",")}) returning id`, args))!.id;
    for (const file of f.getAll("photos")) if (file instanceof File && file.size) {
      const m = await saveImage(file, true);
      await q("insert into product_images(media_id,product_id,sort) values($1,$2,(select coalesce(max(sort),0)+1 from product_images where product_id=$2))", [m, saved]);
    }
  } catch (e: any) {
    if (e.code === "23505") return { error: "رابط الصفحة مستخدم لمنتج آخر." };
    if (e instanceof ImageError) return { error: "حُفظت البيانات، لكن إحدى الصور لم تُرفع. استخدم JPG أو PNG أو WebP حتى 8 ميجابايت." };
    throw e;
  }
  revalidatePath("/", "layout");
  if (!pid) redirect(`/admin/products/${saved}?saved=1`);
  return { ok: "تم حفظ المنتج." };
}
export async function deletePhoto(f: FormData) { await requireAdmin(); await q("delete from media where id=$1 and id in (select media_id from product_images)", [id(f)]); revalidatePath("/", "layout"); }
export async function firstPhoto(f: FormData) { await requireAdmin(); await q("update product_images i set sort=(select min(sort)-1 from product_images where product_id=i.product_id) where media_id=$1", [id(f)]); revalidatePath("/", "layout"); }

export async function moderate(f: FormData) {
  await requireAdmin();
  const status = z.enum(["approved", "rejected", "pending"]).parse(f.get("status"));
  await q("with r as (update reviews set status=$2 where id=$1 returning media_id) update media set is_public=($2='approved') where id in (select media_id from r)", [id(f), status]);
  revalidatePath("/", "layout");
}
export async function eraseCustomer(f: FormData) {
  await requireAdmin();
  const c = id(f);
  await tx(async (t) => {
    await t.query("update orders set name='محذوف', phone='', address='', notes='' where customer_id=$1", [c]);
    await t.query("update customers set name='محذوف', phone='deleted-'||id, address='', updated_at=now() where id=$1", [c]);
  });
  revalidatePath("/admin", "layout");
}

export async function saveSettings(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const v: Record<string, string> = {};
  for (const k of ["facebook", "instagram", "tiktok"]) { v[k] = str(f, k, 300); if (v[k] && !link(v[k])) return { error: "روابط التواصل يجب أن تبدأ بـ https://" }; }
  for (const k of ["whatsapp", "phone"]) {
    const n = str(f, k, 30) && normalisePhone(str(f, k, 30));
    if (n && !/^\d{8,15}$/.test(n)) return { error: "راجع رقم الهاتف أو واتساب." };
    v[k] = k === "whatsapp" && /^01\d{9}$/.test(n) ? "2" + n : n;
  }
  v.email = str(f, "email", 200); if (v.email && !z.email().safeParse(v.email).success) return { error: "راجع البريد الإلكتروني." };
  const ship = pounds(str(f, "shipping")); if (ship === undefined) return { error: "اكتب سعر الشحن بالأرقام." };
  v.shipping_minor = ship === null ? "" : String(ship);
  for (const k of editable) for (const l of ["ar", "en"]) v[`${k}_${l}`] = str(f, `${k}_${l}`, 1500);
  await q("insert into settings(key,value) select * from unnest($1::text[],$2::text[]) on conflict(key) do update set value=excluded.value", [Object.keys(v), Object.values(v)]);
  revalidatePath("/", "layout");
  return { ok: "تم حفظ الإعدادات." };
}
export async function saveFaq(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const v = ["q_ar", "q_en", "a_ar", "a_en"].map((k) => str(f, k, 2000));
  if (v.some((x) => !x)) return { error: "اكتب السؤال والإجابة باللغتين." };
  const sort = Number(str(f, "sort")) || 0, fid = str(f, "id");
  if (fid) await q("update faqs set q_ar=$2,q_en=$3,a_ar=$4,a_en=$5,sort=$6,active=$7 where id=$1", [z.uuid().parse(fid), ...v, sort, f.get("active") === "on"]);
  else await q("insert into faqs(q_ar,q_en,a_ar,a_en,sort) values($1,$2,$3,$4,$5)", [...v, sort]);
  revalidatePath("/", "layout");
  return { ok: "تم الحفظ." };
}
export async function deleteFaq(f: FormData) { await requireAdmin(); await q("delete from faqs where id=$1", [id(f)]); revalidatePath("/", "layout"); }
export async function savePost(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const platform = z.enum(["facebook", "instagram", "tiktok"]).parse(f.get("platform")), url = str(f, "url", 500);
  if (!link(url)) return { error: "رابط المنشور يجب أن يبدأ بـ https://" };
  try {
    const file = fileOf(f, "photo"), media = file ? await saveImage(file, true) : null;
    await q("insert into social_posts(platform,url,caption_ar,caption_en,media_id) values($1,$2,$3,$4,$5)", [platform, url, str(f, "caption_ar", 200), str(f, "caption_en", 200), media]);
  } catch (e) { if (e instanceof ImageError) return { error: "الصورة غير مدعومة. استخدم JPG أو PNG أو WebP حتى 8 ميجابايت." }; throw e; }
  revalidatePath("/", "layout");
  return { ok: "تمت إضافة المنشور." };
}
export async function deletePost(f: FormData) { await requireAdmin(); await q("delete from social_posts where id=$1", [id(f)]); revalidatePath("/", "layout"); }
