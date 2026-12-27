/** Shared by the site and the command-line scripts.
 * @param {import("pg").Pool} pool
 * @returns {import("better-auth").BetterAuthOptions & { emailAndPassword: { enabled: true } }} */
export function authOptions(pool, { allowSignUp = false } = {}) {
  const url = process.env.SITE_URL || "http://localhost:3000";
  return {
    database: pool,
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: url,
    // Only `npm run admin:create` may create accounts; the public endpoint is closed.
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, minPasswordLength: 12 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60, customRules: { "/sign-in/email": { window: 300, max: 8 } } },
    advanced: { useSecureCookies: url.startsWith("https://") },
    telemetry: { enabled: false },
  };
}
