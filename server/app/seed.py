"""נתוני דוגמה ראשוניים — רצים פעם אחת, רק אם ה-DB ריק"""

from app.core.password import hash_password
from app.models import Article, User
from sqlalchemy import select
from sqlalchemy.orm import Session

DEMO_USERS = [
    {
        "username": "admin",
        "full_name": "מנהל המערכת",
        "email": "admin@example.org",
        "password": "Admin123!",
        "roles": ["admin"],
    },
    {
        "username": "editor",
        "full_name": "משה העורך",
        "email": "editor@example.org",
        "password": "Editor123!",
        "roles": ["editor"],
    },
    {
        "username": "viewer",
        "full_name": "רבקה הצופה",
        "email": "viewer@example.org",
        "password": "Viewer123!",
        "roles": ["viewer"],
    },
]

DEMO_ARTICLES = [
    {
        "title": "ברוכים הבאים למערכת",
        "content": "זוהי מערכת לניהול מאמרים. מנהל יכול לנהל משתמשים, עורך יכול ליצור ולעדכן מאמרים, וצופה יכול לקרוא בלבד.",
    },
    {
        "title": "כיצד פועלות ההרשאות",
        "content": "טוקן ה-JWT מכיל את התפקידים וההרשאות של המשתמש. הקליינט מסתיר פעולות שאין להן הרשאה, והשרת בודק אותן שוב בכל בקשה.",
    },
    {
        "title": "רענון אוטומטי של הטוקן",
        "content": "טוקן הגישה תקף ל-15 דקות. לפני שהוא פג, הקליינט מרענן אותו אוטומטית באמצעות refresh token, כדי שהמשתמש לא ייאלץ להתחבר מחדש.",
    },
]


def seed_database(db: Session) -> None:
    if db.scalar(select(User).limit(1)) is not None:
        return

    users: dict[str, User] = {}
    for data in DEMO_USERS:
        user = User(
            username=data["username"],
            full_name=data["full_name"],
            email=data["email"],
            hashed_password=hash_password(data["password"]),
            roles=data["roles"],
        )
        db.add(user)
        users[data["username"]] = user
    db.flush()

    for data in DEMO_ARTICLES:
        db.add(Article(title=data["title"], content=data["content"], author_id=users["editor"].id))

    db.commit()
