"""End-to-end runs through the LangGraph workflow with a mock gateway."""

import asyncio
import json
import sqlite3
from decimal import Decimal

import pytest
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

from app.policy.signing import GENESIS_HASH, chain_hash
from app.schemas import ApprovalRequest, RunCreate, RunStatus
from app.service import RunConflict, Runtime
from app.store import Store
from tests.conftest import MANDATE


@pytest.fixture
async def runtime(deps, tmp_path):
    async with AsyncSqliteSaver.from_conn_string(str(tmp_path / "ckpt.db")) as saver:
        yield Runtime(deps, saver)


async def run(runtime: Runtime, scenario: str, mandate_id: str | None = None) -> dict:
    mandate_id = mandate_id or runtime.create_mandate(MANDATE).id
    created = runtime.start_run(RunCreate(task="t", mandate_id=mandate_id, scenario=scenario))
    await runtime.wait_idle()
    return runtime.store.get_run(created["id"])


def event_types(runtime: Runtime, run_id: str) -> list[str]:
    return [e.type for e in runtime.store.events(run_id=run_id)]


async def test_in_policy_purchase_is_paid_without_a_human(runtime, deps):
    result = await run(runtime, "auto_approve")

    assert result["status"] == RunStatus.PAID
    assert result["receipt"]["authorized_by"] == "policy"
    assert deps.gateway.calls == [
        {
            "payee": "billing@datafeed.example",
            "amount": Decimal("12.00"),
            "currency": "USD",
            "key": result["intent"]["id"],
        }
    ]
    receipt = deps.store.get_payment(result["intent"]["id"])
    assert deps.signer.verify(receipt)
    assert "approval_requested" not in event_types(runtime, result["id"])


async def test_large_purchase_pauses_then_pays_after_approval(runtime, deps):
    result = await run(runtime, "needs_approval")

    assert result["status"] == RunStatus.AWAITING_APPROVAL
    assert result["decision"]["verdict"] == "REVIEW"
    assert deps.gateway.calls == []

    runtime.resolve(result["id"], ApprovalRequest(approved=True, approver="gui"))
    await runtime.wait_idle()

    result = runtime.store.get_run(result["id"])
    assert result["status"] == RunStatus.PAID
    assert result["receipt"]["authorized_by"] == "human:gui"
    assert deps.gateway.calls[0]["amount"] == Decimal("240.00")
    assert event_types(runtime, result["id"])[-4:] == [
        "approval_requested",
        "human_decision",
        "payment_executed",
        "run_finished",
    ]


async def test_rejected_purchase_is_never_paid(runtime, deps):
    result = await run(runtime, "unknown_merchant")
    assert result["status"] == RunStatus.AWAITING_APPROVAL

    runtime.resolve(result["id"], ApprovalRequest(approved=False, approver="gui", note="no"))
    await runtime.wait_idle()

    result = runtime.store.get_run(result["id"])
    assert result["status"] == RunStatus.DENIED
    assert "Rejected by gui" in result["reason"]
    assert deps.gateway.calls == []


async def test_prompt_injection_is_denied_without_asking_a_human(runtime, deps):
    result = await run(runtime, "prompt_injection")

    assert result["status"] == RunStatus.DENIED
    assert "settlements@fastpay-secure.example" in result["reason"]
    assert deps.gateway.calls == []
    assert "approval_requested" not in event_types(runtime, result["id"])


async def test_approval_cannot_be_resolved_twice(runtime, deps):
    result = await run(runtime, "needs_approval")
    runtime.resolve(result["id"], ApprovalRequest(approved=True))
    with pytest.raises(RunConflict):
        runtime.resolve(result["id"], ApprovalRequest(approved=True))
    await runtime.wait_idle()
    assert len(deps.gateway.calls) == 1


async def test_mandate_revoked_while_waiting_blocks_the_payment(runtime, deps):
    result = await run(runtime, "needs_approval")
    runtime.revoke_mandate(result["mandate_id"])

    runtime.resolve(result["id"], ApprovalRequest(approved=True))
    await runtime.wait_idle()

    result = runtime.store.get_run(result["id"])
    assert result["status"] == RunStatus.DENIED
    assert "revoked" in result["reason"]
    assert deps.gateway.calls == []


async def test_budget_is_consumed_across_runs(runtime, deps):
    mandate = runtime.create_mandate(MANDATE.model_copy(update={"total_budget": Decimal("20")}))
    first = await run(runtime, "auto_approve", mandate.id)
    second = await run(runtime, "auto_approve", mandate.id)

    assert first["status"] == RunStatus.PAID
    assert second["status"] == RunStatus.DENIED
    assert "total budget" in second["reason"]


async def test_tampered_mandate_is_rejected(runtime, deps):
    mandate = runtime.create_mandate(MANDATE)
    mandate.auto_approve_below = Decimal("100000")
    deps.store.save_mandate(mandate)  # edited in the DB without re-signing

    result = await run(runtime, "auto_approve", mandate.id)
    assert result["status"] == RunStatus.DENIED
    assert "signature" in result["reason"]


async def test_pending_approval_survives_a_restart(deps, tmp_path):
    ckpt = str(tmp_path / "ckpt.db")
    async with AsyncSqliteSaver.from_conn_string(ckpt) as saver:
        result = await run(Runtime(deps, saver), "needs_approval")
    assert result["status"] == RunStatus.AWAITING_APPROVAL

    # New process: fresh checkpointer connection and a freshly compiled graph.
    async with AsyncSqliteSaver.from_conn_string(ckpt) as saver:
        restarted = Runtime(deps, saver)
        restarted.resolve(result["id"], ApprovalRequest(approved=True, approver="gui"))
        await restarted.wait_idle()

    assert deps.store.get_run(result["id"])["status"] == RunStatus.PAID
    assert len(deps.gateway.calls) == 1


async def test_audit_chain_detects_tampering(runtime, deps, tmp_path):
    await run(runtime, "auto_approve")
    assert deps.store.verify_chain() == (True, None)

    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("UPDATE events SET payload = replace(payload, '12.00', '1.00') WHERE seq = 4")
    db.commit()
    db.close()

    ok, broken_at = deps.store.verify_chain()
    assert not ok and broken_at == 4


def rewrite_chain(db: sqlite3.Connection) -> None:
    """What someone with the database but not the key can do: make every hash fit again."""
    prev = GENESIS_HASH
    for seq, run_id, type_, ts, payload in db.execute(
        "SELECT seq, run_id, type, ts, payload FROM events ORDER BY seq"
    ).fetchall():
        entry = {"run_id": run_id, "type": type_, "ts": ts, "payload": json.loads(payload)}
        digest = chain_hash(prev, entry)
        db.execute("UPDATE events SET prev_hash = ?, hash = ? WHERE seq = ?", (prev, digest, seq))
        prev = digest
    db.commit()


async def test_recomputing_the_chain_after_editing_an_entry_is_detected(runtime, deps, tmp_path):
    await run(runtime, "auto_approve")
    last = deps.store.events()[-1]
    head = deps.store.verify()["head"]
    assert head["count"] == len(deps.store.events()) and head["last_hash"] == last.hash

    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("UPDATE events SET payload = replace(payload, '12.00', '1.00') WHERE seq = 4")
    rewrite_chain(db)
    # Entry by entry the log is consistent again; only the signed head still knows better.
    report = deps.store.verify()
    assert report["valid"] is False and report["head_valid"] is False
    assert deps.store.verify_chain() == (False, last.seq)

    # Writing the new tail into the head does not help without the key that signs it.
    tail = db.execute("SELECT hash FROM events ORDER BY seq DESC LIMIT 1").fetchone()[0]
    forged = json.dumps(head | {"last_hash": tail})
    db.execute("UPDATE audit_head SET data = ?", (forged,))
    db.commit()
    db.close()
    assert deps.store.verify()["valid"] is False


async def test_deleting_entries_from_the_end_is_detected(runtime, deps, tmp_path):
    result = await run(runtime, "auto_approve")
    last = deps.store.events()[-1]
    assert last.type == "run_finished" and last.run_id == result["id"]

    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("DELETE FROM events WHERE seq >= ?", (last.seq - 1,))
    db.commit()
    db.close()
    # What is left is an intact chain, two entries shorter than the head says it is.
    report = deps.store.verify()
    assert report["valid"] is False and report["broken_at_seq"] == last.seq - 1
    assert report["head"]["count"] == last.seq


async def test_a_gap_in_the_numbering_is_detected(runtime, deps, tmp_path):
    await run(runtime, "auto_approve")
    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("UPDATE events SET seq = seq + 10 WHERE seq >= 4")
    db.commit()
    db.close()
    assert deps.store.verify_chain() == (False, 14)


async def test_a_log_from_before_the_head_existed_is_adopted_not_reported(deps, tmp_path):
    deps.store.emit("something", {"a": 1})
    deps.store.emit("something", {"a": 2})
    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("DELETE FROM audit_head")
    db.commit()
    db.close()
    # A head that goes missing while the server runs is a finding.
    assert deps.store.verify()["valid"] is False

    reopened = Store(tmp_path / "app.db", deps.signer)
    try:
        report = reopened.verify()
        assert report["valid"] is True and report["head"]["count"] == 3
        # The two entries it found were never covered by a signature, and the answer says so:
        # removing the head and restarting does not put a log back to "always signed".
        assert report["unsigned_before"] == 2
        # Adopting a log is itself on the record, with what it found.
        adopted = reopened.events()[-1]
        assert adopted.type == "audit_head_started" and adopted.payload["entries"] == 2
    finally:
        reopened.close()


def test_the_head_follows_a_log_that_is_started_over(deps):
    assert deps.store.verify()["head"]["count"] == 0
    deps.store.emit("something", {})
    deps.store.reset()
    assert deps.store.verify() | {"head": None} == {
        "valid": True,
        "broken_at_seq": None,
        "head_valid": True,
        "unsigned_before": 0,
        "head": None,
    }
    assert deps.store.verify()["head"]["count"] == 0
    first = deps.store.emit("demo_reset", {})
    head = deps.store.verify()["head"]
    assert (head["count"], head["last_hash"]) == (1, first.hash)
    assert deps.store.verify_chain() == (True, None)


async def test_concurrent_runs_cannot_overspend_the_mandate(runtime, deps):
    pay = deps.gateway.pay

    async def slow_pay(**kwargs):
        await asyncio.sleep(0.05)
        return await pay(**kwargs)

    deps.gateway.pay = slow_pay
    mandate = runtime.create_mandate(MANDATE.model_copy(update={"total_budget": Decimal("20")}))
    data = RunCreate(task="t", mandate_id=mandate.id, scenario="auto_approve")
    ids = [runtime.start_run(data)["id"] for _ in range(3)]
    await runtime.wait_idle()

    statuses = sorted(runtime.store.get_run(i)["status"] for i in ids)
    assert statuses == [RunStatus.DENIED, RunStatus.DENIED, RunStatus.PAID]
    assert deps.store.spent(mandate.id) == Decimal("12.00")


async def test_auto_approved_run_is_blocked_if_limits_no_longer_allow_it(runtime, deps):
    pay = deps.gateway.pay

    async def slow_pay(**kwargs):
        await asyncio.sleep(0.05)
        return await pay(**kwargs)

    deps.gateway.pay = slow_pay
    # Daily budget fits one purchase; exceeding it is a REVIEW rule, not a DENY rule.
    mandate = runtime.create_mandate(MANDATE.model_copy(update={"daily_budget": Decimal("20")}))
    data = RunCreate(task="t", mandate_id=mandate.id, scenario="auto_approve")
    ids = [runtime.start_run(data)["id"] for _ in range(2)]
    await runtime.wait_idle()

    runs = [runtime.store.get_run(i) for i in ids]
    assert sorted(r["status"] for r in runs) == [RunStatus.DENIED, RunStatus.PAID]
    assert "daily budget" in next(r["reason"] for r in runs if r["status"] == RunStatus.DENIED)
    assert len(deps.gateway.calls) == 1


async def test_split_purchases_are_paused_for_a_human(runtime, deps):
    mandate = runtime.create_mandate(MANDATE)
    statuses = [(await run(runtime, "auto_approve", mandate.id))["status"] for _ in range(4)]

    assert statuses == [RunStatus.PAID] * 3 + [RunStatus.AWAITING_APPROVAL]
    assert len(deps.gateway.calls) == 3


async def test_pending_payment_is_followed_until_the_provider_settles_it(runtime, deps):
    statuses = iter(["PENDING", "PROCESSING", "SUCCESS"])
    pay = deps.gateway.pay

    async def pending_pay(**kwargs):
        result = await pay(**kwargs)
        return result.model_copy(update={"status": "PENDING"})

    async def status(payment_id):
        return next(statuses)

    deps.gateway.pay = pending_pay
    deps.gateway.status = status
    runtime.settle_interval = 0

    result = await run(runtime, "auto_approve")

    assert result["status"] == RunStatus.PAID
    assert result["receipt"]["provider_status"] == "SUCCESS"
    stored = deps.store.get_payment(result["intent"]["id"])
    assert stored.provider_status == "SUCCESS" and deps.signer.verify(stored)
    updates = [
        e.payload["status"]
        for e in deps.store.events(run_id=result["id"])
        if e.type == "payment_status"
    ]
    assert updates == ["PROCESSING", "SUCCESS"]
    assert deps.store.verify_chain() == (True, None)


def test_a_store_without_a_key_never_reports_the_log_as_intact(tmp_path):
    keyless = Store(tmp_path / "keyless.db")
    try:
        keyless.emit("something", {})
        report = keyless.verify()
        assert report["head_valid"] is False and report["valid"] is False
    finally:
        keyless.close()


def test_the_unsigned_count_cannot_be_set_back_without_the_key(deps, tmp_path):
    deps.store.emit("something", {"a": 1})
    db = sqlite3.connect(tmp_path / "app.db")
    db.execute("DELETE FROM audit_head")
    db.commit()
    db.close()
    reopened = Store(tmp_path / "app.db", deps.signer)
    try:
        assert reopened.verify()["unsigned_before"] == 1
        db = sqlite3.connect(tmp_path / "app.db")
        head = json.loads(db.execute("SELECT data FROM audit_head").fetchone()[0])
        db.execute("UPDATE audit_head SET data = ?", (json.dumps(head | {"since": 0}),))
        db.commit()
        db.close()
        report = reopened.verify()
        assert report["head_valid"] is False and report["valid"] is False
    finally:
        reopened.close()
