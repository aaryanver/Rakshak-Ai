import os
from pathlib import Path
from typing import List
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
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{PROJECT_ROOT}/rakshak_ai.db")

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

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
