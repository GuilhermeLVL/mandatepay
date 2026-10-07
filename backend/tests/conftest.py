from datetime import timedelta
from decimal import Decimal

import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from app.graph.build import Deps
from app.payments.mock import MockGateway
from app.planner import ScriptedPlanner
from app.policy.signing import Signer
from app.schemas import MandateCreate, utcnow
from app.store import Store

MANDATE = MandateCreate(
    name="Infra",
    max_per_transaction=Decimal("300"),
    daily_budget=Decimal("400"),
    total_budget=Decimal("1000"),
    auto_approve_below=Decimal("20"),
    allowed_merchants=["datafeed", "cloudhost"],
    expires_at=utcnow() + timedelta(days=30),
)


@pytest.fixture
def deps(tmp_path) -> Deps:
    signer = Signer(Ed25519PrivateKey.generate())
    store = Store(tmp_path / "app.db", signer)
    yield Deps(
        store=store,
        signer=signer,
        gateway=MockGateway(),
        scripted_planner=ScriptedPlanner(),
    )
    store.close()
