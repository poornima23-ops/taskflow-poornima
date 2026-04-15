import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, "..", "migrations");
const direction = process.argv[2] ?? "up";

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function getFiles() {
  const files = await fs.readdir(migrationsDir);
  return files.sort();
}

async function run() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await ensureMigrationsTable(client);

  const files = await getFiles();
  const appliedResult = await client.query(`SELECT filename FROM schema_migrations ORDER BY filename ASC`);
  const applied = new Set(appliedResult.rows.map((row) => row.filename));

  if (direction === "up") {
    for (const file of files.filter((name) => name.endsWith(".up.sql"))) {
      if (applied.has(file)) {
        continue;
      }
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(`INSERT INTO schema_migrations (filename) VALUES ($1)`, [file]);
        await client.query("COMMIT");
        console.log(`Applied ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } else if (direction === "down") {
    const latest = [...applied].filter((name) => name.endsWith(".up.sql")).sort().pop();
    if (!latest) {
      console.log("No migrations to roll back");
      await client.end();
      return;
    }

    const downFile = latest.replace(".up.sql", ".down.sql");
    const sql = await fs.readFile(path.join(migrationsDir, downFile), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(`DELETE FROM schema_migrations WHERE filename = $1`, [latest]);
      await client.query("COMMIT");
      console.log(`Rolled back ${latest}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } else {
    throw new Error(`Unknown direction: ${direction}`);
  }

  await client.end();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});

