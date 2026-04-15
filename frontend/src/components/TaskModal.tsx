import { useEffect, useState } from "react";
import type { Task, TaskPriority, TaskStatus, User } from "../types";

type TaskModalProps = {
  isOpen: boolean;
  task?: Task | null;
  members: User[];
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    priority: TaskPriority;
    status?: TaskStatus;
    assignee_id: string | null;
    due_date: string | null;
  }) => Promise<void>;
};

export function TaskModal({ isOpen, task, members, onClose, onSubmit }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!task) {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("todo");
      setAssigneeId("");
      setDueDate("");
      setError(null);
      return;
    }
    setTitle(task.title);
    setDescription(task.description ?? "");
    setPriority(task.priority);
    setStatus(task.status);
    setAssigneeId(task.assignee_id ?? "");
    setDueDate(task.due_date ?? "");
    setError(null);
  }, [task, isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-card__header">
          <h3>{task ? "Edit task" : "New task"}</h3>
          <button className="button button--ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            setSubmitting(true);
            setError(null);
            try {
              await onSubmit({
                title,
                description,
                priority,
                status,
                assignee_id: assigneeId || null,
                due_date: dueDate || null
              });
              onClose();
            } catch (submitError) {
              setError((submitError as Error).message);
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <label>
            Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} />
          </label>
          <label>
            Priority
            <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            Assignee
            <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </label>
          {error ? <p className="notice notice--error">{error}</p> : null}
          <button className="button" disabled={submitting}>
            {submitting ? "Saving..." : task ? "Save changes" : "Create task"}
          </button>
        </form>
      </div>
    </div>
  );
}

