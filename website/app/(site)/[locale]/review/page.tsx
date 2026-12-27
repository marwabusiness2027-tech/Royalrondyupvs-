import { ReviewForm } from "@/components/review-form";
import { getProducts } from "@/lib/data";
import { dict } from "@/lib/dict";
import { meta } from "@/lib/seo";
import { t, type Locale } from "@/lib/types";
type P = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: P) { const l = (await params).locale, d = dict(l); return meta(l, "/review", `${d.rv_h} | Royal Rondy`, d.rv_p); }
export default async function Review({ params }: P) {
  const l = (await params).locale, d = dict(l), products = await getProducts();
  const w = Object.fromEntries(Object.entries(d).filter(([k, v]) => typeof v === "string" && /^(rv_|e_|sending)/.test(k))) as Record<string, string>;
  return <section className="page"><div className="in narrow"><h1>{d.rv_h}</h1><p className="lead">{d.rv_p}</p><ReviewForm w={w} products={products.map((p) => ({ id: p.id, name: t(p, "name", l) }))} /></div></section>;
}
