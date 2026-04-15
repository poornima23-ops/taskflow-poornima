import { query } from "../db.js";

export async function listProjectsForUser(userId) {
  const result = await query(
    `SELECT DISTINCT p.id, p.name, p.description, p.owner_id, p.created_at
     FROM projects p
     LEFT JOIN tasks t ON t.project_id = p.id
     WHERE p.owner_id = $1 OR t.assignee_id = $1 OR t.creator_id = $1
     ORDER BY p.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function createProject({ id, name, description, ownerId }) {
  const result = await query(
    `INSERT INTO projects (id, name, description, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, description, owner_id, created_at`,
    [id, name, description || null, ownerId]
  );
  return result.rows[0];
}

export async function findProjectById(id) {
  const result = await query(
    `SELECT id, name, description, owner_id, created_at
     FROM projects
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function userCanAccessProject(projectId, userId) {
  const result = await query(
    `SELECT EXISTS (
       SELECT 1
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.id = $1
         AND (p.owner_id = $2 OR t.assignee_id = $2 OR t.creator_id = $2)
     ) AS allowed`,
    [projectId, userId]
  );
  return result.rows[0]?.allowed ?? false;
}

export async function updateProject(projectId, { name, description }) {
  const result = await query(
    `UPDATE projects
     SET name = COALESCE($2, name),
         description = CASE WHEN $3::boolean THEN NULL ELSE COALESCE($4, description) END
     WHERE id = $1
     RETURNING id, name, description, owner_id, created_at`,
    [projectId, name ?? null, description === null, description]
  );
  return result.rows[0] ?? null;
}

export async function deleteProject(projectId) {
  await query(`DELETE FROM projects WHERE id = $1`, [projectId]);
}

export async function getProjectStats(projectId) {
  const statusResult = await query(
    `SELECT status, COUNT(*)::int AS count
     FROM tasks
     WHERE project_id = $1
     GROUP BY status`,
    [projectId]
  );

  const assigneeResult = await query(
    `SELECT COALESCE(u.name, 'Unassigned') AS label, COUNT(*)::int AS count
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE t.project_id = $1
     GROUP BY COALESCE(u.name, 'Unassigned')
     ORDER BY label ASC`,
    [projectId]
  );

  return {
    by_status: statusResult.rows,
    by_assignee: assigneeResult.rows
  };
}

