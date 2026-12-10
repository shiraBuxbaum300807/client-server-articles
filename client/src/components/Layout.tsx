import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

const ROLE_LABELS: Record<string, string> = {
  admin: "מנהל",
  editor: "עורך",
  viewer: "צופה",
};

export function Layout() {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/articles" className="brand">
          📜 מערכת המאמרים
        </Link>

        <nav className="nav">
          <NavLink to="/articles" className={({ isActive }) => (isActive ? "active" : "")}>
            מאמרים
          </NavLink>
          {can("user:manage") && (
            <NavLink to="/users" className={({ isActive }) => (isActive ? "active" : "")}>
              משתמשים
            </NavLink>
          )}
        </nav>

        <div className="user-box">
          {user && (
            <>
              <div className="user-details">
                <span className="user-name">{user.full_name}</span>
                <span className="badges">
                  {user.roles.map((role) => (
                    <span key={role} className={`badge role-${role}`}>
                      {ROLE_LABELS[role] ?? role}
                    </span>
                  ))}
                </span>
              </div>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                יציאה
              </button>
            </>
          )}
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">פרויקט לימודי — React + FastAPI</footer>
    </div>
  );
}
