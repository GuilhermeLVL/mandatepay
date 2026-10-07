# 03. Diagnóstico

Leitura de dez minutos. Os achados estão em `02-achados.md`; a evidência, em `evidence/`.

## Veredito sobre as suas quatro hipóteses

| Hipótese | Veredito | Evidência |
| :-- | :-- | :-- |
| 1. O visual é uma mistura de designs sobrepostos | **Confirmada** | Dois avaliadores sem contexto deram 6 de 10 para "parece um produto só" e apontaram, sem combinar, as mesmas telas como de outra fase: Activity, Audit log, Guide e a página inicial. Três sistemas de título, quatro de abas, dois botões principais, quatro tamanhos para o mesmo valor em dinheiro (E-01). |
| 2. O propósito e o público não estão claros | **Em parte** | O que o produto é chega em um parágrafo: dois leitores sem contexto acertaram. **Para quem é**, nenhum soube dizer, e nenhuma tela diz (F-01). |
| 3. O fluxo é contraintuitivo | **Derrubada como navegação, confirmada como decisão** | Em cinco jornadas, zero cliques errados e zero retornos; os seis rótulos do menu levaram ao lugar certo. O que falha é o momento de decidir: o fato decisivo fica atrás de dois cliques (B-01), a tela não diz o que vai acontecer (B-02, F-02), e o mesmo pedido existe em três telas (D-01). |
| 4. Há funções pela metade | **Em parte** | Nada quebrado e nenhum erro no console em 71 capturas. Há promessas sem tela (C-03), uma aba que nunca enche (C-02), um guia que descreve o que não acontece (C-04), e Activity sem data (B-03). |

## O que eu não esperava: o problema mais grave não estava na sua lista

**Uma tecla aprova um pagamento.** Com a Inbox aberta, apertar `A` aprova o primeiro pedido, a
lista passa sozinha para o seguinte e outro `A` aprova esse também. Em cinco segundos, dois
toques liberaram um reembolso de US$ 185 que a própria tela marcava como mensagem com texto
escondido, e um pagamento de US$ 240. Sem confirmação e sem desfazer (A-01). Somado a isso,
aprovar custa um clique e rejeitar custa três (A-02). Num produto que existe para segurar
dinheiro, o caminho de menor atrito é pagar.

## Causas, em ordem de impacto

### Causa 1. O console nunca escolheu a quem serve

- **Explica:** F-01, D-01, D-03, D-04, F-04, a boas-vindas dentro de "Test", duas cascas convivendo (guiada e de trabalho).
- **Não explica:** A-01, nem a variedade de tamanhos e raios.
- **Rival considerada:** "é só falta de acabamento visual". Descartada: as duas cascas têm, cada uma, acabamento coerente por dentro; o que destoa é uma estar dentro da outra.
- **Se estivesse errada, eu veria:** leitores sem contexto dizendo o público certo; uma única tela para cada pedido.
- **De onde veio:** às 18h52 o console virou percurso guiado (para quem vê uma vez); às 22h11 virou caixa de entrada (para quem trabalha). A segunda não substituiu a primeira.

### Causa 2. A decisão foi desenhada como demonstração, não como ato com consequência

- **Explica:** A-01, A-02, B-01, B-02, F-02.
- **Não explica:** a incoerência visual.
- **Rival considerada:** "os atalhos são um recurso para usuário avançado". Seria verdade se houvesse confirmação ou desfazer; não há, e a lista anda sozinha.
- **Se estivesse errada, eu veria:** o efeito de aprovar escrito no cartão, e simetria entre aprovar e rejeitar.
- **De onde veio:** o painel nasceu no percurso guiado, onde aprovar um exemplo não tem custo. Foi levado para a Inbox como estava.

### Causa 3. Cada reforma acrescentou e nenhuma removeu

- **Explica:** E-01, E-02, D-01 (os cartões antigos em Activity), o modo `approvals` morto, as 95 entradas de tradução sem origem, `App.css`.
- **Não explica:** F-01, A-01.
- **Rival considerada:** a sua, que é esta mesma. Confirmada, mas ela é a terceira causa, não a primeira: remover os restos sem escolher o público deixaria duas cascas limpas.
- **Se estivesse errada, eu veria:** telas antigas e novas com o mesmo conjunto de componentes.

### Causa 4. O sistema de design só existe para cor e fonte

- **Explica:** 20 tamanhos de letra, 11 raios, 7 sombras, 26 durações, 84 controles montados à mão; cinco definições locais de campo de formulário.
- **Não explica:** nada de fluxo.
- **Rival considerada:** "falta disciplina, não sistema". A disciplina de cor é total (zero cor fora de token), justamente onde há token. Onde não há, cada tela decidiu sozinha.
- **Se estivesse errada, eu veria:** variedade de cor igual à de tamanho.

### Causa 5. Uma coisa, vários nomes

- **Explica:** D-02, D-05, F-03, e parte de F-01.
- **Rival considerada:** "é efeito da tradução". Não: os seis nomes da unidade de trabalho estão no inglês de origem.

### As duas rivais gerais que o brief mandou considerar

- **"O problema é de escopo do produto, não de interface."** Em parte verdade, e virou a causa 1: três públicos e dois agentes numa tela só. A sua resposta na Fase 1 resolve o público. Os dois agentes ficam (nível de corte b), mas passam a ser uma informação do pedido, não uma divisão da navegação.
- **"O app está organizado em torno do próprio mecanismo (Choose, Watch, Decide, Result)."** Verdade para a seção Test e para o percurso de quatro passos. Para quem aprova, o mecanismo não é a tarefa. O percurso vira uma demonstração, e deixa de ser uma casca.

## Os dez problemas mais graves

1. A-01: uma tecla aprova, sem confirmação (P0).
2. A-02: aprovar é mais fácil que rejeitar (P0).
3. B-01: o fato decisivo fica escondido no dossiê (P1).
4. F-02 e B-02: a tela não diz o que vai acontecer nem o que aconteceu (P1).
5. D-01: o mesmo pedido em três telas, com dois jeitos de decidir (P1).
6. F-01: ninguém sabe para quem é, e o console abre dentro de "Test" (P1).
7. E-01: três sistemas de título, quatro de abas, dois botões principais (P1).
8. D-02 e D-05: seis nomes para a mesma coisa; "Blocked" para duas coisas (P1).
9. B-03: Activity sem data (P1).
10. A-03: "Start over" como aba comum (P2).

## Placar do mapa preliminar

Dos 24 itens do mapa que conferi: **19 confirmados**, **4 alterados** (a decisão está em três
componentes, não dois; a faixa do topo fica verde, o que não funciona é o botão; "Start over"
apaga, não arquiva; as entradas órfãs são 95, não 90), **1 derrubado** (o fluxo "não intuitivo":
as jornadas não se perderam). O mapa não previu o achado mais grave, A-01.

## O que funciona e deve ser preservado

- A frase da página inicial e os três desfechos.
- A jornada guiada de primeira visita: 8 passos, nenhum erro.
- O painel de decisão novo, os motivos em linguagem comum e os sinais de manipulação.
- O aviso permanente de mundo (simulado ou Sandbox).
- A disciplina de cor e a paleta.
- Os rótulos do menu: seis tarefas, seis acertos.
- A ordem da Inbox e os motivos prontos de rejeição.

## O que encurtei na auditoria

Para proteger a implementação, como o brief manda: não rodei o `uxaudit` (30 a 60 minutos e uns
20 subagentes; o MCP do Chrome DevTools estava travado por outro Chrome e a memória livre era de
1,7 GB) nem o `/impeccable critique`. O papel deles, um olhar independente só por imagem, foi
feito pelos testes da primeira impressão e do produto único. As dimensões G (estados) e H
(acessibilidade) receberam só leitura de código e as capturas em 390 px; entram na quarta
mudança.
