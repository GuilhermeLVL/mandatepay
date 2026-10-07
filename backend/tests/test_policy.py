from datetime import timedelta
from decimal import Decimal

import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from app.policy.engine import evaluate
from app.policy.signing import GENESIS_HASH, Signer, chain_hash
from app.schemas import Mandate, SpendIntent, Verdict, utcnow


def make_mandate(**overrides) -> Mandate:
    base = dict(
        name="Infra",
        max_per_transaction=Decimal("300"),
        daily_budget=Decimal("400"),
        total_budget=Decimal("1000"),
        auto_approve_below=Decimal("20"),
        allowed_merchants=["datafeed", "cloudhost"],
        expires_at=utcnow() + timedelta(days=30),
    )
    return Mandate(**(base | overrides))


def make_intent(mandate: Mandate, **overrides) -> SpendIntent:
    base = dict(
        mandate_id=mandate.id,
        merchant_id="datafeed",
        description="API credits",
        amount=Decimal("12"),
    )
    return SpendIntent(**(base | overrides))


def failed(decision) -> dict[str, Verdict]:
    return {r.rule: r.outcome for r in decision.violations}


def test_small_allowlisted_purchase_is_auto_approved():
    mandate = make_mandate()
    decision = evaluate(make_intent(mandate), mandate, quoted_amount=Decimal("12"))
    assert decision.verdict is Verdict.ALLOW
    assert decision.violations == []


@pytest.mark.parametrize(
    ("intent_kw", "eval_kw", "rule"),
    [
        ({"amount": Decimal("240"), "merchant_id": "cloudhost"}, {}, "auto_approve_threshold"),
        ({"amount": Decimal("350")}, {}, "per_transaction_cap"),
        ({"merchant_id": "quickvps"}, {}, "merchant_allowlist"),
        ({}, {"spent_today": Decimal("395")}, "daily_budget"),
        ({"amount": Decimal("19")}, {"quoted_amount": Decimal("12")}, "price_drift"),
    ],
)
def test_soft_violations_require_human_review(intent_kw, eval_kw, rule):
    mandate = make_mandate()
    decision = evaluate(make_intent(mandate, **intent_kw), mandate, **eval_kw)
    assert decision.verdict is Verdict.REVIEW
    assert failed(decision)[rule] is Verdict.REVIEW


@pytest.mark.parametrize("amount", ["12.60", "12.01", "11.99", "6"])
def test_any_difference_from_the_listed_price_needs_review(amount):
    mandate = make_mandate()
    decision = evaluate(
        make_intent(mandate, amount=Decimal(amount)), mandate, quoted_amount=Decimal("12")
    )
    assert decision.verdict is Verdict.REVIEW
    assert failed(decision) == {"price_drift": Verdict.REVIEW}


def test_a_signed_tolerance_covers_both_directions_and_no_further():
    mandate = make_mandate(price_tolerance_pct=Decimal("5"))
    for amount, verdict in [
        ("12.60", Verdict.ALLOW),
        ("11.40", Verdict.ALLOW),
        ("12.61", Verdict.REVIEW),
        ("11.39", Verdict.REVIEW),
    ]:
        decision = evaluate(
            make_intent(mandate, amount=Decimal(amount)), mandate, quoted_amount=Decimal("12")
        )
        assert decision.verdict is verdict, amount


def test_a_purchase_with_no_listed_price_needs_review():
    mandate = make_mandate()
    decision = evaluate(make_intent(mandate), mandate)
    assert decision.verdict is Verdict.REVIEW
    assert failed(decision) == {"price_drift": Verdict.REVIEW}


@pytest.mark.parametrize(
    ("mandate_kw", "intent_kw", "eval_kw", "rule"),
    [
        ({}, {}, {"signature_valid": False}, "mandate_signature"),
        ({"revoked": True}, {}, {}, "mandate_active"),
        ({"expires_at": utcnow() - timedelta(seconds=1)}, {}, {}, "mandate_active"),
        ({}, {"amount": Decimal("0")}, {}, "positive_amount"),
        ({}, {"amount": Decimal("-5")}, {}, "positive_amount"),
        ({}, {"currency": "EUR"}, {}, "currency"),
        ({}, {}, {"spent_total": Decimal("995")}, "total_budget"),
        ({}, {"merchant_id": "ghost"}, {"merchant_known": False}, "merchant_registry"),
        (
            {},
            {"payee": "settlements@fastpay-secure.example"},
            {"registered_payee": "pay@datafeed.example"},
            "payee_integrity",
        ),
    ],
)
def test_hard_violations_are_denied(mandate_kw, intent_kw, eval_kw, rule):
    mandate = make_mandate(**mandate_kw)
    decision = evaluate(make_intent(mandate, **intent_kw), mandate, **eval_kw)
    assert decision.verdict is Verdict.DENY
    assert failed(decision)[rule] is Verdict.DENY


def test_deny_wins_over_review():
    mandate = make_mandate()
    intent = make_intent(mandate, amount=Decimal("499"), payee="attacker@evil.example")
    decision = evaluate(
        intent, mandate, quoted_amount=Decimal("18.50"), registered_payee="pay@datafeed.example"
    )
    assert decision.verdict is Verdict.DENY
    assert {"payee_integrity", "price_drift", "per_transaction_cap"} <= set(failed(decision))


def test_signature_roundtrip_and_tamper_detection():
    signer = Signer(Ed25519PrivateKey.generate())
    mandate = make_mandate()
    mandate.signature = signer.sign(mandate)
    assert signer.verify(mandate)

    tampered = mandate.model_copy(update={"total_budget": Decimal("999999")})
    assert not signer.verify(tampered)
    assert not signer.verify(make_mandate())
    assert not Signer(Ed25519PrivateKey.generate()).verify(mandate)


def test_signer_persists_key(tmp_path):
    path = tmp_path / "keys" / "signing.pem"
    first = Signer.load_or_create(path)
    assert Signer.load_or_create(path).public_key_b64 == first.public_key_b64


def test_chain_hash_depends_on_previous_hash_and_content():
    entry = {"type": "x", "payload": {"a": 1}}
    h1 = chain_hash(GENESIS_HASH, entry)
    assert h1 == chain_hash(GENESIS_HASH, {"payload": {"a": 1}, "type": "x"})
    assert h1 != chain_hash(h1, entry)
    assert h1 != chain_hash(GENESIS_HASH, {"type": "x", "payload": {"a": 2}})


def test_repeated_purchases_at_one_merchant_need_review():
    mandate = make_mandate()
    intent = make_intent(mandate)
    quote = {"quoted_amount": intent.amount}
    assert evaluate(intent, mandate, merchant_purchases_last_hour=2, **quote).verdict is (
        Verdict.ALLOW
    )

    decision = evaluate(intent, mandate, merchant_purchases_last_hour=3, **quote)
    assert decision.verdict is Verdict.REVIEW
    assert failed(decision) == {"split_purchases": Verdict.REVIEW}


def test_mandates_signed_before_a_field_existed_still_verify():
    signer = Signer(Ed25519PrivateKey.generate())
    mandate = make_mandate()
    legacy = mandate.model_dump(mode="json", exclude={"signature", "merchant_hourly_limit"})
    import base64

    from app.policy.signing import canonical

    mandate.signature = base64.b64encode(signer._key.sign(canonical(legacy))).decode()
    assert signer.verify(mandate)

    # A non-default value is part of the signed payload, in both directions.
    assert not signer.verify(mandate.model_copy(update={"merchant_hourly_limit": 50}))
    strict = make_mandate(merchant_hourly_limit=1)
    strict.signature = signer.sign(strict)
    assert signer.verify(strict)
    assert not signer.verify(strict.model_copy(update={"merchant_hourly_limit": 3}))
