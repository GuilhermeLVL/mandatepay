# Progresso da auditoria

## Onde estou

- **Fase:** 7 concluída para o que foi feito. Trabalho parado em 2026-10-07.
- **Mudança do OpenSpec:** nenhuma em curso. Duas fechadas, duas só com proposta.
- **Próxima ação, se continuar:** começar `remaining-screens` por Activity (cabeçalho, cartões de valor, lista), depois Audit log, Test e a tela de resultado, Rules, Setup e Guide. Antes, subir o par 8001/5501 e rodar `node docs/audit/evidence/seed.cjs`.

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

1. `cut-and-merge`: **fechada e arquivada**, tag `ux/1-cuts`. Placar: linhas 8694 → 8387, traduções 862 → 770, apelidos de rota 3 → 0.
2. `main-journey`: **fechada e arquivada**, tag `ux/2-main-journey`. Revisão independente feita uma vez; reparos aplicados.
3. `remaining-screens`: só proposta.
4. `states-and-access`: só proposta.

Fases 2 a 5 concluídas em 2026-10-07: `02-achados.md`, `03-diagnostico.md`, `04-decisoes.md`, `DESIGN.md`. Não rodei uxaudit nem impeccable critique (motivo no fim de `03-diagnostico.md`).

## Pendências de fechamento

- [ ] Remover o que o `break-ui` gravar no projeto.
- [x] Repetidos na Fase 7: primeira impressão, produto único, jornada de quem aprova, placar. Não repetidos: rótulos (o menu não mudou), sete cenas do roteiro.
- [ ] Atualizar `DESIGN.md`, `README.md`, guia do app (`guide.ts` e imagens), `docs/roteiro-video.md`, `docs/devpost-draft.md`.
- [ ] Passe em espanhol nas telas alteradas.
- [x] Encerrar os servidores 8001 e 5501 (encerrados em 2026-10-07).
