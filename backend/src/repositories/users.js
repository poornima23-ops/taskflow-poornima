import { query } from "../db.js";

export async function createUser({ id, name, email, password }) {
  const result = await query(
    `INSERT INTO users (id, name, email, password)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, created_at`,
    [id, name, email, password]
  );
  return result.rows[0];
}

export async function findUserByEmail(email) {
  const result = await query(
    `SELECT id, name, email, password, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  return result.rows[0] ?? null;
}

export async function findUserById(id) {
  const result = await query(
    `SELECT id, name, email, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function listProjectUsers(projectId) {
  const result = await query(
    `SELECT DISTINCT u.id, u.name, u.email
     FROM users u
     INNER JOIN tasks t ON t.assignee_id = u.id
     WHERE t.project_id = $1
     UNION
     SELECT u.id, u.name, u.email
     FROM users u
     INNER JOIN projects p ON p.owner_id = u.id
     WHERE p.id = $1
     ORDER BY name ASC`,
    [projectId]
  );
  return result.rows;
}

