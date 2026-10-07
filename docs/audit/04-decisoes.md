# 04. Decisões

Nenhuma divergência com as suas respostas da Fase 1: o diagnóstico apoia "quem aprova +
demonstração", cortes no nível (b), serifa só nos momentos e telas mais arejadas.

## Da causa à mudança

| Causa-raiz | Decisão | Mudança do OpenSpec | Cenário que prova no navegador | Achados que somem |
| :-- | :-- | :-- | :-- | :-- |
| 3. Cada reforma acrescentou e nenhuma removeu | Remover tudo o que não tem uso, antes de construir | `cut-and-merge` | A busca por órfãos dá zero; o placar cai; todas as telas continuam abrindo | E-02, C-05 |
| 1. O console nunca escolheu a quem serve | O console é de quem aprova: abre sempre na Inbox; a boas-vindas deixa de ser uma tela dentro de Test e vira o estado de primeira visita da Inbox | `main-journey` | Primeira visita: "Open the console" cai na Inbox, que explica em três linhas o que é e oferece rodar um exemplo | F-01, F-04 |
| 2. A decisão é demonstração, não ato | Um só painel de decisão; aprovar e rejeitar têm os mesmos dois passos; o segundo passo diz o que vai acontecer, em que mundo, e que não tem volta; as teclas só abrem o passo; depois de decidir a tela confirma | `main-journey` | Apertar `A` duas vezes não aprova nada; o texto de confirmação cita valor, destinatário e "Simulated" | A-01, A-02, B-02, F-02 |
| 2. (continuação) | O que pesa na decisão sobe para o cartão: pedido igual aprovado há pouco, e os motivos prontos ganham "duplicado" e "estoura o orçamento" | `main-journey` | O pedido de US$ 240 mostra "The same amount was approved for this merchant a moment ago" sem abrir o dossiê | B-01 |
| 1. e 3. | Um pedido, um lugar para decidir: Activity mostra o pedido parado só para leitura, com o caminho para a Inbox; os cartões antigos de aprovação saem | `main-journey` | Em Activity, um pedido parado não tem botão de aprovar | D-01 |
| 5. Uma coisa, vários nomes | Glossário abaixo; "Blocked" só para as regras, "Rejected" para a pessoa; o pedido tem o mesmo título na Inbox e em Activity; Activity mostra a data | `main-journey` | O pedido rejeitado aparece como "Rejected"; a lista mostra "Oct 6" em itens de outro dia | D-02 (em parte), D-05, B-03 |
| 4. O sistema de design só cobre cor e fonte | Escalas fechadas no `DESIGN.md`; primitivos de campo, abas, link e cabeçalho de página nascem com as telas da jornada principal | `main-journey`, depois `remaining-screens` | Zero valor arbitrário de letra, raio, sombra e duração nas telas migradas | E-01, E-03, E-04 |
| 1. e 4. | As telas que sobraram (Test, Rules, Setup, Guide, Activity, Audit) recebem o mesmo cabeçalho, as mesmas abas e os mesmos campos; "Start over" sai das abas | `remaining-screens` | Teste do produto único sem tela apontada pelos dois avaliadores | E-01, D-03, D-04, A-03, C-02, C-03, C-04, F-03 |
| — | Estados, teclado, contraste, largura pequena, movimento | `states-and-access` | Jornada principal só pelo teclado; 390 px sem rolagem horizontal | H-01, G-01 |

## Jornada principal de quem aprova

1. **Chega** pela página inicial ou por um link. *O que é isto e é para mim?* A página diz: para quem responde pelo dinheiro de um negócio que usa agentes de IA no PayPal.
2. **Abre o console** e cai na **Inbox**. *Tem algo esperando por mim?* Se não tem e é a primeira visita, a Inbox explica os três desfechos e oferece um exemplo.
3. **Abre um pedido.** *O que o agente quer fazer, com quanto, para quem, e por que parou?* Valor, ação, destinatário, motivos, e o que chama atenção, no cartão.
4. **Escolhe aprovar ou rejeitar.** *O que acontece se eu confirmar?* O segundo passo diz o efeito, o mundo (simulado ou Sandbox) e que não tem volta.
5. **Confirma.** *Deu certo?* A tela diz o que foi feito e oferece a prova.
6. **Segue** para o próximo pedido, ou vai a Activity ver o que já passou, com data.

## Mapa de telas

| Tela hoje | Decisão | Motivo |
| :-- | :-- | :-- |
| Página inicial | Fica | Protegida; ganha a frase de para quem é e a palavra PayPal |
| Boas-vindas (`#console/intro`) | **Funde-se** na Inbox, como estado de primeira visita | F-01: abria dentro de "Test"; duplicava a página inicial |
| Inbox | Fica; é a abertura, sempre | Tarefa principal |
| Aba "Waiting on others" | Só aparece com login ligado | C-02: sempre vazia sem login |
| Test (exemplos, My own test, construtor) | Fica | Cenas 3, 4 e 5 do roteiro |
| Tarefa em quatro passos (`#console/run/<id>`) | Fica como a demonstração; usa o mesmo painel de decisão | Cena 4 do roteiro |
| Activity | Fica; pedido parado vira leitura | D-01 |
| Cartões antigos de aprovação com botões (`ApprovalSlip`, `ActionApproval` em modo de decisão) | **Saem** | D-01, E-01 |
| Audit log | Fica (cena 6); cabeçalho igual ao das outras telas na mudança 3 | E-01 |
| Rules, Setup, Guide | Ficam; cabeçalho, abas e campos unificados na mudança 3 | Nível de corte (b) |
| "Start over" | Sai das abas e vira ação com confirmação no fim de Rules | A-03; continua onde o roteiro a procura |
| Modo `approvals` de `RunsView`, endereços antigos, `App.css`, assets do template, 95 entradas de tradução | **Saem** | E-02 |

## Glossário

| Conceito | Inglês | Português | Espanhol | Não usar |
| :-- | :-- | :-- | :-- | :-- |
| O que um agente pede e as regras julgam | request | pedido | solicitud | task, run, case (na interface de quem aprova) |
| Um pedido de exemplo, pronto | example | exemplo | ejemplo | ready-made task |
| Ordem de pagamento do PayPal | PayPal order | ordem do PayPal | orden de PayPal | "pedido" para isto |
| Encomenda do cliente | the customer's order | a encomenda do cliente | el pedido del cliente | — |
| Parado pela pessoa | Rejected | Rejeitado | Rechazado | Blocked |
| Barrado pelas regras | Blocked | Bloqueado | Bloqueado | denied, forbidden (como estado) |
| Passou sem perguntar | Paid / Done, "went through on its own" | Pago / Feito | Pagado / Hecho | inside policy |
| Esperando uma pessoa | Waiting for you | Esperando você | Te espera | frozen, paused |
| Limites assinados do agente que compra | budget | orçamento | presupuesto | mandate (fora do nome do produto) |
| Quem decide | you / approver | você / aprovador | tú / aprobador | operator, human |

O glossário entra tela a tela, quando cada uma é migrada. Termos proibidos para a busca final,
nas telas migradas: `frozen`, `operator` como nome exibido, `Blocked` para rejeição.

## Sistema de design

Em `DESIGN.md`. Resumo: uma casca (barra lateral e faixa de mundo), sans para trabalhar e serifa
só na página inicial e no resultado de um pedido, seis tamanhos de letra, três raios, duas
sombras, três durações, um botão principal por tela.

## Funções incompletas

| Função | Decisão |
| :-- | :-- |
| Regras para pagamentos que o README promete e o editor não tem (C-03) | Corrigir o README para descrever o que existe; registrar a promessa retirada. Fora da jornada principal e maior que uma tarefa. |
| "Waiting on others" sem login (C-02) | Esconder não: a aba só é montada quando há login, que é quando tem conteúdo. |
| Guia dizendo que a faixa fica verde ao testar a conexão (C-04) | Corrigir o texto do guia. |
| Texto livre com Ollama dado como configurado (C-01) | Depende de decisão sua: é comportamento do backend (`llm_provider` padrão). Vai para a lista final. |
| Favicon (C-05) | Terminar: ligar o `favicon.svg` que já existe. |

## Registro de cortes

Preenchido conforme cada corte é commitado. Para trazer algo de volta:
`git checkout <hash>^ -- <caminhos>`.

| Corte | Commit | Caminhos |
| :-- | :-- | :-- |
| Restos do template do Vite | `b79899e` | `frontend/src/App.css`, `frontend/src/assets/`, `frontend/public/icons.svg`, `frontend/README.md` |
| Modo `approvals` de Activity, endereços antigos, `api.health`, `api.audit`, `pipelineProgress`, `.track-fill` | `f450ae4` | `frontend/src/RunsView.tsx`, `route.ts`, `api.ts`, `lib.ts`, `index.css` |
| 92 entradas de tradução sem origem | `98e016c` | `frontend/src/i18n/pt-BR.ts`, `es.ts` |
