import "server-only";
import { connect, type DB } from "./connect";

export type { DB };

type Holder = { db?: DB; ready?: Promise<void> };
// Survive Next.js dev hot-reloads: one connection pool / one PGlite instance per process.
const g = globalThis as unknown as { __shalaDb?: Holder };
const holder: Holder = (g.__shalaDb ??= {});

export async function getDb(): Promise<DB> {
  if (holder.db) return holder.db;
  holder.ready ??= connect({
    // PGlite always self-migrates (local dev). Hosted Postgres migrates in CI/CD unless opted in.
    migrate: !process.env.DATABASE_URL || process.env.DB_AUTO_MIGRATE === "true",
  }).then(({ db }) => {
    holder.db = db;
  });
  await holder.ready;
  return holder.db!;
}
