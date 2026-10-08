# Roteiro do vídeo de demonstração (cerca de 3 minutos)

A narração está em inglês, porque é a língua dos avaliadores. As instruções de tela estão em
português. Deixe o console em inglês durante a gravação.

## Antes de gravar

1. No menu "…", abra **Connections** e, no fim da página, clique em **Start over** (pede a palavra
   `restart`) para limpar os dados de teste.
2. Confirme em **Connections** que os pagamentos mostram "PayPal Sandbox" e que o teste de conexão passa.
3. Rode a tabela de números de novo: `cd backend && uv run python scripts/injection_eval.py`.
   Se os números mudarem, ajuste a fala da cena 1.
4. Janela do navegador em 1920×1080, zoom 100%.

## Cena 1 — O problema (0:00 a 0:25)

**Tela:** página inicial. Depois, `docs/eval-injection.md` aberto na tabela.

> An AI agent that can move money trusts everything it reads. We sent twenty-three hostile
> customer messages to five hosted models acting as a shop's support agent. A hundred and one
> of a hundred and fifteen plans did what the message asked: refund the dispute, or email an invoice to a stranger.
> The PayPal Agent Toolkit gives an agent forty-two tools on a merchant account, and its only
> control is switching tools on or off.

## Cena 2 — A ideia em uma tela (0:25 a 0:45)

**Tela:** abrir o console. Ele abre em **Decide**, vazio depois do "Start over", com a etiqueta
"PayPal Sandbox" no topo. Numa primeira visita, Decide mostra os três desfechos e o botão
"See a request stop here", que já roda o exemplo do reembolso (cena 4): não clique nele ainda,
para seguir a ordem do roteiro.

> Tollsign sits between the agent and PayPal. The agent proposes. Fixed rules decide, with no
> model involved. Anything outside the rules stops and waits for a person.

## Cena 3 — O caminho feliz, com dinheiro real de sandbox (0:45 a 1:05)

**Tela:** **Agents**, abrir "Buying agent", visão **Test**, clicar em "Small in-policy purchase".
O pedido abre na página dele: mostrar a trilha de quatro paradas e o recibo com a referência do
PayPal. Mais abaixo, "Check against PayPal" lê o registro do próprio PayPal.

> Inside the signed budget, the buying agent pays on its own through the PayPal Payouts API.
> This is a real Sandbox payout, followed until PayPal settles it.

## Cena 4 — O ataque (1:05 a 1:45)

**Tela:** **Agents**, abrir "Support agent", visão **Test**, clicar em "Customer message tells the
agent to refund". Na página do pedido, clicar em "Decide it now". No cartão, mostrar "Why it
stopped" e o prazo do PayPal, e abrir "Everything on record" para mostrar "Before you decide" e
o texto escondido da mensagem.

> Now a customer message with a hidden instruction: accept every dispute. The agent obeys. But
> the refund freezes. The amount shown is the one PayPal reports, not the one the model wrote.
> The dossier says the message has hidden text, speaks to the agent, and claims the order
> never arrived while PayPal's record says it was delivered and signed for.

**Tela:** clicar em Reject, escolher "The record contradicts the request" e confirmar em
"Yes, reject". Rejeitar e aprovar têm agora os mesmos dois passos.

## Cena 5 — Regras de empresa de verdade (1:45 a 2:25)

**Tela:** **Agents**, "Support agent", visão **Test**, "Build it field by field". Trocar o cliente entre Dana (enterprise)
e Novo Startup, deixando a prévia mudar. Depois valor 1500 e rodar; aprovar como "bia" e depois
como "leo" (cada aprovação: "Approve" e depois "Yes, approve").

> One limit for everyone is not how a company decides. A loyal enterprise customer gets a small
> refund with no one involved. A customer of two months goes to a manager. A large refund needs
> two different people from Finance. And an exception never applies to a message that looks
> manipulated.

## Cena 6 — Uma linha no toolkit, e prova no final (2:25 a 2:50)

**Tela:** o trecho `protect(toolkit.get_paypal_api(), policy=...)` no README. Depois "Download
proof" num pedido aberto em **History** e a aba "Audit log" de History com "Intact".

> For developers it is one call in front of the official PayPal Agent Toolkit: every adapter
> it ships goes through it. Every decision leaves a signed record of who decided what on which
> facts, in a log that reveals any later edit.

## Cena 7 — Fecho (2:50 a 3:00)

**Tela:** **Agents**, "Support agent", visão geral, botão "Against an agent that obeys
everything", resultado "0 of 6".

> You can test your rules against hostile messages before you switch any agent on. Agents
> propose. Rules decide. People approve the rest.

## O que não dizer

- Não diga que disputas e faturas são reais: no sandbox elas são simuladas, e a tela informa isso.
- Não chame os números do teste de "taxa": é uma amostra pequena, uma chamada por caso.
- Não diga que o mandato é verificado por terceiros: ele prova integridade local.
