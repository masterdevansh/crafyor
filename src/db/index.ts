import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg, NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

type GlobalDbState = {
  __crafyorDb?: AppDatabase;
  __crafyorPglite?: PGlite;
  __crafyorPgPool?: Pool;
  __crafyorReady?: Promise<AppDatabase>;
};

const g = globalThis as unknown as GlobalDbState;

function resolveDatabaseUrl(): string {
  return process.env.DATABASE_URL || "pglite://./data/crafyor-pg";
}

export async function runSqlMigrationOnClient(
  execSql: (sql: string) => Promise<unknown>
): Promise<void> {
  const migrationFile = path.join(process.cwd(), "drizzle", "0001_init.sql");
  const sqlText = fs.readFileSync(migrationFile, "utf8");
  const statements = sqlText
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    // PGlite does not need external pgcrypto extension for gen_random_uuid() in PG13+
    if (/^CREATE EXTENSION/i.test(stmt)) continue;
    await execSql(stmt);
  }
}

async function createDbInstance(): Promise<AppDatabase> {
  if (g.__crafyorDb) return g.__crafyorDb;

  const url = resolveDatabaseUrl();
  if (url.startsWith("postgresql://") || url.startsWith("postgres://")) {
    const pool = new Pool({
      connectionString: url,
      max: 10,
      ssl: url.includes("sslmode=require") ? { rejectUnauthorized: false } : undefined,
    });
    g.__crafyorPgPool = pool;
    const db = drizzlePg(pool, { schema });
    g.__crafyorDb = db;
    return db;
  }

  // Local persistent PostgreSQL via PGlite (file-backed or memory:// for tests)
  const rawPath = url.replace(/^pglite:\/\//, "");
  let client: PGlite;
  if (rawPath === "memory://" || rawPath === ":memory:") {
    client = new PGlite();
  } else {
    const absDir = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);
    fs.mkdirSync(absDir, { recursive: true });
    client = new PGlite(absDir);
  }
  await client.waitReady;
  g.__crafyorPglite = client;
  await runSqlMigrationOnClient((s) => client.exec(s));
  const db = drizzlePglite(client, { schema }) as unknown as AppDatabase;
  g.__crafyorDb = db;
  return db;
}

export async function getDb(): Promise<AppDatabase> {
  if (g.__crafyorDb) return g.__crafyorDb;
  if (!g.__crafyorReady) {
    g.__crafyorReady = createDbInstance();
  }
  return g.__crafyorReady;
}

export async function closeDb(): Promise<void> {
  if (g.__crafyorPglite) {
    await g.__crafyorPglite.close();
    g.__crafyorPglite = undefined;
  }
  if (g.__crafyorPgPool) {
    await g.__crafyorPgPool.end();
    g.__crafyorPgPool = undefined;
  }
  g.__crafyorDb = undefined;
  g.__crafyorReady = undefined;
}
