import type { AuthResponse, Project, ProjectDetail, Task } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

type RequestOptions = {
  method?: string;
  token?: string | null;
  body?: unknown;
};

export type ApiErrorShape = {
  error: string;
  fields?: Record<string, string>;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json();
  if (!response.ok) {
    throw data as ApiErrorShape;
  }

  return data as T;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/login", { method: "POST", body }),
  getProjects: (token: string) =>
    apiRequest<{ projects: Project[] }>("/projects", { token }),
  createProject: (token: string, body: { name: string; description?: string }) =>
    apiRequest<Project>("/projects", { method: "POST", token, body }),
  getProject: (token: string, id: string) =>
    apiRequest<ProjectDetail>(`/projects/${id}`, { token }),
  getProjectTasks: (token: string, projectId: string, queryString = "") =>
    apiRequest<{ tasks: Task[] }>(`/projects/${projectId}/tasks${queryString}`, { token }),
  createTask: (token: string, projectId: string, body: Record<string, unknown>) =>
    apiRequest<Task>(`/projects/${projectId}/tasks`, { method: "POST", token, body }),
  updateTask: (token: string, taskId: string, body: Record<string, unknown>) =>
    apiRequest<Task>(`/tasks/${taskId}`, { method: "PATCH", token, body }),
  deleteTask: (token: string, taskId: string) =>
    apiRequest<void>(`/tasks/${taskId}`, { method: "DELETE", token }),
  updateProject: (token: string, projectId: string, body: Record<string, unknown>) =>
    apiRequest<Project>(`/projects/${projectId}`, { method: "PATCH", token, body }),
  deleteProject: (token: string, projectId: string) =>
    apiRequest<void>(`/projects/${projectId}`, { method: "DELETE", token })
};

