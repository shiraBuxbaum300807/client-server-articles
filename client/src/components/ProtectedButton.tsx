import type { ButtonHTMLAttributes } from "react";
import { useAuth } from "../auth/useAuth";
import type { Permission } from "../types";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { permission: Permission };

/**
 * כפתור שמוצג רק למי שיש לו הרשאה.
 * שימוש: <ProtectedButton permission="article:update" onClick={...}>עריכה</ProtectedButton>
 */
export function ProtectedButton({ permission, children, ...rest }: Props) {
  const { can } = useAuth();
  if (!can(permission)) return null;
  return (
    <button type="button" {...rest}>
      {children}
    </button>
  );
}
