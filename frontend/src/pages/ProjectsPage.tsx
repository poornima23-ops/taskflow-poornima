import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../state/auth";
import type { Project } from "../types";

export function ProjectsPage() {
  const { token } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
    api
      .getProjects(token)
      .then((response) => setProjects(response.projects))
      .catch((apiError) => setError(apiError.error ?? "Unable to load projects"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const project = await api.createProject(token, { name, description });
      setProjects((current) => [project, ...current]);
      setName("");
      setDescription("");
    } catch (apiError) {
      setError((apiError as { error?: string }).error ?? "Unable to create project");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="page-shell">
      <section className="page-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Projects</p>
            <h1>Your workspace</h1>
          </div>
        </div>
        <form className="inline-form" onSubmit={handleCreate}>
          <input
            placeholder="Project name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <input
            placeholder="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <button className="button" disabled={creating}>
            {creating ? "Creating..." : "Create project"}
          </button>
        </form>
        {error ? <p className="notice notice--error">{error}</p> : null}
        {loading ? <p className="notice">Loading projects...</p> : null}
        {!loading && projects.length === 0 ? (
          <div className="empty-state">
            <h3>No projects yet</h3>
            <p>Create your first project to start assigning work.</p>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((project) => (
              <Link to={`/projects/${project.id}`} key={project.id} className="project-card">
                <p className="project-card__meta">{new Date(project.created_at).toLocaleDateString()}</p>
                <h3>{project.name}</h3>
                <p>{project.description || "No description yet."}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

