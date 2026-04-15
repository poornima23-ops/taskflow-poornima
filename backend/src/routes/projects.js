import { Router } from "express";
import { randomUUID } from "node:crypto";
import { ApiError, notFound } from "../errors.js";
import { listProjectUsers } from "../repositories/users.js";
import {
  createProject,
  deleteProject,
  findProjectById,
  getProjectStats,
  listProjectsForUser,
  updateProject,
  userCanAccessProject
} from "../repositories/projects.js";
import { createTask, listTasksByProject } from "../repositories/tasks.js";
import {
  projectCreateSchema,
  projectUpdateSchema,
  taskCreateSchema,
  taskFilterSchema,
  validate
} from "../validation.js";

export const projectsRouter = Router();

projectsRouter.get("/", async (req, res, next) => {
  try {
    const projects = await listProjectsForUser(req.auth.user_id);
    return res.json({ projects });
  } catch (error) {
    return next(error);
  }
});

projectsRouter.post("/", async (req, res, next) => {
  try {
    const payload = validate(projectCreateSchema, req.body);
    const project = await createProject({
      id: randomUUID(),
      name: payload.name,
      description: payload.description,
      ownerId: req.auth.user_id
    });
    return res.status(201).json(project);
  } catch (error) {
    return next(error);
  }
});

projectsRouter.get("/:id", async (req, res, next) => {
  try {
    const allowed = await userCanAccessProject(req.params.id, req.auth.user_id);
    if (!allowed) {
      notFound();
    }

    const project = await findProjectById(req.params.id);
    if (!project) {
      notFound();
    }

    const [tasks, members] = await Promise.all([
      listTasksByProject(req.params.id),
      listProjectUsers(req.params.id)
    ]);

    return res.json({
      ...project,
      tasks,
      members
    });
  } catch (error) {
    return next(error);
  }
});

projectsRouter.patch("/:id", async (req, res, next) => {
  try {
    const project = await findProjectById(req.params.id);
    if (!project) {
      notFound();
    }
    if (project.owner_id !== req.auth.user_id) {
      throw new ApiError(403, "forbidden");
    }

    const payload = validate(projectUpdateSchema, req.body);
    const updated = await updateProject(req.params.id, payload);
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

projectsRouter.delete("/:id", async (req, res, next) => {
  try {
    const project = await findProjectById(req.params.id);
    if (!project) {
      notFound();
    }
    if (project.owner_id !== req.auth.user_id) {
      throw new ApiError(403, "forbidden");
    }
    await deleteProject(req.params.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

projectsRouter.get("/:id/tasks", async (req, res, next) => {
  try {
    const allowed = await userCanAccessProject(req.params.id, req.auth.user_id);
    if (!allowed) {
      notFound();
    }
    const filters = validate(taskFilterSchema, req.query);
    const tasks = await listTasksByProject(req.params.id, filters);
    return res.json({ tasks });
  } catch (error) {
    return next(error);
  }
});

projectsRouter.post("/:id/tasks", async (req, res, next) => {
  try {
    const allowed = await userCanAccessProject(req.params.id, req.auth.user_id);
    if (!allowed) {
      notFound();
    }

    const payload = validate(taskCreateSchema, req.body);
    const task = await createTask({
      id: randomUUID(),
      title: payload.title,
      description: payload.description,
      priority: payload.priority,
      projectId: req.params.id,
      assigneeId: payload.assignee_id,
      creatorId: req.auth.user_id,
      dueDate: payload.due_date
    });

    return res.status(201).json(task);
  } catch (error) {
    return next(error);
  }
});

projectsRouter.get("/:id/stats", async (req, res, next) => {
  try {
    const allowed = await userCanAccessProject(req.params.id, req.auth.user_id);
    if (!allowed) {
      notFound();
    }
    const stats = await getProjectStats(req.params.id);
    return res.json(stats);
  } catch (error) {
    return next(error);
  }
});

