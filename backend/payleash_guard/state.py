"""Where a guard remembers what it already executed.

In memory by default. Give several guards the same SQLite file and a stable scope, and a call
made before a restart, or by another guard in the same process, is recognised instead of run
again. A call is claimed before it runs, so two guards cannot both start it.
"""

import sqlite3
import threading
from pathlib import Path
from typing import Protocol


class GuardState(Protocol):
    def result(self, key: str) -> str | None:
        """Result of a finished call, or None."""

    def begin(self, key: str, tool: str, at: float) -> bool:
        """Claim a call that is about to run. False if it is already claimed or finished."""

    def finish(self, key: str, result: str) -> None: ...

    def abandon(self, key: str) -> None:
        """Release a claim whose call did not go through, so it can be tried again."""

    def calls_since(self, tool: str, since: float) -> int:
        """Calls of one tool claimed or finished since a point in time."""


class MemoryState:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._calls: dict[str, tuple[str, float, str | None]] = {}

    def result(self, key: str) -> str | None:
        with self._lock:
            entry = self._calls.get(key)
        return entry[2] if entry else None

    def begin(self, key: str, tool: str, at: float) -> bool:
        with self._lock:
            if key in self._calls:
                return False
            self._calls[key] = (tool, at, None)
            return True

    def finish(self, key: str, result: str) -> None:
        with self._lock:
            tool, at, _ = self._calls[key]
            self._calls[key] = (tool, at, result)

    def abandon(self, key: str) -> None:
        with self._lock:
            self._calls.pop(key, None)

    def calls_since(self, tool: str, since: float) -> int:
        with self._lock:
            return sum(1 for t, at, _ in self._calls.values() if t == tool and at >= since)


class SqliteState:
    def __init__(self, path: Path | str) -> None:
        self._db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self._lock = threading.Lock()
        with self._lock:
            self._db.execute(
                "CREATE TABLE IF NOT EXISTS guard_calls ("
                "key TEXT PRIMARY KEY, tool TEXT NOT NULL, at REAL NOT NULL, result TEXT)"
            )

    def clear(self) -> None:
        """Forget every call. Repeats are no longer recognised afterwards."""
        with self._lock, self._db:
            self._db.execute("DELETE FROM guard_calls")

    def result(self, key: str) -> str | None:
        with self._lock:
            row = self._db.execute(
                "SELECT result FROM guard_calls WHERE key = ?", (key,)
            ).fetchone()
        return row[0] if row else None

    def begin(self, key: str, tool: str, at: float) -> bool:
        with self._lock:
            # The primary key makes the claim atomic across connections to the same file.
            cursor = self._db.execute(
                "INSERT OR IGNORE INTO guard_calls (key, tool, at) VALUES (?, ?, ?)",
                (key, tool, at),
            )
        return cursor.rowcount == 1

    def finish(self, key: str, result: str) -> None:
        with self._lock:
            self._db.execute("UPDATE guard_calls SET result = ? WHERE key = ?", (result, key))

    def abandon(self, key: str) -> None:
        with self._lock:
            self._db.execute("DELETE FROM guard_calls WHERE key = ? AND result IS NULL", (key,))

    def calls_since(self, tool: str, since: float) -> int:
        with self._lock:
            row = self._db.execute(
                "SELECT COUNT(*) FROM guard_calls WHERE tool = ? AND at >= ?", (tool, since)
            ).fetchone()
        return row[0]
