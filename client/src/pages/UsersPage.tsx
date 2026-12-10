import { useQuery } from "@tanstack/react-query";
import { request, describeError } from "../api/client";
import { ErrorState } from "../components/ErrorState";
import type { Role, User } from "../types";

const ROLE_LABELS: Record<Role, string> = {
  admin: "מנהל",
  editor: "עורך",
  viewer: "צופה",
};

function fetchUsers() {
  return request<User[]>({ method: "GET", url: "/users" });
}

export function UsersPage() {
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: fetchUsers });

  if (usersQuery.isPending) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="טוען" />
      </div>
    );
  }
  if (usersQuery.isError) {
    return <ErrorState message={describeError(usersQuery.error)} onRetry={() => usersQuery.refetch()} />;
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>משתמשים</h1>
          <p className="muted">דף זה נגיש למנהלים בלבד</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>שם מלא</th>
              <th>שם משתמש</th>
              <th>דוא״ל</th>
              <th>תפקידים</th>
              <th>הרשאות</th>
            </tr>
          </thead>
          <tbody>
            {usersQuery.data.map((user) => (
              <tr key={user.id}>
                <td>{user.full_name}</td>
                <td>{user.username}</td>
                <td dir="ltr">{user.email}</td>
                <td>
                  {user.roles.map((role) => (
                    <span key={role} className={`badge role-${role}`}>
                      {ROLE_LABELS[role] ?? role}
                    </span>
                  ))}
                </td>
                <td className="small" dir="ltr">
                  {user.permissions.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
