"""Translation entries whose English text appears nowhere in the frontend or the backend.

    python -X utf8 docs/audit/evidence/orfas.py            # list
    python -X utf8 docs/audit/evidence/orfas.py --remove   # delete them from pt-BR.ts and es.ts

An entry counts as used when its key, or the key in lower case, or the key with spaces as
underscores, occurs in any source file outside the dictionaries. Patterns are never touched.
"""
import re
import sys
from pathlib import Path

SRC = Path("frontend/src")
LOCALES = [SRC / "i18n" / "pt-BR.ts", SRC / "i18n" / "es.ts"]
ENTRY = re.compile(r"^  (?:'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"|([A-Za-z_$][\w$]*))\s*:", re.M)


def haystack() -> str:
    parts = []
    for path in SRC.rglob("*"):
        if path.suffix in {".ts", ".tsx"} and path not in LOCALES and ".test." not in path.name:
            parts.append(path.read_text(encoding="utf-8"))
    for root in (Path("backend/app"), Path("backend/mandatepay_guard")):
        for path in root.rglob("*.py"):
            parts.append(path.read_text(encoding="utf-8"))
    parts.append(Path("backend/mandatepay_mcp.py").read_text(encoding="utf-8"))
    # JSX text wraps across lines in the source; the dictionary key has single spaces.
    return re.sub(r"\s+", " ", "\n".join(parts))


def keys(text: str) -> list[tuple[str, int]]:
    start = text.index("export const exact")
    end = text.index("export const patterns") if "export const patterns" in text else len(text)
    found = []
    for match in ENTRY.finditer(text, start, end):
        raw = match.group(1) or match.group(2) or match.group(3)
        key = raw.replace("\\'", "'").replace('\\"', '"')
        found.append((key, match.start()))
    return found


def templates() -> list[re.Pattern]:
    """Backend f-strings as patterns: f"'{risk.value}' actions wait" matches a built sentence."""
    found = []
    for root in (Path("backend/app"), Path("backend/mandatepay_guard")):
        for path in root.rglob("*.py"):
            for body in re.findall(r"""f"((?:[^"\\]|\\.)*)\"""", path.read_text(encoding="utf-8")):
                if "{" not in body or len(re.sub(r"\{[^}]*\}", "", body).strip()) < 8:
                    continue
                parts = [re.escape(p) for p in re.split(r"\{[^}]*\}", body)]
                found.append(re.compile(".+".join(parts)))
    return found


TEMPLATES: list[re.Pattern] = []


def used(key: str, hay: str, hay_lower: str) -> bool:
    if key in hay:
        return True
    if any(t.fullmatch(key) for t in TEMPLATES):
        return True
    low = key.lower()
    return low in hay_lower or low.replace(" ", "_") in hay_lower


def main() -> int:
    hay = haystack()
    hay_lower = hay.lower()
    TEMPLATES.extend(templates())
    reference = LOCALES[0].read_text(encoding="utf-8")
    all_keys = keys(reference)
    orphans = [k for k, _ in all_keys if not used(k, hay, hay_lower)]
    control = [k for k, _ in all_keys if used(k, hay, hay_lower)][:1]
    print(f"entries: {len(all_keys)}; orphans: {len(orphans)}; positive control found: {control}")
    if "--remove" not in sys.argv:
        for key in orphans:
            print("  ", key[:90])
        return 0
    doomed = set(orphans)
    for path in LOCALES:
        text = path.read_text(encoding="utf-8")
        found = keys(text)
        end_of_exact = text.index("export const patterns") if "export const patterns" in text else len(text)
        spans = []
        for index, (key, at) in enumerate(found):
            if key not in doomed:
                continue
            stop = found[index + 1][1] if index + 1 < len(found) else text.rindex("}", 0, end_of_exact)
            # Keep a comment line that introduces the next entry.
            chunk = text[at:stop]
            tail = re.search(r"(\n\s*//[^\n]*)+\n?$", chunk.rstrip("\n") + "\n")
            if tail and index + 1 < len(found):
                stop = at + tail.start() + 1
            spans.append((at, stop))
        for at, stop in reversed(spans):
            text = text[:at] + text[stop:]
        path.write_text(text, encoding="utf-8", newline="\n")
        print(f"removed {len(spans)} entries from {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
