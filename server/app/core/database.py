from app.core.config import settings
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# check_same_thread=False נדרש ל-SQLite בעבודה עם FastAPI (threadpool)
connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}

engine = create_engine(settings.database_url, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """Dependency: sessions per request, closed at the end"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
