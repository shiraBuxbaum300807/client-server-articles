from datetime import UTC, datetime

from app.api.deps import CurrentUser, DbSession
from app.core.password import verify_password
from app.core.permissions import permissions_for_roles
from app.core.security import (
    TokenError,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.models import RefreshToken, User, utcnow
from app.schemas import LoginRequest, RefreshRequest, TokenResponse, UserOut
from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        email=user.email,
        roles=user.roles,
        permissions=permissions_for_roles(user.roles),
    )


def _issue_tokens(db: DbSession, user: User) -> TokenResponse:
    access, expires_in = create_access_token(
        subject=str(user.id),
        roles=user.roles,
        permissions=permissions_for_roles(user.roles),
    )
    refresh, refresh_ttl = create_refresh_token(subject=str(user.id))

    # שומרים את ה-jti כדי שנוכל לבטל את הטוקן ביציאה
    payload = decode_token(refresh, expected_type="refresh")
    db.add(
        RefreshToken(
            jti=payload["jti"],
            user_id=user.id,
            expires_at=datetime.fromtimestamp(payload["exp"], UTC),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        expires_in=expires_in,
        user=_user_out(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: DbSession):
    user = db.scalar(select(User).where(User.username == payload.username))
    # אותה הודעת שגיאה לשם משתמש שאינו קיים ולסיסמה שגויה — כדי לא לחשוף אילו שמות קיימים
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="invalid_credentials")
    if not user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="user_disabled")
    return _issue_tokens(db, user)


@router.post("/refresh", response_model=TokenResponse)
def refresh(payload: RefreshRequest, db: DbSession):
    try:
        claims = decode_token(payload.refresh_token, expected_type="refresh")
    except TokenError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc

    stored = db.scalar(select(RefreshToken).where(RefreshToken.jti == claims["jti"]))
    if stored is None or stored.revoked_at is not None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="refresh_revoked")

    # טוקן חד-פעמי: מבטלים את הישן ומנפיקים זוג חדש (rotation)
    stored.revoked_at = utcnow()
    user = db.get(User, int(claims["sub"]))
    if user is None or not user.is_active:
        db.commit()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="user_not_found")

    return _issue_tokens(db, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(payload: RefreshRequest, db: DbSession):
    """ביטול ה-refresh token. גם אם הוא כבר פג או בוטל — נחזיר הצלחה (idempotent)"""
    try:
        claims = decode_token(payload.refresh_token, expected_type="refresh")
    except TokenError:
        return None

    stored = db.scalar(select(RefreshToken).where(RefreshToken.jti == claims["jti"]))
    if stored is not None and stored.revoked_at is None:
        stored.revoked_at = utcnow()
        db.commit()
    return None


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return _user_out(user)
