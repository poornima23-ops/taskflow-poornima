import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import pg from "pg";
import bcrypt from "bcryptjs";

dotenv.config();

const { Client } = pg;

async function run() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const email = "test@example.com";
  const existing = await client.query(`SELECT id FROM users WHERE email = $1`, [email]);

  if (existing.rowCount > 0) {
    console.log("Seed data already exists");
    await client.end();
    return;
  }

  const userId = randomUUID();
  const projectId = randomUUID();
  const password = await bcrypt.hash("password123", 12);

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO users (id, name, email, password)
       VALUES ($1, $2, $3, $4)`,
      [userId, "Test User", email, password]
    );

    await client.query(
      `INSERT INTO projects (id, name, description, owner_id)
       VALUES ($1, $2, $3, $4)`,
      [projectId, "Launch TaskFlow", "Seeded project for reviewer testing", userId]
    );

    await client.query(
      `INSERT INTO tasks (id, title, description, status, priority, project_id, assignee_id, creator_id, due_date)
       VALUES
       ($1, $2, $3, 'todo', 'high', $4, $5, $5, CURRENT_DATE + INTERVAL '3 days'),
       ($6, $7, $8, 'in_progress', 'medium', $4, $5, $5, CURRENT_DATE + INTERVAL '5 days'),
       ($9, $10, $11, 'done', 'low', $4, $5, $5, CURRENT_DATE - INTERVAL '1 day')`,
      [
        randomUUID(),
        "Draft product brief",
        "Capture scope, milestones, and review notes",
        projectId,
        userId,
        randomUUID(),
        "Implement auth flow",
        "Wire the login and registration screens to the API",
        randomUUID(),
        "Seed initial demo data",
        "Provide realistic project data for reviewers"
      ]
    );

    await client.query("COMMIT");
    console.log("Seed data inserted");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});

