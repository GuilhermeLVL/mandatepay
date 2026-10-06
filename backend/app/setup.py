"""What this server is connected to, for the console's setup page. Never returns a secret."""

from typing import Any

import httpx

from app.config import Settings

# id -> (label, how it is reached)
PROVIDERS = {
    "groq": "Groq",
    "openrouter": "OpenRouter",
    "gemini": "Google Gemini",
    "ollama": "Ollama (local)",
    "custom": "Any OpenAI-compatible endpoint",
}


def endpoint(settings: Settings, name: str) -> tuple[str, str, str, bool] | None:
    """(base url, key, model, key required) for providers that speak the OpenAI chat API."""
    if name == "groq":
        return "https://api.groq.com/openai/v1/", settings.groq_api_key, settings.groq_model, True
    if name == "openrouter":
        return (
            "https://openrouter.ai/api/v1/",
            settings.openrouter_api_key,
            settings.openrouter_model,
            True,
        )
    if name == "ollama":
        return f"{settings.ollama_base_url.rstrip('/')}/v1/", "", settings.ollama_model, False
    if name == "custom":
        base = settings.custom_base_url.rstrip("/")
        return (f"{base}/" if base else ""), settings.custom_api_key, settings.custom_model, False
    return None


def _configured(settings: Settings, name: str) -> bool:
    if name == "gemini":
        return bool(settings.gemini_api_key)
    base, key, model, key_required = endpoint(settings, name)
    return bool(base and model and (key or not key_required))


def status(settings: Settings) -> dict[str, Any]:
    order = [n.strip().lower() for n in settings.llm_provider.split(",") if n.strip()]
    model = {"gemini": settings.gemini_model}
    return {
        "payments": {
            "mode": settings.payment_gateway,
            "credentials": bool(settings.paypal_client_id and settings.paypal_client_secret),
            "receiver": bool(settings.paypal_sandbox_receiver),
        },
        "models": [
            {
                "id": name,
                "label": label,
                "model": model.get(name) or endpoint(settings, name)[2],
                "configured": _configured(settings, name),
                # Position in the order they are tried, or None when not in use.
                "order": order.index(name) + 1 if name in order else None,
            }
            for name, label in PROVIDERS.items()
        ],
        "notifications": {"webhook": bool(settings.notify_webhook_url)},
        "people": {
            "sign_in": bool(settings.approver_codes),
            "approvers": len(settings.approver_codes),
            "approval_ttl_hours": settings.approval_ttl_hours,
        },
    }


async def check_payments(settings: Settings) -> dict[str, Any]:
    if settings.payment_gateway != "paypal":
        return {"ok": True, "detail": "Simulated payments: nothing to connect to."}
    if not (settings.paypal_client_id and settings.paypal_client_secret):
        return {"ok": False, "detail": "PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET is not set."}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{settings.paypal_base_url}/v1/oauth2/token",
                auth=(settings.paypal_client_id, settings.paypal_client_secret),
                data={"grant_type": "client_credentials"},
            )
    except httpx.HTTPError as exc:
        return {"ok": False, "detail": f"Could not reach PayPal ({type(exc).__name__})."}
    if resp.status_code != 200:
        return {"ok": False, "detail": f"PayPal refused the credentials ({resp.status_code})."}
    sandbox = "sandbox" in settings.paypal_base_url
    return {
        "ok": True,
        "detail": f"PayPal accepted the credentials ({'sandbox' if sandbox else 'LIVE'}).",
    }


async def check_model(settings: Settings, name: str) -> dict[str, Any]:
    if not _configured(settings, name):
        return {"ok": False, "detail": "Not configured on this server."}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            if name == "gemini":
                resp = await client.get(
                    "https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{settings.gemini_model}",
                    headers={"x-goog-api-key": settings.gemini_api_key},
                )
            else:
                base, key, model, _ = endpoint(settings, name)
                resp = await client.post(
                    f"{base}chat/completions",
                    headers={"Authorization": f"Bearer {key}"} if key else {},
                    json={
                        "model": model,
                        "max_tokens": 8,
                        "messages": [{"role": "user", "content": "Reply with the word ok."}],
                    },
                )
    except httpx.HTTPError as exc:
        return {"ok": False, "detail": f"Could not reach it ({type(exc).__name__})."}
    if resp.status_code != 200:
        return {"ok": False, "detail": f"It answered with an error ({resp.status_code})."}
    return {"ok": True, "detail": "It answered."}
