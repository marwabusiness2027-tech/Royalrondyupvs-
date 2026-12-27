import "@fontsource-variable/cairo/index.css";
import "@fontsource/cinzel/latin-600.css";
import "./admin.css";
export const metadata = { title: "لوحة تحكم Royal Rondy", robots: { index: false, follow: false }, icons: { icon: "/icon.svg" } };
export const dynamic = "force-dynamic";
export default function L({ children }: { children: React.ReactNode }) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
