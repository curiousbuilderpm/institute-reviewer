import path from "node:path";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

/**
 * One Drizzle API, two drivers:
 *  - DATABASE_URL set   → real Postgres (Supabase / Neon / RDS) via postgres-js.
 *  - DATABASE_URL unset → embedded Postgres (PGlite, WASM) persisted to ./.data/pglite.
 *    Zero-install local dev with the same SQL and the same migrations.
 */
export type DB = PgliteDatabase<typeof schema>;

export async function connect(opts: { migrate: boolean }): Promise<{ db: DB; close: () => Promise<void> }> {
  const url = process.env.DATABASE_URL;
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const postgres = (await import("postgres")).default;
    const client = postgres(url, {
      max: 10,
      // Poolers in transaction mode (Supabase Supavisor on :6543, PgBouncer) don't keep
      // named prepared statements, and Supavisor before 2.10 hangs on pipelined queries:
      // their answers never arrive. One query per connection at a time avoids both.
      prepare: false,
      max_pipeline: 1,
      // Backstop: a pooler that stops answering fails the query (error page) instead of
      // hanging the request and holding a pooler slot until Vercel kills the function.
      query_timeout: 15,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    const db = drizzle(client, { schema });
    if (opts.migrate) {
      const { migrate } = await import("drizzle-orm/postgres-js/migrator");
      await migrate(db, { migrationsFolder });
    }
    return { db: db as unknown as DB, close: () => client.end() };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  await (await import("node:fs/promises")).mkdir(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  if (opts.migrate) {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(db, { migrationsFolder });
  }
  return { db, close: () => client.close() };
}
