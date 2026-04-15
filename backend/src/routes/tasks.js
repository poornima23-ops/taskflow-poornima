import { Router } from "express";
import { ApiError, notFound } from "../errors.js";
import { findProjectById } from "../repositories/projects.js";
import { deleteTask, findTaskById, updateTask } from "../repositories/tasks.js";
import { taskUpdateSchema, validate } from "../validation.js";

export const tasksRouter = Router();

tasksRouter.patch("/:id", async (req, res, next) => {
  try {
    const task = await findTaskById(req.params.id);
    if (!task) {
      notFound();
    }

    const project = await findProjectById(task.project_id);
    if (!project) {
      notFound();
    }

    const isParticipant =
      project.owner_id === req.auth.user_id ||
      task.assignee_id === req.auth.user_id ||
      task.creator_id === req.auth.user_id;

    if (!isParticipant) {
      throw new ApiError(403, "forbidden");
    }

    const payload = validate(taskUpdateSchema, req.body);
    const updated = await updateTask(req.params.id, payload);
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

tasksRouter.delete("/:id", async (req, res, next) => {
  try {
    const task = await findTaskById(req.params.id);
    if (!task) {
      notFound();
    }

    const project = await findProjectById(task.project_id);
    if (!project) {
      notFound();
    }

    if (project.owner_id !== req.auth.user_id && task.creator_id !== req.auth.user_id) {
      throw new ApiError(403, "forbidden");
    }

    await deleteTask(req.params.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
