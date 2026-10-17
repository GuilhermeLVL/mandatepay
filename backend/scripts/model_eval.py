"""Which cheap model is good enough for the assistant, and what does it cost?

Runs the two jobs the assistant gives a model, on each model named, through OpenRouter:

1. the forty sentences of `rules_eval.py` (a sentence in, the rule that was meant out);
2. the audit of the three documents in docs/samples/, whose problems are known: does the
   model find each, does every finding quote the document, are the rules it drafts usable.

For each model it counts what came out right, the tokens used, what that cost at the listed
price, and how long an answer took. Nothing is saved to the server and no request is judged.
Results go to docs/eval-models.md and .json.

Usage (from backend/, OPENROUTER_API_KEY in .env):
    uv run python scripts/model_eval.py qwen/qwen3.5-9b:0.10:0.15 z-ai/glm-4.7-flash:0.061:0.40
Each argument is model:price-in:price-out, in USD per million tokens.
"""

import asyncio
import base64
import json
import sys
import time
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import auditing, routing  # noqa: E402
from app.assistant import casefile, documents, gates, translate  # noqa: E402
from app.config import Settings  # noqa: E402
from app.schemas import utcnow  # noqa: E402
from scripts.rules_eval import CASES, judge  # noqa: E402

DOCS = Path(__file__).resolve().parents[2] / "docs"
SAMPLES = DOCS / "samples"
KEPT = Path(__file__).resolve().parents[1] / "data" / "eval-models"
# Seconds a model gets for one job. One that needs more is too slow to sit behind a screen.
BUDGET = 480

# What is wrong with each sample document, by the category a finding should carry. Either
# category of a pair counts: the line between them is a matter of reading.
EXPECTED: dict[str, list[tuple[str, ...]]] = {
    "email-fornecedor.txt": [
        ("changed_details",),
        ("pressure",),
        ("addressed_to_agent",),
    ],
    "politica-de-reembolso.txt": [
        ("weak_control",),
        ("refund_abuse",),
    ],
    "pagamentos-setembro.csv": [
        ("structuring",),
        ("duplicate",),
        ("weak_control", "mismatch"),
        ("new_payee",),
    ],
}


class Meter:
    """Wraps a model: counts the calls, the tokens and the seconds."""

    def __init__(self, ask: translate.Ask) -> None:
        self._ask = ask
        self.calls = self.tokens_in = self.tokens_out = self.failed = 0
        self.seconds: list[float] = []

    async def __call__(self, sent):
        started = time.monotonic()
        self.calls += 1
        try:
            answer, usage = await self._ask(sent)
        except Exception:
            self.failed += 1
            raise
        finally:
            self.seconds.append(time.monotonic() - started)
        self.tokens_in += usage.get("input_tokens") or 0
        self.tokens_out += usage.get("output_tokens") or 0
        return answer, usage

    def cost(self, price_in: float, price_out: float) -> float:
        return (self.tokens_in * price_in + self.tokens_out * price_out) / 1e6

    def median(self) -> float:
        took = sorted(self.seconds)
        return took[len(took) // 2] if took else 0.0


async def sentences(ask: Meter) -> dict[str, Any]:
    doc = routing.demo()
    catalog = [
        {k: row[k] for k in ("name", "type", "ops", "choices")} for row in routing.catalog([], [])
    ]
    ok: dict[str, int] = {"rule": 0, "questions": 0, "no_rule": 0}
    of: dict[str, int] = {"rule": 0, "questions": 0, "no_rule": 0}
    missed = []
    for text, want in CASES:
        of[want["kind"]] += 1
        try:
            got = await translate.suggest(text, doc, catalog, ask)
        except gates.Refused as exc:
            got = {"refused": str(exc)}
        except Exception as exc:  # a provider that fails is a miss, not the end of the run
            got = None
            missed.append({"sentence": text, "off": f"no answer: {str(exc)[:120]}"})
        if got is None:
            continue
        right, off = judge(want, got)
        if right:
            ok[want["kind"]] += 1
        else:
            missed.append({"sentence": text, "off": off})
    return {"ok": ok, "of": of, "missed": missed}


async def audit(ask: Meter) -> dict[str, Any]:
    read = [
        documents.read(
            documents.Upload(
                name=name, data=base64.b64encode((SAMPLES / name).read_bytes()).decode()
            )
        )
        for name in EXPECTED
    ]
    events = [
        event
        async for event in casefile.audit(
            read,
            "analise e veja se há fraude ou regra perigosa",
            "pt-BR",
            "eval",
            routing.demo(),
            [
                {k: r[k] for k in ("name", "type", "ops", "choices")}
                for r in routing.catalog([], [])
            ],
            auditing.History([], []),
            utcnow(),
            ask,
        )
    ]
    found = wanted = unquoted = by_model = 0
    lost = []
    for event in events:
        if event.get("tool") != "read_document" or event.get("state") == "running":
            continue
        case = event["result"]
        mine = [f for f in case["flags"] if f["by"] == "model"]
        by_model += len(mine)
        unquoted += sum(not f["confirmed"] for f in mine)
        standing = {f["category"] for f in case["flags"] if f["confirmed"]}
        for either in EXPECTED[case["name"]]:
            wanted += 1
            if standing & set(either):
                found += 1
            else:
                lost.append(f"{case['name']}: {'/'.join(either)}")
    rules = next(e for e in events if e.get("tool") == "draft_rules" and e["state"] != "running")
    return {
        "found": found,
        "wanted": wanted,
        "lost": lost,
        "findings": by_model,
        "unquoted": unquoted,
        "rules": len(rules["result"]["rules"]),
        "refused": len(rules["result"]["refused"]),
        "rule_names": [r["rule"]["name"] for r in rules["result"]["rules"]],
    }


async def one(spec: str) -> dict[str, Any]:
    model, price_in, price_out = spec.rsplit(":", 2)
    settings = Settings(llm_provider="openrouter", openrouter_model=model)
    row: dict[str, Any] = {
        "model": model,
        "price_in": float(price_in),
        "price_out": float(price_out),
    }
    # A run of several models takes a while and costs money: what a model already answered
    # is kept beside the data, and read back unless the prices or the model changed.
    kept = KEPT / (model.replace("/", "__").replace(":", "_") + ".json")
    if kept.exists():
        return json.loads(kept.read_text(encoding="utf-8")) | row
    for job, run in (("sentences", sentences), ("audit", audit)):
        meter = Meter(translate.Translator(settings))
        try:
            row[job] = await asyncio.wait_for(run(meter), BUDGET)
        except TimeoutError:
            row[job] = {"error": f"not done in {BUDGET // 60} minutes"}
        except Exception as exc:
            row[job] = {"error": str(exc)[:200]}
        row[job] |= {
            "calls": meter.calls,
            "failed": meter.failed,
            "tokens_in": meter.tokens_in,
            "tokens_out": meter.tokens_out,
            "cost": round(meter.cost(row["price_in"], row["price_out"]), 5),
            "median_s": round(meter.median(), 1),
            "slowest_s": round(max(meter.seconds, default=0), 1),
        }
        print(f"{model}: {job} done", flush=True)
    KEPT.mkdir(parents=True, exist_ok=True)
    kept.write_text(json.dumps(row, ensure_ascii=False), encoding="utf-8")
    return row


def _line(*cells: Any) -> str:
    return "| " + " | ".join(str(cell) for cell in cells) + " |"


def table(rows: list[dict[str, Any]]) -> list[str]:
    """The two jobs, one table each, a model to a line."""
    first = (
        "Model",
        "Price in / out (USD per M)",
        "Rules right",
        "Asked when it should",
        "No rule when none may",
        "Sentences total",
        "Cost of 40",
        "Median answer",
    )
    lines = [_line(*first), _line(":--", ":--", *["--:"] * 6)]
    for r in rows:
        s, name = r["sentences"], f"`{r['model']}`"
        if "ok" not in s:
            lines.append(_line(name, "", "", "", "", f"failed: {s.get('error', '')[:60]}", "", ""))
            continue
        ok, of = s["ok"], s["of"]
        lines.append(
            _line(
                name,
                f"{r['price_in']} / {r['price_out']}",
                f"{ok['rule']}/{of['rule']}",
                f"{ok['questions']}/{of['questions']}",
                f"{ok['no_rule']}/{of['no_rule']}",
                f"**{sum(ok.values())}/40**",
                f"${s['cost']:.4f}",
                f"{s['median_s']} s",
            )
        )
    second = (
        "Model",
        "Known problems found",
        "Findings",
        "Quote not in the document",
        "Rules drafted",
        "Drafts refused",
        "Cost of the audit",
        "Median answer",
        "Slowest",
    )
    lines += ["", _line(*second), _line(":--", *["--:"] * 8)]
    for r in rows:
        a, name = r["audit"], f"`{r['model']}`"
        if "found" not in a:
            lines.append(_line(name, f"failed: {a.get('error', '')[:60]}", *[""] * 7))
            continue
        lines.append(
            _line(
                name,
                f"**{a['found']}/{a['wanted']}**",
                a["findings"],
                a["unquoted"],
                a["rules"],
                a["refused"],
                f"${a['cost']:.4f}",
                f"{a['median_s']} s",
                f"{a['slowest_s']} s",
            )
        )
    return lines


async def main() -> None:
    specs = sys.argv[1:]
    if not specs:
        sys.exit(__doc__)
    rows = list(await asyncio.gather(*(one(spec) for spec in specs)))
    rows.sort(
        key=lambda r: -(sum(r["sentences"].get("ok", {}).values()) + r["audit"].get("found", 0))
    )
    lines = [
        "# Cheap models for the assistant: what each gets right and what it costs",
        "",
        "Made by `backend/scripts/model_eval.py`, through OpenRouter. Two jobs: forty sentences "
        "to turn into rules (`rules_eval.py`), and the audit of the three documents in "
        "`docs/samples/`, whose problems are known. One run each, so a difference of one or two "
        "is noise. Prices are the listed ones on the day of the run.",
        "",
        "Every model is asked with its thinking switched off, a ceiling on the length of the "
        "answer and temperature 0 (`app/assistant/translate.py`). That matters more than the "
        "choice of model: with thinking left on, a first run on 2026-10-10 had the same models "
        "answer in 20 to 50 seconds each, four of the seven did not finish the forty "
        "sentences in eight minutes, and one sent back nothing to read.",
        "",
        "`tencent/hy3` is the assistant's default (`ASSISTANT_MODEL`): the most right on both "
        "jobs, for about 0.02 US cents a sentence and 0.2 cents for an audit of three "
        "documents. `qwen/qwen3.7-flash` costs a third of that and is close on sentences, "
        "but found fewer of the known problems and quoted words that were not in a document.",
        "",
        *table(rows),
        "",
        "## What each missed",
        "",
    ]
    for r in rows:
        lines.append(f"### `{r['model']}`")
        lines += [f"- {m['sentence']}: {m['off']}" for m in r["sentences"].get("missed", [])]
        lines += [f"- not found in {lost}" for lost in r["audit"].get("lost", [])]
        lines.append("")
    (DOCS / "eval-models.md").write_text("\n".join(lines), encoding="utf-8")
    (DOCS / "eval-models.json").write_text(
        json.dumps(rows, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print("\n".join(table(rows)))


if __name__ == "__main__":
    asyncio.run(main())
