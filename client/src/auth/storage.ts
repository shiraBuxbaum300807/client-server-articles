import type { AuthTokens } from "../types";

/**
 * שמירת הטוקנים.
 *
 * localStorage — שורד רענון של הדף. שימו לב: אם בעתיד תוסיפו תוכן HTML שהמשתמשים
 * מזינים, סיכון XSS יהפוך את זה לרגיש. לפרויקט הזה (תוכן טקסטואלי בלבד, React
 * שמציג טקסט כ-text ולא כ-HTML) זה סביר ✨.
 */
const KEY = "auth.tokens";

export function loadTokens(): AuthTokens | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthTokens;
    if (!parsed.access_token || !parsed.refresh_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveTokens(tokens: AuthTokens): void {
  localStorage.setItem(KEY, JSON.stringify(tokens));
}

export function clearTokens(): void {
  localStorage.removeItem(KEY);
}
