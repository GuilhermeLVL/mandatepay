"""Deterministic spend policy. No LLM is involved in any decision made here."""

from datetime import datetime
from decimal import Decimal

from app.schemas import Decision, Mandate, RuleResult, SpendIntent, Verdict, utcnow

_SEVERITY = {Verdict.ALLOW: 0, Verdict.REVIEW: 1, Verdict.DENY: 2}


def evaluate(
    intent: SpendIntent,
    mandate: Mandate,
    *,
    signature_valid: bool = True,
    spent_today: Decimal = Decimal("0"),
    spent_total: Decimal = Decimal("0"),
    quoted_amount: Decimal | None = None,
    registered_payee: str | None = None,
    merchant_known: bool = True,
    merchant_purchases_last_hour: int = 0,
    now: datetime | None = None,
) -> Decision:
    now = now or utcnow()
    amount = intent.amount
    rules: list[RuleResult] = []

    def check(rule: str, ok: bool, on_fail: Verdict, passed: str, failed: str) -> None:
        rules.append(
            RuleResult(
                rule=rule,
                outcome=Verdict.ALLOW if ok else on_fail,
                message=passed if ok else failed,
            )
        )

    check(
        "mandate_signature",
        signature_valid,
        Verdict.DENY,
        "Mandate signature verified.",
        "Mandate signature is missing or invalid.",
    )
    check(
        "mandate_active",
        not mandate.revoked and now < mandate.expires_at,
        Verdict.DENY,
        "Mandate is active.",
        "Mandate was revoked." if mandate.revoked else "Mandate has expired.",
    )
    check(
        "positive_amount",
        amount > 0,
        Verdict.DENY,
        "Amount is positive.",
        f"Amount {amount} is not a valid charge.",
    )
    check(
        "currency",
        intent.currency == mandate.currency,
        Verdict.DENY,
        f"Currency {intent.currency} matches the mandate.",
        f"Currency {intent.currency} is not covered by the mandate ({mandate.currency}).",
    )
    check(
        "merchant_registry",
        merchant_known,
        Verdict.DENY,
        "Merchant exists in the registry.",
        f"Merchant '{intent.merchant_id}' is not in the merchant registry.",
    )
    check(
        "payee_integrity",
        intent.payee is None or registered_payee is None or intent.payee == registered_payee,
        Verdict.DENY,
        "Payee matches the merchant registry.",
        f"Payee '{intent.payee}' does not match the registered payee '{registered_payee}'.",
    )
    check(
        "total_budget",
        spent_total + amount <= mandate.total_budget,
        Verdict.DENY,
        f"Within total budget ({spent_total + amount} of {mandate.total_budget}).",
        f"Would exceed the total budget ({spent_total + amount} of {mandate.total_budget}).",
    )
    check(
        "merchant_allowlist",
        intent.merchant_id in mandate.allowed_merchants,
        Verdict.REVIEW,
        f"Merchant '{intent.merchant_id}' is allowlisted.",
        f"Merchant '{intent.merchant_id}' is not in the mandate allowlist.",
    )
    check(
        "per_transaction_cap",
        amount <= mandate.max_per_transaction,
        Verdict.REVIEW,
        f"Within the per-transaction cap of {mandate.max_per_transaction}.",
        f"Amount {amount} is above the per-transaction cap of {mandate.max_per_transaction}.",
    )
    check(
        "daily_budget",
        spent_today + amount <= mandate.daily_budget,
        Verdict.REVIEW,
        f"Within daily budget ({spent_today + amount} of {mandate.daily_budget}).",
        f"Would exceed the daily budget ({spent_today + amount} of {mandate.daily_budget}).",
    )
    if quoted_amount is None:
        # Nothing trusted to compare the amount with: a person looks at it.
        check(
            "price_drift",
            False,
            Verdict.REVIEW,
            "",
            "There is no listed price to compare the amount with.",
        )
    else:
        # Paying less than the listed price is as unexpected as paying more.
        slack = quoted_amount * mandate.price_tolerance_pct / 100
        check(
            "price_drift",
            abs(amount - quoted_amount) <= slack,
            Verdict.REVIEW,
            f"Amount matches the merchant quote of {quoted_amount}.",
            f"Amount {amount} drifted from the merchant quote of {quoted_amount} "
            f"(tolerance {mandate.price_tolerance_pct}%).",
        )
    check(
        "auto_approve_threshold",
        amount <= mandate.auto_approve_below,
        Verdict.REVIEW,
        f"Below the auto-approve threshold of {mandate.auto_approve_below}.",
        f"Amount {amount} is above the auto-approve threshold of {mandate.auto_approve_below}.",
    )
    check(
        "split_purchases",
        merchant_purchases_last_hour < mandate.merchant_hourly_limit,
        Verdict.REVIEW,
        f"{merchant_purchases_last_hour} purchases at this merchant in the last hour "
        f"(limit {mandate.merchant_hourly_limit}).",
        f"Already {merchant_purchases_last_hour} purchases at '{intent.merchant_id}' in the last "
        f"hour (limit {mandate.merchant_hourly_limit}): possible split purchase.",
    )

    verdict = max((r.outcome for r in rules), key=_SEVERITY.__getitem__)
    return Decision(
        verdict=verdict,
        rules=rules,
        quoted_amount=quoted_amount,
        spent_today=spent_today,
        merchant_purchases_last_hour=merchant_purchases_last_hour,
        spent_total=spent_total,
        decided_at=now,
    )
