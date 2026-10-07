"""SQLite persistence: mandates, runs, payments, keys and the hash-chained audit log."""

import json
import sqlite3
import threading
from collections.abc import Callable
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

from app.policy.signing import GENESIS_HASH, Signer, chain_hash
from app.schemas import ApiKey, AuditEvent, Mandate, Receipt, utcnow

_SCHEMA = """
CREATE TABLE IF NOT EXISTS mandates (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY, status TEXT NOT NULL, created_at TEXT NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payments (
    intent_id TEXT PRIMARY KEY, mandate_id TEXT NOT NULL, amount TEXT NOT NULL,
    ts TEXT NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS keys (
    id TEXT PRIMARY KEY, hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT, type TEXT NOT NULL, ts TEXT NOT NULL,
    payload TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_head (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL);
"""


class Store:
    def __init__(self, path: Path | str, signer: Signer | None = None) -> None:
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(path, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._lock = threading.Lock()
        # Signs the head of the audit log. Without one no head verifies, so the log never
        # reports as intact: a store with no key cannot vouch for anything.
        self._signer = signer
        with self._lock, self._db:
            self._db.executescript(_SCHEMA)
        self._adopt_log()

    def close(self) -> None:
        self._db.close()

    def reset(self) -> None:
        """Forget everything: mandates, runs, payments, keys and the log."""
        with self._lock, self._db:
            # Keys go too: the log that says who created them is the one being replaced.
            for table in ("mandates", "runs", "payments", "events", "config", "keys"):
                self._db.execute(f"DELETE FROM {table}")  # noqa: S608 - fixed table names
            self._write_head(0, GENESIS_HASH, since=0)

    # -- configuration ----------------------------------------------------------
    def get_config(self, key: str) -> str | None:
        with self._lock:
            row = self._db.execute("SELECT data FROM config WHERE key = ?", (key,)).fetchone()
        return row["data"] if row else None

    def set_config(self, key: str, data: str) -> None:
        with self._lock, self._db:
            self._db.execute("INSERT OR REPLACE INTO config (key, data) VALUES (?, ?)", (key, data))

    # -- mandates ---------------------------------------------------------------
    def save_mandate(self, mandate: Mandate) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT OR REPLACE INTO mandates (id, data) VALUES (?, ?)",
                (mandate.id, mandate.model_dump_json()),
            )

    def get_mandate(self, mandate_id: str) -> Mandate | None:
        with self._lock:
            row = self._db.execute(
                "SELECT data FROM mandates WHERE id = ?", (mandate_id,)
            ).fetchone()
        return Mandate.model_validate_json(row["data"]) if row else None

    def list_mandates(self) -> list[Mandate]:
        with self._lock:
            rows = self._db.execute("SELECT data FROM mandates").fetchall()
        mandates = [Mandate.model_validate_json(r["data"]) for r in rows]
        return sorted(mandates, key=lambda m: m.created_at)

    # -- keys -------------------------------------------------------------------
    def save_key(self, key: ApiKey) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT OR REPLACE INTO keys (id, hash, created_at, data) VALUES (?, ?, ?, ?)",
                (key.id, key.hash, key.created_at.isoformat(), key.model_dump_json()),
            )

    def change_key(self, key_id: str, change: Callable[[ApiKey], ApiKey | None]) -> ApiKey | None:
        """Read a key, change it and write it back as one step.

        `change` gets the key as stored and returns what to store, or None to leave it. The
        key as it stands afterwards is returned. Two changes to the same key can therefore not
        write over each other: marking a key as used never undoes a revocation.
        """
        with self._lock, self._db:
            row = self._db.execute("SELECT data FROM keys WHERE id = ?", (key_id,)).fetchone()
            if row is None:
                return None
            key = ApiKey.model_validate_json(row["data"])
            changed = change(key)
            if changed is None:
                return key
            self._db.execute(
                "UPDATE keys SET data = ? WHERE id = ?", (changed.model_dump_json(), key_id)
            )
            return changed

    def get_key(self, key_id: str) -> ApiKey | None:
        with self._lock:
            row = self._db.execute("SELECT data FROM keys WHERE id = ?", (key_id,)).fetchone()
        return ApiKey.model_validate_json(row["data"]) if row else None

    def find_key(self, digest: str) -> ApiKey | None:
        """The key whose secret hashes to `digest`."""
        with self._lock:
            row = self._db.execute("SELECT data FROM keys WHERE hash = ?", (digest,)).fetchone()
        return ApiKey.model_validate_json(row["data"]) if row else None

    def list_keys(self) -> list[ApiKey]:
        with self._lock:
            rows = self._db.execute(
                "SELECT data FROM keys ORDER BY created_at DESC, rowid DESC"
            ).fetchall()
        return [ApiKey.model_validate_json(r["data"]) for r in rows]

    # -- runs -------------------------------------------------------------------
    def create_run(self, run_id: str, status: str, data: dict[str, Any]) -> dict[str, Any]:
        created_at = utcnow().isoformat()
        with self._lock, self._db:
            self._db.execute(
                "INSERT INTO runs (id, status, created_at, data) VALUES (?, ?, ?, ?)",
                (run_id, status, created_at, json.dumps(data)),
            )
        return {"id": run_id, "status": status, "created_at": created_at, **data}

    def update_run(self, run_id: str, status: str, **data: Any) -> None:
        with self._lock, self._db:
            row = self._db.execute("SELECT data FROM runs WHERE id = ?", (run_id,)).fetchone()
            merged = json.loads(row["data"]) | data
            self._db.execute(
                "UPDATE runs SET status = ?, data = ? WHERE id = ?",
                (status, json.dumps(merged), run_id),
            )

    def claim_run(self, run_id: str, expected: str, new: str) -> bool:
        """Atomically move a run from `expected` to `new`; False if it was not in `expected`."""
        with self._lock, self._db:
            cur = self._db.execute(
                "UPDATE runs SET status = ? WHERE id = ? AND status = ?", (new, run_id, expected)
            )
        return cur.rowcount == 1

    @staticmethod
    def _run(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "status": row["status"],
            "created_at": row["created_at"],
            **json.loads(row["data"]),
        }

    def get_run(self, run_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._db.execute("SELECT * FROM runs WHERE id = ?", (run_id,)).fetchone()
        return self._run(row) if row else None

    def list_runs(self, status: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._db.execute(
                "SELECT * FROM runs WHERE (?1 IS NULL OR status = ?1) ORDER BY created_at DESC",
                (status,),
            ).fetchall()
        return [self._run(r) for r in rows]

    # -- payments ---------------------------------------------------------------
    def save_payment(self, receipt: Receipt) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT INTO payments (intent_id, mandate_id, amount, ts, data) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    receipt.intent_id,
                    receipt.mandate_id,
                    str(receipt.amount),
                    receipt.issued_at.isoformat(),
                    receipt.model_dump_json(),
                ),
            )

    def update_payment(self, receipt: Receipt) -> None:
        with self._lock, self._db:
            self._db.execute(
                "UPDATE payments SET data = ? WHERE intent_id = ?",
                (receipt.model_dump_json(), receipt.intent_id),
            )

    def get_payment(self, intent_id: str) -> Receipt | None:
        with self._lock:
            row = self._db.execute(
                "SELECT data FROM payments WHERE intent_id = ?", (intent_id,)
            ).fetchone()
        return Receipt.model_validate_json(row["data"]) if row else None

    def spent(self, mandate_id: str, since: datetime | None = None) -> Decimal:
        with self._lock:
            rows = self._db.execute(
                "SELECT amount FROM payments WHERE mandate_id = ?1 AND (?2 IS NULL OR ts >= ?2)",
                (mandate_id, since.isoformat() if since else None),
            ).fetchall()
        return sum((Decimal(r["amount"]) for r in rows), Decimal("0"))

    def merchant_payment_count(self, mandate_id: str, merchant_id: str, since: datetime) -> int:
        with self._lock:
            rows = self._db.execute(
                "SELECT data FROM payments WHERE mandate_id = ?1 AND ts >= ?2",
                (mandate_id, since.isoformat()),
            ).fetchall()
        return sum(1 for r in rows if json.loads(r["data"])["merchant_id"] == merchant_id)

    # -- audit log --------------------------------------------------------------
    @staticmethod
    def _entry(run_id: str | None, type_: str, ts: str, payload: dict[str, Any]) -> dict:
        return {"run_id": run_id, "type": type_, "ts": ts, "payload": payload}

    # The head says how many entries the log has and what the last hash is, signed with the
    # server key. Hashes alone can be recomputed by whoever can write to the database, and
    # entries cut from the end leave a chain that still adds up; neither fits the head.
    def _read_head(self) -> dict[str, Any] | None:
        row = self._db.execute("SELECT data FROM audit_head WHERE id = 1").fetchone()
        return json.loads(row["data"]) if row else None

    def _write_head(self, count: int, last_hash: str, since: int) -> None:
        signature = self._signer.sign_head(count, last_hash, since) if self._signer else None
        head = {"count": count, "last_hash": last_hash, "since": since, "signature": signature}
        self._db.execute(
            "INSERT OR REPLACE INTO audit_head (id, data) VALUES (1, ?)", (json.dumps(head),)
        )

    def _head_signed(self, head: dict[str, Any]) -> bool:
        # Fails closed: no key, or a head written before `since` existed, is not a signed head.
        if self._signer is None or "since" not in head:
            return False
        return self._signer.verify_head(
            head["count"], head["last_hash"], head["since"], head.get("signature")
        )

    def _adopt_log(self) -> None:
        """Give a log that has no head its first one, and say so in the log and in the head.

        A log with entries and no head is either from before heads existed or one whose head
        was removed. The two cannot be told apart, so neither is taken on trust: the new head
        records how many entries it found (`since`), and every later check reports that those
        were never covered by a signature.
        """
        with self._lock, self._db:
            if self._read_head() is not None:
                return
            rows = self._db.execute("SELECT hash FROM events ORDER BY seq").fetchall()
            last_hash = rows[-1]["hash"] if rows else GENESIS_HASH
            self._write_head(len(rows), last_hash, since=len(rows))
        if rows:
            self.emit("audit_head_started", {"entries": len(rows), "last_hash": last_hash})

    def emit(self, type_: str, payload: dict[str, Any], run_id: str | None = None) -> AuditEvent:
        ts = utcnow().isoformat()
        payload = json.loads(json.dumps(payload, default=str))
        with self._lock, self._db:
            last = self._db.execute("SELECT hash FROM events ORDER BY seq DESC LIMIT 1").fetchone()
            prev_hash = last["hash"] if last else GENESIS_HASH
            digest = chain_hash(prev_hash, self._entry(run_id, type_, ts, payload))
            cur = self._db.execute(
                "INSERT INTO events (run_id, type, ts, payload, prev_hash, hash) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (run_id, type_, ts, json.dumps(payload), prev_hash, digest),
            )
            # The head only moves on from a head that fits the log as it was. Signing over a
            # log that was already altered would make the alteration look genuine.
            head = self._read_head()
            if head and head["last_hash"] == prev_hash and self._head_signed(head):
                self._write_head(head["count"] + 1, digest, head["since"])
        return AuditEvent(
            seq=cur.lastrowid,
            run_id=run_id,
            type=type_,
            ts=ts,
            payload=payload,
            prev_hash=prev_hash,
            hash=digest,
        )

    def events(self, after: int = 0, run_id: str | None = None) -> list[AuditEvent]:
        with self._lock:
            rows = self._db.execute(
                "SELECT * FROM events WHERE seq > ?1 AND (?2 IS NULL OR run_id = ?2) ORDER BY seq",
                (after, run_id),
            ).fetchall()
        return [AuditEvent(**{**dict(r), "payload": json.loads(r["payload"])}) for r in rows]

    def verify_chain(self) -> tuple[bool, int | None]:
        """Recompute the chain. Returns (ok, seq of the first broken entry)."""
        report = self.verify()
        return report["valid"], report["broken_at_seq"]

    def verify(self) -> dict[str, Any]:
        """Recompute the chain and hold it against the signed head.

        `broken_at_seq` is the first entry that does not follow from the one before it. When
        every entry does but the head disagrees, it is where the log stops matching the head:
        the first missing entry if some were cut from the end, the last entry otherwise.
        """
        with self._lock:
            rows = self._db.execute("SELECT * FROM events ORDER BY seq").fetchall()
            head = self._read_head()
        tail = rows[-1] if rows else None
        head_valid = (
            head is not None
            and head["count"] == len(rows)
            and head["last_hash"] == (tail["hash"] if tail else GENESIS_HASH)
            and self._head_signed(head)
        )

        def report(broken_at: int | None) -> dict[str, Any]:
            return {
                "valid": broken_at is None and head_valid,
                "broken_at_seq": broken_at,
                "head": head,
                "head_valid": head_valid,
                # Entries 1 to this number were in the log before it had a signed head. A
                # number above zero on a log that was always signed means the head was replaced.
                "unsigned_before": head.get("since", 0) if head else 0,
            }

        prev_hash, prev_seq = GENESIS_HASH, None
        for r in rows:
            entry = self._entry(r["run_id"], r["type"], r["ts"], json.loads(r["payload"]))
            skipped = prev_seq is not None and r["seq"] != prev_seq + 1
            if skipped or r["prev_hash"] != prev_hash or r["hash"] != chain_hash(prev_hash, entry):
                return report(r["seq"])
            prev_hash, prev_seq = r["hash"], r["seq"]
        if head_valid or tail is None:
            return report(None)
        cut = head is not None and len(rows) < head["count"]
        return report(tail["seq"] + 1 if cut else tail["seq"])
