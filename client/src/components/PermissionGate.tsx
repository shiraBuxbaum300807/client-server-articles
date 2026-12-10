import type { ReactNode } from "react";
import { useAuth } from "../auth/useAuth";
import type { Permission } from "../types";

/**
 * מציג את הילדים רק אם למשתמש יש את ההרשאה.
 * הערה: זו הסתרה ויזואלית בלבד — השרת בודק את ההרשאה שוב בכל בקשה.
 */
export function PermissionGate({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can } = useAuth();
  return <>{can(permission) ? children : fallback}</>;
}
