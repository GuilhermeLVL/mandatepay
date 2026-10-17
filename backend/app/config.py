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
    # People allowed to approve payments and sign mandates, as "name:code,name:code".
    # Empty means demo mode: no sign-in, anyone who can reach the API can approve.
    approvers: str = ""
    # A request nobody answers in this many hours is refused. 0 keeps it waiting forever.
    approval_ttl_hours: float = 24
    # Offer "start over" in the console. Only ever available while sign-in is off. Turn it off
    # for anything that is not a demonstration.
    demo_reset: bool = True
    # When a request stops for a person, POST a short notice here (a chat webhook, an internal
    # service). The notice carries no customer text. Empty = no notices.
    notify_webhook_url: str = ""
    # Where the console is reached, for the link in a notice.
    console_url: str = "http://127.0.0.1:5500/#console"

    payment_gateway: Literal["mock", "paypal"] = "mock"
    paypal_client_id: str = ""
    paypal_client_secret: str = ""
    paypal_base_url: str = "https://api-m.sandbox.paypal.com"
    # Sandbox only: route every payout to this sandbox account instead of the
    # (fictional) payee emails in the demo catalog.
    paypal_sandbox_receiver: str = ""

    # Planner for free-form tasks. Scripted scenarios never call an LLM.
    # Comma-separated, tried in order: ollama, groq, openrouter, gemini, custom.
    llm_provider: str = "ollama"
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    openrouter_api_key: str = ""
    openrouter_model: str = "apodex/apodex-1.1-mini:free"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-lite-latest"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:7b"
    # "custom": any server that speaks the OpenAI chat completions API (LM Studio, vLLM,
    # llama.cpp, LiteLLM, OpenAI itself...). The address ends in /v1; the key is optional.
    # The model the assistant asks first, through OpenRouter, when there is an OpenRouter key:
    # a small, cheap one its prompts were measured on (docs/eval-models.md). Empty: the
    # assistant asks the providers above, in their order.
    assistant_model: str = "tencent/hy3"
    custom_base_url: str = ""
    custom_api_key: str = ""
    custom_model: str = ""

    @property
    def approver_codes(self) -> dict[str, str]:
        pairs = (item.split(":", 1) for item in self.approvers.split(",") if ":" in item)
        return {code.strip(): name.strip() for name, code in pairs if code.strip()}

    @property
    def db_path(self) -> Path:
        return self.data_dir / "tollsign.db"

    def adopt_old_database(self) -> None:
        """Carry on with a database written under one of the product's earlier names.

        Done once, at startup, and only when there is no database under the current name. The
        `-wal` and `-shm` files go with it: what was not yet checkpointed is in them.
        """
        earlier = (self.data_dir / name for name in ("payleash.db", "mandatepay.db"))
        old = next((path for path in earlier if path.exists()), None)
        if self.db_path.exists() or old is None:
            return
        for suffix in ("-wal", "-shm", ""):
            part = old.with_name(old.name + suffix)
            if part.exists():
                part.rename(self.db_path.with_name(self.db_path.name + suffix))

    @property
    def checkpoint_path(self) -> Path:
        return self.data_dir / "checkpoints.db"

    @property
    def signing_key_path(self) -> Path:
        return self.data_dir / "signing_key.pem"
