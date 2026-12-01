import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: Pool };

function makePool() {
  // Direct (unpooled) connection so the per-connection search_path below always applies.
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  const pool = new Pool({
    connectionString: url,
    max: process.env.VERCEL ? 3 : 10,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    // Raw SQL in the app uses unqualified table names; resolve them to the freshsave schema first.
    options: "-c search_path=freshsave,public",
  });
  return pool;
}

const pool = globalForDb.pool ?? makePool();
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
