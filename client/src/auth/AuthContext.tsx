import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { authApi } from "../api/auth";
import { refreshAccessToken, setLogoutHandler } from "../api/client";
import type { AuthTokens, User } from "../types";
import { secondsUntilExpiry } from "./jwt";
import { clearTokens, loadTokens, saveTokens } from "./storage";
import { AuthContext, type AuthState, type LogoutReason } from "./useAuth";

/** מינימום מרחק בין רענוני טוקן, כדי למנוע לולאת רענון כשהשרת מחזיר טוקן פגוע */
const MIN_REFRESH_GAP_SECONDS = 5;

/** 15 דקות של חוסר פעילות → יציאה אוטומטית */
const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadTokens()?.user ?? null);
  const [isRestoring, setIsRestoring] = useState<boolean>(() => loadTokens() !== null);
  const [lastLogoutReason, setLastLogoutReason] = useState<LogoutReason | null>(null);

  const lastRefreshAt = useRef(0);

  // הסיבה ליציאה האחרונה. ref ולא רק state — כי כשמפנים לדף הכניסה
  // ה-state עוד יכול להיות מיושן בזמן שה-redirect מתרחש.
  const logoutReasonRef = useRef<LogoutReason | null>(null);

  const applySession = useCallback((tokens: AuthTokens) => {
    saveTokens(tokens);
    setUser(tokens.user);
  }, []);

  const logout = useCallback(async () => {
    const tokens = loadTokens();
    logoutReasonRef.current = "manual";
    setLastLogoutReason("manual");
    clearTokens();
    setUser(null);
    // מבטלים גם את ה-refresh token בשרת. אם אין חיבור — ממילא יצאנו מקומית.
    if (tokens) {
      await authApi.logout(tokens.refresh_token).catch(() => undefined);
    }
  }, []);

  // אירוע יציאה שמופעל משכבת ה-API (כשה-refresh נכשל)
  useEffect(() => {
    setLogoutHandler((reason) => {
      logoutReasonRef.current = reason;
      clearTokens();
      setUser(null);
      setLastLogoutReason(reason);
    });
    return () => setLogoutHandler(() => {});
  }, []);

  // "שחזור סשן": ברענון הדף נשארים מחוברים ומרעננים את ההרשאות מהשרת
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const tokens = loadTokens();
      if (!tokens) {
        // השחזור עצמו הוא ש"יצא" (refresh נכשל) — הסיבה כבר נקבעה, לא מאפסים אותה
        setLastLogoutReason(logoutReasonRef.current);
        setIsRestoring(false);
        return;
      }
      try {
        await refreshAccessToken();
        const me = await authApi.me();
        const fresh = loadTokens();
        if (!cancelled && fresh) {
          applySession({ ...fresh, user: me });
        }
      } catch {
        if (!cancelled) {
          clearTokens();
          setUser(null);
          setLastLogoutReason(logoutReasonRef.current);
        }
      } finally {
        if (!cancelled) setIsRestoring(false);
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [applySession]);

  // רענון רקע: לכל היותר פעם בדקה, ומרענן רק כשנותרו פחות מ-2 דקות לטוקן
  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      const tokens = loadTokens();
      if (!tokens) return;
      const now = Date.now();
      if (now - lastRefreshAt.current < MIN_REFRESH_GAP_SECONDS * 1000) return;
      if (secondsUntilExpiry(tokens.access_token) < 120) {
        lastRefreshAt.current = now;
        void refreshAccessToken().catch(() => undefined);
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [user]);

  // יציאה אוטומטית אחרי 15 דקות של חוסר פעילות.
  // דף הכניסה פטור מכך. כל אירוע אמיתי של המשתמש (עכבר/מקלדת/מגע) מאריך את המועד.
  useEffect(() => {
    if (!user) return;
    let timer: number;

    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        logoutReasonRef.current = "expired";
        clearTokens();
        setUser(null);
        setLastLogoutReason("expired");
      }, IDLE_TIMEOUT_MS);
    };

    const events: (keyof WindowEventMap)[] = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    reset();

    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [user]);

  const login = useCallback(
    async (username: string, password: string) => {
      const tokens = await authApi.login(username, password);
      logoutReasonRef.current = null;
      setLastLogoutReason(null);
      applySession(tokens);
    },
    [applySession],
  );

  const permissionSet = useMemo(() => new Set(user?.permissions ?? []), [user]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isRestoring,
      lastLogoutReason,
      login,
      logout,
      can: (permission) => permissionSet.has(permission),
      canAny: (...permissions) => permissions.some((p) => permissionSet.has(p)),
    }),
    [user, isRestoring, lastLogoutReason, login, logout, permissionSet],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
