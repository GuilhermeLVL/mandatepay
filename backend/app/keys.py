"""API keys: what each scope opens, and the rules about keys that no configuration turns off.

A key is for a program: an agent that sends requests, a script that reads history, a pipeline
that applies rules. A personal code is for a person. Every route is listed here exactly once,
as open, as for people only, or under the one scope that opens it to a key. A route that is in
none of the three cannot be reached with a key at all.
"""

import hashlib
import secrets
from typing import Annotated, Literal

from pydantic import StringConstraints

Scope = Literal["requests:write", "requests:read", "decisions:write", "rules:read", "rules:write"]
# "buyer", "support", or the id of an agent the owner registered. Whether there is such an
# agent is checked when the key is created, where the registry can be read.
Agent = Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{1,40}$")]

SCOPES: tuple[str, ...] = (
    "requests:write",
    "requests:read",
    "decisions:write",
    "rules:read",
    "rules:write",
)

# Enough to tell that the server is up and whose credential was sent. Nothing else.
OPEN: set[tuple[str, str]] = {("GET", "/health"), ("GET", "/me")}

# Never reachable with a key, whatever its scopes: a key that could mint keys, or wipe the
# log, would undo every limit put on it.
PEOPLE_ONLY: set[tuple[str, str]] = {
    ("GET", "/keys"),
    ("POST", "/keys"),
    ("DELETE", "/keys/{key_id}"),
    ("POST", "/demo/reset"),
    ("POST", "/setup/check"),
    # Drafting a rule spends the owner's model; turning one on is a person's decision.
    ("POST", "/routing/suggest"),
    ("POST", "/assistant/run"),
    ("POST", "/routing/rules/{rule_id}/activate"),
}

ROUTE_SCOPES: dict[tuple[str, str], str] = {
    # Start runs and previews.
    ("POST", "/agent/runs"): "requests:write",
    ("POST", "/agent/preview"): "requests:write",
    ("POST", "/toolkit/runs"): "requests:write",
    ("POST", "/toolkit/preview"): "requests:write",
    ("POST", "/requests"): "requests:write",
    ("POST", "/requests/preview"): "requests:write",
    # What the agent did after the yes. Whose request it is, is checked at the route.
    ("POST", "/requests/{run_id}/outcome"): "requests:write",
    # Read what was asked, what is waiting and what was recorded.
    ("GET", "/runs"): "requests:read",
    ("GET", "/runs/{run_id}"): "requests:read",
    ("GET", "/runs/{run_id}/evidence"): "requests:read",
    ("GET", "/runs/{run_id}/dossier"): "requests:read",
    ("GET", "/approvals"): "requests:read",
    ("GET", "/approvals/insights"): "requests:read",
    ("GET", "/findings"): "requests:read",
    ("GET", "/export/runs.csv"): "requests:read",
    ("GET", "/audit"): "requests:read",
    ("GET", "/runs/{run_id}/provider-record"): "requests:read",
    ("GET", "/audit/verify"): "requests:read",
    ("GET", "/audit/stream"): "requests:read",
    ("POST", "/evidence/verify"): "requests:read",
    # Approve and reject.
    ("POST", "/approvals/{run_id}"): "decisions:write",
    # Sending a request again closes the one that was waiting, which is deciding it.
    ("POST", "/runs/{run_id}/again"): "decisions:write",
    # Read the rules and what the server is set up with.
    ("GET", "/routing"): "rules:read",
    ("GET", "/routing/observed"): "rules:read",
    ("GET", "/routing/fields"): "rules:read",
    # They show what the rules would do and save nothing.
    ("POST", "/routing/check"): "rules:read",
    ("POST", "/routing/compare"): "rules:read",
    ("GET", "/toolkit"): "rules:read",
    ("GET", "/mandates"): "rules:read",
    ("GET", "/catalog"): "rules:read",
    ("GET", "/setup"): "rules:read",
    ("GET", "/agents"): "rules:read",
    # Change the rules, and try them.
    ("PUT", "/routing"): "rules:write",
    ("PUT", "/toolkit/policy"): "rules:write",
    ("POST", "/routing/customers/import"): "rules:write",
    ("POST", "/mandates"): "rules:write",
    ("POST", "/mandates/{mandate_id}/revoke"): "rules:write",
    ("POST", "/mandates/{mandate_id}/simulate"): "rules:write",
    ("POST", "/toolkit/selftest"): "rules:write",
    # Registering an agent sets the limit it is held to, which is writing a rule.
    ("PUT", "/agents/{agent_id}"): "rules:write",
    ("DELETE", "/agents/{agent_id}"): "rules:write",
}

# A key tied to an agent starts runs under that agent's routes only. A registered agent has
# one door, and which agent a request is sent as is checked there.
AGENT_ROUTES: dict[str, str] = {"buyer": "/agent/", "support": "/toolkit/"}
REQUESTS = "/requests"

# What marks a token as a key. New keys start with the first; the others are how they started
# under the product's earlier names, and a key made then keeps working until it expires.
PREFIXES = ("ts_", "pl_", "mp_")
DEFAULT_DAYS, MAX_DAYS = 90, 365

# Who asks does not approve, and does not write the rules it is held to either: with
# `rules:write` a key could raise a limit or sign a budget and then send the request that
# passes under it, which is approving its own request by another door.
NOT_WITH_ASKING: frozenset[str] = frozenset({"decisions:write", "rules:write"})
ASKS_AND_APPROVES = (
    "A key that sends requests cannot also decide them or change the rules: "
    "requests:write does not go with decisions:write or rules:write"
)


def asks_and_approves(scopes: list[str]) -> bool:
    """Whether a set of scopes would let one key both ask and let its own request through."""
    held = set(scopes)
    return "requests:write" in held and bool(held & NOT_WITH_ASKING)


PEOPLE_ONLY_MESSAGE = "A key cannot do this: it takes a person signed in with their own code"
NO_SCOPE_MESSAGE = "This route is not open to keys"
UNKNOWN_MESSAGE = "This key is not valid"
REVOKED_MESSAGE = "This key was revoked"
EXPIRED_MESSAGE = "This key has expired"


def new_secret() -> str:
    """A fresh secret. It is shown once to whoever created the key and never stored."""
    return "ts_test_" + secrets.token_urlsafe(32)


def digest(secret: str) -> str:
    """What is stored and looked up instead of the secret."""
    return hashlib.sha256(secret.encode()).hexdigest()


def refusal(method: str, path: str, scopes: list[str], agent: str | None) -> str | None:
    """Why a valid key may not call this route, or None when it may."""
    route = (method, path)
    if route in OPEN:
        return None
    if route in PEOPLE_ONLY:
        return PEOPLE_ONLY_MESSAGE
    needed = ROUTE_SCOPES.get(route)
    if needed is None:
        return NO_SCOPE_MESSAGE
    if needed not in scopes:
        return f"This key does not have the {needed} permission"
    if (
        agent
        and needed == "requests:write"
        and not path.startswith(AGENT_ROUTES.get(agent, REQUESTS))
    ):
        return f"This key only starts runs of the {agent} agent"
    return None
