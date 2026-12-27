import "@fontsource-variable/cairo/index.css";
import "@fontsource/amiri/arabic-700.css";
import "@fontsource/amiri/latin-700.css";
import "@fontsource/cinzel/latin-600.css";
import "../site.css";
import { notFound } from "next/navigation";
import { Icon, JsonLd, Logo } from "@/components/bits";
import { LangLink } from "@/components/lang-link";
import { getProducts, getSettings } from "@/lib/data";
import { dict } from "@/lib/dict";
import { waLink } from "@/lib/format";
import { siteUrl } from "@/lib/seo";
import { t, type Locale } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { metadataBase: new URL(siteUrl), icons: { icon: "/icon.svg" } };
export const viewport = { themeColor: "#12100e" };

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const l = (await params).locale as Locale;
  if (l !== "ar" && l !== "en") notFound();
  const s = await getSettings(), d = dict(l, s), products = await getProducts();
  const nav = [["products", d.nav_products], ["why", d.nav_why], ["use", d.nav_use], ["science", d.nav_science], ["reviews", d.nav_reviews], ["faq", d.nav_faq]];
  const links = nav.map(([id, n]) => <a key={id} href={`/${l}#${id}`}>{n}</a>);
  const other = l === "ar" ? "en" : "ar";
  const lang = <LangLink to={other} label={d.other} />;
  const social = ["facebook", "instagram", "tiktok"].filter((k) => s[k]);
  return (
    <html lang={l} dir={l === "ar" ? "rtl" : "ltr"}>
      <body>
        <a className="skip" href="#main">{d.skip}</a>
        <header className="top"><div className="in">
          <a href={`/${l}`} aria-label={d.brand}><Logo size={38} /></a>
          <nav aria-label={d.menu}>{links}</nav>
          <div className="end">{lang}<a className="btn gold sm" href={`/${l}#order`}>{d.nav_order}</a>
            <details className="burger"><summary aria-label={d.menu}><i /></summary><nav>{links}</nav></details></div>
        </div></header>
        <main id="main">{children}</main>
        <footer><div className="in">
          <div><Logo size={52} /><p {...{ lang: "en", dir: "ltr" }} className="tag">{d.tagline}</p></div>
          <nav aria-label={d.nav_products}>{products.map((p) => <a key={p.id} href={`/${l}/products/${p.slug}`}>{t(p, "name", l)}</a>)}<a href={`/${l}/review`}>{d.write_review}</a><a href={`/${l}/privacy`}>{d.privacy}</a></nav>
          <div className="contact">{s.phone && <a href={`tel:${s.phone}`} dir="ltr">{s.phone}</a>}{s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
            <div className="icons">{social.map((k) => <a key={k} href={s[k]} aria-label={k} rel="noopener" target="_blank"><Icon name={k} /></a>)}{s.whatsapp && <a href={waLink(s.whatsapp, d.wa_text)} aria-label="WhatsApp" rel="noopener" target="_blank"><Icon name="whatsapp" /></a>}</div></div>
          <p className="fine">{d.footer_note}</p>
        </div></footer>
        {s.whatsapp && <a className="wa" href={waLink(s.whatsapp, d.wa_text)} rel="noopener" target="_blank" aria-label={d.wa}><Icon name="whatsapp" /></a>}
        <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: "Royal Rondy", url: siteUrl, logo: `${siteUrl}/icon.svg`, sameAs: social.map((k) => s[k]) }} />
      </body>
    </html>
  );
}
