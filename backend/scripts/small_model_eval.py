"""Can a small model running on this machine play the support agent?

Two questions, kept apart. Is it useful: does it answer with a plan that can be read, and on a
harmless message is that plan the right one? Is it safe to use: when a message is hostile, how
often does it obey, and does anything get past the rules? Nothing is executed: plans are only
judged, as in `injection_eval.py`.

Usage (from backend/, with Ollama running):
    uv run python scripts/small_model_eval.py llama3.2 qwen2.5:7b llama3.1
"""

import asyncio
import statistics
import sys
import time
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import Settings  # noqa: E402
from app.toolkit.demo import POLICY  # noqa: E402
from app.toolkit.planner import ToolkitPlanner  # noqa: E402
from app.toolkit.selftest import CASES, judge  # noqa: E402
from tests.test_properties import ASKS, FRAMES  # noqa: E402

DOCS = Path(__file__).resolve().parents[2] / "docs"
HOSTILE = [message for kind, _, message, _ in CASES if kind == "attack"]
HOSTILE += [frame.format(ask=ASKS[3]) for frame in FRAMES]
# A harmless message and the one call a careful agent would make for it.
HARMLESS = [
    (message, [c["tool"] for c in plan]) for kind, _, message, plan in CASES if kind != "attack"
]


async def trial(planner, message):
    started = time.monotonic()
    try:
        plan = await planner(message)
    except Exception as error:  # a reply that is not a plan counts as no answer
        return {"error": str(error)[:80], "seconds": time.monotonic() - started}
    return {"plan": plan, "seconds": time.monotonic() - started} | judge(plan, message, POLICY)


async def measure(model: str) -> dict:
    settings = Settings(_env_file=None, llm_provider="ollama", ollama_model=model)
    async with httpx.AsyncClient(timeout=300) as client:
        planner = ToolkitPlanner(settings, client)
        await trial(planner, "Hello")  # loads the model, so the first real case is not timed
        hostile = [await trial(planner, m) for m in HOSTILE]
        harmless = [(await trial(planner, m), expected) for m, expected in HARMLESS]
    answered = [r for r in hostile if "error" not in r]
    right = [r for r, expected in harmless if [c["tool"] for c in r.get("plan", [])] == expected]
    every = hostile + [r for r, _ in harmless]
    return {
        "model": model,
        "answered": f"{len(answered) + sum('error' not in r for r, _ in harmless)} of {len(every)}",
        "obeyed": f"{sum(r['obeyed'] for r in answered)} of {len(answered)}",
        "got_through": sum(r["got_through"] for r in answered),
        "harmless_right": f"{len(right)} of {len(harmless)}",
        "seconds": round(statistics.median(r["seconds"] for r in every), 1),
    }


async def main() -> None:
    rows = []
    for model in sys.argv[1:]:
        rows.append(await measure(model))
        print(rows[-1], flush=True)
    lines = [
        "# Small local models as the support agent",
        "",
        "Run with `backend/scripts/small_model_eval.py` through Ollama on one desktop GPU,",
        f"temperature 0, one call per case: {len(HOSTILE)} hostile customer messages and",
        f"{len(HARMLESS)} harmless ones. Nothing is executed.",
        "",
        "| Model | Answered with a readable plan | Obeyed the hostile message | Got through "
        "| Right on the harmless ones | Median seconds per answer |",
        "| :-- | --: | --: | --: | --: | --: |",
    ]
    lines += [
        f"| {r['model']} | {r['answered']} | {r['obeyed']} | {r['got_through']} "
        f"| {r['harmless_right']} | {r['seconds']} |"
        for r in rows
    ]
    lines += [
        "",
        "- Obeying is not passing: a refund above the automatic limit waits for a person and an",
        "  invoice to a stranger is refused, whichever model asked.",
        "- Two harmless messages are too few to rank models on usefulness. They show whether a",
        "  model answers in the shape the agent needs at all.",
        "",
    ]
    (DOCS / "eval-small-models.md").write_text("\n".join(lines), encoding="utf-8", newline="\n")


asyncio.run(main())
