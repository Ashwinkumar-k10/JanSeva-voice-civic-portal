"""Startup configuration validation and adapter mode detection."""

import importlib.util
import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings validated at startup. Runs cleanly with zero API keys."""

    app_name: str = "JanSeva — Voice-Native Welfare Recovery"
    app_version: str = "1.0.0"
    port: int = 3000
    database_path: str = "/tmp/janseva.db" if os.getenv("VERCEL") else "data/janseva.db"
    fixtures_dir: str = str(Path(__file__).resolve().parent.parent / "fixtures")
    solver_timeout_ms: int = 450
    max_upload_bytes: int = 2_097_152  # 2 MB bounded upload
    enable_real_govt_submission: bool = False  # Disabled by safety contract

    # Optional provider keys — app MUST start and work fully without these
    openai_api_key: str = ""
    gemini_api_key: str = ""
    bhashini_api_key: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def llm_mode(self) -> str:
        if self.openai_api_key.strip() or self.gemini_api_key.strip():
            return "external_llm_enabled"
        return "key not set — running local deterministic mode"

    @property
    def asr_mode(self) -> str:
        if importlib.util.find_spec("faster_whisper") is not None:
            return "faster_whisper_offline_ready"
        if self.bhashini_api_key.strip():
            return "bhashini_indic_enabled"
        return "browser_web_speech_and_wispr_compatible"


settings = Settings()
