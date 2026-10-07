"""Variety scoreboard: how many different things the console is built from.

Run from the repository root, the same way before and after each change:

    python -X utf8 docs/audit/evidence/contagens.py            # table
    python -X utf8 docs/audit/evidence/contagens.py --detail   # table plus the distinct values

It reads files only. Test files are left out; the translation dictionaries are counted
on their own line and left out of the line total.
"""
import re
import sys
from pathlib import Path

SRC = Path("frontend/src")
PRIMITIVES = SRC / "ui.tsx"

SIZE_STEPS = r"xs|sm|base|lg|xl|[2-9]xl"
RADIUS_STEPS = r"none|xs|sm|md|lg|xl|2xl|3xl|4xl|full"
SHADOW_STEPS = r"2xs|xs|sm|md|lg|xl|2xl|inner|none"


def sources(pattern: str) -> list[Path]:
    return sorted(
        path for path in SRC.rglob(pattern)
        if ".test." not in path.name and "i18n" not in path.parts
    )


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def class_tokens(text: str) -> list[str]:
    """Every whitespace-separated token found inside a string literal, without its variants."""
    tokens = []
    for literal in re.findall(r"`[^`]*`|'[^'\n]*'|\"[^\"\n]*\"", text):
        for token in re.split(r"[\s`'\"{}$]+", literal):
            token = token.strip()
            if not token:
                continue
            # Drop variants such as lg: or aria-[current=page]: in front of the utility.
            utility = re.sub(r"^(?:[a-z0-9-]+(?:\[[^\]]*\])?:)+", "", token)
            tokens.append(utility)
    return tokens


def main() -> int:
    detail = "--detail" in sys.argv
    tsx = sources("*.tsx")
    code = sources("*.ts") + tsx
    css = read(SRC / "index.css")
    theme_end = css.index("}", css.index("@theme")) if "@theme" in css else 0
    css_rules = css[theme_end:]

    route = read(SRC / "route.ts")
    views = re.search(r"VIEWS\s*=\s*\[(.*?)\]", route, re.S)
    routes = re.findall(r"'([a-z]+)'", views.group(1)) if views else []
    old_routes = re.search(r"const OLD[^=]*=\s*\{(.*?)\}", route, re.S)
    aliases = re.findall(r"(\w+)\s*:", old_routes.group(1)) if old_routes else []
    menu = re.search(r"SECTIONS[^=]*=\s*\[(.*?)\n\]", read(SRC / "Sidebar.tsx"), re.S)
    menu_items = re.findall(r"\[\s*'([a-z]+)'", menu.group(1)) if menu else []

    lines = sum(len(read(p).splitlines()) for p in code) + len(css.splitlines())
    for extra in SRC.glob("*.css"):
        if extra.name != "index.css":
            lines += len(read(extra).splitlines())

    locale = read(SRC / "i18n" / "pt-BR.ts")
    exact_at = locale.index("export const exact")
    patterns_at = locale.index("export const patterns") if "export const patterns" in locale else len(locale)
    entry = re.compile(r"^  (?:'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"|[A-Za-z_$][\w$]*)\s*:", re.M)
    exact_entries = len(entry.findall(locale[exact_at:patterns_at]))
    pattern_entries = len(re.findall(r"^  [\[{]", locale[patterns_at:], re.M))

    raw = {tag: 0 for tag in ("button", "input", "select", "textarea")}
    for path in tsx:
        if path == PRIMITIVES:
            continue
        text = read(path)
        for tag in raw:
            raw[tag] += len(re.findall(rf"<{tag}\b", text))

    tokens = []
    for path in code:
        tokens += class_tokens(read(path))

    font_sizes = {t for t in tokens if re.fullmatch(rf"text-(?:{SIZE_STEPS})", t)}
    font_sizes |= {t for t in tokens if re.fullmatch(r"text-\[[^\]]*(?:rem|px|em|vw|clamp)[^\]]*\]", t)}
    font_sizes |= {f"css:{v.strip()}" for v in re.findall(r"font-size:\s*([^;]+);", css_rules)}

    radii = set()
    for t in tokens:
        match = re.fullmatch(rf"rounded(?:-(?:[trbl]|tl|tr|bl|br|[se]|ss|se|es|ee))?(?:-({RADIUS_STEPS}|\[[^\]]+\]))?", t)
        if match:
            radii.add(match.group(1) or "default")
    radii |= {f"css:{v.strip()}" for v in re.findall(r"border-radius:\s*([^;]+);", css_rules)}

    shadows = set()
    for t in tokens:
        match = re.fullmatch(rf"shadow(?:-({SHADOW_STEPS}|\[[^\]]+\]))?", t)
        if match:
            shadows.add(match.group(1) or "default")
    shadows |= {f"css:{v.strip()}" for v in re.findall(r"box-shadow:\s*([^;]+);", css_rules)}
    shadows.discard("none")
    shadows.discard("css:none")

    durations = {t for t in tokens if re.fullmatch(r"duration-(?:\d+|\[[^\]]+\])", t)}
    for declaration in re.findall(r"(?:animation|transition)(?:-duration)?:\s*([^;]+);", css_rules):
        durations |= {f"css:{v}" for v in re.findall(r"(?<![\w.-])(\d*\.?\d+m?s)\b", declaration)}

    arbitrary = [t for t in tokens if re.fullmatch(r"-?[a-z][a-z0-9-]*-\[[^\]\s]+\]", t)]
    own_classes = sorted(set(re.findall(r"^\.([a-z][\w-]*)", css, re.M)))

    rows = [
        ("Rotas (views em route.ts)", len(routes), routes),
        ("Apelidos de rotas antigas", len(aliases), aliases),
        ("Itens de menu (Sidebar)", len(menu_items), menu_items),
        ("Arquivos .tsx", len(tsx), None),
        ("Linhas em frontend/src (sem testes e sem i18n)", lines, None),
        ("Entradas de tradução (exact, pt-BR)", exact_entries, None),
        ("Padrões de tradução (patterns, pt-BR)", pattern_entries, None),
        ("<button> fora de ui.tsx", raw["button"], None),
        ("<input> fora de ui.tsx", raw["input"], None),
        ("<select> fora de ui.tsx", raw["select"], None),
        ("<textarea> fora de ui.tsx", raw["textarea"], None),
        ("Tamanhos de letra distintos", len(font_sizes), sorted(font_sizes)),
        ("Raios distintos", len(radii), sorted(radii)),
        ("Sombras distintas", len(shadows), sorted(shadows)),
        ("Durações distintas", len(durations), sorted(durations)),
        ("Valores arbitrários do Tailwind (usos)", len(arbitrary), None),
        ("Valores arbitrários do Tailwind (distintos)", len(set(arbitrary)), sorted(set(arbitrary))),
        ("Classes próprias em index.css", len(own_classes), own_classes),
    ]
    print("| Medida | Valor |")
    print("| :-- | --: |")
    for name, value, _ in rows:
        print(f"| {name} | {value} |")
    if detail:
        for name, _, values in rows:
            if values:
                print(f"\n{name}: {', '.join(values)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
