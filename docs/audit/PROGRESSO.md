# Progresso da auditoria

## Onde estou

- **Fase:** 2 (auditoria). A rodada de perguntas já foi feita: não há mais paradas.
- **Mudança do OpenSpec:** nenhuma ainda
- **Próxima ação:** jornadas por subagente (uma por vez, MCP do Playwright), sonda de decisão (`probe-decision.cjs`), inventário funcional, gravar achados em `02-achados.md`.

## Horários

- Fase 0 começou em 2026-10-06 23:55 (hora local).
- Fase 1 começou em 2026-10-07 00:05.

## Como esta sessão difere do brief

- Esta é a mesma sessão que escreveu o brief, não uma janela nova. Os comandos `/opsx:*` não foram carregados: uso a CLI `openspec`.
- Capturas em lote são feitas por `docs/audit/evidence/capture.cjs` (Playwright, 1440×900 e 390×844, armazenamento limpo, dados zerados com "Start over" via API). O trabalho interativo e as jornadas por subagente usam o MCP do Chrome DevTools.
- A sessão principal já tinha lido o código e os documentos antes de começar. As jornadas e os testes de primeira impressão são feitos por subagentes novos, como o brief pede.

## Linha de base (commit b37be49)

- Backend: `uv run pytest -q -m "not sandbox"` → 195 passaram, 1 fora (o teste que chama o Sandbox real).
- Frontend: `npm test` → 36 testes em 4 arquivos, todos passam. `npm run lint` → só avisos (5), nenhum erro. `npm run build` → ok, um bundle JS de 566 kB.
- Placar de variedade: `docs/audit/evidence/contagens.md`.

## Servidores que eu iniciei

- Backend da auditoria: porta 8001, pid 22860 (modo simulado, dados em `backend/data/audit`).
- Frontend da auditoria: porta 5501, pid 33064.
- Os servidores do dono em 8000 e 5500 não são meus: não tocar.

## Respostas do dono na Fase 1 (2026-10-07)

- **Pacote:** quem aprova + demonstração. Abre na Inbox, casca com barra lateral; a primeira visita ganha uma demonstração guiada feita com as telas reais, sem segunda casca.
- **Cortes:** nível (b). **Títulos:** serifa só nos "momentos". **Densidade:** mais arejado.
- Registrado em `PRODUCT.md`.

## Navegador

O MCP do Chrome DevTools não abre nesta máquina (outro Chrome usa o mesmo perfil). Navegador do trabalho interativo e das jornadas: **MCP do Playwright**. Capturas e sondas: scripts Playwright em `docs/audit/evidence/`.

## Mudanças do OpenSpec

Nenhuma ainda.

## Pendências de fechamento

- [ ] Remover o que o `break-ui` gravar no projeto.
- [ ] Repetir na Fase 7: primeira impressão, rótulos, produto único, jornadas, placar, sete cenas do roteiro.
- [ ] Atualizar `DESIGN.md`, `README.md`, guia do app (`guide.ts` e imagens), `docs/roteiro-video.md`, `docs/devpost-draft.md`.
- [ ] Passe em espanhol nas telas alteradas.
- [ ] Encerrar os servidores 8001 e 5501.
