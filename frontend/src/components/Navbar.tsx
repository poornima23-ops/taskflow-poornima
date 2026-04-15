import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="topbar">
      <Link to="/projects" className="brand">
        TaskFlow
      </Link>
      <div className="topbar__actions">
        <span className="topbar__user">{user?.name}</span>
        <button
          className="button button--ghost"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

