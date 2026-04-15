import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../state/auth";

type Mode = "login" | "register";

export function AuthPage({ mode }: { mode: Mode }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("test@example.com");
  const [password, setPassword] = useState("password123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response =
        mode === "login"
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      login(response.token, response.user);
      navigate((location.state as { from?: string } | undefined)?.from ?? "/projects");
    } catch (apiError) {
      setError((apiError as { error?: string }).error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero">
        <p className="eyebrow">TaskFlow</p>
        <h1>Manage projects without the chaos.</h1>
        <p>
          A compact project workspace with clear ownership, resilient auth, and task tracking that
          feels fast on desktop and mobile.
        </p>
      </section>
      <section className="auth-card">
        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === "register" ? (
            <label>
              Name
              <input value={name} onChange={(event) => setName(event.target.value)} required />
            </label>
          ) : null}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
          {error ? <p className="notice notice--error">{error}</p> : null}
          <button className="button" disabled={submitting}>
            {submitting ? "Submitting..." : mode === "login" ? "Login" : "Register"}
          </button>
        </form>
        <p className="auth-card__footer">
          {mode === "login" ? "Need an account?" : "Already have an account?"}{" "}
          <Link to={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? "Register" : "Login"}
          </Link>
        </p>
      </section>
    </main>
  );
}
