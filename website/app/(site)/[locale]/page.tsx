import type { Metadata } from "next";
import { enLang, Icon, JsonLd } from "@/components/bits";
import { Order, Price, Reviews, Warning } from "@/components/sections";
import { Viewer } from "@/components/viewer";
import { getFaqs, getPosts, getProducts, getReviews, getSettings, photoOf, photosFor } from "@/lib/data";
import { dict, studies } from "@/lib/dict";
import { waLink } from "@/lib/format";
import { meta } from "@/lib/seo";
import { t, type Locale } from "@/lib/types";

type P = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = (await params).locale, d = dict(l); return meta(l, "", d.meta_title, d.meta_desc); }

export default async function Home({ params }: P) {
  const l = (await params).locale;
  const [products, reviews, faqs, posts, s] = await Promise.all([getProducts(), getReviews(), getFaqs(), getPosts(), getSettings()]);
  const d = dict(l, s);
  const cream = products.find((p) => p.model === "jar"), oil = products.find((p) => p.model === "bottle");
  // One photo can belong to both products (the set); show it once, first.
  const shots = [...(cream ? photosFor(cream, l).map((s) => [s, d.set_alt]) : []), ...(oil ? photosFor(oil, l).slice(0, cream?.photos.length && oil.photos.length > 1 ? -1 : undefined).map((s) => [s, t(oil, "name", l)]) : [])];
  const social = (["facebook", "instagram", "tiktok"] as const).filter((k) => s[k]);
  return (<>
    <section className="hero"><div className="in">
      <div className="say">
        <h1><span {...enLang("ar")}>Royal Rondy<em>Bee Venom Therapy</em></span><strong>{d.hero_title}</strong></h1>
        <p>{d.hero_text}</p>
        <div className="acts"><a className="btn gold" href="#order">{d.order_now}</a><a className="btn line" href="#products">{d.discover}</a></div>
      </div>
      <div className="comb">
        <img className="hx h1x" src="/images/bee.webp" alt={d.bee_alt} fetchPriority="high" /><img className="hx h2x" src="/images/knee.webp" alt={d.knee_alt} /><img className="hx h3x" src="/images/back.webp" alt={d.back_alt} /><i className="hx h4x" />
        <img className="pk oil" src="/images/oil.webp" alt="" /><img className="pk jar" src="/images/cream.webp" alt={d.hero_alt} />
      </div>
    </div></section>

    <section className="sand" id="products"><div className="in">
      <h2>{d.products_h}</h2><p className="lead">{d.products_p}</p>
      <div className="cards">{products.map((p) => (
        <article key={p.id} className="card">
          <Viewer shape={p.model} src={photoOf(p)} alt={t(p, "name", l)} hint={d.drag} />
          <div className="body"><p className="latin" {...enLang(l)}>{l === "ar" ? p.name_en : ""}</p><h3><a href={`/${l}/products/${p.slug}`}>{t(p, "name", l)}</a>{t(p, "size", l) && <small>{t(p, "size", l)}</small>}</h3>
            {p.rating && <Stars2 n={p.rating} c={p.review_count} label={d.stars(p.rating)} />}
            <p>{t(p, "summary", l)}</p><Price p={p} l={l} d={d} />
            <div className="acts">{p.stock !== 0 && <a className="btn dark" href="#order" data-buy={p.slug}>{d.order_product(t(p, "name", l))}</a>}<a className="link" href={`/${l}/products/${p.slug}`}>{d.details}</a></div></div>
        </article>))}</div>
      {cream && oil && <div className="versus"><div><h3>{d.compare_h}</h3><p>{d.compare_p}</p></div>
        <table><thead><tr><td /><th scope="col">{d.cream}</th><th scope="col">{d.oil}</th></tr></thead><tbody>{d.compare.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody></table></div>}
    </div></section>

    {shots.length > 0 && <section className="shots" aria-label={d.shots_h}><div className="in"><h2>{d.shots_h}</h2></div><div className="strip" tabIndex={0}>{shots.map(([src, alt], i) => <a key={src} href={src}><img src={src} alt={`${alt} ${i + 1}`} loading="lazy" /></a>)}</div></section>}

    <section className="why" id="why"><div className="in">
      <div className="whytop"><div><h2>{d.why_h}</h2><p className="lead">{d.why_text}</p></div></div>
      <div className="cells">{d.molecules.map(([a, b, c]) => <div key={a}><h3 lang="en" dir="ltr">{a}</h3><b>{b}</b><p>{c}</p></div>)}</div>
      <h3 className="evh">{d.evidence_h}</h3>
      <ol className="ev">{d.evidence.map(([a, b, c]) => <li key={a}><h4>{a}</h4><p><b>{d.shows}</b>{b}</p><p><b>{d.limits}</b>{c}</p></li>)}</ol>
      <p className="note">{d.evidence_note}</p>
    </div></section>

    <section className="ben"><div className="in"><img src="/images/back.webp" alt={d.back_alt} loading="lazy" /><div><h2>{d.benefits_h}</h2><ul>{d.benefits.map((b) => <li key={b}>{b}</li>)}</ul></div><img src="/images/knee.webp" alt={d.knee_alt} loading="lazy" /></div></section>

    <section className="sand" id="use"><div className="in"><h2>{d.use_h}</h2>
      <div className="use">{[cream, oil].map((p) => p && <div key={p.id}><img src={photoOf(p)} alt="" loading="lazy" /><div><h3>{t(p, "name", l)}</h3><ol>{t(p, "howto", l).map((x: string) => <li key={x}>{x}</li>)}</ol></div></div>)}</div>
      <Warning d={d} /></div></section>

    <section className="paper" id="science"><div className="in"><h2>{d.science_h}</h2><p className="lead">{d.science_p}</p>
      <ul className="papers">{studies.map((x) => <li key={x.doi}><b>{x[l][0]}</b><div><p>{x[l][1]}</p><cite lang="en" dir="ltr">{x.cite}</cite></div><a href={`https://doi.org/${x.doi}`} rel="noopener" target="_blank">{d.read}</a></li>)}</ul></div></section>

    <section className="dark" id="reviews"><div className="in"><h2>{d.reviews_h}</h2><Reviews list={reviews} l={l} d={d} named /></div></section>

    <section className="sand" id="faq"><div className="in faq"><h2>{d.faq_h}</h2><div>{faqs.map((f, i) => <details key={f.id} open={i === 0}><summary>{t(f, "q", l)}</summary><p>{t(f, "a", l)}</p></details>)}</div></div></section>

    <section className="order" id="order"><div className="in"><div className="side"><h2>{d.order_h}</h2><p className="lead">{d.order_p}</p>
      {s.whatsapp && <a className="btn line" href={waLink(s.whatsapp, d.wa_text)} rel="noopener" target="_blank"><Icon name="whatsapp" />{d.wa}</a>}
      <div className="duo"><img src="/images/oil.webp" alt="" loading="lazy" /><img src="/images/cream.webp" alt="" loading="lazy" /></div></div>
      <Order products={products} shipping={s.shipping_minor} l={l} d={d} /></div></section>

    {(social.length > 0 || posts.length > 0) && <section className="dark social"><div className="in"><h2>{d.social_h}</h2>
      <div className="icons">{social.map((k) => <a key={k} href={s[k]} rel="noopener" target="_blank"><Icon name={k} /><span className="cap">{k}</span></a>)}</div>
      {posts.length > 0 ? <div className="posts">{posts.map((p) => <a key={p.id} href={p.url} rel="noopener" target="_blank">{p.media_id ? <img src={`/media/${p.media_id}`} alt="" loading="lazy" /> : <span className="ph"><Icon name={p.platform} /></span>}<b>{t(p, "caption", l) || p.platform}</b></a>)}</div> : <p className="lead">{d.social_soon}</p>}</div></section>}
    <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: t(f, "q", l), acceptedAnswer: { "@type": "Answer", text: t(f, "a", l) } })) }} />
  </>);
}
const Stars2 = ({ n, c, label }: { n: number; c: number; label: string }) => <p className="rate-line" aria-label={label}>★ {n} ({c})</p>;
