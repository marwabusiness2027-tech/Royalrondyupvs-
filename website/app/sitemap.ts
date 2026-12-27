import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/data";
import { siteUrl } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["", ...(await getProducts()).map((p) => `/products/${p.slug}`), "/privacy"];
  return paths.flatMap((p) => ["ar", "en"].map((l) => ({ url: `${siteUrl}/${l}${p}`, alternates: { languages: { ar: `${siteUrl}/ar${p}`, en: `${siteUrl}/en${p}` } } })));
}
