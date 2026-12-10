"""יצירת טוקנים ובדיקתם.

שני סוגי טוקנים:
- access token: קצר-מועד (15 דקות), נשלח בכל בקשה ב-header Authorization.
- refresh token: ארוך-מועד (7 ימים), משמש להנפקת access token חדש אחרי שפג.
שניהם חתומים ב-HS256, אבל במפתחות שונים, וכל טוקן נושא את סוגו בשדה "type",
כדי שלא ניתן יהיה להשתמש ב-refresh token כמפתח גישה ולהפך.
"""

import uuid
from datetime import UTC, datetime, timedelta

import jwt
from app.core.config import settings


def create_access_token(subject: str, roles: list[str], permissions: list[str]) -> tuple[str, int]:
    """מחזיר (טוקן, זמן תפוגה בשניות מהיצירה)"""
    now = datetime.now(UTC)
    expires = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": subject,
        "type": "access",
        "roles": roles,
        "permissions": permissions,
        "iat": now,
        "exp": expires,
        "jti": str(uuid.uuid4()),
    }
    token = jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)
    return token, int((expires - now).total_seconds())


def create_refresh_token(subject: str) -> tuple[str, int]:
    now = datetime.now(UTC)
    expires = now + timedelta(days=settings.refresh_token_expire_days)
    payload = {
        "sub": subject,
        "type": "refresh",
        "iat": now,
        "exp": expires,
        "jti": str(uuid.uuid4()),
    }
    token = jwt.encode(payload, settings.refresh_secret_key, algorithm=settings.algorithm)
    return token, int((expires - now).total_seconds())


class TokenError(Exception):
    pass


def decode_token(token: str, expected_type: str) -> dict:
    """מפענח ומאמת טוקן; זורק TokenError עם הודעה מתאימה"""
    secret = settings.secret_key if expected_type == "access" else settings.refresh_secret_key
    try:
        payload = jwt.decode(token, secret, algorithms=[settings.algorithm])
    except jwt.ExpiredSignatureError as exc:
        raise TokenError("token_expired") from exc
    except jwt.InvalidTokenError as exc:
        raise TokenError("invalid_token") from exc

    if payload.get("type") != expected_type:
        raise TokenError("wrong_token_type")
    return payload
