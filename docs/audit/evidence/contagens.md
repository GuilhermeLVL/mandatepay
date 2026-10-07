# Placar de variedade

Comando, sempre a partir da raiz do repositório:

```bash
python -X utf8 docs/audit/evidence/contagens.py --detail
```

O que cada linha conta está no próprio script (`contagens.py`). "Fora de token" para o critério de aceitação: valor arbitrário entre colchetes numa classe, valor literal em `style` ou no CSS fora do `@theme`, e passo da escala do Tailwind que não esteja na lista fechada do `DESIGN.md`.

## Linha de base (commit b37be49, antes de qualquer mudança)

| Medida | Valor |
| :-- | --: |
| Rotas (views em route.ts) | 9 |
| Apelidos de rotas antigas | 3 |
| Itens de menu (Sidebar) | 6 |
| Arquivos .tsx | 31 |
| Linhas em frontend/src (sem testes e sem i18n) | 8694 |
| Entradas de tradução (exact, pt-BR) | 862 |
| Padrões de tradução (patterns, pt-BR) | 106 |
| <button> fora de ui.tsx | 32 |
| <input> fora de ui.tsx | 37 |
| <select> fora de ui.tsx | 12 |
| <textarea> fora de ui.tsx | 3 |
| Tamanhos de letra distintos | 20 |
| Raios distintos | 11 |
| Sombras distintas | 7 |
| Durações distintas | 26 |
| Valores arbitrários do Tailwind (usos) | 76 |
| Valores arbitrários do Tailwind (distintos) | 49 |
| Classes próprias em index.css | 28 |

Rotas (views em route.ts): home, test, intro, run, activity, audit, rules, setup, learn

Apelidos de rotas antigas: inbox, approvals, history

Itens de menu (Sidebar): home, test, activity, rules, setup, learn

Tamanhos de letra distintos: css:0.75rem, text-2xl, text-4xl, text-5xl, text-[0.65rem], text-[0.7rem], text-[clamp(1.6rem,2.6vw,2.1rem)], text-[clamp(2.2rem,4.6vw,3.25rem)], text-[clamp(2.2rem,5vw,3.75rem)], text-[clamp(2.6rem,6vw,4.75rem)], text-[clamp(2.75rem,5vw,4rem)], text-[clamp(2.75rem,6.4vw,5rem)], text-[clamp(2rem,4.2vw,3.25rem)], text-[clamp(3.5rem,10vw,6.5rem)], text-[clamp(3rem,6.2vw,4.75rem)], text-base, text-lg, text-sm, text-xl, text-xs

Raios distintos: 2xl, 3xl, [10px], [28px], css:0.9rem, css:9999px, css:inherit, full, lg, md, xl

Sombras distintas: [0_16px_40px_-20px_rgb(0_48_135/0.35)], [0_18px_40px_-28px_rgb(0_48_135/0.5)], [0_2px_10px_-4px_rgb(0_48_135/0.35)], [0_30px_60px_-30px_rgb(0_48_135/0.35)], [0_8px_24px_-18px_rgb(0_48_135/0.6)], css:0 14px 30px -22px rgb(0 48 135 / 0.55), lg

Durações distintas: css:1.4s, css:1.8s, css:110ms, css:140ms, css:150ms, css:160ms, css:170ms, css:200ms, css:220ms, css:240ms, css:260ms, css:280ms, css:300ms, css:320ms, css:360ms, css:380ms, css:400ms, css:420ms, css:460ms, css:560ms, css:600ms, css:80ms, css:90ms, duration-150, duration-200, duration-300

Valores arbitrários do Tailwind (distintos): backdrop-blur-[3px], border-[1.5px], border-l-[3px], grid-cols-[1.15fr_1fr], grid-cols-[1.25rem_1fr], grid-cols-[1.25rem_1fr_auto], grid-cols-[1.5rem_1fr_auto], grid-cols-[17rem_1fr], grid-cols-[1fr_auto], grid-cols-[22rem_1fr], grid-cols-[24rem_1fr], grid-cols-[8rem_1fr_auto], grid-cols-[auto_1fr], max-h-[90vh], max-w-[14ch], max-w-[16ch], max-w-[20ch], max-w-[22ch], max-w-[42ch], max-w-[44ch], max-w-[48ch], max-w-[52ch], max-w-[56ch], max-w-[60ch], max-w-[62ch], max-w-[65ch], max-w-[70ch], max-w-[75ch], max-w-[80ch], rounded-[10px], rounded-t-[28px], shadow-[0_16px_40px_-20px_rgb(0_48_135/0.35)], shadow-[0_18px_40px_-28px_rgb(0_48_135/0.5)], shadow-[0_2px_10px_-4px_rgb(0_48_135/0.35)], shadow-[0_30px_60px_-30px_rgb(0_48_135/0.35)], shadow-[0_8px_24px_-18px_rgb(0_48_135/0.6)], size-[18px], text-[0.65rem], text-[0.7rem], text-[clamp(1.6rem,2.6vw,2.1rem)], text-[clamp(2.2rem,4.6vw,3.25rem)], text-[clamp(2.2rem,5vw,3.75rem)], text-[clamp(2.6rem,6vw,4.75rem)], text-[clamp(2.75rem,5vw,4rem)], text-[clamp(2.75rem,6.4vw,5rem)], text-[clamp(2rem,4.2vw,3.25rem)], text-[clamp(3.5rem,10vw,6.5rem)], text-[clamp(3rem,6.2vw,4.75rem)], w-[4.5rem]

Classes próprias em index.css: display, drawer, drawer-veil, enter, enter-slip, eyebrow, figure, hold-dot, lift, medal, meter-fill, pop, pressable, rise, screen, scroll-thin, segment, segment-on, side, start-here, station, station-live, station-stop, station-text, tab-line, title, track-fill, view
