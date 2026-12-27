"use client";
import { useActionState } from "react";
import { sendReview } from "@/app/(site)/actions";
export function ReviewForm({ products, w }: { products: { id: string; name: string }[]; w: Record<string, string> }) {
  const [s, action, busy] = useActionState(sendReview, {});
  if (s.ok) return <p className="okbox" role="status">{w.rv_ok}</p>;
  return (
    <form action={action} className="order-form">
      {s.error && <p className="alert" role="alert">{w["rv_e_" + s.error] ?? w["e_" + s.error]}</p>}
      <div className="two"><label>{w.rv_number}<input name="number" inputMode="numeric" required dir="ltr" placeholder="1001" /></label><label>{w.rv_phone}<input name="phone" type="tel" required dir="ltr" placeholder="01012345678" /></label></div>
      <div className="two"><label>{w.rv_product}<select name="product_id" required>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>{w.rv_name}<input name="name" required minLength={2} maxLength={60} /></label></div>
      <fieldset className="rate"><legend>{w.rv_rating}</legend>{[5, 4, 3, 2, 1].map((n) => <span key={n}><input type="radio" name="rating" value={n} id={"r" + n} required /><label htmlFor={"r" + n} aria-label={`${n}/5`}>★</label></span>)}</fieldset>
      <label>{w.rv_body}<textarea name="body" rows={4} required minLength={5} maxLength={1000} /></label>
      <label>{w.rv_photo}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
      <button className="btn gold wide" disabled={busy}>{busy ? w.sending : w.rv_send}</button>
    </form>
  );
}
