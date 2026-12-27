import { siteUrl } from "@/lib/seo";
export default function robots() { return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/ar/order/", "/en/order/"] }, sitemap: `${siteUrl}/sitemap.xml` }; }
