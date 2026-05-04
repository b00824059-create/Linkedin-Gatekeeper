#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { createClient } from "@libsql/client";

function loadDotEnv(file) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) return;
  const content = readFileSync(path, "utf8");
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv(".env.production.local");
loadDotEnv(".env");

const url = process.env.DATABASE_URL;
const authToken = process.env.DATABASE_AUTH_TOKEN;

if (!url || url.startsWith("file:")) {
  console.error("✖ DATABASE_URL doit pointer vers une base distante (libsql://...).");
  process.exit(1);
}

const client = createClient({ url, authToken });

const MIGRATIONS_DIR = resolve(process.cwd(), "prisma/migrations");

await client.execute(`
  CREATE TABLE IF NOT EXISTS _prisma_migrations (
    id TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    finished_at DATETIME,
    migration_name TEXT NOT NULL,
    logs TEXT,
    rolled_back_at DATETIME,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    applied_steps_count INTEGER NOT NULL DEFAULT 0
  )
`);

const applied = new Set(
  (await client.execute("SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL")).rows
    .map((r) => r.migration_name),
);

const dirs = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

let appliedCount = 0;
let skippedCount = 0;

for (const name of dirs) {
  if (applied.has(name)) {
    console.log(`⊙ déjà appliquée : ${name}`);
    skippedCount++;
    continue;
  }

  const sqlPath = join(MIGRATIONS_DIR, name, "migration.sql");
  if (!existsSync(sqlPath)) {
    console.warn(`⚠ ${name} : pas de migration.sql, ignorée`);
    continue;
  }

  const sql = readFileSync(sqlPath, "utf8");

  console.log(`→ application : ${name}`);
  try {
    await client.executeMultiple(sql);
    await client.execute({
      sql: "INSERT INTO _prisma_migrations (id, checksum, migration_name, finished_at, applied_steps_count) VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?)",
      args: [crypto.randomUUID(), "manual", name, 1],
    });
    appliedCount++;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    console.error(`  ✖ échec sur ${name} : ${err.message}`);
    process.exit(1);
  }
}

const tables = await client.execute(
  "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
);

console.log(`\n━ Résumé ━`);
console.log(`Appliquées : ${appliedCount}`);
console.log(`Déjà présentes : ${skippedCount}`);
console.log(`Tables dans la base : ${tables.rows.map((r) => r.name).join(", ")}`);
