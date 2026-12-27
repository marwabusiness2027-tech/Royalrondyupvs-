import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dayTime } from "@/lib/format";
import { moderate } from "../../actions";
const names: Record<string, string> = { pending: "بانتظار المراجعة", approved: "منشور", rejected: "مرفوض" };
export default async function Reviews() {
  await requireAdmin();
  const list = await q("select r.*, p.name_ar, o.number from reviews r join products p on p.id=r.product_id join orders o on o.id=r.order_id order by (r.status='pending') desc, r.created_at desc limit 100");
  return <><h1>تقييمات العملاء</h1><p className="dim">تصل التقييمات فقط ممن استلموا طلباتهم. انشر الإيجابي والسلبي، وارفض ما يحتوي على بيانات شخصية أو إساءة.</p>
    {list.length ? list.map((r) => <section key={r.id} className="rev"><div><b>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</b> <span className={"st " + r.status}>{names[r.status]}</span><p>{r.body}</p><p className="dim">{r.name}، {r.name_ar}، طلب #{r.number}، {dayTime(r.created_at)}</p></div>{r.media_id && <img src={`/media/${r.media_id}`} alt="صورة من العميل" />}
      <form action={moderate}><input type="hidden" name="id" value={r.id} />{r.status !== "approved" && <button className="b" name="status" value="approved">نشر</button>}{r.status !== "rejected" && <button className="b ghost" name="status" value="rejected">{r.status === "approved" ? "إلغاء النشر" : "رفض"}</button>}</form></section>) : <p className="none">لا توجد تقييمات بعد.</p>}</>;
}
