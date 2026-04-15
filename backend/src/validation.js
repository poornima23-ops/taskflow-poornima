import { z } from "zod";
import { validationError } from "./utils.js";

const uuidField = z.string().uuid("must be a valid uuid");
const statusField = z.enum(["todo", "in_progress", "done"]);
const priorityField = z.enum(["low", "medium", "high"]);

function formatZod(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path[0] ?? "form";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function validate(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    validationError(formatZod(result.error));
  }
  return result.data;
}

export const registerSchema = z.object({
  name: z.string().trim().min(1, "is required").max(120, "must be 120 characters or fewer"),
  email: z.string().trim().min(1, "is required").email("must be a valid email"),
  password: z.string().min(8, "must be at least 8 characters")
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, "is required").email("must be a valid email"),
  password: z.string().min(1, "is required")
});

export const projectCreateSchema = z.object({
  name: z.string().trim().min(1, "is required").max(160, "must be 160 characters or fewer"),
  description: z.string().trim().max(1000, "must be 1000 characters or fewer").optional().or(z.literal(""))
});

export const projectUpdateSchema = z.object({
  name: z.string().trim().min(1, "is required").max(160, "must be 160 characters or fewer").optional(),
  description: z.string().trim().max(1000, "must be 1000 characters or fewer").nullable().optional()
}).refine((data) => data.name !== undefined || data.description !== undefined, {
  message: "at least one field is required",
  path: ["name"]
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "is required").max(200, "must be 200 characters or fewer"),
  description: z.string().trim().max(2000, "must be 2000 characters or fewer").optional().or(z.literal("")),
  priority: priorityField.default("medium"),
  assignee_id: uuidField.nullable().optional(),
  due_date: z.string().date("must be a valid date").nullable().optional()
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(1, "is required").max(200, "must be 200 characters or fewer").optional(),
  description: z.string().trim().max(2000, "must be 2000 characters or fewer").nullable().optional(),
  status: statusField.optional(),
  priority: priorityField.optional(),
  assignee_id: uuidField.nullable().optional(),
  due_date: z.string().date("must be a valid date").nullable().optional()
}).refine(
  (data) =>
    data.title !== undefined ||
    data.description !== undefined ||
    data.status !== undefined ||
    data.priority !== undefined ||
    data.assignee_id !== undefined ||
    data.due_date !== undefined,
  {
    message: "at least one field is required",
    path: ["title"]
  }
);

export const taskFilterSchema = z.object({
  status: statusField.optional(),
  assignee: uuidField.optional()
});

