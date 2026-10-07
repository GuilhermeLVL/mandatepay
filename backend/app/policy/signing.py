"""Ed25519 signatures for mandates and receipts, plus the hash used by the audit chain."""

import base64
import hashlib
import json
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from pydantic import BaseModel

GENESIS_HASH = "0" * 64


def canonical(data: Any) -> bytes:
    return json.dumps(data, sort_keys=True, separators=(",", ":"), default=str).encode()


def chain_hash(prev_hash: str, entry: dict[str, Any]) -> str:
    return hashlib.sha256(prev_hash.encode() + canonical(entry)).hexdigest()


def head_payload(count: int, last_hash: str, since: int) -> bytes:
    """What is signed for the head of the audit log. `kind` keeps it apart from anything else
    this key signs. `since` is how many entries the log already had when it got its first head:
    those were never covered by a signature, and saying so is part of what is signed."""
    return canonical({"kind": "audit_head", "count": count, "last_hash": last_hash, "since": since})


class Signer:
    def __init__(self, private_key: Ed25519PrivateKey) -> None:
        self._key = private_key
        self._public = private_key.public_key()

    @classmethod
    def load_or_create(cls, path: Path) -> "Signer":
        if path.exists():
            key = serialization.load_pem_private_key(path.read_bytes(), password=None)
            if not isinstance(key, Ed25519PrivateKey):
                raise ValueError(f"{path} is not an Ed25519 private key")
            return cls(key)
        key = Ed25519PrivateKey.generate()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(
            key.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.PKCS8,
                serialization.NoEncryption(),
            )
        )
        return cls(key)

    @property
    def public_key_b64(self) -> str:
        raw = self._public.public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
        return base64.b64encode(raw).decode()

    @staticmethod
    def _payload(model: BaseModel) -> bytes:
        data = model.model_dump(mode="json", exclude={"signature"})
        for field, default in getattr(model, "unsigned_when_default", {}).items():
            if data.get(field) == default:
                del data[field]
        return canonical(data)

    def sign(self, model: BaseModel) -> str:
        return base64.b64encode(self._key.sign(self._payload(model))).decode()

    def sign_bytes(self, data: bytes) -> str:
        return base64.b64encode(self._key.sign(data)).decode()

    def verify_bytes(self, data: bytes, signature: str | None) -> bool:
        try:
            self._public.verify(base64.b64decode(signature or ""), data)
        except (InvalidSignature, ValueError):
            return False
        return True

    def sign_head(self, count: int, last_hash: str, since: int) -> str:
        """Signature over how long the audit log is, how it ends and since when it is signed."""
        return self.sign_bytes(head_payload(count, last_hash, since))

    def verify_head(self, count: int, last_hash: str, since: int, signature: str | None) -> bool:
        return self.verify_bytes(head_payload(count, last_hash, since), signature)

    def verify(self, model: BaseModel) -> bool:
        signature = getattr(model, "signature", None)
        if not signature:
            return False
        try:
            self._public.verify(base64.b64decode(signature), self._payload(model))
        except (InvalidSignature, ValueError):
            return False
        return True
