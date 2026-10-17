"""A rule said in one sentence, made from the rule itself.

This is what a person reads before turning a rule on. It is built from the saved conditions
and from nothing a model wrote, so it cannot say one thing while the rule does another.
"""

from typing import Any

from app import routing

LANGS = ("en", "pt-BR")

_FIELD = {
    "agent": ("the agent", "o agente"),
    "action": ("the action", "a ação"),
    "amount": ("the amount", "o valor"),
    "currency": ("the currency", "a moeda"),
    "recipient": ("who receives", "quem recebe"),
    "customer.known": ("the customer is in the directory", "o cliente está no cadastro"),
    "customer.tier": ("the customer category", "a categoria do cliente"),
    "customer.months": ("the months as a customer", "os meses como cliente"),
    "customer.lifetime_value": ("what the customer paid so far", "o que o cliente já pagou"),
    "refunds_30d": ("the refunds in the last 30 days", "os reembolsos nos últimos 30 dias"),
    "recipient.first_time": (
        "it is the first time this recipient is paid",
        "é a primeira vez que este destinatário é pago",
    ),
    "recipient.count_24h": (
        "the payments to this recipient in 24 hours",
        "os pagamentos a este destinatário em 24 horas",
    ),
    "recipient.count_7d": (
        "the payments to this recipient in 7 days",
        "os pagamentos a este destinatário em 7 dias",
    ),
    "recipient.count_30d": (
        "the payments to this recipient in 30 days",
        "os pagamentos a este destinatário em 30 dias",
    ),
    "recipient.sum_7d": (
        "what this recipient was paid in 7 days",
        "o que este destinatário recebeu em 7 dias",
    ),
    "recipient.sum_30d": (
        "what this recipient was paid in 30 days",
        "o que este destinatário recebeu em 30 dias",
    ),
    routing.SAME_AMOUNT: (
        "the payments of this same amount to this recipient in 30 days",
        "os pagamentos deste mesmo valor a este destinatário em 30 dias",
    ),
    "signals": ("the message looks manipulated", "a mensagem parece manipulada"),
    "time.hour": ("the hour of the day (UTC)", "a hora do dia (UTC)"),
    "time.weekday": ("the day of the week (UTC)", "o dia da semana (UTC)"),
}

_OP = {
    "is": ("is", "é"),
    "is_not": ("is not", "não é"),
    "in": ("is one of", "é um de"),
    "not_in": ("is none of", "não é nenhum de"),
    "gt": ("is above", "é maior que"),
    "gte": ("is at least", "é pelo menos"),
    "lt": ("is below", "é menor que"),
    "lte": ("is at most", "é no máximo"),
    "contains": ("contains", "contém"),
    "starts_with": ("starts with", "começa com"),
    "ends_with": ("ends with", "termina com"),
}

_VALUE = {
    "money_out": ("a refund or a payout", "um reembolso ou um pagamento"),
    "customer_facing": ("something a customer receives", "algo que um cliente recebe"),
    "money_in": ("capturing a payment", "a captura de um pagamento"),
    "ledger": ("changing what a customer owes", "mudar o que um cliente deve"),
    "destructive": ("cancelling or deleting", "cancelar ou apagar"),
    "draft": ("a draft", "um rascunho"),
    "read": ("reading from PayPal", "uma leitura no PayPal"),
    "payment": ("a purchase by the buying agent", "uma compra do agente de compras"),
    "mon": ("Monday", "segunda"),
    "tue": ("Tuesday", "terça"),
    "wed": ("Wednesday", "quarta"),
    "thu": ("Thursday", "quinta"),
    "fri": ("Friday", "sexta"),
    "sat": ("Saturday", "sábado"),
    "sun": ("Sunday", "domingo"),
}

_TEXT = {
    "when": ("When", "Quando"),
    "always": ("For every request of every agent", "Para todo pedido de todo agente"),
    "and": (" and ", " e "),
    "or": (" or ", " ou "),
    "then": ("then", "depois"),
    "not": ("it is not so that {what}", "não é verdade que {what}"),
    "custom": ("your field '{key}'", "o seu campo '{key}'"),
    "present": ("{what} was sent", "{what} foi enviado"),
    "absent": ("{what} was not sent", "{what} não foi enviado"),
    "seen": (
        "{what} has a value that was sent before",
        "{what} tem um valor que já foi enviado antes",
    ),
    "unseen": (
        "{what} has a value that was never sent before",
        "{what} tem um valor que nunca foi enviado antes",
    ),
    "allow": ("it goes through with no person", "passa sem ninguém olhar"),
    "deny": ("it is refused", "é recusado"),
    "anyone": ("it waits for a person", "espera uma pessoa"),
    "people": ("it waits for {count} of {group}", "espera {count} de {group}"),
}

# What the nine fixed conditions of older rules say, as tests.
_LEGACY = (
    ("amount_min", "amount", "gte"),
    ("amount_max", "amount", "lte"),
    ("tenure_months_min", "customer.months", "gte"),
    ("tenure_months_max", "customer.months", "lte"),
    ("known_customer", "customer.known", "is"),
    ("refunds_30d_min", "refunds_30d", "gte"),
    ("has_signals", "signals", "is"),
)


def legacy(when: routing.Condition) -> list[dict[str, Any]]:
    """The fixed conditions that are set, as the tests they stand for."""
    tests: list[dict[str, Any]] = []
    if when.actions:
        tests.append({"field": "action", "op": "in", "value": [str(a) for a in when.actions]})
    if when.tiers:
        tests.append({"field": "customer.tier", "op": "in", "value": list(when.tiers)})
    for name, field, op in _LEGACY:
        value = getattr(when, name)
        if value is not None:
            tests.append({"field": field, "op": op, "value": routing._plain(value)})
    return tests


def _say(text: str, lang: int, **values: Any) -> str:
    return _TEXT[text][lang].format(**values)


def _value(value: Any, lang: int) -> str:
    if isinstance(value, list):
        return ", ".join(_value(v, lang) for v in value)
    return _VALUE[value][lang] if isinstance(value, str) and value in _VALUE else str(value)


def _test(test: dict[str, Any], lang: int) -> str:
    field, op, value = test["field"], test["op"], test["value"]
    if field.startswith(routing.CUSTOM):
        what = _say("custom", lang, key=field[len(routing.CUSTOM) :])
    else:
        what = _FIELD[field][lang]
    if op == "exists":
        return _say("present" if value else "absent", lang, what=what)
    if op == routing.SEEN_BEFORE:
        return _say("seen" if value else "unseen", lang, what=what)
    if isinstance(value, bool):
        # A yes-or-no field is already a sentence.
        return what if value else _say("not", lang, what=what)
    return f"{what} {_OP[op][lang]} {_value(value, lang)}"


def _node(node: dict[str, Any], lang: int, parent: str | None = None) -> str:
    """A tree of tests in words. A group inside a group of the other kind gets brackets."""
    if "field" in node:
        return _test(node, lang)
    kind = "all" if "all" in node else "any"
    children = node[kind]
    joined = _say("and" if kind == "all" else "or", lang).join(
        _node(child, lang, kind) for child in children
    )
    return f"({joined})" if parent and parent != kind and len(children) > 1 else joined


def _then(rule: routing.Rule, lang: int) -> str:
    if rule.then != "review":
        return _say(rule.then, lang)
    if not rule.route:
        return _say("anyone", lang)
    steps = [_say("people", lang, count=s.approvals, group=s.group) for s in rule.route]
    return f", {_say('then', lang)} ".join(steps)


def sentence(rule: routing.Rule) -> dict[str, str]:
    """The rule in one sentence, in each language of the console."""
    said = {}
    for lang, name in enumerate(LANGS):
        parts = [_test(t, lang) for t in legacy(rule.when)]
        if rule.match:
            parts.append(_node(rule.match, lang, "all" if parts else None))
        if parts:
            start = f"{_say('when', lang)} {_say('and', lang).join(parts)}"
        else:
            start = _say("always", lang)
        said[name] = f"{start}: {_then(rule, lang)}."
    return said
