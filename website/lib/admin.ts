import type { Status } from "./types";
export const statusName: Record<Status, string> = { new: "جديد", confirmed: "مؤكد", shipped: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي" };
export const statuses = Object.keys(statusName) as Status[];
