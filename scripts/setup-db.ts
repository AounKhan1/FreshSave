/**
 * Runs before `next build` (and on Vercel): applies migrations and loads demo data into an empty database.
 * Safe to run repeatedly: migrations are tracked, and seeding only happens when there are no users.
 */
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "../src/db";
import { users } from "../src/db/schema";
import { seedDatabase } from "../src/db/seed";

async function main() {
  if (!process.env.DATABASE_URL_UNPOOLED && !process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
    console.warn("[setup-db] DATABASE_URL is not set; skipping database setup.");
    return;
  }
  const existing = await db.execute<{ t: string | null }>(sql`select to_regclass('freshsave.users')::text as t`);
  const hasTables = !!existing.rows[0]?.t;
  const hasMigrations = !!(await db.execute<{ t: string | null }>(sql`select to_regclass('drizzle.__drizzle_migrations')::text as t`)).rows[0]?.t;
  if (!hasTables || hasMigrations) {
    console.log("[setup-db] Applying migrations…");
    await migrate(db, { migrationsFolder: "drizzle" });
  } else {
    console.log("[setup-db] Tables exist (created with db:push); skipping migrations.");
  }
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  if (n === 0) {
    console.log("[setup-db] Empty database: loading demo data…");
    await seedDatabase();
  } else {
    console.log(`[setup-db] ${n} users found; leaving data as is.`);
  }
}

main().then(() => process.exit(0)).catch(e => { console.error("[setup-db] failed:", e); process.exit(1); });
