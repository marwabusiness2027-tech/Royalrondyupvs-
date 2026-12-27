import { notFound } from "next/navigation";
import { Icon } from "@/components/bits";
import { getSettings } from "@/lib/data";
import { one } from "@/lib/db";
import { dict } from "@/lib/dict";
import { money, waLink } from "@/lib/format";
import { getOrderItems } from "@/lib/orders";
import { t, type Locale, type Status } from "@/lib/types";
export const metadata = { title: "Royal Rondy", robots: { index: false }, referrer: "no-referrer" as const };

// Shows no name, phone or address: the link may be shared or left open.
export default async function Done({ params }: { params: Promise<{ locale: Locale; token: string }> }) {
  const { locale: l, token } = await params;
  const o = /^[0-9a-f-]{36}$/.test(token) ? await one("select id,number,status,items_minor,shipping_minor,total_minor from orders where token=$1", [token]) : undefined;
  if (!o) notFound();
  const [items, s] = await Promise.all([getOrderItems(o.id), getSettings()]), d = dict(l, s), show = (n: number | null) => (n === null ? d.tbc : money(n, l));
  return <section className="page"><div className="in narrow"><h1>{d.done_h}</h1><p className="lead">{d.done_p}</p>
    <div className="receipt"><p className="num"><span>{d.order_no}</span><b>{String(o.number)}</b><em>{d.st[o.status as Status]}</em></p>
      <ul>{items.map((i) => <li key={i.id}><span>{t(i, "name", l)} × {i.qty}</span><span>{show(i.unit_minor === null ? null : i.unit_minor * i.qty)}</span></li>)}</ul>
      <dl className="sum"><div><dt>{d.shipping}</dt><dd>{show(o.shipping_minor)}</dd></div><div className="all"><dt>{d.total}</dt><dd>{show(o.total_minor)}</dd></div></dl></div>
    <p>{d.done_keep}</p><div className="acts">{s.whatsapp && <a className="btn gold" href={waLink(s.whatsapp, `${d.order_no}: ${o.number}`)} rel="noopener" target="_blank"><Icon name="whatsapp" />{d.done_wa}</a>}<a className="btn line" href={`/${l}`}>{d.home}</a></div></div></section>;
}
