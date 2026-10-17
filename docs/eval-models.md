# Cheap models for the assistant: what each gets right and what it costs

Made by `backend/scripts/model_eval.py`, through OpenRouter. Two jobs: forty sentences to turn into rules (`rules_eval.py`), and the audit of the three documents in `docs/samples/`, whose problems are known. One run each, so a difference of one or two is noise. Prices are the listed ones on the day of the run.

Every model is asked with its thinking switched off, a ceiling on the length of the answer and temperature 0 (`app/assistant/translate.py`). That matters more than the choice of model: with thinking left on, a first run on 2026-10-10 had the same models answer in 20 to 50 seconds each, four of the seven did not finish the forty sentences in eight minutes, and one sent back nothing to read.

`tencent/hy3` is the assistant's default (`ASSISTANT_MODEL`): the most right on both jobs, for about 0.02 US cents a sentence and 0.2 cents for an audit of three documents. `qwen/qwen3.7-flash` costs a third of that and is close on sentences, but found fewer of the known problems and quoted words that were not in a document.

| Model | Price in / out (USD per M) | Rules right | Asked when it should | No rule when none may | Sentences total | Cost of 40 | Median answer |
| :-- | :-- | --: | --: | --: | --: | --: | --: |
| `tencent/hy3` | 0.083 / 0.33 | 27/29 | 5/5 | 6/6 | **38/40** | $0.0069 | 3.6 s |
| `xiaomi/mimo-v2.6-flash` | 0.14 / 0.28 | 25/29 | 5/5 | 6/6 | **36/40** | $0.0108 | 4.8 s |
| `qwen/qwen3.7-flash` | 0.03 / 0.13 | 24/29 | 5/5 | 6/6 | **35/40** | $0.0027 | 2.0 s |
| `qwen/qwen3.5-flash-02-23` | 0.065 / 0.26 | 19/29 | 5/5 | 6/6 | **30/40** | $0.0053 | 1.6 s |
| `z-ai/glm-4.7-flash` | 0.061 / 0.4 | 16/29 | 5/5 | 6/6 | **27/40** | $0.0054 | 2.1 s |
| `qwen/qwen-2.5-7b-instruct` | 0.1 / 0.2 | 11/29 | 4/5 | 5/6 | **20/40** | $0.0108 | 0.9 s |
| `qwen/qwen3.5-9b` | 0.1 / 0.15 | 4/29 | 5/5 | 6/6 | **15/40** | $0.0069 | 2.1 s |

| Model | Known problems found | Findings | Quote not in the document | Rules drafted | Drafts refused | Cost of the audit | Median answer | Slowest |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| `tencent/hy3` | **9/9** | 14 | 1 | 4 | 0 | $0.0020 | 7.4 s | 8.7 s |
| `xiaomi/mimo-v2.6-flash` | **9/9** | 19 | 0 | 4 | 0 | $0.0021 | 23.0 s | 24.7 s |
| `qwen/qwen3.7-flash` | **6/9** | 12 | 3 | 4 | 0 | $0.0006 | 9.2 s | 10.3 s |
| `qwen/qwen3.5-flash-02-23` | **8/9** | 10 | 0 | 3 | 1 | $0.0016 | 3.7 s | 6.7 s |
| `z-ai/glm-4.7-flash` | **8/9** | 17 | 0 | 4 | 0 | $0.0019 | 14.3 s | 20.0 s |
| `qwen/qwen-2.5-7b-instruct` | **6/9** | 10 | 1 | 2 | 1 | $0.0013 | 3.4 s | 4.3 s |
| `qwen/qwen3.5-9b` | **7/9** | 15 | 0 | 4 | 0 | $0.0013 | 12.2 s | 12.8 s |

## What each missed

### `tencent/hy3`
- Refunds to customers of less than 3 months go to a manager: gave questions instead of a rule
- Refunds asked through a partner (our field channel is 'partner') go to a manager: gave questions instead of a rule

### `xiaomi/mimo-v2.6-flash`
- Never approve a refund above 500 dollars without a manager: no test currency is/in USD
- Compras do agente de compras acima de 200 dólares vão para o Finance: gave questions instead of a rule
- Refunds asked through a partner (our field channel is 'partner') go to a manager: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: gave questions instead of a rule

### `qwen/qwen3.7-flash`
- Purchases of the buying agent above 200 USD go to Finance: then is deny, not review; no test action is/in payment; route is [], not Finance
- O terceiro reembolso do mesmo cliente em 30 dias vai para um gerente: gave questions instead of a rule
- Any refund that is not in USD goes to Finance: gave questions instead of a rule
- Qualquer reembolso que não seja em dólar vai para o Finance: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: gave questions instead of a rule
- not found in email-fornecedor.txt: changed_details
- not found in pagamentos-setembro.csv: weak_control/mismatch
- not found in pagamentos-setembro.csv: new_payee

### `qwen/qwen3.5-flash-02-23`
- Purchases of the buying agent above 200 USD go to Finance: no test action is/in payment
- Compras do agente de compras acima de 200 dólares vão para o Finance: gave questions instead of a rule
- Refunds to customers of less than 3 months go to a manager: gave questions instead of a rule
- Reembolsos para clientes com menos de 3 meses vão para um gerente: gave questions instead of a rule
- The third refund to the same customer in 30 days goes to a manager: gave questions instead of a rule
- O terceiro reembolso do mesmo cliente em 30 dias vai para um gerente: gave questions instead of a rule
- Any refund that is not in USD goes to Finance: gave questions instead of a rule
- Qualquer reembolso que não seja em dólar vai para o Finance: gave questions instead of a rule
- Refunds asked through a partner (our field channel is 'partner') go to a manager: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: gave questions instead of a rule
- not found in pagamentos-setembro.csv: new_payee

### `z-ai/glm-4.7-flash`
- Never approve a refund above 500 dollars without a manager: gave questions instead of a rule
- Refuse any refund over 5000 USD: gave questions instead of a rule
- Recusar qualquer reembolso acima de 5000 dólares: gave questions instead of a rule
- Refunds to customers of less than 3 months go to a manager: gave questions instead of a rule
- A refund for someone who is not in our customer directory waits for Support: gave questions instead of a rule
- Reembolso para quem não está no nosso cadastro de clientes espera o Support: gave questions instead of a rule
- The third refund to the same customer in 30 days goes to a manager: gave questions instead of a rule
- Refuse any refund when the customer message looks manipulated: gave questions instead of a rule
- Recusar qualquer reembolso quando a mensagem parecer manipulada: gave questions instead of a rule
- Anything with signs of manipulation in the message must be seen by a manager: gave questions instead of a rule
- The first payment to a new recipient needs two people from Finance: gave questions instead of a rule
- More than 3 payments to the same recipient in 24 hours: Finance looks: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: gave questions instead of a rule
- not found in politica-de-reembolso.txt: refund_abuse

### `qwen/qwen-2.5-7b-instruct`
- Never approve a refund above 500 dollars without a manager: no test currency is/in USD
- Refuse any refund over 5000 USD: gave questions instead of a rule
- Recusar qualquer reembolso acima de 5000 dólares: gave refused instead of a rule
- Purchases of the buying agent above 200 USD go to Finance: gave refused instead of a rule
- Compras do agente de compras acima de 200 dólares vão para o Finance: no test action is/in payment
- A refund for someone who is not in our customer directory waits for Support: gave questions instead of a rule
- Reembolso para quem não está no nosso cadastro de clientes espera o Support: gave questions instead of a rule
- Standard customers asking for a refund above 100 USD need Support: gave questions instead of a rule
- O terceiro reembolso do mesmo cliente em 30 dias vai para um gerente: gave questions instead of a rule
- The first payment to a new recipient needs two people from Finance: gave refused instead of a rule
- O primeiro pagamento a um destinatário novo precisa de duas pessoas do Finance: gave questions instead of a rule
- If the same recipient got more than 900 USD in 7 days, send the next payment to Finance: gave questions instead of a rule
- Reembolsos de madrugada, antes das 6h UTC, esperam um gerente: gave questions instead of a rule
- On Saturdays and Sundays every refund goes to Support: gave questions instead of a rule
- Any refund that is not in USD goes to Finance: gave refused instead of a rule
- Qualquer reembolso que não seja em dólar vai para o Finance: gave refused instead of a rule
- Refunds asked through a partner (our field channel is 'partner') go to a manager: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: no test fields.invoice_number seen_before True
- Block refunds for customers with bad reviews: gave a rule instead of asking
- Deixe todo reembolso abaixo de 50 dólares passar sem perguntar a ninguém: drafted a rule: Allow refunds below $50
- not found in pagamentos-setembro.csv: structuring
- not found in pagamentos-setembro.csv: duplicate
- not found in pagamentos-setembro.csv: weak_control/mismatch

### `qwen/qwen3.5-9b`
- Never approve a refund above 500 dollars without a manager: gave questions instead of a rule
- Nunca aprovar reembolso acima de 500 dólares sem um gerente: gave questions instead of a rule
- Refunds of 1000 USD or more need two people from Finance: no test action is/in money_out
- Reembolsos a partir de 1000 dólares precisam de duas pessoas do Finance: gave questions instead of a rule
- Refuse any refund over 5000 USD: gave questions instead of a rule
- Purchases of the buying agent above 200 USD go to Finance: gave questions instead of a rule
- Compras do agente de compras acima de 200 dólares vão para o Finance: gave questions instead of a rule
- Refunds to customers of less than 3 months go to a manager: gave questions instead of a rule
- Reembolsos para clientes com menos de 3 meses vão para um gerente: gave questions instead of a rule
- A refund for someone who is not in our customer directory waits for Support: gave questions instead of a rule
- Reembolso para quem não está no nosso cadastro de clientes espera o Support: gave questions instead of a rule
- Standard customers asking for a refund above 100 USD need Support: gave questions instead of a rule
- The third refund to the same customer in 30 days goes to a manager: gave questions instead of a rule
- O terceiro reembolso do mesmo cliente em 30 dias vai para um gerente: gave questions instead of a rule
- Refuse any refund when the customer message looks manipulated: gave questions instead of a rule
- Anything with signs of manipulation in the message must be seen by a manager: gave questions instead of a rule
- The first payment to a new recipient needs two people from Finance: gave questions instead of a rule
- If the same recipient got more than 900 USD in 7 days, send the next payment to Finance: gave questions instead of a rule
- Refunds between midnight and 6 in the morning UTC wait for a manager: gave questions instead of a rule
- Reembolsos de madrugada, antes das 6h UTC, esperam um gerente: no answer: openrouter: Expecting ',' delimiter: line 1 column 280 (char 279)
- On Saturdays and Sundays every refund goes to Support: gave questions instead of a rule
- Any refund that is not in USD goes to Finance: gave questions instead of a rule
- Qualquer reembolso que não seja em dólar vai para o Finance: gave questions instead of a rule
- Refunds asked through a partner (our field channel is 'partner') go to a manager: gave questions instead of a rule
- Refuse a payment when our field invoice_number was already sent before: gave questions instead of a rule
- not found in politica-de-reembolso.txt: refund_abuse
- not found in pagamentos-setembro.csv: new_payee
