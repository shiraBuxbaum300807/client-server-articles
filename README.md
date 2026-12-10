# מערכת המאמרים — קליינט + שרת

פרויקט לימודי מלא: ממשק React (עברית, RTL) מול שרת FastAPI, עם אימות JWT,
refresh token, הרשאות לפי תפקידים ותפוגה אוטומטית.

```
clientProject/
├── client/   # React 19 + TypeScript + Vite + React Query + React Router
├── server/   # FastAPI + SQLAlchemy + JWT (PyJWT) + Argon2
├── PROMPTS.txt
└── PROJECT_GUIDE.md   # הסבר מלא על הפרויקט
```

## הפעלה מהירה

### 1. השרת
```bash
cd server
python -m venv .venv
.venv/Scripts/activate      # Windows (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
cp .env.example .env        # ועדכנו את המפתחות
python run.py               # http://localhost:8000  (Swagger: /docs)
```

### 2. הקליינט
```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

## חשבונות דמו
| תפקיד | שם משתמש | סיסמה | הרשאות |
|---|---|---|---|
| מנהל | `admin` | `Admin123!` | הכל + ניהול משתמשים |
| עורך | `editor` | `Editor123!` | קריאה, יצירה, עריכה |
| צופה | `viewer` | `Viewer123!` | קריאה בלבד |

## מה מומש

- **מסך כניסה** + **כפתור יציאה** (מבטל את ה-refresh token בשרת)
- **JWT**: access token ל-15 דקות, refresh token ל-7 ימים (rotation חד-פעמי)
- **רענון אוטומטי**: לפני שהטוקן פג, ואם בכל זאת התקבל 401 — הבקשה מוחזרת לאחר refresh
- **הרשאות בקליינט** לפי הטוקן: צופה לא רואה כפתורי עריכה/מחיקה/מאמר חדש;
  גם כניסה ידנית ל-`/articles/new` או `/users` נחסמת
- **הרשאות בשרת**: כל endpoint בודק הרשאה — 401 לא מחובר, 403 אין הרשאה
- **יציאה אוטומטית** אחרי 15 דקות חוסר פעילות, עם הודעה בדף הכניסה
- **דפים**: 401, 403, 404 (ודף 404 גלובלי לנתיבים לא מחוברים)
- **בדיקות**: 11 בדיקות API (`pytest`) + 23 בדיקות קצה-לקצה בדפדפן

## מבנה השרת
- `app/core/security.py` — יצירת/אימות טוקנים
- `app/core/permissions.py` — מיפוי תפקידים → הרשאות
- `app/api/auth.py` — login / refresh / logout / me
- `app/api/articles.py`, `app/api/users.py` — משאבים עם בדיקת הרשאות
