from typing import Annotated

from app.api.deps import DbSession, require_permission
from app.core.permissions import Permission
from app.models import Article, User
from app.schemas import ArticleCreate, ArticleOut, ArticleUpdate
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

router = APIRouter(prefix="/articles", tags=["articles"])

CanRead = Annotated[User, Depends(require_permission(Permission.ARTICLE_READ))]
CanCreate = Annotated[User, Depends(require_permission(Permission.ARTICLE_CREATE))]
CanUpdate = Annotated[User, Depends(require_permission(Permission.ARTICLE_UPDATE))]
CanDelete = Annotated[User, Depends(require_permission(Permission.ARTICLE_DELETE))]


def _get_article_or_404(db: DbSession, article_id: int) -> Article:
    article = db.get(Article, article_id)
    if article is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="article_not_found")
    return article


@router.get("", response_model=list[ArticleOut])
def list_articles(db: DbSession, _user: CanRead):
    return db.scalars(select(Article).order_by(Article.updated_at.desc())).all()


@router.get("/{article_id}", response_model=ArticleOut)
def get_article(article_id: int, db: DbSession, _user: CanRead):
    return _get_article_or_404(db, article_id)


@router.post("", response_model=ArticleOut, status_code=status.HTTP_201_CREATED)
def create_article(payload: ArticleCreate, db: DbSession, user: CanCreate):
    article = Article(title=payload.title, content=payload.content, author_id=user.id)
    db.add(article)
    db.commit()
    db.refresh(article)
    return article


@router.put("/{article_id}", response_model=ArticleOut)
def update_article(article_id: int, payload: ArticleUpdate, db: DbSession, _user: CanUpdate):
    article = _get_article_or_404(db, article_id)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(article, field, value)
    db.commit()
    db.refresh(article)
    return article


@router.delete("/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_article(article_id: int, db: DbSession, _user: CanDelete):
    article = _get_article_or_404(db, article_id)
    db.delete(article)
    db.commit()
