# 02. Achados

Auditoria de 2026-10-07, commit `b37be49`, modo simulado (`http://127.0.0.1:5501`). Capturas em
`evidence/` com prefixo `antes-`. Dimensões: A decisão e confiança, B jornadas, C inventário
funcional, D arquitetura de informação e vocabulário, E coerência visual, F comunicação,
G estados, H acessibilidade e telas pequenas.

Gravidade: **P0** impede a tarefa principal ou engana sobre dinheiro, segurança ou o que foi
executado. **P1** desvia ou confunde seriamente na jornada principal, faz perder trabalho, ou é
incoerência sistêmica visível nela. **P2** atrito que se percebe. **P3** cosmético.

## P0

### A-01 · Uma tecla aprova um pagamento, sem confirmação e sem volta

- **Tela:** Inbox, `#console`.
- **A pessoa tentava:** qualquer coisa com o teclado enquanto a Inbox está aberta (digitar, usar um atalho do navegador sem modificador, apoiar a mão).
- **O que aconteceu:** com o foco na página, a tecla `A` sozinha aprovou o primeiro pedido. A lista passou sozinha para o seguinte, e um segundo `A` aprovou esse também. Em cinco segundos, dois toques liberaram um reembolso de US$ 185 (cujo cartão avisava "The message contains text hidden from a normal reader") e um pagamento de US$ 240. Nenhuma confirmação, nenhum "desfazer".
- **Evidência:** `evidence/probe-decision.cjs` (saída: `waitingBefore 2, afterOneKey 1, afterTwoKeys 0, confirmDialogs 0, undoOffered 0`, estados finais `toolkit:completed`, `buy:paid`); `antes-probe-after-one-key-1440-en.png`, `antes-probe-after-two-keys-1440-en.png`; `frontend/src/InboxView.tsx:149-168`, `frontend/src/Decide.tsx:103-108`.
- **Princípio:** Nielsen 5, prevenção de erros. Promessa do próprio projeto: "A queue that resists rubber-stamping" (README).
- **Causa provável:** atalhos de fila de e-mail copiados para uma fila de dinheiro; a seleção automática do próximo item transforma repetição em aprovação em série.
- **Verificado:** reproduzido por script, do estado zerado.

### A-02 · Aprovar custa um clique; rejeitar custa três

- **Tela:** todo lugar onde se decide (Inbox, tarefa em Test, Activity).
- **O que aconteceu:** "Approve" envia na hora. "Reject" abre um formulário, pede um motivo e exige um segundo "Reject". Na jornada de primeira visita, o subagente anotou: "o primeiro Reject só abre o formulário de motivo. Há dois botões com o mesmo nome em sequência".
- **Evidência:** `frontend/src/Decide.tsx:61-113`; relato da jornada 1 (passos 6 a 8); `antes-run-decide-1440-en.png`.
- **Princípio:** o caminho mais fácil deve ser o mais seguro. Num produto que existe para segurar pagamento, o caminho de menor atrito é pagar.
- **Gravidade:** P0 junto com A-01: os dois somados fazem a aprovação ser o padrão.
- **Verificado:** leitura de código e jornada no navegador.

## P1

### D-01 · O mesmo pedido tem três endereços, três telas e dois jeitos de decidir (sistêmico)

- **O que aconteceu:** um pedido parado aparece em `#console/inbox/<id>` (painel centralizado, "The agent stopped", valor gigante), em `#console/run/<id>` (o mesmo painel, em tela cheia, dentro de "Test") e em `#console/activity/<id>` (cartão de faixa amarela, "The agent is frozen on this payment", valor médio à esquerda, botões "Approve payment" próprios). São três lugares para aprovar a mesma coisa.
- **Evidência:** `antes-inbox-1440-en.png`, `antes-run-decide-1440-en.png`, `antes-activity-waiting-1440-en.png`; `frontend/src/DecisionPanel.tsx:114`, `RunDetail.tsx:298`, `ToolkitRunDetail.tsx:219`, `RunsView.tsx:273-289`.
- **Princípio:** Nielsen 4, consistência. Princípio 1 do `PRODUCT.md`.
- **Causa provável:** Activity guarda os cartões do layout anterior ao protótipo; a Inbox e o percurso guiado vieram depois e não os substituíram.
- **Verificado:** capturas das três telas com o mesmo pedido.

### E-01 · Três sistemas de título, quatro de abas, dois botões principais (sistêmico)

- **O que aconteceu:** dois avaliadores sem contexto, olhando a folha com as 26 telas, deram **6 de 10** para "parece um produto só". Os dois apontaram, de forma independente, as mesmas telas como "de outro produto ou de outra fase": **Activity (5 telas)**, **Audit log**, **Guide (2)** e a **página inicial**. Um apontou também a boas-vindas, o outro "Start over" (quase vazia) e a aba Decided da Inbox (mistura o cartão antigo com o painel novo).
- **Mesmo elemento, desenhos diferentes** (dos dois relatos): título de página sans pequeno (Activity, Audit), sans em negrito com trecho azul (Inbox, Rules, Setup), serifado com itálico azul (página inicial, boas-vindas, Test, resultado, Guide); abas como chips (Activity), sublinhadas (Inbox), segmentadas (Rules), alternador (Test); botão principal amarelo (decisão, página inicial) e azul (boas-vindas, Rules), e os dois empilhados na tela de resultado; valor em dinheiro médio em cartão colorido (Activity), grande (Inbox), gigante (tarefa).
- **Evidência:** `antes-folha.png`, `antes-folha-legenda.json`; placar em `evidence/contagens.md`: 20 tamanhos de letra, 11 raios, 7 sombras, 26 durações, 49 valores arbitrários distintos, 84 controles montados à mão fora de `ui.tsx`.
- **Princípio:** Nielsen 4 e 8.
- **Causa provável:** cada reforma trouxe um estilo e não removeu o anterior; os tokens só cobrem cor e fonte, então tamanho, raio, sombra e duração são decididos tela a tela.
- **Verificado:** teste do produto único (dois subagentes) e contagem por script.

### F-01 · Nenhuma tela diz para quem o produto é, nem em que papel a pessoa está

- **O que aconteceu:** no teste da primeira impressão, os dois leitores acertaram o que o produto é e erraram para quem ("negócio ou desenvolvedor", "público técnico"). "Open the console" leva a uma boas-vindas dentro de "Test", não à Inbox, que é o primeiro item do menu: "fiquei sem saber se estou num tutorial, numa demo ou no produto real". A página inicial não cita PayPal nem avisa que o valor de US$ 12,00 é ilustração.
- **Evidência:** `evidence/primeira-impressao-antes.md`; `primeira-antes-landing-1440-en.png`, `primeira-antes-console-first-1440-en.png`; `frontend/src/App.tsx:59-62, 158`.
- **Princípio:** Nielsen 2, correspondência com o mundo real.
- **Causa provável:** o console serve três públicos ao mesmo tempo (quem avalia, quem aprova, quem integra) e nunca escolheu um.
- **Verificado:** dois subagentes independentes, um por idioma.

### F-02 · Antes de aprovar, a tela não diz o que vai acontecer

- **O que aconteceu:** o painel de decisão mostra o valor, uma frase e os motivos da parada. Não diz "se você aprovar, US$ 185,00 voltam para marco@client.com pelo PayPal, agora", nem repete ali que é simulado, nem que não dá para desfazer. Os dois leitores do teste da primeira impressão escreveram que o que acontece ao aprovar "não está escrito em lugar nenhum".
- **Evidência:** `antes-inbox-1440-en.png`; `frontend/src/DecisionPanel.tsx:111-168`.
- **Princípio:** Nielsen 1, visibilidade do estado do sistema. Princípio 2 do `PRODUCT.md`.
- **Verificado:** captura e leitura de código. A confirmar com a jornada de quem aprova (B-02).

### D-02 · A unidade de trabalho tem seis nomes; "pedido" tem três sentidos em português (sistêmico)

- **O que aconteceu:** a mesma coisa é "request" (Inbox), "task" (detalhe, Activity), "test" (seção Test), "example" (aba), "case" (construtor) e "run" (audit log, endereço). Em pt-BR, "pedido" traduz o pedido do agente, a ordem do PayPal e a encomenda do cliente. Os três veredictos têm de três a cinco redações cada ("Goes through alone", "Runs on its own", "Paid without asking", "inside policy"...). O estado "Blocked" cobre tanto o bloqueio pelas regras quanto a rejeição por uma pessoa.
- **Evidência:** `docs/audit/00-preliminary-map.md`, seção 7, reconferido por busca: `frontend/src/InboxView.tsx:219`, `RunDetail.tsx:47`, `TestView.tsx:72`, `RealTest.tsx:113`, `AuditView.tsx:32`, `lib.ts:25`; `i18n/pt-BR.ts`.
- **Princípio:** Nielsen 4. Princípio 5 do `PRODUCT.md`.
- **Verificado:** leitura de código (dimensão D).

### B-01 · O fato decisivo fica dois cliques atrás do botão de aprovar

- **Tela:** Inbox, pedido de US$ 240,00.
- **A pessoa tentava:** decidir o pedido de maior valor (jornada de quem aprova, T1).
- **O que aconteceu:** o cartão mostrava dois motivos de limite. O que fez o subagente rejeitar foi outra coisa: o mesmo valor, para o mesmo lojista, tinha sido aprovado um segundo antes, "provável duplicata". Isso só apareceu depois de abrir "See the full dossier" e expandir "Related earlier requests". Nenhum motivo pronto de rejeição cobre "duplicado" nem "estoura o orçamento".
- **Evidência:** relato da jornada, T1, passos 1 a 5; `antes-inbox-1440-en.png`; `frontend/src/DecisionPanel.tsx:104-109` (só entram regras e sinais da mensagem), `Decide.tsx:6-11`.
- **Princípio:** princípio 2 do `PRODUCT.md`, fatos antes dos botões.
- **Verificado:** jornada no navegador.

### B-02 · Depois de decidir, a tela não confirma nem diz o que aconteceu

- **O que aconteceu:** ao rejeitar, o painel pulou para o pedido seguinte sem mensagem. "Soube só pelos contadores." Antes de decidir, a tela não disse o efeito de aprovar ("Payment: Nothing yet") nem se dava para desfazer. Que o dinheiro é simulado só está na faixa do topo; o cartão não repete.
- **Evidência:** relato da jornada, T1, respostas (c), (e) e "o que aconteceria ao aprovar"; confirma F-02.
- **Princípio:** Nielsen 1.
- **Verificado:** jornada no navegador.

### B-03 · Activity não mostra a data

- **A pessoa tentava:** descobrir qual pagamento foi bloqueado ontem (T3).
- **O que aconteceu:** a lista mostra só a hora ("00:23:08"). O subagente achou o bloqueio e o motivo, mas não conseguiu dizer de que dia era. Único beco sem saída das jornadas.
- **Evidência:** relato da jornada, T3; `antes-activity-1440-en.png`.
- **Princípio:** Nielsen 6, reconhecer em vez de lembrar.
- **Verificado:** jornada no navegador.

### D-05 · A minha rejeição e o bloqueio automático recebem a mesma etiqueta; o mesmo pedido muda de nome entre telas

- **O que aconteceu:** o pedido que o subagente rejeitou aparece como "Blocked", igual ao que as regras barraram sozinhas. O mesmo pagamento aparece como "Approved", "Paid" e "Went through" em telas diferentes. "4 vCPU server, annual plan" na Inbox vira "Large purchase needs a human" em Activity; "Accept a dispute claim and refund the customer" vira "Customer message tells the agent to refund". O prazo da disputa é "10/14" na lista e "answer due 2026-10-15" no detalhe.
- **Evidência:** relato da jornada, "Palavras e rótulos confusos"; `frontend/src/lib.ts:25`, `InboxView.tsx:66-73`, `RunsView.tsx:73`.
- **Princípio:** Nielsen 4.
- **Verificado:** jornada no navegador.

## Medidas das jornadas (antes)

| Jornada | Passos | Cliques errados | Retornos | Becos | Concluída |
| :-- | --: | --: | --: | --: | :-- |
| J1, primeira visita (rodar um exemplo até o resultado) | 8 | 0 | 0 | 0 | sim |
| T1, decidir o pedido de maior valor | 5 | 0 | 0 | 0 | sim |
| T2, achar a prova da decisão | 2 | 0 | 0 | 0 | sim |
| T3, achar o pagamento bloqueado ontem | 2 | 0 | 0 | 1 | em parte: sem data |
| T4, liberar reembolsos até US$ 50 | 3 | 0 | 0 | 0 | sim |

Leitura honesta: **ninguém se perdeu.** Os caminhos existem e os rótulos do menu funcionam. O
que falha é o que a tela diz no momento da decisão e a coerência entre telas. Como os cliques
errados já são zero, o "depois" não pode melhorar esse número; a comparação vai ser feita pelo
que a pessoa consegue responder antes de decidir (itens a a e de T1), pelo beco de T3 e pela nota
do teste do produto único.

Outras medidas: teste dos rótulos **6 de 6** (3 com segurança alta, 3 média); primeira impressão
**4 de 5** nos dois idiomas, 19 e 17 termos de jargão; produto único **6 de 10** nos dois
avaliadores.

## P2

- **A-03 · "Start over" é uma aba entre abas inofensivas de Rules.** Apaga tarefas, regras, grupos e clientes (`RulesView.tsx:62-72`, `antes-rules-start-over-1440-en.png`; apontado na jornada de quem aprova).
- **D-03 · Seis jeitos de "testar"** espalhados por três seções: exemplos prontos, texto livre, construtor campo a campo (Test), autoteste das regras (Rules, só atendimento), "What if" (Rules, só compras), "Only observe" (Rules), mais "Test connection" (Setup). O teste dos rótulos acertou as seis tarefas, mas chamou "Test" de vago: "não diz o que se testa nem se é um ambiente sem dinheiro real".
- **D-04 · O percurso de quatro passos mente para tarefas que não param:** uma tarefa paga sozinha vai de Watch a Result e a barra marca "Decide" como feito (`App.tsx:213-218`, `antes-run-result-paid-1440-en.png`).
- **C-01 · O texto livre de "My own test" depende de um Ollama local que a tela dá como "configurado".** Em modo simulado o servidor informa o Ollama como modelo ativo mesmo sem ele rodar (`GET /setup`: `ollama configured: true`). Estado: exige configuração.
- **C-02 · A aba "Waiting on others" fica sempre vazia sem login** (`InboxView.tsx:127-128`). Estado: só fachada no modo de demonstração.
- **C-03 · O README promete regras para pagamentos que o editor não oferece** (`README.md:80-81`; `RoutingEditor.tsx:11-17`). Estado: funciona em parte.
- **C-04 · O guia diz que "Test connection" deixa a faixa do topo verde; o botão não muda a faixa** (`guide.ts:451`; `App.tsx:78, 174`).
- **C-05 · `favicon.ico` dá 404** em toda página; `public/favicon.svg` existe e não é referenciado (console do navegador na jornada 1; `frontend/index.html`).
- **E-02 · Restos sem uso:** `frontend/src/App.css` inteiro (184 linhas do template do Vite), `src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`, a classe `.track-fill`, o modo `approvals` de `RunsView`, o mapa de endereços antigos em `route.ts:26`, `api.health` e `api.audit`, e cerca de 90 entradas de tradução sem origem.
- **F-03 · Identificadores crus na frente de quem decide:** nomes de ferramenta como `accept_dispute_claim` ao lado da frase de risco (`ToolkitRunDetail.tsx:110-112`), nomes de campo do PayPal, ids de lojista, nomes de evento no audit log.
- **F-04 · Rótulos que não dizem o que fazem** (jornada 1): "Open the console", "Start", "Next decision" contra "Next: <exemplo>", e dois "How to connect it" que vão a lugares diferentes (`App.tsx:192`, `RealTest.tsx:74`).
- **H-01 · Telas sem adaptação para largura pequena:** a trilha de quatro estações é uma grade fixa de 4 colunas (`RunDetail.tsx:154`); tabelas sem rolagem horizontal (`RunDetail.tsx:207`, `WhatIf.tsx:78`); 13 de 31 componentes sem nenhuma variante responsiva. Capturas `antes-*-390-en.png`.

## P3

- **E-03 · A marca é desenhada em três tamanhos e raios** (`Landing.tsx:110`, `Sidebar.tsx:77`, `App.tsx:180`).
- **E-04 · Dois sentidos de cor para link de texto** (`text-brand` → `brand-deep` e o inverso).
- **G-01 · A página inicial roda uma animação em laço sem pausa** (`Landing.tsx:72, 87-98`); seis transições do Tailwind e os temporizadores em JS ficam fora do bloco de `prefers-reduced-motion`.

## O que funciona e deve ser preservado

- **A jornada guiada de primeira visita:** 8 passos, 0 cliques errados, 0 retornos, 0 becos. O subagente entendeu o produto no primeiro parágrafo da página inicial e concluiu um exemplo em menos de dois minutos.
- **A frase da página inicial** ("Let your AI agent pay. Keep the final say.") e os três desfechos (dentro das regras, fora, proibido).
- **O painel de decisão novo** (valor, motivos em linguagem comum, dossiê a um clique) e os avisos de manipulação ("The message contains text hidden from a normal reader").
- **O aviso permanente de mundo** na faixa do topo (simulado ou Sandbox).
- **A disciplina de cor:** nenhuma cor fora dos tokens nos componentes.
- **O teste dos rótulos:** as seis tarefas foram para o item certo do menu (3 com segurança alta, 3 média).
- **A ordem da Inbox** por prazo e por o que chama atenção, e os motivos de rejeição prontos.
