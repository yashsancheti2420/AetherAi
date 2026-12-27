from __future__ import annotations

import os
from pathlib import Path
from pydantic import BaseModel

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]


def _load_dotenv() -> None:
    for env_path in (ROOT_DIR / ".env", BACKEND_DIR / ".env"):
        if not env_path.exists():
            continue
        for raw_line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


_load_dotenv()


_IS_VERCEL = bool(os.getenv("VERCEL"))
_DEFAULT_DB = "sqlite:////tmp/aether.db" if _IS_VERCEL else f"sqlite:///{(BACKEND_DIR / 'aether.db').as_posix()}"
_RAW_DB_URL = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or _DEFAULT_DB
if _RAW_DB_URL.startswith("postgres://"):
    _RAW_DB_URL = _RAW_DB_URL.replace("postgres://", "postgresql://", 1)
_UPLOAD_DIR = Path("/tmp/aether_uploads") if _IS_VERCEL else BACKEND_DIR / "uploads"


class Settings(BaseModel):
    app_name: str = "AETHER AI API"
    version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    database_url: str = _RAW_DB_URL
    secret_key: str = os.getenv("SECRET_KEY", "aether-local-dev-secret-change-in-production-9f8e7d6c5b4a")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gemini-2.0-flash")
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]
    upload_dir: Path = _UPLOAD_DIR


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
