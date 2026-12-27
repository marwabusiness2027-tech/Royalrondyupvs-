import { Stars } from "./bits";
import { OrderForm } from "./order-form";
import { photoOf } from "@/lib/data";
import type { Dict } from "@/lib/dict";
import { day, money } from "@/lib/format";
import { t, type Locale, type Product, type Review } from "@/lib/types";

export function Price({ p, l, d }: { p: Product; l: Locale; d: Dict }) {
  if (p.stock === 0) return <p className="price muted">{d.sold_out}</p>;
  if (p.price_minor === null) return <p className="price muted">{d.price_soon}</p>;
  return <p className="price"><b>{money(p.price_minor, l)}</b>{p.compare_minor !== null && p.compare_minor > p.price_minor && <s>{money(p.compare_minor, l)}</s>}{p.stock !== null && p.stock <= 5 && <span>{d.low}</span>}</p>;
}
export function Reviews({ list, l, d, named }: { list: Review[]; l: Locale; d: Dict; named?: boolean }) {
  if (!list.length) return <div className="empty"><Stars n={0} label="" /><p>{d.reviews_empty}</p><a className="btn line" href={`/${l}/review`}>{d.write_review}</a></div>;
  return <><div className="rv">{list.map((r) => (
    <article key={r.id}><Stars n={r.rating} label={d.stars(r.rating)} />{r.media_id && <img src={`/media/${r.media_id}`} alt="" loading="lazy" />}<p>{r.body}</p>
      <footer><b>{r.name}</b>{named && <span>{t(r, "name", l)}</span>}<time dateTime={new Date(r.created_at).toISOString()}>{day(r.created_at, l)}</time></footer></article>))}</div>
    <p className="more">{d.reviews_p} <a href={`/${l}/review`}>{d.write_review}</a></p></>;
}
export function Order({ products, shipping, l, d }: { products: Product[]; shipping?: string; l: Locale; d: Dict }) {
  const w = Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  return <OrderForm l={l} w={w} shipping={shipping ? Number(shipping) : null} items={products.map((p) => ({ id: p.id, slug: p.slug, name: t(p, "name", l), image: photoOf(p), price: p.price_minor, max: Math.min(20, p.stock ?? 20) }))} />;
}
export const Warning = ({ d }: { d: Dict }) => <aside className="warn"><h3>{d.warn_h}</h3><p>{d.warning}</p><p><b>{d.warn_stop}</b></p></aside>;
