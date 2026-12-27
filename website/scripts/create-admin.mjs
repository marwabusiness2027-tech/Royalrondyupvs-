// Usage: npm run admin:create -- you@example.com
// Prints a strong password once. Run again with the same email to reset it.
import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { authOptions } from "../lib/auth-options.mjs";
import { makePool } from "../lib/pool.mjs";
const email = process.argv[2]?.toLowerCase();
if (!email?.includes("@")) { console.error("Usage: npm run admin:create -- you@example.com"); process.exit(1); }
const password = process.env.ADMIN_PASSWORD || randomBytes(15).toString("base64url");
const pool = makePool();
const auth = betterAuth(authOptions(pool, { allowSignUp: true }));
const existing = (await pool.query('select id from "user" where email=$1', [email])).rows[0];
if (existing) {
  const ctx = await auth.$context;
  await ctx.internalAdapter.updatePassword(existing.id, await ctx.password.hash(password));
  await pool.query('delete from session where "userId"=$1', [existing.id]);
} else await auth.api.signUpEmail({ body: { email, password, name: "Admin" } });
console.log(`${existing ? "Password reset" : "Admin created"}: ${email}`);
if (!process.env.ADMIN_PASSWORD) console.log(`Password (shown once): ${password}`);
await pool.end();
