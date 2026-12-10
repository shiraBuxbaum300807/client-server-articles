import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { describeError } from "../api/client";
import { useAuth, type LogoutReason } from "../auth/useAuth";

interface LocationState {
  from?: { pathname: string };
  reason?: LogoutReason;
}

const DEMO_ACCOUNTS = [
  { role: "מנהל", username: "admin", password: "Admin123!" },
  { role: "עורך", username: "editor", password: "Editor123!" },
  { role: "צופה", username: "viewer", password: "Viewer123!" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(state.from?.pathname ?? "/articles", { replace: true });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-center">
      <div className="card login-card">
        <h1 className="login-title">כניסה למערכת</h1>
        <p className="muted">מערכת ניהול המאמרים</p>

        {state.reason === "expired" && (
          <div className="notice notice-warning" role="status">
            פג תוקף ההתחברות או עברו 15 דקות ללא פעילות. יש להתחבר שוב.
          </div>
        )}

        <form onSubmit={handleSubmit} className="form" noValidate>
          <label className="field">
            <span>שם משתמש</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
              minLength={3}
              disabled={isSubmitting}
            />
          </label>

          <label className="field">
            <span>סיסמה</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              minLength={6}
              disabled={isSubmitting}
            />
          </label>

          {error && (
            <div className="notice notice-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
            {isSubmitting ? "מתחבר…" : "התחברות"}
          </button>
        </form>

        <details className="demo-accounts">
          <summary>חשבונות דמו</summary>
          <ul>
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.username}>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setUsername(account.username);
                    setPassword(account.password);
                  }}
                >
                  {account.role}: {account.username} / {account.password}
                </button>
              </li>
            ))}
          </ul>
        </details>

        <p className="small muted">
          <Link to="/no-such-page">קישור לדוגמה לדף 404</Link>
        </p>
      </div>
    </div>
  );
}
