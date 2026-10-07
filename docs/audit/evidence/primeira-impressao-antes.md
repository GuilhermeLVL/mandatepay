# Teste da primeira impressão: antes (2026-10-07)

Dois subagentes do tipo Explore, um por idioma, cada um com duas imagens de nome neutro. Os dois
declararam não ter recebido `CLAUDE.md` nem descrição do projeto. Vazamento registrado: o caminho
da pasta de trabalho, que o ambiente informa, termina em `HackTon\mandatepay`, então o nome do
produto e a palavra "hackathon" chegaram a eles. Nenhum dos dois soube o que o produto faz por
esse caminho. O teste vale, com essa ressalva.

## Nota

| Fato do gabarito | Inglês | Português |
| :-- | :-- | :-- |
| 1. O que é | dito | dito |
| 2. Para quem | **não**: "sugere um negócio ou desenvolvedor, mas a tela não diz isso" | **não**: "quem tem um agente de IA", "aparentemente um público técnico" |
| 3. O que a pessoa faz | dito (decide o que parou, ajusta regras) | dito |
| 4. O que acontece ao aprovar | dito, mas como inferência: "isso não está escrito em lugar nenhum" | dito, como inferência: "a tela não diz isso explicitamente" |
| 5. O dinheiro é de verdade | dito, pelos dois avisos da segunda tela | dito, idem |
| **Nota** | **4 de 5** | **4 de 5** |
| Termos apontados como jargão | 19 | 17 |

Como previsto, um modelo reconstrói o produto pelo título. O que o teste mede de útil é o que
ficou sem resposta.

## O que os dois não conseguiram responder (texto deles, resumido)

- **Para quem é.** Nenhuma das duas telas diz. Um leu "negócio ou desenvolvedor", o outro "público técnico".
- **Quem é o agente e como ele se liga ao produto.** "É um que eu já tenho, um que o MandatePay fornece, ou qualquer um?"
- **"O orçamento que você assinou".** Assinou onde, como? Assinatura digital, contrato, um clique?
- **"Adulterado" (tampered).** Por quem, como se detecta? A segunda tela troca por "Proibido" (Forbidden) e não fica claro se é a mesma coisa.
- **PayPal** só aparece na segunda tela. A página inicial não cita.
- **"Abrir o console" cai em "Testar"**, numa tela de boas-vindas, e não na Caixa de entrada, que é o primeiro item do menu. "Fiquei sem saber se estou num tutorial, numa demo ou no produto real."
- **"Este servidor"** parece linguagem de quem instalou o software. É serviço hospedado ou algo que eu rodo?
- **Dois botões parecidos**: "Como conectar" (topo) e "Conectar as minhas contas" (embaixo).
- **O que "Começar" faz** e o que é o "um minuto".
- **Como sou avisado** quando o agente para, e o que acontece se eu não responder.
- **A página inicial não avisa que o valor de US$ 12,00 é ilustração.** O selo diz "Verificando" enquanto a etapa final diz "Pagando".
- **O que acontece depois de aprovar** não está escrito em nenhuma das duas telas.
- Preço, quem está por trás, se há login: nada.

## Termos apontados como jargão (união das duas listas)

"MandatePay" (mandate nunca é explicado); "AI agent" / "Agents propose."; "the console"; "the budget
you signed" / "A signed budget"; "Anything tampered with never leaves."; "10,000 API credits";
"Checking"; "Every rule passed"; "fixed rules answer"; "The agent never touches PayPal directly.";
"the agent that buys" / "the agent that answers customers" (dois agentes nunca apresentados);
"Simulated: nothing leaves this server."; "This server"; "How to connect it"; "Connect my own
accounts"; "no account or key is needed"; "The agent freezes and asks you."; "Forbidden";
"Inbox", "Test", "Setup", "Rules" como rótulos sem descrição; "sua conta PayPal".

## O que cada um esperava do menu

Os dois acertaram Inbox, Activity, Rules, Setup e Guide. Os dois estranharam "Test": esperavam um
ambiente de simulação, mas é a tela de boas-vindas que abre selecionada nele.
