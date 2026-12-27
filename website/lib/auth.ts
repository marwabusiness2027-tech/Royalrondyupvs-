import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authOptions } from "./auth-options.mjs";
import { pool } from "./db";

const make = () => betterAuth({ ...authOptions(pool()), plugins: [nextCookies()] });
let instance: ReturnType<typeof make> | undefined;
export const auth = () => (instance ??= make());

/** Every admin page and every admin action calls this; there is no other gate. */
export const requireAdmin = cache(async () => {
  const s = await auth().api.getSession({ headers: await headers() });
  if (!s) redirect("/admin/login");
  return s.user;
});
