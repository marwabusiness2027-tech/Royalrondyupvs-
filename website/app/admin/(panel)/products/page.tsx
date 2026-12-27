import { requireAdmin } from "@/lib/auth";
import { getAllProducts, photoOf } from "@/lib/data";
import { money } from "@/lib/format";
export default async function Products() {
  await requireAdmin();
  const list = await getAllProducts();
  return <><div className="head"><h1>المنتجات والمخزون</h1><a className="b" href="/admin/products/new">إضافة منتج</a></div><div className="scroll"><table><thead><tr><th>المنتج</th><th>السعر</th><th>المخزون</th><th>الظهور</th><th /></tr></thead><tbody>{list.map((p) => <tr key={p.id}><td><div className="prod">{photoOf(p) && <img src={photoOf(p)} alt="" />}<span>{p.name_ar}<br /><span className="dim">{p.name_en}</span></span></div></td><td>{p.price_minor === null ? "غير محدد" : money(p.price_minor, "ar")}</td><td>{p.stock === null ? "غير متتبَّع" : p.stock === 0 ? "نفد" : p.stock}</td><td>{p.active ? "ظاهر" : "مخفي"}</td><td><a href={`/admin/products/${p.id}`}>تعديل</a></td></tr>)}</tbody></table></div></>;
}
