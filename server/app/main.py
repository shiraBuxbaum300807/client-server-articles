from contextlib import asynccontextmanager

from app.api import articles, auth, users
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.seed import seed_database
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # פרויקט לימודי: יוצרים טבלאות ומזריעים נתוני דוגמה באתחול.
    # בפרויקט אמיתי נשתמש ב-Alembic למיגרציות.
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(title="מערכת מאמרים — API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(articles.router, prefix="/api")
app.include_router(users.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
