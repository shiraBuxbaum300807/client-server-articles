import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Permission } from "../types";
import { useAuth } from "./useAuth";

/**
 * Routes שדורשות התחברות. אם המשתמש אינו מחובר — מעבירים לדף הכניסה,
 * ושומרים את הכתובת הנוכחית כדי לחזור אליה אחרי ההתחברות.
 */
export function RequireAuth() {
  const { isAuthenticated, isRestoring, lastLogoutReason } = useAuth();
  const location = useLocation();

  if (isRestoring) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="טוען" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location, reason: lastLogoutReason }} />;
  }
  return <Outlet />;
}

/** Routes שדורשות הרשאה מסוימת — אחרת דף 403 */
export function RequirePermission({ permission }: { permission: Permission }) {
  const { can } = useAuth();
  if (!can(permission)) return <Navigate to="/403" replace />;
  return <Outlet />;
}

/** מונע כניסה ל-/login כשכבר מחוברים */
export function GuestOnly() {
  const { isAuthenticated, isRestoring } = useAuth();
  if (isRestoring) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="טוען" />
      </div>
    );
  }
  if (isAuthenticated) return <Navigate to="/articles" replace />;
  return <Outlet />;
}
