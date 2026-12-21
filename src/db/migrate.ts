import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { runSqlMigrationOnClient } from "./index";

async function loadEnvFallback() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2];
    }
  }
}

async function main() {
  await loadEnvFallback();
  const url = process.env.DATABASE_URL || "pglite://./data/crafyor-pg";

  if (url.startsWith("postgresql://") || url.startsWith("postgres://")) {
    const pool = new Pool({
      connectionString: url,
      ssl: url.includes("sslmode=require") ? { rejectUnauthorized: false } : undefined,
    });
    const migrationSql = fs.readFileSync(
      path.join(process.cwd(), "drizzle", "0001_init.sql"),
      "utf8"
    );
    await pool.query(migrationSql);
    await pool.end();
    console.log("CRAFYOR PostgreSQL migration complete.");
    return;
  }

  const rawPath = url.replace(/^pglite:\/\//, "");
  const absDir = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);
  fs.mkdirSync(absDir, { recursive: true });
  const client = new PGlite(absDir);
  await client.waitReady;
  await runSqlMigrationOnClient((s) => client.exec(s));
  await client.close();
  console.log(`CRAFYOR PGlite migration complete at ${absDir}`);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
