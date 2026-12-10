import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { clearTokens, loadTokens, saveTokens } from "../auth/storage";
import { secondsUntilExpiry } from "../auth/jwt";
import type { AuthTokens } from "../types";

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

/** רענון מראש אם נותרו פחות מ-60 שניות לטוקן */
const REFRESH_MARGIN_SECONDS = 60;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

/** מאזין לאירוע "יציאה מהמערכת" — ה-AuthProvider נרשם אליו */
type LogoutListener = (reason: "expired" | "manual") => void;
let onLogout: LogoutListener = () => {};

export function setLogoutHandler(handler: LogoutListener): void {
  onLogout = handler;
}

function forceLogout(reason: "expired" | "manual"): void {
  clearTokens();
  onLogout(reason);
}

// ---------- Refresh ----------
let refreshPromise: Promise<string> | null = null;

/**
 * מרענן את ה-access token.
 * קריאות מקבילות רבות שמגלות שפג התוקף ייכנסו לתור על אותה בקשה אחת —
 * אחרת כל אחת הייתה מבטלת את ה-refresh של חברתה (rotation = חד-פעמי).
 */
export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const tokens = loadTokens();
    if (!tokens) throw new Error("no_refresh_token");
    try {
      const { data } = await axios.post<AuthTokens>(`${API_BASE_URL}/auth/refresh`, {
        refresh_token: tokens.refresh_token,
      });
      saveTokens(data);
      return data.access_token;
    } catch (err) {
      forceLogout("expired");
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/** מחזיר access token תקף — מרענן אם קרוב לפקיעה */
export async function getValidAccessToken(): Promise<string | null> {
  const tokens = loadTokens();
  if (!tokens) return null;
  if (secondsUntilExpiry(tokens.access_token) > REFRESH_MARGIN_SECONDS) {
    return tokens.access_token;
  }
  try {
    return await refreshAccessToken();
  } catch {
    return null;
  }
}

// ---------- Interceptors ----------
interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

api.interceptors.request.use(async (config) => {
  const token = await getValidAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const isAuthEndpoint = config?.url?.startsWith("/auth/");

    // 401 באמצע עבודה → מנסים refresh פעם אחת ומשחזרים את הבקשה המקורית
    if (status === 401 && config && !config._retried && !isAuthEndpoint) {
      config._retried = true;
      try {
        const token = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${token}`;
        return api.request(config);
      } catch {
        // ה-refresh עצמו נכשל — כבר יצאנו מהמערכת ב-forceLogout
      }
    }
    return Promise.reject(error);
  },
);

export function describeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "אין חיבור לשרת. בדקו שהוא פועל ונסו שוב.";
    const status = error.response.status;
    const detail = (error.response.data as { detail?: unknown } | undefined)?.detail;
    const messages: Record<number, string> = {
      400: "הבקשה אינה תקינה.",
      401: "ההתחברות פגה. יש להתחבר מחדש.",
      403: "אין לך הרשאה לבצע פעולה זו.",
      404: "הפריט המבוקש לא נמצא.",
      422: typeof detail === "string" ? detail : "הנתונים שהוזנו אינם תקינים.",
      500: "שגיאה פנימית בשרת. נסו שוב מאוחר יותר.",
    };
    if (typeof detail === "string" && status === 401 && detail === "invalid_credentials") {
      return "שם המשתמש או הסיסמה שגויים.";
    }
    return messages[status] ?? `שגיאה (${status}).`;
  }
  return "אירעה שגיאה בלתי צפויה.";
}

export function request<T>(config: AxiosRequestConfig): Promise<T> {
  return api.request<T>(config).then((res) => res.data);
}
