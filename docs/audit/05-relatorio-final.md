# 05. Relatório final

Branch `ux-overhaul`, de `b37be49` a este commit. `main` intocado, nada enviado. Duas das quatro
mudanças planejadas estão fechadas; as outras duas ficaram como propostas.

Galeria de antes e depois: `docs/audit/evidence/index.html`. Todas as telas de antes:
`docs/audit/evidence/fase1-opcoes.html`.

## Veredito sobre as quatro hipóteses

| Hipótese | Veredito |
| :-- | :-- |
| O visual é uma mistura de designs | **Confirmada, e só em parte resolvida.** As escalas foram unificadas; as telas continuam parecendo de famílias diferentes. |
| O propósito e o público não estão claros | **Em parte confirmada, resolvida.** O que é sempre ficou claro; para quem, não. Agora os leitores dizem. |
| O fluxo é contraintuitivo | **Derrubada como navegação, confirmada como decisão, resolvida.** |
| Há funções pela metade | **Em parte confirmada, em parte resolvida.** |

## O que mudou

1. **Uma tecla não aprova mais um pagamento.** Antes, duas teclas `A` aprovavam um reembolso de US$ 185 e um pagamento de US$ 240. Agora não aprovam nada.
2. **Aprovar e rejeitar têm os mesmos dois passos.** O segundo diz o que vai rodar, para quem, quanto, se é simulado ou Sandbox, e que não tem volta.
3. **A tela confirma o que foi feito** e leva à prova. Com aprovação em várias etapas, diz que ainda falta outra.
4. **Possível duplicata aparece no cartão**, sem abrir o dossiê. Dois motivos prontos novos: duplicado e estoura o orçamento.
5. **Um lugar para decidir.** Activity mostra o pedido parado para leitura e aponta para a Inbox.
6. **O console abre sempre na Inbox.** A boas-vindas dentro de "Test" saiu; a primeira visita encontra a explicação na Inbox vazia.
7. **A página inicial diz para quem é** e cita o PayPal.
8. **"Rejected" para a sua rejeição**, "Blocked" só para as regras. O pedido tem o mesmo título na Inbox e em Activity.
9. **Uma escala só** de letra, raio, sombra e peso em todas as telas.
10. **Saíram os restos**: template do Vite, modo morto de Activity, endereços antigos, 103 traduções sem origem.

## Números

| Medida | Antes | Depois |
| :-- | --: | --: |
| Pedidos aprovados por duas teclas `A` | 2 | **0** |
| Primeira impressão, fatos ditos (inglês / português) | 4 / 4 de 5 | **5 / 5** |
| Primeira impressão, termos de jargão (inglês / português) | 19 / 17 | **12 / 12** |
| Jornada de quem aprova: sabia se o dinheiro era de verdade | em parte | **sim** |
| Jornada de quem aprova: sabia o que aconteceria ao aprovar | a tela não diz | **sim** |
| Jornada de quem aprova: sabia se dava para desfazer | a tela não diz | **sim, para aprovar** |
| Jornada de quem aprova: a tela confirmou a decisão | não | **sim** |
| Produto único, nota dos dois avaliadores | 6 e 6 | **6 e 6** |
| Tamanhos de letra distintos | 20 | 5, mais 3 com nome |
| Raios distintos | 11 | 6 (3 em componentes, 3 no CSS) |
| Sombras distintas | 7 | 2 tokens |
| Valores arbitrários do Tailwind | 76 | 21 |
| Controles montados à mão fora de `ui.tsx` | 84 | 74 |
| Linhas em `frontend/src` | 8694 | 8557 |
| Entradas de tradução | 862 | 787 |
| Rotas | 9 | 8 |
| Durações distintas | 26 | 24 |
| Testes de backend | 195 passam | 195 passam |
| Testes de frontend | 36 passam | 40 passam |
| Lint | 5 avisos, 0 erros | 4 avisos, 0 erros |
| Bundle JS | 566 kB | 549 kB |

`git diff --shortstat main...ux-overhaul -- frontend/src`: 44 arquivos, 989 inserções, 1333 remoções.

Achados: 2 P0, 9 P1, 12 P2, 3 P3. Resolvidos: os 2 P0 (A-01, A-02); P1: B-01, B-02, F-01,
F-02, D-01, D-05 (em parte), B-03 (em parte); P2: C-02, C-05, E-02; P3: E-03, E-04.
Adiados: os demais, listados abaixo.

## O que não foi alcançado

- **O produto ainda não parece um só.** A nota do teste do produto único ficou em 6 de 10. Os dois avaliadores continuam apontando Activity (cinco telas), Audit log, Guide e, agora, as telas do percurso de Test com título serifado. Unificar tamanhos não bastou: falta mover essas telas para os mesmos cabeçalhos, abas e cartões. É a mudança `remaining-screens`.
- **O critério "zero campo fora de `ui.tsx`" não foi cumprido**: restam 35 `<input>`, 11 `<select>` e 3 `<textarea>`, quase todos em Rules e Test.
- **O glossário só entrou nas telas da jornada principal.** "task", "run", "test" e "case" continuam nas outras.
- **Durações**: 24 valores no CSS. Ficou para `states-and-access`.
- **As sete cenas do roteiro do vídeo não foram refeitas uma a uma.** As capacidades estão de pé (nada foi removido além da boas-vindas), e o roteiro foi atualizado para os dois passos, mas a regressão cena a cena não foi rodada.
- **Imagens do guia** (`frontend/public/guide/`) mostram as telas de antes.
- **`docs/devpost-draft.md`** não foi atualizado.

## Pendentes, com motivo

| Achado | Motivo |
| :-- | :-- |
| E-01 (em parte), D-03, D-04, A-03, C-03, C-04, F-03, F-04 | São a mudança `remaining-screens`, que não foi começada. Proposta em `openspec/changes/remaining-screens/`. |
| H-01, G-01 | São a mudança `states-and-access`. Proposta em `openspec/changes/states-and-access/`. |
| D-02 | O glossário cobre a jornada principal; o resto entra com cada tela. |
| B-03 | Activity mostra o dia para o que não é de hoje, mas não foi conferido com dados de outro dia: todos os dados de teste são do mesmo dia. Há teste de unidade. |

## Novos problemas vistos na jornada final

- Abrir o endereço de um pedido já decidido (`#console/inbox/<id>`) mostra o próximo pedido pendente, com os botões ativos.
- A minha rejeição ainda está numa região chamada "Blocked payment" para leitor de tela.
- A confirmação de rejeição não repete valor e destinatário.
- A Inbox ordena por prazo e pelo que chama atenção, não por valor.
- "Download proof" deixou a ferramenta de teste numa aba em branco. Não sei se é do app ou da ferramenta.
- "is paid through PayPal" aparece na mesma frase que "Simulated".

## O que foi cortado e como trazer de volta

Na tabela "Registro de cortes" de `04-decisoes.md`. Além dela: a tela de boas-vindas
(`frontend/src/Intro.tsx`) saiu em `4d498fd`, junto com a mudança que a substituiu, e não num
commit só dela. Para trazer de volta: `git checkout 4d498fd^ -- frontend/src/Intro.tsx`, mais a
rota `intro` em `route.ts` e `App.tsx`.

Desfazer uma mudança inteira: `git reset --hard ux/1-cuts` volta ao fim dos cortes;
`git reset --hard bf2b3fb` volta a antes de qualquer alteração no produto.

## Sem interface no backend

Nada novo. `GET /runs/{id}`, `GET /approvals`, `GET /health` e `GET /audit` já não tinham
chamador no console.

## Depende de decisão sua

1. **Fazer ou não as mudanças 3 e 4.** Sem a 3, a queixa de "mistura" continua de pé.
2. **Ollama como modelo "configurado" por padrão** (C-01): comportamento do backend.
3. **Regras para pagamentos no editor** (C-03): terminar a função ou tirar a promessa do README.
4. **`docs/audit/` vai ou não para o `main`.**
5. **Aviso de duplicata**: compara só o valor com o histórico deste servidor. Vale decidir se deve também exigir o mesmo destinatário, o que pede uma mudança no dossiê do backend.

## O que encurtei

- Não rodei `uxaudit` nem `/impeccable critique`.
- As dimensões de estados e de acessibilidade tiveram só leitura de código.
- A revisão independente do diff foi feita uma vez, na mudança 2. Os reparos que ela pediu foram aplicados, e a troca de escalas que veio depois não foi revista por ela.
- A mudança 1 não teve revisão independente.

## O que estes testes não provam

Que uma pessoa de verdade entende e se sente bem usando. Um modelo entende jargão que uma pessoa
não entende. Roteiro de cinco minutos para testar com alguém que nunca viu:

1. Mostre só a página inicial por dez segundos e pergunte: para quem é isto?
2. Peça que abra o console e diga o que faria primeiro.
3. Rode `node docs/audit/evidence/seed.cjs` antes e peça: "há pedidos esperando; decida o maior".
4. Antes de ela confirmar, pergunte: o que vai acontecer quando você clicar? É dinheiro de verdade?
5. Depois, pergunte: como você prova amanhã que foi você quem decidiu isto?

## Como ver

```bash
# na raiz do repositório, em modo simulado, sem tocar nos seus servidores
DATA_DIR=backend/data/audit CORS_ORIGINS='["http://127.0.0.1:5501","http://localhost:5501"]' CONSOLE_URL='http://127.0.0.1:5501/#console' GEMINI_API_KEY= LANGCHAIN_TRACING_V2=false uv run --project backend uvicorn app.main:app --app-dir backend --port 8001
cd frontend && PORT=5501 API_TARGET=http://127.0.0.1:8001 npm run dev -- --host 127.0.0.1
git diff main...ux-overhaul --stat
```

## Adendo: reforma visual das telas restantes (2026-10-07, commits `fe82aea` e `f907540`)

Feita a pedido do dono depois do relatório acima. É a mudança `remaining-screens`, ainda não
arquivada no OpenSpec.

**O que mudou**

- Activity foi refeita no layout da Inbox: mesmo cabeçalho, busca e filtros acima da lista, e os cartões coloridos de resultado viraram cartões brancos com o mesmo estilo de valor.
- Audit log, Test, Rules, Setup e Guide ganharam o cabeçalho das outras telas, com título sem serifa, e começam na mesma margem esquerda.
- Test deixou de ser uma página centralizada com título serifado.
- Acompanhar, decidir e o resultado de um pedido ficam num cartão, sob o mesmo cabeçalho, em vez de soltos numa página branca. O resultado tem um botão principal só.
- "Start over" saiu das abas de Rules e ficou no fim da página.
- Todos os campos de formulário usam um estilo só (`frontend/src/styles.ts`).
- Identificadores crus de ferramenta não aparecem mais ao lado da ação.

**O que o teste do produto único disse**

A nota **não subiu**: 6 e 6 antes; 6 e 6,5 depois da primeira passada; 6 e 6 depois da segunda.
O que mudou foi a lista de telas apontadas como "de outra fase": Activity e a tela de decisão do
percurso saíram dela. Continuam sendo apontados, pelos dois avaliadores, em todas as rodadas:

- o **título serifado no resultado de um pedido** ("Blocked by the rules", "Done, on its own"), que é a decisão do dono na Fase 1 e por isso foi mantido;
- o **Guide**, pela segunda barra de navegação e pelo título sem trecho em azul;
- o **Audit log**, pela tabela crua;
- **Rules**, por formulários sem cartão numa coluna estreita;
- a página inicial, que os dois consideram aceitável por ser página pública.

Leitura: o instrumento parece ter um piso perto de 6 para um app com telas de naturezas
diferentes (lista e detalhe, formulário, tabela, tutorial). Não tenho como provar isso sem outra
régua, então o critério "nenhuma tela apontada pelos dois" segue **não cumprido**.

**Não conferido nesta passada**

- Nenhuma revisão independente do diff.
- Nenhuma jornada refeita por subagente depois destas mudanças.
- Rules, Setup e Guide só foram vistos na folha de miniaturas, não em tamanho real.
- Largura de celular: capturada, não olhada.

Testes: 195 de backend e 40 de frontend passam; lint sem erros; build ok.
