import { z } from "zod";
import { governorates } from "./governorates";

/** Arabic digits, spaces and +20 are all accepted; the result is 01XXXXXXXXX. */
const digits = (raw: string) =>
  raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "");
export const normalisePhone = (raw: string) => digits(raw).replace(/^(00)?20(?=1)/, "0");
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
export const phone = z.string().max(40).transform(normalisePhone).pipe(z.string().regex(/^01[0125]\d{8}$/));
export const orderSchema = z.object({
  request_id: z.uuid(),
  locale: z.enum(["ar", "en"]),
  name: text(3, 80), phone,
  governorate: z.enum(governorates.map((g) => g[0]) as [string, ...string[]]),
  address: text(8, 300),
  notes: z.string().trim().max(500).default(""),
  items: z.array(z.object({ id: z.uuid(), qty: z.number().int().min(1).max(20) })).min(1).max(20)
    .refine((a) => new Set(a.map((i) => i.id)).size === a.length),
});
export type OrderInput = z.infer<typeof orderSchema>;
export const reviewSchema = z.object({
  number: z.string().transform(digits).pipe(z.string().regex(/^\d{4,9}$/)),
  phone, product_id: z.uuid(), name: text(2, 60),
  rating: z.coerce.number().int().min(1).max(5), body: text(5, 1000),
});
