"""Builds the HTML galleries the owner looks at.

    python -X utf8 docs/audit/evidence/galeria.py

- fase1-opcoes.html: every screen as it is today, plus the two prototypes.
- index.html: before and after on the same row, once "depois-" captures exist.
"""
import html
import re
from pathlib import Path

HERE = Path(__file__).parent
STYLE = """
body{font:15px/1.5 system-ui,sans-serif;margin:0;background:#f3f4f6;color:#111}
header{padding:24px 32px;background:#fff;border-bottom:1px solid #ddd}
h1{margin:0 0 6px;font-size:22px} h2{margin:36px 32px 10px;font-size:17px}
p{margin:4px 0;max-width:80ch;color:#444}
.row{display:flex;gap:16px;align-items:flex-start;padding:0 32px 8px;overflow-x:auto}
figure{margin:0;flex:none} figcaption{font-size:12px;color:#555;margin-bottom:4px}
img{display:block;border:1px solid #ccc;background:#fff}
img.wide{width:640px} img.phone{width:195px} a{color:#0b57d0}
"""
TITLES = {
    "landing": "Página inicial",
    "intro": "Boas-vindas (primeira visita)",
    "test": "Test: exemplos prontos",
    "test-own": "Test: My own test",
    "run-decide": "Tarefa parada: decidir (agente que compra)",
    "run-decide-support": "Tarefa parada: decidir (agente de atendimento)",
    "run-result-paid": "Tarefa: resultado pago",
    "run-result-blocked": "Tarefa: resultado bloqueado",
    "inbox": "Inbox",
    "inbox-item-support": "Inbox: um pedido aberto",
    "inbox-decided": "Inbox: aba Decided",
    "activity": "Activity",
    "activity-waiting": "Activity: tarefa esperando (cartão antigo de aprovação)",
    "activity-waiting-support": "Activity: tarefa de atendimento esperando",
    "activity-paid": "Activity: tarefa paga (recibo)",
    "activity-blocked": "Activity: tarefa bloqueada",
    "audit": "Audit log",
    "rules-support": "Rules: Support agent",
    "rules-who-decides": "Rules: Who decides",
    "rules-groups": "Rules: Groups",
    "rules-customers": "Rules: Customers",
    "rules-buying": "Rules: Buying agent",
    "rules-start-over": "Rules: Start over",
    "setup": "Setup",
    "guide": "Guide",
    "guide-topic": "Guide: um tutorial",
}


def figure(name: str, caption: str) -> str:
    if not (HERE / name).exists():
        return ""
    css = "phone" if "-390-" in name else "wide"
    return (
        f'<figure><figcaption>{html.escape(caption)}</figcaption>'
        f'<a href="{name}"><img class="{css}" loading="lazy" src="{name}"></a></figure>'
    )


def page(title: str, intro: str, body: str) -> str:
    return (
        f'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>{title}</title>'
        f"<style>{STYLE}</style><header><h1>{title}</h1>{intro}</header>{body}</html>"
    )


def screens(moment: str) -> list[str]:
    found = []
    for path in sorted(HERE.glob(f"{moment}-*-1440-en.png")):
        name = re.fullmatch(rf"{moment}-(.+)-1440-en\.png", path.name).group(1)
        if not name.endswith("-full"):
            found.append(name)
    order = list(TITLES)
    return sorted(found, key=lambda n: order.index(n) if n in order else 99)


def main() -> None:
    rows = [
        "<h2>Protótipos de 6 de outubro (clique para abrir o protótipo de verdade)</h2>"
        '<div class="row">'
        + figure("prototipo-versao-b-guiado-1440.png", "B, guiado: o que você escolheu às 18h52")
        + figure("prototipo-versao-a-foco-1440.png", "A, foco: o que não foi escolhido")
        + "</div>"
        '<p style="margin:0 32px"><a href="../../../design/versao-b-guiado.html">abrir o protótipo B</a>'
        ' · <a href="../../../design/versao-a-foco.html">abrir o protótipo A</a></p>'
    ]
    for name in screens("antes"):
        rows.append(f"<h2>{html.escape(TITLES.get(name, name))}</h2><div class='row'>"
                    + figure(f"antes-{name}-1440-en.png", "1440×900, inglês")
                    + figure(f"antes-{name}-390-en.png", "390×844, inglês")
                    + figure(f"antes-{name}-1440-pt-BR.png", "1440×900, português")
                    + "</div>")
    intro = (
        "<p>Todas as telas do console como estão hoje (commit b37be49), em modo simulado, com seis "
        "tarefas de exemplo já rodadas. Clique numa imagem para ver em tamanho real.</p>"
        "<p>Repare em três famílias: as telas <b>guiadas</b>, centralizadas e com título serifado "
        "(página inicial, boas-vindas, Test, tarefa); as telas <b>de trabalho</b>, com título sem "
        "serifa (Inbox, Rules, Setup, Activity); e os <b>cartões antigos</b> que aparecem dentro de "
        "Activity (faixa amarela de aprovação, recibo, bloqueio).</p>"
    )
    (HERE / "fase1-opcoes.html").write_text(
        page("MandatePay hoje: todas as telas", intro, "".join(rows)), encoding="utf-8")

    after = screens("depois")
    if after:
        rows = []
        for name in sorted(set(screens("antes")) | set(after),
                           key=lambda n: list(TITLES).index(n) if n in TITLES else 99):
            rows.append(f"<h2>{html.escape(TITLES.get(name, name))}</h2><div class='row'>"
                        + figure(f"antes-{name}-1440-en.png", "antes, 1440")
                        + figure(f"depois-{name}-1440-en.png", "depois, 1440")
                        + figure(f"antes-{name}-390-en.png", "antes, 390")
                        + figure(f"depois-{name}-390-en.png", "depois, 390")
                        + "</div>")
        (HERE / "index.html").write_text(
            page("MandatePay: antes e depois", "<p>Mesma tela, mesma largura, na mesma linha.</p>",
                 "".join(rows)), encoding="utf-8")
    print("galleries written:", len(screens("antes")), "screens before,", len(after), "after")


if __name__ == "__main__":
    main()
