"""תלויות משותפות: זיהוי המשתמש, בדיקת הרשאות"""

from typing import Annotated

from app.core.database import get_db
from app.core.permissions import Permission, permissions_for_roles
from app.core.security import TokenError, decode_token
from app.models import User
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

bearer_scheme = HTTPBearer(auto_error=False)

DbSession = Annotated[Session, Depends(get_db)]


def _unauthorized(detail: str) -> HTTPException:
    # 401 — הטוקן חסר/פג/לא תקין; הקליינט ינסה refresh ואם גם זה ייכשל — יעביר לדף כניסה
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> User:
    if credentials is None:
        raise _unauthorized("missing_token")
    try:
        payload = decode_token(credentials.credentials, expected_type="access")
    except TokenError as exc:
        raise _unauthorized(str(exc)) from exc

    user = db.get(User, int(payload["sub"]))
    if user is None or not user.is_active:
        raise _unauthorized("user_not_found")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_permission(permission: Permission | str):
    """Factory: dependency שבודק שלמשתמש יש הרשאה מסוימת, אחרת 403"""
    required = Permission(permission).value

    def checker(user: CurrentUser) -> User:
        if required not in permissions_for_roles(user.roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="insufficient_permissions",
            )
        return user

    return checker
