export type Locale = "ar" | "en";
export type Status = "new" | "confirmed" | "shipped" | "delivered" | "cancelled";
export type Product = {
  id: string; slug: string; name_ar: string; name_en: string; size_ar: string; size_en: string;
  summary_ar: string; summary_en: string; description_ar: string; description_en: string;
  features_ar: string[]; features_en: string[]; uses_ar: string[]; uses_en: string[]; howto_ar: string[]; howto_en: string[];
  price_minor: number | null; compare_minor: number | null; stock: number | null;
  model: "none" | "jar" | "bottle"; image: string; active: boolean; sort: number;
  photos: { id: string; lang: Locale | null }[]; rating: number | null; review_count: number;
};
export type Review = { id: string; name: string; rating: number; body: string; media_id: string | null; created_at: Date; status: string; name_ar: string; name_en: string };
export type Faq = { id: string; q_ar: string; q_en: string; a_ar: string; a_en: string; active: boolean; sort: number };
export type SocialPost = { id: string; platform: "facebook" | "instagram" | "tiktok"; url: string; caption_ar: string; caption_en: string; media_id: string | null };
/** Picks the column for the language: t(product, "name", "ar"). */
export const t = (row: any, field: string, l: Locale) => row[`${field}_${l}`];
