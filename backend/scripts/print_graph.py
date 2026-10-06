"""Print the workflow as Mermaid, straight from the compiled LangGraph graph.

Usage: uv run python scripts/print_graph.py
Paste the output into docs/architecture.md when the graph changes.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey  # noqa: E402

from app.graph.build import Deps, build_graph  # noqa: E402
from app.payments.mock import MockGateway  # noqa: E402
from app.planner import ScriptedPlanner  # noqa: E402
from app.policy.signing import Signer  # noqa: E402
from app.store import Store  # noqa: E402

deps = Deps(
    Store(":memory:"), Signer(Ed25519PrivateKey.generate()), MockGateway(), ScriptedPlanner()
)
print(build_graph(deps).get_graph().draw_mermaid())
