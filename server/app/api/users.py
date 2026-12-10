from typing import Annotated

from app.api.deps import DbSession, require_permission
from app.core.password import hash_password
from app.core.permissions import ROLE_PERMISSIONS, permissions_for_roles
from app.models import User
from app.schemas import UserCreate, UserOut
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

router = APIRouter(prefix="/users", tags=["users"])

CanManageUsers = Annotated[User, Depends(require_permission("user:manage"))]


@router.get("", response_model=list[UserOut])
def list_users(db: DbSession, _admin: CanManageUsers):
    users = db.scalars(select(User).order_by(User.id)).all()
    return [
        UserOut(
            id=u.id,
            username=u.username,
            full_name=u.full_name,
            email=u.email,
            roles=u.roles,
            permissions=permissions_for_roles(u.roles),
        )
        for u in users
    ]


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: DbSession, _admin: CanManageUsers):
    unknown = set(payload.roles) - set(ROLE_PERMISSIONS)
    if unknown:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, detail=f"unknown_roles: {sorted(unknown)}")
    exists = db.scalar(
        select(User).where((User.username == payload.username) | (User.email == payload.email))
    )
    if exists is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="username_or_email_taken")

    user = User(
        username=payload.username,
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        roles=payload.roles,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        email=user.email,
        roles=user.roles,
        permissions=permissions_for_roles(user.roles),
    )
