"""How well do the audit's tests do on histories with a known answer?

For each seed an ordinary history is made, and one copy of it per planted pattern. Reported:
how often the ordinary one raised a finding (a false alarm), how often each planted pattern
was seen, how many of the planted requests the finding pointed at, and what the proposed rule
would have cost: the requests it would have sent to a person that nobody stopped before.

Usage (from backend/): uv run python scripts/audit_eval.py [seeds, default 200]
"""

import collections
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.auditing import findings  # noqa: E402
from tests.golden import LIMIT, PLANTS, ordinary  # noqa: E402

DOCS = Path(__file__).resolve().parents[2] / "docs"
# Which finding each planted pattern should raise.
EXPECTED = {name: name for name in PLANTS} | {
    "under_limit": f"under_limit:{LIMIT}",
    "split": f"split:{LIMIT}",
    "far_amount": "far_amount:money_out",
}


def main() -> None:
    seeds = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    alarms: collections.Counter[str] = collections.Counter()
    alarmed = 0
    seen: collections.Counter[str] = collections.Counter()
    pointed: dict[str, list[float]] = collections.defaultdict(list)
    cost: dict[str, list[float]] = collections.defaultdict(list)
    for seed in range(seeds):
        base = ordinary(seed)
        found = findings(base, [LIMIT])
        alarmed += bool(found)
        alarms.update(f["id"] for f in found)
        for name, plant in PLANTS.items():
            history, planted = plant(base, seed)
            hit = next((f for f in findings(history, [LIMIT]) if f["id"] == EXPECTED[name]), None)
            if hit is None:
                continue
            seen[name] += 1
            if len(planted) <= len(hit["runs"]) or hit["count"] <= len(hit["runs"]):
                pointed[name].append(len(planted & set(hit["runs"])) / len(planted))
            if hit.get("backtest"):
                cost[name].append(hit["backtest"]["more_a_week"])

    def mean(values: list[float]) -> str:
        return f"{sum(values) / len(values):.2f}" if values else "n/a"

    lines = [
        "# The audit's tests on histories with a known answer",
        "",
        f"Run with `backend/scripts/audit_eval.py {seeds}`: {seeds} ordinary histories of 300",
        "requests over 120 days (`backend/tests/golden.py`), and one copy of each per planted",
        "pattern. Everything is generated from a seed, so the same command gives the same table.",
        "",
        f"**False alarms.** {alarmed} of {seeds} ordinary histories raised a finding"
        + (": " + ", ".join(f"{k} ({v})" for k, v in alarms.most_common()) if alarms else "")
        + ".",
        "",
        "| Planted pattern | Histories where it was found | Planted requests the finding points at "
        "| Reviews a week its rule would add |",
        "| :-- | --: | --: | --: |",
    ]
    for name in PLANTS:
        share = f"{seen[name]} of {seeds}"
        lines.append(f"| {name} | {share} | {mean(pointed[name])} | {mean(cost[name])} |")
    lines += [
        "",
        "- A planted pattern proves the test finds what was planted, in the shape it was planted",
        "  in. It is not a measure of fraud caught: no public data resembles a small shop's",
        "  refunds and payouts made by agents, and a person's approval is not a label of truth.",
        "- 'Points at' is the share of the planted requests among those the finding lists; it is",
        "  left out where the finding lists only its 20 latest of more.",
        "- 'Reviews a week' counts requests of the whole history, planted or not, that the",
        "  proposed rule would have sent to a person and that had gone through alone.",
        "",
    ]
    (DOCS / "eval-audit.md").write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
