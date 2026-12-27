import type { Locale } from "@/lib/types";
/** Six-sided badge with a bee: the brand mark, also printed on the packs. */
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-70 -70 140 140" aria-hidden="true" className="mark">
      <path d="M0-62 53.7-31V31L0 62-53.7 31V-31Z" fill="none" stroke="currentColor" strokeWidth="6" />
      <g fill="currentColor"><ellipse cx="0" cy="-26" rx="9" ry="23" transform="rotate(54)" /><ellipse cx="0" cy="-26" rx="9" ry="23" transform="rotate(-54)" /><circle cy="-18" r="8" />
        <path d="M-11 3h22a12 12 0 0 1 1 5h-24a12 12 0 0 1 1-5ZM-12 12h24v6h-24ZM-11 22h22c-2 8-6 13-11 16-5-3-9-8-11-16ZM-8-8h16l2 7h-20Z" /></g>
    </svg>
  );
}
export const Logo = ({ size }: { size?: number }) => <span className="logo"><Mark size={size} /><b dir="ltr">Royal Rondy</b></span>;
export function Stars({ n, label }: { n: number; label: string }) {
  return <span className="stars" role="img" aria-label={label}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= Math.round(n) ? "on" : ""}>★</i>)}</span>;
}
const icons: Record<string, string> = {
  facebook: "M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.3-1.5 1.6-1.5h1.6V3.6A22 22 0 0 0 14.3 3.5c-2.4 0-4 1.5-4 4.1v2.3H7.6V13h2.7v8z",
  instagram: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3Zm4 2.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4Zm0 2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM16.6 6.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z",
  tiktok: "M16.5 3c.3 2.3 1.6 3.7 3.8 3.9v2.7c-1.4.1-2.6-.3-3.8-1.1v5.9c0 6.6-8.400 7.800-11.100 3.100C3.500 14.100 6.200 9.100 11.600 9.200v2.900c-3.100-.3-4.500 2.100-3.500 3.900 1.200 2.100 5.300 1.500 5.300-2V3Z",
  whatsapp: "M12 3a9 9 0 0 0-7.800 13.500L3 21l4.600-1.200A9 9 0 1 0 12 3Zm0 1.700a7.300 7.300 0 1 1-3.900 13.500l-.3-.2-2.500.7.700-2.500-.2-.3A7.300 7.300 0 0 1 12 4.700ZM8.700 7.600c-.2 0-.5.1-.7.3-.3.300-1 .9-1 2.200s1 2.600 1.100 2.800c.1.200 1.900 3 4.700 4.100 2.300.9 2.800.7 3.300.7.500-.1 1.600-.7 1.800-1.300.2-.6.200-1.200.2-1.300l-.5-.3-1.800-.9c-.3-.1-.5-.1-.6.1l-.8 1c-.2.200-.3.200-.6.100a7 7 0 0 1-3.500-3.100c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.900c-.2-.500-.4-.4-.6-.4Z",
};
export const Icon = ({ name }: { name: string }) => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={icons[name]} /></svg>;
export const enLang = (l: Locale) => (l === "ar" ? { lang: "en", dir: "ltr" as const } : {});
export const JsonLd = ({ data }: { data: unknown }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
