import cors from "cors";
import express from "express";
import helmet from "helmet";
import { authenticate } from "./auth.js";
import { ApiError } from "./errors.js";
import { httpLogger } from "./logger.js";
import { authRouter } from "./routes/auth.js";
import { projectsRouter } from "./routes/projects.js";
import { tasksRouter } from "./routes/tasks.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(httpLogger);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", authRouter);
  app.use(authenticate);
  app.use("/projects", projectsRouter);
  app.use("/tasks", tasksRouter);

  app.use((_req, _res, next) => next(new ApiError(404, "not found")));

  app.use((error, _req, res, _next) => {
    if (error instanceof ApiError) {
      const body = { error: error.message };
      if (error.fields) {
        body.fields = error.fields;
      }
      return res.status(error.status).json(body);
    }

    console.error(error);
    return res.status(500).json({ error: "internal server error" });
  });

  return app;
}

