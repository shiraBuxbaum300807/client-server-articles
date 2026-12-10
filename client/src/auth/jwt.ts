/**
 * פענוח מקומי (לקריאה בלבד!) של טוקן JWT.
 *
 * הקליינט משתמש בזה רק כדי לדעת מתי הטוקן פג — לא כדי לאימות.
 * האימות האמיתי תמיד קורה בשרת. אין לסמוך על תוכן הטוקן לצורך אבטחה,
 * כי הקליינט לא מחזיק את המפתח הסודי.
 */
interface JwtPayload {
  sub?: string;
  exp?: number;
  [key: string]: unknown;
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const [, payloadPart] = token.split(".");
    if (!payloadPart) return null;
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/** שניות שנותרו עד לפקיעת הטוקן (שלילי או 0 אם פג) */
export function secondsUntilExpiry(token: string): number {
  const payload = decodeJwt(token);
  if (!payload?.exp) return 0;
  return payload.exp - Math.floor(Date.now() / 1000);
}
