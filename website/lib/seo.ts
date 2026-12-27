import type { Metadata } from "next";
import type { Locale } from "./types";
export const siteUrl = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const meta = (l: Locale, path: string, title: string, description: string, image = "/images/og.jpg"): Metadata => ({
  title, description,
  alternates: { canonical: `/${l}${path}`, languages: { ar: `/ar${path}`, en: `/en${path}`, "x-default": `/ar${path}` } },
  openGraph: { title, description, url: `/${l}${path}`, siteName: "Royal Rondy", locale: l === "ar" ? "ar_EG" : "en_US", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
});
