import { getSettings } from "@/lib/data";
import { dict } from "@/lib/dict";
import { meta } from "@/lib/seo";
import type { Locale } from "@/lib/types";
type P = { params: Promise<{ locale: Locale }> };
const text = {
  ar: [["ما نجمعه", "عند الطلب: الاسم ورقم الهاتف والمحافظة والعنوان وأي ملاحظات تكتبها. عند التقييم: الاسم الذي تختاره ونص التقييم والصورة إن أضفتها."], ["لماذا نستخدمه", "لتأكيد الطلب وتوصيله ومتابعته، ولنشر تقييمك بعد مراجعته."], ["من يطّلع عليه", "فريق Royal Rondy وشركة الشحن بالقدر اللازم للتوصيل. لا نبيع بياناتك."], ["ملفات الارتباط", "لا نستخدم ملفات تتبع أو إعلانات في صفحات المتجر."], ["حقوقك", "يمكنك طلب نسخة من بياناتك أو تصحيحها أو حذفها عبر وسائل التواصل أسفل الصفحة."]],
  en: [["What we collect", "When you order: your name, phone number, governorate, address and any notes. When you review: the name you choose, your review and a photo if you add one."], ["Why we use it", "To confirm, deliver and follow up your order, and to publish your review once checked."], ["Who sees it", "The Royal Rondy team, and the courier as far as delivery requires. We do not sell your data."], ["Cookies", "The store pages use no tracking or advertising cookies."], ["Your rights", "You can ask for a copy of your data, or for it to be corrected or deleted, through the contact details at the foot of the page."]],
};
export async function generateMetadata({ params }: P) { const l = (await params).locale, d = dict(l); return meta(l, "/privacy", `${d.privacy} | Royal Rondy`, d.privacy_line); }
export default async function Privacy({ params }: P) {
  const l = (await params).locale, d = dict(l, await getSettings());
  return <section className="page"><div className="in narrow"><h1>{d.privacy}</h1>{text[l].map(([h, p]) => <div key={h}><h2>{h}</h2><p>{p}</p></div>)}</div></section>;
}
