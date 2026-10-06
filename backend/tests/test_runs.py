"""End-to-end runs through the LangGraph workflow with a mock gateway."""

import asyncio
import sqlite3
from decimal import Decimal

import pytest
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

from app.schemas import ApprovalRequest, RunCreate, RunStatus
from app.service import RunConflict, Runtime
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
