import { Link } from "react-router-dom";

interface ErrorPageProps {
  code: string;
  icon: string;
  title: string;
  description: string;
  primaryAction: { label: string; to: string };
}

function ErrorLayout({ code, icon, title, description, primaryAction }: ErrorPageProps) {
  return (
    <div className="page-center">
      <div className="card error-page">
        <span className="error-icon" aria-hidden>
          {icon}
        </span>
        <span className="error-code">{code}</span>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
        <Link to={primaryAction.to} className="btn btn-primary">
          {primaryAction.label}
        </Link>
      </div>
    </div>
  );
}

/** 401 — לא מחוברים. בפועל ה-guard מעביר לדף הכניסה, הדף הזה שמור למצבי קצה. */
export function UnauthorizedPage() {
  return (
    <ErrorLayout
      code="401"
      icon="🔐"
      title="נדרשת התחברות"
      description="אין התחברות פעילה למערכת. יש להתחבר כדי להמשיך."
      primaryAction={{ label: "לדף הכניסה", to: "/login" }}
    />
  );
}

/** 403 — מחוברים, אבל אין הרשאה */
export function ForbiddenPage() {
  return (
    <ErrorLayout
      code="403"
      icon="⛔"
      title="אין הרשאה"
      description="לחשבון שלך אין הרשאה לגשת לדף זה. פנו למנהל המערכת אם לדעתכם זו טעות."
      primaryAction={{ label: "חזרה למאמרים", to: "/articles" }}
    />
  );
}

/** 404 — הדף לא נמצא */
export function NotFoundPage() {
  return (
    <ErrorLayout
      code="404"
      icon="🗺️"
      title="הדף לא נמצא"
      description="הכתובת שהוזנה אינה קיימת במערכת. ייתכן שהדף הוסר או שהקישור שגוי."
      primaryAction={{ label: "חזרה לדף הבית", to: "/" }}
    />
  );
}
