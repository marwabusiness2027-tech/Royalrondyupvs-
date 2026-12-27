"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { placeOrder } from "@/app/(site)/actions";
import { money } from "@/lib/format";
import { governorates } from "@/lib/governorates";
import type { Locale } from "@/lib/types";

export type OrderItem = { id: string; slug: string; name: string; image: string; price: number | null; max: number };
export function OrderForm({ items, shipping, l, w }: { items: OrderItem[]; shipping: number | null; l: Locale; w: Record<string, string> }) {
  const [state, action, busy] = useActionState(placeOrder, {});
  const [qty, setQty] = useState<Record<string, number>>({});
  const [v, setV] = useState({ name: "", phone: "", governorate: "", address: "", notes: "" });
  const [rid, setRid] = useState("");
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    setRid(crypto.randomUUID());
    // Buy buttons link to ?buy=<slug>#order or, on this page, carry data-buy.
    const add = (slug: string | null) => { const i = items.find((i) => i.slug === slug); if (i && i.max > 0) setQty((q) => ({ ...q, [i.id]: q[i.id] || 1 })); };
    add(new URLSearchParams(location.search).get("buy"));
    const click = (e: MouseEvent) => add((e.target as Element).closest?.("[data-buy]")?.getAttribute("data-buy") ?? null);
    document.addEventListener("click", click); return () => document.removeEventListener("click", click);
  }, [items]);
  useEffect(() => { if (state.error) box.current?.querySelector<HTMLElement>("[aria-invalid=true], .alert")?.focus(); }, [state]);
  const bad = (k: string) => state.fields?.includes(k);
  const err = (k: string) => bad(k) && <span className="err" id={"e-" + k}>{w["e_" + k]}</span>;
  const field = (k: keyof typeof v) => ({ id: "f-" + k, name: k, value: v[k], onChange: (e: any) => setV({ ...v, [k]: e.target.value }), "aria-invalid": bad(k) || undefined, "aria-describedby": bad(k) ? "e-" + k : undefined });
  const set = (i: OrderItem, n: number) => setQty({ ...qty, [i.id]: Math.max(0, Math.min(i.max, n || 0)) });
  const chosen = items.filter((i) => qty[i.id]);
  const sub = chosen.some((i) => i.price === null) ? null : chosen.reduce((s, i) => s + i.price! * qty[i.id], 0);
  const show = (n: number | null) => (n === null ? w.tbc : money(n, l));
  return (
    <form action={action} ref={box} className="order-form" noValidate>
      <input type="hidden" name="request_id" value={rid} /><input type="hidden" name="locale" value={l} />
      {state.error && <p className="alert" role="alert" tabIndex={-1}>{w["e_" + state.error] ?? w.e_server}</p>}
      <fieldset aria-describedby={bad("items") ? "e-items" : undefined}><legend>{w.f_products}</legend>
        {items.map((i) => (
          <div className={"pick" + (qty[i.id] ? " on" : "")} key={i.id}>
            <img src={i.image} alt="" loading="lazy" /><div><b>{i.name}</b><small>{i.max < 1 ? w.sold_out : i.price === null ? w.price_soon : money(i.price, l)}</small></div>
            <div className="qty">
              <button type="button" onClick={() => set(i, (qty[i.id] || 0) - 1)} disabled={!qty[i.id]} aria-label={`${w.less} ${i.name}`}>−</button>
              <input name={"qty:" + i.id} type="number" inputMode="numeric" min={0} max={i.max} value={qty[i.id] || 0} onChange={(e) => set(i, parseInt(e.target.value))} aria-label={`${w.f_qty} ${i.name}`} />
              <button type="button" onClick={() => set(i, (qty[i.id] || 0) + 1)} disabled={(qty[i.id] || 0) >= i.max} aria-label={`${w.more} ${i.name}`}>+</button>
            </div>
          </div>))}
        {err("items")}
      </fieldset>
      <div className="two">
        <label>{w.f_name}<input {...field("name")} autoComplete="name" />{err("name")}</label>
        <label>{w.f_phone}<input {...field("phone")} type="tel" autoComplete="tel" dir="ltr" placeholder="01012345678" />{err("phone") || <small>{w.f_phone_h}</small>}</label>
      </div>
      <label>{w.f_gov}<select {...field("governorate")}><option value="">{w.f_gov_pick}</option>{governorates.map(([a, e]) => <option key={a} value={a}>{l === "ar" ? a : e}</option>)}</select>{err("governorate")}</label>
      <label>{w.f_address}<textarea {...field("address")} rows={2} autoComplete="street-address" />{err("address") || <small>{w.f_address_h}</small>}</label>
      <label>{w.f_notes}<textarea {...field("notes")} rows={2} />{err("notes")}</label>
      <dl className="sum"><div><dt>{w.subtotal}</dt><dd>{chosen.length ? show(sub) : "—"}</dd></div><div><dt>{w.shipping}</dt><dd>{show(shipping)}</dd></div>
        <div className="all"><dt>{w.total}</dt><dd>{chosen.length ? show(sub === null || shipping === null ? null : sub + shipping) : "—"}</dd></div></dl>
      <button className="btn gold wide" disabled={busy || !rid}>{busy ? w.sending : w.submit}</button>
      <p className="fine">{w.privacy_line} <a href={`/${l}/privacy`}>{w.privacy}</a></p>
    </form>
  );
}
