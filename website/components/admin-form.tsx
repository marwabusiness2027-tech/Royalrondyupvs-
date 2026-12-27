"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { AdminState } from "@/app/admin/actions";
/** Form that reports what happened. Values stay as typed when saving fails; `add` forms empty once saved. */
export function AForm({ action, children, button = "حفظ", add }: { action: (s: AdminState, f: FormData) => Promise<AdminState>; children: React.ReactNode; button?: string; add?: boolean }) {
  const [s, go, busy] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!s.ok) return;
    if (add) form.current?.reset(); // and never upload the same photos twice
    else form.current?.querySelectorAll<HTMLInputElement>("input[type=file]").forEach((i) => (i.value = ""));
  }, [s, add]);
  return <form ref={form} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => go(f)); }}>
    {children}<div className="save"><button className="b" disabled={busy}>{busy ? "جارٍ الحفظ…" : button}</button>{s.error && <p role="alert" className="bad">{s.error}</p>}{s.ok && !busy && <p role="status" className="good">{s.ok}</p>}</div></form>;
}
export function Confirm({ action, id, label, ask }: { action: (f: FormData) => Promise<void>; id: string; label: string; ask: string }) {
  return <details className="confirm"><summary>{label}</summary><form action={action}><input type="hidden" name="id" value={id} /><p>{ask}</p><button className="b red">نعم، {label}</button></form></details>;
}
