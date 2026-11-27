// Database access. On Vercel this uses Postgres (Neon) via DATABASE_URL.
// Locally, with no DATABASE_URL, it falls back to an in-memory PGlite database.

type Row = Record<string, unknown>;

const g = globalThis as unknown as {
  __leashLocalDb?: { query: (t: string, p?: unknown[]) => Promise<{ rows: unknown[] }> };
  __leashInit?: Promise<void>;
};

function dbUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const url = dbUrl();
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    return (await sql.query(text, params)) as T[];
  }
  if (!g.__leashLocalDb) {
    const { PGlite } = await import("@electric-sql/pglite");
    g.__leashLocalDb = new PGlite();
  }
  const r = await g.__leashLocalDb.query(text, params);
  return r.rows as T[];
}

export function ready(init: () => Promise<void>): Promise<void> {
  if (!g.__leashInit) {
    g.__leashInit = init().catch((e) => {
      g.__leashInit = undefined;
      throw e;
    });
  }
  return g.__leashInit;
}
