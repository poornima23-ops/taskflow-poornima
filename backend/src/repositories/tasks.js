import { query } from "../db.js";

export async function listTasksByProject(projectId, filters = {}) {
  const params = [projectId];
  const conditions = ["t.project_id = $1"];

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`t.status = $${params.length}`);
  }

  if (filters.assignee) {
    params.push(filters.assignee);
    conditions.push(`t.assignee_id = $${params.length}`);
  }

  const result = await query(
    `SELECT t.id, t.title, t.description, t.status, t.priority, t.project_id,
            t.assignee_id, t.creator_id, t.due_date, t.created_at, t.updated_at,
            u.name AS assignee_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE t.status
         WHEN 'in_progress' THEN 1
         WHEN 'todo' THEN 2
         ELSE 3
       END,
       t.updated_at DESC`,
    params
  );
  return result.rows;
}

export async function createTask(task) {
  const result = await query(
    `WITH inserted AS (
       INSERT INTO tasks (
         id, title, description, status, priority, project_id, assignee_id, creator_id, due_date
       )
       VALUES ($1, $2, $3, 'todo', $4, $5, $6, $7, $8)
       RETURNING id, title, description, status, priority, project_id,
                 assignee_id, creator_id, due_date, created_at, updated_at
     )
     SELECT inserted.*, u.name AS assignee_name
     FROM inserted
     LEFT JOIN users u ON u.id = inserted.assignee_id`,
    [
      task.id,
      task.title,
      task.description || null,
      task.priority,
      task.projectId,
      task.assigneeId ?? null,
      task.creatorId,
      task.dueDate ?? null
    ]
  );
  return result.rows[0];
}

export async function findTaskById(id) {
  const result = await query(
    `SELECT id, title, description, status, priority, project_id,
            assignee_id, creator_id, due_date, created_at, updated_at
     FROM tasks
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function updateTask(taskId, data) {
  const result = await query(
    `WITH updated AS (
       UPDATE tasks
       SET title = COALESCE($2, title),
           description = CASE WHEN $3::boolean THEN NULL ELSE COALESCE($4, description) END,
           status = COALESCE($5, status),
           priority = COALESCE($6, priority),
           assignee_id = CASE WHEN $7::boolean THEN NULL ELSE COALESCE($8, assignee_id) END,
           due_date = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($10, due_date) END,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, title, description, status, priority, project_id,
                 assignee_id, creator_id, due_date, created_at, updated_at
     )
     SELECT updated.*, u.name AS assignee_name
     FROM updated
     LEFT JOIN users u ON u.id = updated.assignee_id`,
    [
      taskId,
      data.title ?? null,
      data.description === null,
      data.description,
      data.status ?? null,
      data.priority ?? null,
      data.assignee_id === null,
      data.assignee_id,
      data.due_date === null,
      data.due_date
    ]
  );
  return result.rows[0] ?? null;
}

export async function deleteTask(taskId) {
  await query(`DELETE FROM tasks WHERE id = $1`, [taskId]);
}
