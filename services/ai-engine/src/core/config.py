from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Fail-fast validated environment settings for the AI Engine."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )

    NODE_ENV: Literal["development", "test", "production"] = "development"
    INTERNAL_SERVICE_KEY: SecretStr = Field(min_length=32)

    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: SecretStr = Field(min_length=8)

    MINIO_ENDPOINT: str = "localhost"
    MINIO_PORT: int = Field(default=9000, ge=1, le=65535)
    MINIO_USE_SSL: bool = False
    MINIO_ACCESS_KEY: str = Field(min_length=1)
    MINIO_SECRET_KEY: SecretStr = Field(min_length=1)
    MINIO_BUCKET_MANUALS: str = "physiotwin-manuals"
    MINIO_BUCKET_HEATMAPS: str = "physiotwin-heatmaps"
    MINIO_BUCKET_ARTIFACTS: str = "physiotwin-ml-artifacts"

    LLM_PROVIDER: Literal["gemini", "ollama"] = "gemini"
    GEMINI_API_KEY: SecretStr | None = None
    GEMINI_MODEL: str = "gemini-2.0-flash"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:7b-instruct"
    LLM_TIMEOUT_MS: int = Field(default=6000, ge=500, le=60000)


@lru_cache
def get_settings() -> Settings:
    """Return cached validated settings instance."""
    return Settings()
