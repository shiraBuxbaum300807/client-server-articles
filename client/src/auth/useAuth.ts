import { createContext, useContext } from "react";
import type { Permission, User } from "../types";

export type LogoutReason = "manual" | "expired";

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  lastLogoutReason: LogoutReason | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  can: (permission: Permission) => boolean;
  canAny: (...permissions: Permission[]) => boolean;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
