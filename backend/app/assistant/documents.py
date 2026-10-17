"""Files a person hands over to be read: what text is in them, and nothing else.

A file is bytes from outside. It is never executed, never written to disk and never kept:
its text is read out in memory, cut to a length a model can take, and its hash is what the
log remembers of it.
"""

import base64
import binascii
import hashlib
import io
from dataclasses import dataclass

from pydantic import BaseModel, Field

MAX_FILES = 12
# Per file, as sent: base64 makes four characters of every three bytes.
MAX_BYTES = 4_000_000
MAX_ENCODED = MAX_BYTES * 4 // 3 + 8
# What a model is shown of one document. The rest is said to be left out.
MAX_CHARS = 12_000
MAX_PAGES = 40

_TEXT = (".txt", ".md", ".csv", ".tsv", ".json", ".log", ".eml", ".html", ".htm", ".xml")


class Upload(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    # The bytes of the file, base64.
    data: str = Field(min_length=1, max_length=MAX_ENCODED)


@dataclass(frozen=True)
class Document:
    name: str
    sha256: str
    kind: str
    # What could be read out of it, already cut to `MAX_CHARS`.
    text: str
    # How long the text was before the cut.
    chars: int
    # Why nothing could be read, in words for the person who sent it. None when it could.
    problem: str | None = None

    @property
    def cut(self) -> bool:
        return self.chars > len(self.text)


def _pdf(raw: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(raw))
    if reader.is_encrypted:
        raise ValueError("it is protected by a password")
    pages = [page.extract_text() or "" for page in reader.pages[:MAX_PAGES]]
    return "\n\n".join(page.strip() for page in pages if page.strip())


def _plain(raw: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-16", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeError:
            continue
    return raw.decode("utf-8", "replace")


def read(upload: Upload) -> Document:
    """The text of one file. A file that cannot be read comes back with the reason."""
    name = upload.name.strip()[:200]
    kind = "pdf" if name.lower().endswith(".pdf") else "text"

    def failed(why: str, digest: str = "") -> Document:
        return Document(name, digest, kind, "", 0, why)

    try:
        raw = base64.b64decode(upload.data, validate=True)
    except (binascii.Error, ValueError):
        return failed("The file did not arrive whole.")
    digest = hashlib.sha256(raw).hexdigest()
    if len(raw) > MAX_BYTES:
        return failed(f"It is larger than {MAX_BYTES // 1_000_000} MB.", digest)
    if kind != "pdf" and not name.lower().endswith(_TEXT):
        return failed("This kind of file cannot be read: send a PDF or a text file.", digest)
    try:
        text = _pdf(raw) if kind == "pdf" else _plain(raw)
    except Exception as exc:  # A broken file is the sender's, not a fault of the server.
        return failed(f"It could not be opened: {str(exc)[:120] or type(exc).__name__}.", digest)
    # Characters that do not show are left in: `casefile` looks for them and says so.
    text = text.replace("\x00", "").strip()
    if not text:
        return failed("No text could be read out of it. A scanned page is a picture.", digest)
    return Document(name, digest, kind, text[:MAX_CHARS], len(text))
