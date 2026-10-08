"""Kill the server in the middle of a request, start it again, and see what is left.

Each trial starts a real server on its own empty data folder (simulated payments, no .env),
starts a purchase, kills the process at a random moment, and restarts it on the same folder.
Two moments are tried: right after a person's approval was sent, and right after a purchase
that needs no approval was started.

What must hold afterwards: the log still verifies, no purchase was paid twice, and a request
that was waiting for a person can still be answered. A request left "running" for good is
reported: nothing was paid, but nobody is told either.

Usage (from backend/): uv run python scripts/chaos_check.py [trials per moment, default 15]
"""

import collections
import os
import random
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import httpx

BACKEND = Path(__file__).resolve().parents[1]
PORT = 8011
URL = f"http://127.0.0.1:{PORT}"


def start(folder: Path) -> subprocess.Popen:
    env = {k: v for k, v in os.environ.items() if not k.endswith("_API_KEY")}
    env |= {"DATA_DIR": str(folder / "data"), "LANGCHAIN_TRACING_V2": "false"}
    server = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--app-dir", str(BACKEND)]
        + ["--port", str(PORT), "--log-level", "warning"],
        cwd=folder,  # no .env here, so the defaults apply: simulated payments, sign-in off
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(100):
        try:
            if httpx.get(f"{URL}/health", timeout=1).json()["gateway"] == "mock":
                return server
        except httpx.HTTPError:
            time.sleep(0.2)
    server.kill()
    raise RuntimeError("the server did not start")


def stop(server: subprocess.Popen) -> None:
    server.kill()  # TerminateProcess / SIGKILL: no chance to finish anything
    server.wait()


def wait_for(api: httpx.Client, run_id: str, *statuses: str, seconds: float = 8) -> dict:
    deadline = time.monotonic() + seconds
    while True:
        run = api.get(f"/runs/{run_id}").json()
        if run["status"] in statuses or time.monotonic() > deadline:
            return run
        time.sleep(0.1)


def trial(moment: str, delay: float) -> dict:
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        folder = Path(tmp)
        server = start(folder)
        with httpx.Client(base_url=URL, timeout=10) as api:
            mandate = api.get("/mandates").json()[0]["id"]
            scenario = "needs_approval" if moment == "after the approval" else "auto_approve"
            body = {"task": "t", "mandate_id": mandate, "scenario": scenario}
            if moment == "after the approval":
                run_id = api.post("/agent/runs", json=body).json()["id"]
                wait_for(api, run_id, "awaiting_approval")
                api.post(f"/approvals/{run_id}", json={"action": "approve", "approver": "ana"})
            else:
                run_id = api.post("/agent/runs", json=body).json()["id"]
            time.sleep(delay)
            stop(server)

            server = start(folder)
            try:
                run = wait_for(api, run_id, "paid", "denied", "failed", "awaiting_approval")
                first = run["status"]
                if first == "awaiting_approval":
                    # The approval did not survive. It has to be possible to give it again.
                    answer = {"action": "approve", "approver": "ana"}
                    api.post(f"/approvals/{run_id}", json=answer)
                    run = wait_for(api, run_id, "paid", "denied", "failed")
                events = [e["type"] for e in api.get("/audit", params={"run_id": run_id}).json()]
                return {
                    "after_restart": first,
                    "in_the_end": run["status"],
                    "paid_times": events.count("payment_executed"),
                    "log_valid": api.get("/audit/verify").json()["valid"],
                }
            finally:
                stop(server)


def main() -> None:
    trials = int(sys.argv[1]) if len(sys.argv) > 1 else 15
    random.seed(7)
    problems = 0
    for moment in ("after the approval", "after a purchase with no approval started"):
        seen = collections.Counter()
        for _ in range(trials):
            result = trial(moment, random.uniform(0, 0.25))
            seen[f"{result['after_restart']} -> {result['in_the_end']}"] += 1
            bad = result["paid_times"] > 1 or not result["log_valid"]
            stuck = result["in_the_end"] not in ("paid", "denied", "failed")
            problems += bad or stuck
            if bad or stuck:
                print("  PROBLEM", result)
        print(f"{moment}: {trials} trials")
        for outcome, count in sorted(seen.items()):
            print(f"  {count:3d}  {outcome}")
    print("problems:", problems)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
