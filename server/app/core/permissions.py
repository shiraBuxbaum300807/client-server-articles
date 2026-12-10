"""הרשאות (permissions) של המערכת.

כל הרשאה מיוצגת כמחרוזת בצורה resource:action, למשל article:update.
ההרשאות נכנסות לטוקן ה-JWT, כך שהקליינט יכול להסתיר כפתורים בלי לפנות לשרת.
אבל השרת תמיד בודק אותן שוב — לעולם לא סומכים על הקליינט.
"""

from enum import StrEnum


class Permission(StrEnum):
    ARTICLE_READ = "article:read"
    ARTICLE_CREATE = "article:create"
    ARTICLE_UPDATE = "article:update"
    ARTICLE_DELETE = "article:delete"
    USER_MANAGE = "user:manage"


ALL_PERMISSIONS: set[str] = {p.value for p in Permission}

ROLE_PERMISSIONS: dict[str, set[str]] = {
    "admin": ALL_PERMISSIONS,
    "editor": {
        Permission.ARTICLE_READ,
        Permission.ARTICLE_CREATE,
        Permission.ARTICLE_UPDATE,
    },
    "viewer": {Permission.ARTICLE_READ},
}


def permissions_for_roles(roles: list[str]) -> list[str]:
    """מאחד את ההרשאות של כל התפקידים, ממוין ללא כפילויות"""
    granted: set[str] = set()
    for role in roles:
        granted |= ROLE_PERMISSIONS.get(role, set())
    return sorted(granted)
