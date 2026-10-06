from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @classmethod
    def settings_customise_sources(
        cls, settings_cls, init_settings, env_settings, dotenv_settings, **_
    ):
        # The project's .env wins over machine-wide variables: names like GEMINI_API_KEY are
        # common enough that a stale global value would otherwise silently shadow it.
        return init_settings, dotenv_settings, env_settings

    data_dir: Path = Path("data")
    cors_origins: list[str] = ["http://localhost:5500", "http://127.0.0.1:5500"]
    seed_demo: bool = True

    payment_gateway: Literal["mock", "paypal"] = "mock"
    paypal_client_id: str = ""
    paypal_client_secret: str = ""
    paypal_base_url: str = "https://api-m.sandbox.paypal.com"
    # Sandbox only: route every payout to this sandbox account instead of the
    # (fictional) payee emails in the demo catalog.
    paypal_sandbox_receiver: str = ""

    # Planner for free-form tasks. Scripted scenarios never call an LLM.
    # Comma-separated, tried in order: ollama, groq, openrouter, gemini.
    llm_provider: str = "ollama"
    groq_api_key: str = ""
    groq_model: str = "llama-3.1-8b-instant"
    openrouter_api_key: str = ""
    openrouter_model: str = "google/gemma-4-26b-a4b-it:free"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-lite-latest"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:7b"

    @property
    def db_path(self) -> Path:
        return self.data_dir / "mandatepay.db"

    @property
    def checkpoint_path(self) -> Path:
        return self.data_dir / "checkpoints.db"

    @property
    def signing_key_path(self) -> Path:
        return self.data_dir / "signing_key.pem"
