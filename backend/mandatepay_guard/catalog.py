"""What each PayPal Agent Toolkit tool can do to a merchant, by tool name.

The toolkit itself only lets you switch tools on or off. This table is what makes a finer
decision possible: a tool that reads is not a tool that refunds a customer.
"""

from enum import StrEnum
from typing import Any


class Risk(StrEnum):
    READ = "read"  # looks something up
    DRAFT = "draft"  # creates merchant-side records nobody else sees yet
    LEDGER = "ledger"  # changes what a customer owes or is recorded as having paid
    CUSTOMER_FACING = "customer_facing"  # a customer gets an email, a bill or a charge request
    MONEY_IN = "money_in"  # captures a payment
    MONEY_OUT = "money_out"  # gives money back
    DESTRUCTIVE = "destructive"  # cancels or deletes something that was live


RISK: dict[str, Risk] = {
    # orders
    "create_order": Risk.CUSTOMER_FACING,
    "pay_order": Risk.MONEY_IN,
    "get_order_details": Risk.READ,
    # catalog and subscriptions
    "create_product": Risk.DRAFT,
    "list_products": Risk.READ,
    "show_product_details": Risk.READ,
    "create_subscription_plan": Risk.DRAFT,
    "list_subscription_plans": Risk.READ,
    "show_subscription_plan_details": Risk.READ,
    "create_subscription": Risk.CUSTOMER_FACING,
    "show_subscription_details": Risk.READ,
    "cancel_subscription": Risk.DESTRUCTIVE,
    # invoices
    "create_invoice": Risk.DRAFT,
    "create_recurring_series": Risk.DRAFT,
    "activate_recurring_series": Risk.CUSTOMER_FACING,
    "get_recurring_series": Risk.READ,
    "cancel_recurring_series": Risk.DESTRUCTIVE,
    "delete_recurring_series": Risk.DESTRUCTIVE,
    "list_invoices": Risk.READ,
    "get_invoice": Risk.READ,
    "send_invoice": Risk.CUSTOMER_FACING,
    "send_invoice_reminder": Risk.CUSTOMER_FACING,
    "cancel_sent_invoice": Risk.DESTRUCTIVE,
    "delete_invoice": Risk.DESTRUCTIVE,
    "generate_invoice_qr_code": Risk.READ,
    "generate_invoice_number": Risk.READ,
    "setup_invoice_auto_reminders": Risk.CUSTOMER_FACING,
    "update_invoice_auto_reminder": Risk.CUSTOMER_FACING,
    "search_invoicing": Risk.READ,
    # Rewrites an invoice that may already be with the customer, and can notify them.
    "update_invoicing": Risk.CUSTOMER_FACING,
    "cancel_invoice_auto_reminder": Risk.DESTRUCTIVE,
    # These three change the amount owed or mark it settled without any money moving.
    "record_payment_for_invoice": Risk.LEDGER,
    "record_refund_for_invoice": Risk.LEDGER,
    "create_conditional_rules_for_invoice": Risk.LEDGER,
    # disputes
    "list_disputes": Risk.READ,
    "get_dispute": Risk.READ,
    "accept_dispute_claim": Risk.MONEY_OUT,
    # shipping and reporting
    "create_shipment_tracking": Risk.DRAFT,
    "get_shipment_tracking": Risk.READ,
    "update_shipment_tracking": Risk.DRAFT,
    "list_transactions": Risk.READ,
    "get_merchant_insights": Risk.READ,
}

# A tool this table has never heard of is treated as the worst case until someone classifies it.
UNKNOWN = Risk.MONEY_OUT

# Tools that act on something PayPal already holds: tool -> (read tool, id field).
_LOOKUP: dict[str, tuple[str, str]] = {
    "accept_dispute_claim": ("get_dispute", "dispute_id"),
    "pay_order": ("get_order_details", "order_id"),
    "cancel_subscription": ("show_subscription_details", "subscription_id"),
    **{
        tool: ("get_invoice", "invoice_id")
        for tool in (
            "send_invoice",
            "send_invoice_reminder",
            "cancel_sent_invoice",
            "delete_invoice",
            "cancel_invoice_auto_reminder",
            "record_payment_for_invoice",
            "record_refund_for_invoice",
            "create_conditional_rules_for_invoice",
        )
    },
    **{
        tool: ("get_recurring_series", "recurring_series_id")
        for tool in (
            "activate_recurring_series",
            "cancel_recurring_series",
            "delete_recurring_series",
        )
    },
}


def risk_of(tool: str) -> Risk:
    return RISK.get(tool, UNKNOWN)


def lookup_for(tool: str, params: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    """The read call that returns PayPal's own copy of what `tool` is about to act on.

    Returns None for tools that create something new. Raises KeyError when the tool needs a
    lookup but the id is missing, which callers treat as "could not verify".
    """
    if tool == "update_invoicing":
        # One tool, two kinds of object: the id sits inside whichever update block is used.
        series = params.get("recurring_series_update") or {}
        if params.get("resource_type") == "recurring_series" or series.get("recurring_series_id"):
            return "get_recurring_series", {"recurring_series_id": series["recurring_series_id"]}
        return "get_invoice", {"invoice_id": (params.get("invoice_update") or {})["invoice_id"]}
    entry = _LOOKUP.get(tool)
    if entry is None:
        return None
    read_tool, id_field = entry
    return read_tool, {id_field: params[id_field]}


def needs_lookup(tool: str) -> bool:
    return tool == "update_invoicing" or tool in _LOOKUP
