"""Application settings, loaded from environment / backend/.env."""
from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    # --- LLM (Gemini) ---
    gemini_api_key: str = ""
    # Optional defaults; can be overridden at runtime from the Settings page.
    gemini_model_quality: str = ""
    gemini_model_fast: str = ""
    # Force the deterministic offline provider (tests / demos without a key).
    llm_mock: bool = False

    # --- Speech to text ---
    stt_engine: str = "cohere_nano"  # cohere_nano | faster_whisper | none
    stt_model_id: str = "CohereLabs/cohere-transcribe-2.0-nano"
    stt_threads: int = 8
    stt_preload: bool = True

    # --- Storage / server ---
    data_dir: Path = BACKEND_DIR / "data"
    questions_dir: Path = PROJECT_DIR / "interview_questions"
    frontend_dist: Path = PROJECT_DIR / "frontend" / "dist"
    secret_key: str = ""
    cookie_secure: bool = False
    # Where headless Chrome opens the resume print page (default: this server, via 127.0.0.1).
    print_base_url: str = ""
    # Optional: require this code to create an account (useful when the app is open on your Wi-Fi).
    signup_code: str = ""
    database_url: str = ""

    @property
    def db_url(self) -> str:
        return self.database_url or f"sqlite+aiosqlite:///{self.data_dir / 'app.db'}"

    @property
    def audio_dir(self) -> Path:
        return self.data_dir / "audio"

    @property
    def models_dir(self) -> Path:
        return self.data_dir / "models"

    def resolved_secret(self) -> str:
        if self.secret_key:
            return self.secret_key
        path = self.data_dir / "secret.key"
        if path.exists():
            return path.read_text().strip()
        self.data_dir.mkdir(parents=True, exist_ok=True)
        key = secrets.token_urlsafe(48)
        path.write_text(key)
        path.chmod(0o600)
        return key


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.data_dir.mkdir(parents=True, exist_ok=True)
    s.audio_dir.mkdir(parents=True, exist_ok=True)
    s.models_dir.mkdir(parents=True, exist_ok=True)
    return s
