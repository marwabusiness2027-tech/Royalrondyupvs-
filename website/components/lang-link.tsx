"use client";
import { usePathname } from "next/navigation";
/** Same page in the other language. */
export function LangLink({ to, label }: { to: "ar" | "en"; label: string }) {
  const path = usePathname().replace(/^\/(ar|en)/, `/${to}`);
  return <a href={path} lang={to} hrefLang={to} className="lang">{label}</a>;
}
