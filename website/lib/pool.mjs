import pg from "pg";
export function makePool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  return new pg.Pool({
    connectionString: process.env.DATABASE_URL, max: 5,
    // Supabase signs with its own CA: paste its certificate into DATABASE_CA.
    ssl: process.env.DATABASE_SSL === "require"
      ? { rejectUnauthorized: true, ca: process.env.DATABASE_CA?.replaceAll("\\n", "\n") || undefined } : undefined,
  });
}
