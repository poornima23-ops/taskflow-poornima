import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../state/auth";
import { TaskModal } from "../components/TaskModal";
import type { ProjectDetail, Task, TaskStatus } from "../types";

const columns: { key: TaskStatus; label: string }[] = [
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" }
];

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  useEffect(() => {
    if (!token || !id) {
      return;
    }
    setLoading(true);
    api
      .getProject(token, id)
      .then((response) => setProject(response))
      .catch((apiError) => setError(apiError.error ?? "Unable to load project"))
      .finally(() => setLoading(false));
  }, [token, id]);

  const visibleTasks = useMemo(() => {
    if (!project) {
      return [];
    }
    return project.tasks.filter((task) => {
      const matchesStatus = statusFilter ? task.status === statusFilter : true;
      const matchesAssignee = assigneeFilter ? task.assignee_id === assigneeFilter : true;
      return matchesStatus && matchesAssignee;
    });
  }, [project, statusFilter, assigneeFilter]);

  async function handleStatusChange(task: Task, nextStatus: TaskStatus) {
    if (!token || !project) {
      return;
    }

    const previousTasks = project.tasks;
    const optimisticTask = { ...task, status: nextStatus };
    setProject({
      ...project,
      tasks: project.tasks.map((current) => (current.id === task.id ? optimisticTask : current))
    });

    try {
      const updated = await api.updateTask(token, task.id, { status: nextStatus });
      setProject((current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.map((existing) => (existing.id === task.id ? updated : existing))
            }
          : current
      );
    } catch (apiError) {
      setProject({ ...project, tasks: previousTasks });
      setError((apiError as { error?: string }).error ?? "Unable to update task");
    }
  }

  async function handleTaskSubmit(payload: Record<string, unknown>) {
    if (!token || !project) {
      return;
    }

    const response = editingTask
      ? await api.updateTask(token, editingTask.id, payload)
      : await api.createTask(token, project.id, payload);

    setProject((current) =>
      current
        ? {
            ...current,
            tasks: editingTask
              ? current.tasks.map((task) => (task.id === response.id ? response : task))
              : [response, ...current.tasks]
          }
        : current
    );
    setEditingTask(null);
  }

  async function handleDeleteTask(taskId: string) {
    if (!token || !project) {
      return;
    }
    try {
      await api.deleteTask(token, taskId);
      setProject({
        ...project,
        tasks: project.tasks.filter((task) => task.id !== taskId)
      });
    } catch (apiError) {
      setError((apiError as { error?: string }).error ?? "Unable to delete task");
    }
  }

  async function handleDeleteProject() {
    if (!token || !project) {
      return;
    }
    try {
      await api.deleteProject(token, project.id);
      navigate("/projects");
    } catch (apiError) {
      setError((apiError as { error?: string }).error ?? "Unable to delete project");
    }
  }

  if (loading) {
    return (
      <div className="page-shell">
        <section className="page-card">
          <p className="notice">Loading project...</p>
        </section>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="page-shell">
        <section className="page-card">
          <p className="notice notice--error">{error}</p>
        </section>
      </div>
    );
  }

  if (!project) {
    return null;
  }

  const groupedTasks = columns.map((column) => ({
    ...column,
    tasks: visibleTasks.filter((task) => task.status === column.key)
  }));

  return (
    <div className="page-shell">
      <section className="page-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Project</p>
            <h1>{project.name}</h1>
            <p>{project.description || "No description yet."}</p>
          </div>
          <div className="section-heading__actions">
            <button className="button" onClick={() => setModalOpen(true)}>
              New task
            </button>
            {project.owner_id === user?.id ? (
              <button className="button button--ghost" onClick={handleDeleteProject}>
                Delete project
              </button>
            ) : null}
          </div>
        </div>

        <div className="filters">
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            {columns.map((column) => (
              <option key={column.key} value={column.key}>
                {column.label}
              </option>
            ))}
          </select>
          <select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
            <option value="">All assignees</option>
            {project.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>

        {error ? <p className="notice notice--error">{error}</p> : null}

        {visibleTasks.length === 0 ? (
          <div className="empty-state">
            <h3>No tasks match this view</h3>
            <p>Try adjusting your filters or create a task to get momentum going.</p>
          </div>
        ) : (
          <div className="board">
            {groupedTasks.map((column) => (
              <div key={column.key} className="board-column">
                <div className="board-column__header">
                  <h3>{column.label}</h3>
                  <span>{column.tasks.length}</span>
                </div>
                <div className="board-column__list">
                  {column.tasks.map((task) => (
                    <article key={task.id} className="task-card">
                      <div className="task-card__header">
                        <h4>{task.title}</h4>
                        <span className={`pill pill--${task.priority}`}>{task.priority}</span>
                      </div>
                      <p>{task.description || "No description provided."}</p>
                      <div className="task-card__meta">
                        <span>{task.assignee_name || "Unassigned"}</span>
                        <span>{task.due_date || "No due date"}</span>
                      </div>
                      <div className="task-card__actions">
                        <select
                          value={task.status}
                          onChange={(event) => handleStatusChange(task, event.target.value as TaskStatus)}
                        >
                          {columns.map((option) => (
                            <option key={option.key} value={option.key}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <button
                          className="button button--ghost"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        {(project.owner_id === user?.id || task.creator_id === user?.id) && (
                          <button className="button button--ghost" onClick={() => handleDeleteTask(task.id)}>
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <TaskModal
        isOpen={modalOpen}
        task={editingTask}
        members={project.members}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleTaskSubmit}
      />
    </div>
  );
}
