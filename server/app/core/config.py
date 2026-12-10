from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """הגדרות השרת, נטענות ממשתני סביבה או מקובץ .env"""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    secret_key: str = "dev-access-secret-change-me-0123456789abcdef"
    refresh_secret_key: str = "dev-refresh-secret-change-me-0123456789abcdef"

    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    database_url: str = "sqlite:///./chronicles.db"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
