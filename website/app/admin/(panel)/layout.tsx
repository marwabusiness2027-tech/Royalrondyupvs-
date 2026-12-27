import { Logo } from "@/components/bits";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { signOut } from "../actions";
export default async function Panel({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const n = (await one("select (select count(*)::int from orders where status='new') o, (select count(*)::int from reviews where status='pending') r"))!;
  return <div className="shell"><aside><a href="/admin"><Logo size={34} /></a><nav>
    <a href="/admin">نظرة عامة</a><a href="/admin/orders">الطلبات{n.o > 0 && <b>{n.o}</b>}</a><a href="/admin/products">المنتجات والمخزون</a><a href="/admin/customers">العملاء</a><a href="/admin/reviews">التقييمات{n.r > 0 && <b>{n.r}</b>}</a><a href="/admin/content">المحتوى والإعدادات</a></nav>
    <div className="foot"><a href="/ar">عرض الموقع</a><form action={signOut}><button>تسجيل الخروج</button></form></div></aside><main>{children}</main></div>;
}
