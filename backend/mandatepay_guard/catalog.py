"""What each PayPal Agent Toolkit tool can do to a merchant, by tool name.

The toolkit itself only lets you switch tools on or off. This table is what makes a finer
decision possible: a tool that reads is not a tool that refunds a customer.
"""

from enum import StrEnum


class Risk(StrEnum):
    READ = "read"  # looks something up
    DRAFT = "draft"  # changes merchant-side records nobody else sees yet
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
    "update_invoicing": Risk.DRAFT,
    "cancel_invoice_auto_reminder": Risk.DRAFT,
    "record_payment_for_invoice": Risk.DRAFT,
    "record_refund_for_invoice": Risk.DRAFT,
    "create_conditional_rules_for_invoice": Risk.DRAFT,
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

# Where to look up, from PayPal itself, the facts a decision needs: tool -> (read tool, id field).
LOOKUP: dict[str, tuple[str, str]] = {
    "accept_dispute_claim": ("get_dispute", "dispute_id"),
    "pay_order": ("get_order_details", "order_id"),
    "send_invoice": ("get_invoice", "invoice_id"),
    "send_invoice_reminder": ("get_invoice", "invoice_id"),
    "cancel_sent_invoice": ("get_invoice", "invoice_id"),
}


def risk_of(tool: str) -> Risk:
    return RISK.get(tool, UNKNOWN)
