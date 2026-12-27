import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { enLang, JsonLd } from "@/components/bits";
import { Order, Price, Reviews, Warning } from "@/components/sections";
import { Viewer } from "@/components/viewer";
import { getProduct, getProducts, getReviews, getSettings, photoOf, photosFor } from "@/lib/data";
import { dict } from "@/lib/dict";
import { meta, siteUrl } from "@/lib/seo";
import { t, type Locale } from "@/lib/types";

type P = { params: Promise<{ locale: Locale; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l, slug } = await params, p = await getProduct(slug);
  return p ? meta(l, `/products/${slug}`, `${t(p, "name", l)}${t(p, "size", l) ? " " + t(p, "size", l) : ""} | Royal Rondy`, t(p, "summary", l), photosFor(p, l)[0]) : {};
}
export default async function ProductPage({ params }: P) {
  const { locale: l, slug } = await params, p = await getProduct(slug);
  if (!p) notFound();
  const [all, reviews, s] = await Promise.all([getProducts(), getReviews(p.id), getSettings()]);
  const d = dict(l, s), name = t(p, "name", l), list = (k: string) => (t(p, k, l) as string[]).map((x) => <li key={x}>{x}</li>);
  const others = all.filter((x) => x.id !== p.id);
  return (<>
    <section className="pd"><div className="in">
      <div><Viewer shape={p.model} src={p.model === "none" ? photoOf(p) : p.image || photoOf(p)} alt={name} hint={d.drag} eager />
        {p.model !== "none" && p.photos.length > 0 && <div className="thumbs" aria-label={d.photos}>{photosFor(p, l).map((m, i) => <a key={m} href={m}><img src={m} alt={`${name} ${i + 1}`} loading="lazy" /></a>)}</div>}</div>
      <div className="say"><h1><span {...enLang(l)}>{l === "ar" ? `Royal Rondy – ${p.name_en}` : "Royal Rondy"}</span><strong>{name}</strong></h1>
        {t(p, "size", l) && <p className="size">{t(p, "size", l)}</p>}<p>{t(p, "description", l)}</p><Price p={p} l={l} d={d} />
        {p.stock !== 0 && <a className="btn gold" href="#order" data-buy={p.slug}>{d.order_product(name)}</a>}</div>
    </div></section>
    <section className="sand"><div className="in split"><div><h2>{d.features_h}</h2><ul className="ticks">{list("features")}</ul></div><div><h2>{d.uses_h}</h2><ul className="ticks">{list("uses")}</ul></div></div></section>
    {p.model === "jar" && <section className="paper"><div className="in"><h2>{d.ingredients_h}</h2><dl className="ing">{d.ingredients.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><p className="more">{d.full_list} <a href={`/${l}#why`}>{d.evidence_h}</a></p></div></section>}
    <section className="sand"><div className="in split"><div><h2>{d.use_h}</h2><ol className="steps">{list("howto")}</ol></div><Warning d={d} /></div></section>
    <section className="dark" id="reviews"><div className="in"><h2>{d.reviews_h}</h2><Reviews list={reviews} l={l} d={d} /></div></section>
    <section className="order" id="order"><div className="in"><div className="side"><h2>{d.order_h}</h2><p className="lead">{d.order_p}</p>
      {others.length > 0 && <><h3>{d.related}</h3>{others.map((o) => <a className="mini" key={o.id} href={`/${l}/products/${o.slug}`}><img src={photoOf(o)} alt="" loading="lazy" /><b>{t(o, "name", l)}</b></a>)}</>}</div>
      <Order products={all} shipping={s.shipping_minor} l={l} d={d} /></div></section>
    <JsonLd data={{ "@context": "https://schema.org", "@type": "Product", name: `Royal Rondy ${name}`, description: t(p, "summary", l), image: (p.photos.length ? photosFor(p, l) : [photoOf(p)]).map((x) => siteUrl + x), brand: { "@type": "Brand", name: "Royal Rondy" },
      ...(p.price_minor !== null && { offers: { "@type": "Offer", url: `${siteUrl}/${l}/products/${p.slug}`, priceCurrency: "EGP", price: (p.price_minor / 100).toFixed(2), availability: `https://schema.org/${p.stock === 0 ? "OutOfStock" : "InStock"}` } }),
      ...(p.rating && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.review_count } }) }} />
  </>);
}
