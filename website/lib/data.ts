import "server-only";
import { cache } from "react";
import { one, q } from "./db";
import type { Faq, Locale, Product, Review, SocialPost } from "./types";

const PRODUCT = `select p.*,
  coalesce((select json_agg(json_build_object('id',media_id,'lang',lang) order by sort, media_id) from product_images i where i.product_id=p.id), '[]') photos,
  (select round(avg(rating),1)::float from reviews r where r.product_id=p.id and r.status='approved') rating,
  (select count(*)::int from reviews r where r.product_id=p.id and r.status='approved') review_count
  from products p`;
export const getProducts = cache(() => q<Product>(`${PRODUCT} where active order by sort, created_at`));
export const getAllProducts = () => q<Product>(`${PRODUCT} order by sort, created_at`);
export const getProduct = cache((slug: string) => one<Product>(`${PRODUCT} where slug=$1 and active`, [slug]));
export const getProductById = (id: string) => one<Product>(`${PRODUCT} where p.id=$1`, [id]);
/** The page language's photos first, then the rest. */
export const photosFor = (p: Product, l: Locale) => [...p.photos].sort((a, b) => Number(b.lang === l) - Number(a.lang === l)).map((x) => `/media/${x.id}`);
/** Main picture: the pack render while the 3D view is on, otherwise the first photo. */
export const photoOf = (p: Product) => (p.model !== "none" && p.image) || (p.photos[0] ? `/media/${p.photos[0].id}` : p.image);

export const getReviews = (productId?: string) => q<Review>(
  `select r.*, p.name_ar, p.name_en from reviews r join products p on p.id=r.product_id
   where r.status='approved' and ($1::uuid is null or r.product_id=$1) order by r.created_at desc limit 12`, [productId ?? null]);
export const getFaqs = () => q<Faq>("select * from faqs where active order by sort");
export const getPosts = () => q<SocialPost>("select * from social_posts order by created_at desc limit 6");

export type Settings = Record<string, string>;
export const getSettings = cache(async (): Promise<Settings> =>
  Object.fromEntries((await q("select key,value from settings where value<>''")).map((r) => [r.key, r.value])));
