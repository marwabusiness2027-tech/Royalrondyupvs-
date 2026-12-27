import type { Locale } from "./types";
export const money = (minor: number, l: Locale) =>
  new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP", minimumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);
export const day = (d: Date | string, l: Locale) =>
  new Intl.DateTimeFormat(l === "ar" ? "ar-EG" : "en-GB", { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(d));
export const dayTime = (d: Date | string) =>
  new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }).format(new Date(d));
export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
