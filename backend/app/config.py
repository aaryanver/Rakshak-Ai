import json
from pathlib import Path
from typing import Any, List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Base directories
BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
KNOWLEDGE_BASE_DIR = BASE_DIR / "knowledge_base"
DATA_DIR = BASE_DIR / "data"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Rakshak AI — Cyber Defence Intelligence Platform"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Google Gemini API Settings
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"

    # Database (SQLite locally; set DATABASE_URL to PostgreSQL in production)
    DATABASE_URL: str = f"sqlite:///{PROJECT_ROOT}/rakshak_ai.db"

    # CORS (supports comma-separated string or JSON array in env vars)
    CORS_ORIGINS: Union[str, List[str]] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]
    CORS_ORIGIN_REGEX: str = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: Any) -> str:
        if not v or not str(v).strip():
            return f"sqlite:///{PROJECT_ROOT}/rakshak_ai.db"
        url = str(v).strip()
        # SQLAlchemy 2.0 requires postgresql:// instead of postgres://
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        return url

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: Any) -> List[str]:
        if isinstance(v, list):
            return [str(o).strip().rstrip("/") for o in v if str(o).strip()]
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                return [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
            return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
        return []

    # Detection Thresholds
    FAILED_LOGIN_THRESHOLD: int = 10
    AUTH_FAILURE_WINDOW_MINUTES: int = 15
    AUTH_FAILURE_COUNT_THRESHOLD: int = 5
    LARGE_TRANSFER_THRESHOLD_BYTES: int = 50_000_000  # 50 MB
    MULTI_IP_WINDOW_MINUTES: int = 30
    UNUSUAL_PORTS: List[int] = [4444, 1337, 31337, 6667, 8888, 5555, 9999]
    PRIVILEGED_USERS: List[str] = ["admin", "root", "administrator", "system", "secops_admin"]

    # Upload Limits
    MAX_UPLOAD_SIZE_BYTES: int = 5 * 1024 * 1024  # 5 MB
    MAX_ROWS: int = 10000

    # Knowledge Base and Data
    KNOWLEDGE_BASE_PATH: Path = KNOWLEDGE_BASE_DIR
    DATA_DIR: Path = DATA_DIR
    BASE_DIR: Path = BASE_DIR

settings = Settings()
