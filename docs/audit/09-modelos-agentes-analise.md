# Modelos, agentes prontos e análise: o conceito

Este documento reúne a pesquisa e o desenho de três coisas: a biblioteca de modelos de regra,
os agentes prontos e as telas de análise do histórico. Ele diz o que já está no app, o que
falta e o que ficou de fora de propósito.

## Como ler as fontes

A pesquisa foi feita com busca na web. Duas ferramentas de busca falharam durante o
levantamento, então parte das fontes foi lida só pelo resumo do resultado. As marcas:

- **[P]** a página ou o PDF original foi lido.
- **[S]** o dado vem do resumo de busca da página citada. Confira antes de publicar.
- **[M]** fórmula ou método de livro, citado de memória, sem conferir capítulo.
- **[U]** não verificado, ou inferência de desenho sem fonte.

Regra que segui no app: **nenhum número de lei, de bandeira ou de pesquisa aparece em tela
como fato.** Onde um modelo depende de um valor (o teto de reembolso, as horas para cancelar
a nota), o modelo traz um valor de exemplo que você troca.

## 1. Biblioteca de modelos

### O que mudou no app

- 52 modelos em seis áreas, com filtro por área e busca (`frontend/src/templates.ts`).
- O título de cada modelo é a dor, nas palavras de quem a sente. O texto diz o que a regra faz.
- Cada cartão mostra o resultado (precisa de aprovação, nunca permitido), se pede duas pessoas
  e **quais campos o agente precisa enviar** para a regra funcionar.
- Uma regra criada de um modelo começa em "Só observando": ela registra o que faria e não
  decide nada até você mudar o estado para "Ativa".
- Um modelo pode ser um conjunto ("escada de alçadas"): entra de uma vez, todas observando.
- O motor passou a comparar um campo seu como número (`fields.discount_pct` acima de 20).
- O motor passou a ler histórico: se é a primeira vez que o dinheiro vai para um destinatário,
  quantos pagamentos e quanto dinheiro ele recebeu em 24 horas, 7 e 30 dias, e se o valor de
  um campo seu (número da fatura, do recibo, do pedido) já veio em outro pedido no último ano.

### Três cuidados de desenho

1. **Um agente não escapa de uma regra ficando calado.** Um teste sobre um campo que o
   pedido não traz é falso. Por isso os modelos que dependem de uma confirmação são escritos
   ao contrário: "pare, a menos que o campo diga sim". Exemplo: o pagamento espera uma pessoa
   a menos que `receipt_confirmed` seja `yes`; se o agente omitir o campo, para do mesmo jeito.
2. **O que o agente diz de si mesmo nunca libera nada.** Regra "passa sozinho" não pode testar
   campos seus. Os modelos só param ou bloqueiam.
3. **Horas e dias são em UTC.** Os modelos de horário avisam isso no texto.

Outros limites conhecidos estão em `docs/security.md`, em "Known limits": variar a grafia do
destinatário zera os contadores dele, variar um valor (`INV 7` e `INV-7`) escapa do "já foi
enviado antes", e uma chave sem agente amarrado pode enviar como qualquer agente registrado.

Limite que permanece: os modelos que usam `fields.kind` (fatura, comissão, baixa de dívida)
dependem de o agente dizer o tipo do pedido. Um agente que omite `kind` não cai nessas regras.
Isso se resolve na etapa dos agentes prontos, quando o tipo passa a vir da chave do agente e
não do que ele escreve.

### Catálogo por área

Cada linha: a dor, a regra do modelo, os campos que o agente envia e a fonte da dor.

#### Atendimento e reembolsos

| Dor | Regra | Campos | Fonte |
| :-- | :-- | :-- | :-- |
| O agente devolveu dinheiro demais | reembolso a partir de um valor → pessoa | nenhum | alçadas por valor são prática comum [S] |
| O mesmo cliente pede reembolso toda semana | 3 ou mais reembolsos em 30 dias → pessoa | nenhum | Appriss Retail 2024: 15,14% das devoluções são fraude ou abuso [P] |
| A mensagem do cliente deu ordens ao agente | mensagem com sinais de manipulação → pessoa | nenhum | [U] próprio do produto |
| Reembolso para quem não conhecemos | cliente fora do cadastro → pessoa | nenhum | Merchant Risk Council: abuso de reembolso é a fraude mais comum [S] |
| Cliente novo é olhado mais de perto | até 3 meses de cliente → pessoa | nenhum | idem |
| Reembolsamos e ainda perdemos a disputa | reembolso com disputa aberta → bloqueia | `dispute_open` | guia de chargeback da Mastercard: não reter o valor duas vezes [P] |
| "Não chegou", mas o rastreio diz entregue | item não recebido + entregue → pessoa | `reason`, `delivery_status` | ajuda do PayPal sobre "item não recebido" [P] |
| O dinheiro voltou antes do produto | devolução exigida e não recebida → pessoa | `return_required`, `return_received` | Appriss: caixa vazia é o principal sinal de fraude online [P] |
| O agente distribui reembolso de cortesia | motivo "cortesia" → pessoa | `reason` | [S] |
| Reembolsos saem quando ninguém olha | noite e fim de semana → pessoa | nenhum | [U] prática comum |
| Reembolso maior do que foi pago | acima do pagamento original → bloqueia | `over_original` | guia da Mastercard [P] |
| Ninguém sabe quem aprova qual reembolso | escada: 100 a 500 uma pessoa, de 500 duas | nenhum | [S] |

#### Compras e contas a pagar

| Dor | Regra | Campos | Fonte |
| :-- | :-- | :-- | :-- |
| Pagamos por algo que ninguém pediu | sem número de pedido de compra → pessoa | `po_number` | conferência em três vias (pedido, recebimento, fatura) [S] |
| Pagamos antes de a mercadoria chegar | recebimento não confirmado → pessoa | `receipt_confirmed` | idem |
| Os dados bancários do fornecedor mudaram por e-mail | dados alterados há pouco → duas pessoas | `bank_changed` | FBI IC3 2024: US$ 2,77 bi perdidos nesse golpe [S]; AFP 2024 [S] |
| Valores caem logo abaixo do limite | faixa logo abaixo do limite → pessoa | nenhum | ISACA sobre a lei de Benford [S] |
| Compram fora dos fornecedores aprovados | fornecedor fora da lista → compras | `approved_vendor` | Hackett, via terceiros: 29% do gasto indireto fora de contrato [S] |
| Sai dinheiro para coisas que nunca compramos | categoria proibida → bloqueia | `category` | controles de categoria do Ramp e do Brex [S] |
| Assinaturas se acumulam | primeiro pagamento de algo recorrente → pessoa | `recurring`, `first_purchase` | Zylo 2025 [S] |
| Compras grandes precisam de duas pessoas | compra a partir de um valor → duas pessoas | nenhum | ACFE 2024: 32% das fraudes por falta de controles [P] |
| Uma pessoa sozinha paga qualquer valor | escada: de 1.000 uma pessoa, de 5.000 duas | nenhum | COSO, atividades de controle [S] |

Com o histórico nas regras entraram também: **fatura duplicada** (`invoice_number` já enviado
→ bloqueia; APQC, via terceiros: 1,5% dos desembolsos na mediana [S]), **compra fatiada**
(terceiro pagamento ao mesmo destinatário na semana, somando o limite → pessoa) e **primeiro
pagamento a fornecedor novo** (ACFE: esquemas de faturamento, perda mediana de US$ 100 mil [P]).
Em atendimento entrou **o mesmo pedido reembolsado duas vezes** (`order_id` já enviado).

#### Faturamento e cobrança

| Dor | Regra | Campos | Fonte |
| :-- | :-- | :-- | :-- |
| A fatura não bate com o contrato | valor diferente do combinado → pessoa | `kind`, `matches_contract` | [S] |
| Descontos na fatura sem aprovação | desconto acima de um percentual → pessoa | `kind`, `discount_pct` | [S] |
| Notas de crédito sem motivo | sem motivo → bloqueia | `kind`, `reason` | [S] |
| Continuamos vendendo para quem não paga | acima do limite de crédito ou atraso longo → pessoa | `kind`, `over_credit_limit`, `days_past_due` | [S] |
| Uma dívida foi baixada sem aprovação | baixa de dívida → sempre duas pessoas | `kind` | [S] |
| Fatura já enviada cancelada em silêncio | cancelar fatura enviada → pessoa | `kind`, `invoice_status` | [U] |
| Cobramos um cliente que já tinha cancelado | cobrança após pedido de cancelamento → bloqueia | `kind`, `cancellation_requested` | categoria própria de chargeback no PayPal [P] |

Ainda sem modelo: **lembretes demais ao mesmo cliente**. Os contadores por destinatário só
contam pedidos que movem dinheiro, e um lembrete não move.

#### Vendas

| Dor | Regra | Campos | Fonte |
| :-- | :-- | :-- | :-- |
| Todo negócio fecha com desconto maior | escada: de 10% uma pessoa, de 20% duas | `discount_pct` | matriz de desconto de mesa de negócios [S] |
| O prazo de pagamento estica | prazo acima do padrão → financeiro | `payment_terms_days` | [S] |
| Comissão em venda que o cliente não pagou | fatura do cliente não paga → pessoa | `kind`, `invoice_paid` | CaptivateIQ, QuotaPath sobre devolução de comissão [S] |
| A venda foi reembolsada e a comissão ficou | reembolso de venda com comissão paga → pessoa | `commission_paid` | idem |
| Pagamos parceiros que nunca cadastramos | repasse sem número fiscal → bloqueia | `kind`, `tax_id` | Tipalti [S] |
| Uma comissão saiu errada e alta | comissão a partir de um valor → duas pessoas | `kind` | [U] |

#### Despesas

| Dor | Regra | Campos | Fonte |
| :-- | :-- | :-- | :-- |
| Despesas reembolsadas sem recibo | a partir de um valor, sem recibo → pessoa | `kind`, `receipt_attached` | regra padrão do Brex [S] |
| Dinheiro gasto no fim de semana | sábado e domingo → pessoa | nenhum | [U] |
| Refeições e presentes passam direto | categoria sensível → gestor | `kind`, `category` | Ramp, Spendesk [S] |

Com o histórico entraram **recibo duplicado** (`receipt_number` já enviado; regra de auditoria
do Concur [S]) e **limite por pessoa no mês** (soma reembolsada à mesma pessoa em 30 dias). ACFE 2024 sobre reembolso de despesas: 13% dos casos [P].

#### Brasil

Quase tudo aqui depende de conferência com o seu contador. Os prazos mudam por estado e por
município, e as fontes desta parte são todas secundárias.

| Dor | Regra | Campos | O que conferir |
| :-- | :-- | :-- | :-- |
| Reembolso depois do prazo de cancelar a nota | passou das horas que você definir → fiscal | `nfe_hours` | NF-e: 24 horas é a regra geral citada; há exceções por estado [S] |
| Pagamos fornecedor sem nota fiscal | sem chave de nota → pessoa | `nfe_key` | cruzamento de dados financeiros e fiscais [S] |
| O boleto foi adulterado | beneficiário diferente do CNPJ do fornecedor → bloqueia | `boleto_matches_supplier` | alerta da Febraban [S] |
| "A nossa chave Pix mudou" | chave alterada há pouco → duas pessoas | `pix_key_changed` | golpe do falso fornecedor [S] |
| Pagamos empresa com CNPJ não ativo | suspensa, inapta, baixada ou nula → bloqueia | `supplier_status` | situação cadastral na Receita [S] |
| Esquecemos de reter imposto de um serviço | serviço sem retenção conferida → fiscal | `is_service`, `withholding_checked` | Lei 10.833 art. 30, LC 116 art. 6, RIR/2018 art. 714; **valores e limites não conferidos** |
| Devolução de Pix para outra conta | não volta para quem pagou → bloqueia | `refund_to_original` | regras do MED; **prazos não conferidos** |
| Nota fiscal de compra que nunca fizemos | manifestação de desconhecimento → fiscal | `manifestacao` | manifestação do destinatário [S] |
| Reembolso muito depois dos sete dias | passou de 7 dias da entrega → pessoa | `days_since_delivery` | CDC art. 49 [S] |

O PayPal não movimenta boleto nem Pix. Estes modelos servem quando o seu agente pede a
autorização aqui e outro sistema executa (ver a seção 2).

### Os 15 problemas que mais pesam para empresas pequenas e médias

Ordem por julgamento meu, cruzando frequência nas fontes e custo por ocorrência:

1. Troca de dados bancários do fornecedor por e-mail (falso fornecedor).
2. Nenhuma segunda pessoa em pagamento grande.
3. Abuso de reembolso (não chegou, caixa vazia, devolvedor em série).
4. Fatura ou reembolso pago em duplicidade.
5. Reembolso emitido com disputa aberta.
6. Prazo de disputa perdido.
7. Primeiro pagamento a fornecedor desconhecido.
8. Compra fatiada e valor logo abaixo do limite.
9. Reembolso e crédito além da alçada do agente.
10. Desconto e prazo fora do padrão sem aprovação.
11. Cancelamento por falha de pagamento e tentativas demais.
12. Despesa fora da política.
13. Brasil: retenção esquecida e CNPJ não ativo.
14. Brasil: reembolso depois do prazo de cancelar a nota.
15. Baixa de dívida e nota de crédito sem aprovação.

Os itens 4, 7 e 8 usam os contadores de histórico. O item 6 depende de o agente enviar a
data limite da disputa; ainda não há modelo para ele.

## 2. Agentes prontos

### O que impedia

Até esta etapa, um agente de fora só conseguia mandar um texto de tarefa (o servidor decide as chamadas) ou
comprar do catálogo fixo. Não existe a pergunta "posso fazer isto?" com tipo, valor, quem
recebe e campos. Sem ela, um "agente de contas a pagar" seria só uma página de texto.

### O desenho

Uma porta nova: o agente descreve a ação, o MandatePay responde **passa**, **espera uma
pessoa** ou **bloqueado**, e registra tudo. O que espera entra na mesma fila de Decidir.
O MandatePay **julga e registra; não executa** boleto, Pix nem nota fiscal. Quem executa é o
sistema do cliente, depois de receber o sim.

```mermaid
flowchart LR
  A[Agente] -->|"posso fazer isto?"| M{Regras}
  M -->|nenhuma regra para| L{Limites do agente}
  M -->|regra bloqueia| X[Bloqueado]
  M -->|regra pede aprovação| P[Fila de Decidir]
  L -->|dentro| OK[Passa sozinho]
  L -->|fora| P
  P -->|aprovado| OK
  P -->|rejeitado| X
  OK --> E[O sistema do cliente executa]
  M -.-> R[(Registro assinado)]
  P -.-> R
```

### As receitas

Cada receita traz: o trabalho que o agente faz, as dores que cobre, o conjunto de modelos
(instalado observando), os campos que envia, uma chave com as permissões certas, um pedido de
exemplo e o trecho de código.

| Agente | Para quem | O que propõe | Modelos que acompanha |
| :-- | :-- | :-- | :-- |
| Contas a pagar | financeiro, dono | pagar fatura de fornecedor | sem pedido de compra, sem recebimento, dados bancários, escada de pagamentos, fatura duplicada |
| Compras | compras, gestores | pedido de compra, assinatura | fora da lista, categoria proibida, software recorrente, compra fatiada |
| Faturamento | faturamento, vendas | emitir e cancelar fatura, nota de crédito | fora do contrato, desconto, nota de crédito sem motivo, cancelar enviada |
| Cobrança | contas a receber | lembrete, acordo, baixa | limite de crédito, baixa de dívida, lembretes demais |
| Mesa de negócios | vendas, diretoria comercial | desconto, prazo, condição especial | escada de desconto, prazo fora do padrão |
| Comissões e repasses | operações de vendas, marketplaces | pagar comissão, afiliado, vendedor | comissão sem pagamento, sem cadastro fiscal, comissão alta |
| Despesas | funcionários, financeiro | reembolso a funcionário | sem recibo, categoria sensível, fim de semana |
| Assinaturas | SaaS | nova tentativa, cancelamento, estorno | cobrar após cancelamento, tentativas demais |
| Disputas | atendimento | responder disputa no prazo | disputa aberta, não recebido com entrega |
| Fiscal (Brasil) | fiscal, contador | conferir nota, retenção e CNPJ antes de pagar | os nove modelos do Brasil |

O que outros produtos oferecem, para comparação: os dez modelos de agente financeiro da
Anthropic (reconciliação, fechamento do mês, auditoria de demonstrações, triagem de cadastro)
preparam trabalho para aprovação humana e não movem dinheiro [P]. O Ramp tem um agente que
aplica a política escrita a cada transação [P]. O Gorgias tem ações prontas de cancelar pedido
e assinatura com condições [P]. Nenhum dos pesquisados junta o julgamento por regras com uma
trilha assinada para agentes de terceiros.

### Processo de compra a pagamento, com os pontos de controle

```mermaid
flowchart LR
  PC[Pedido de compra] --> RC[Recebimento]
  RC --> FT[Fatura do fornecedor]
  FT --> CK{Conferência}
  CK -->|sem pedido| H1[Pessoa]
  CK -->|sem recebimento| H1
  CK -->|valor fora da tolerância| H1
  CK -->|dados bancários mudaram| H2[Duas pessoas]
  CK -->|fatura já paga| X[Bloqueado]
  CK -->|tudo confere| AL{Alçada por valor}
  AL -->|baixo| PG[Pagamento]
  AL -->|médio| H1
  AL -->|alto| H2
  H1 --> PG
  H2 --> PG
```

### Matriz de alçadas (exemplo dos modelos de escada)

| Valor | Reembolso | Pagamento a fornecedor | Desconto |
| :-- | :-- | :-- | :-- |
| faixa baixa | limites do agente | limites do agente | até 10%: limites do agente |
| faixa do meio | 100 a 500: uma pessoa | 1.000 a 5.000: uma pessoa | 10% a 20%: uma pessoa |
| faixa alta | de 500: duas pessoas | de 5.000: duas pessoas | de 20%: duas pessoas |

Os valores são exemplos dos modelos. Não há número "certo" nas fontes: cada empresa define.

## 3. Análise do histórico

### O princípio

O histórico guarda o que os agentes pediram, o que as regras decidiram e o que as pessoas
fizeram. Dá para tirar dele perguntas sobre **controle**: quanto passa sozinho, o que para, o
que é revertido, quem concentra o dinheiro, o que foge do padrão. Não dá para tirar dele
perguntas sobre **a saúde financeira da empresa**.

### O que dá para calcular só com o histórico

| Pergunta | Para quem | Cálculo | Forma | Referência |
| :-- | :-- | :-- | :-- | :-- |
| Para onde foi cada pedido e cada real? | dono | contagem e valor por caminho | funil | prática de produto |
| Quais regras param o que aprovamos mesmo assim? | controladoria | parados e depois aprovados ÷ parados pela regra | barras ordenadas | Stripe Radar mostra algo parecido por regra [P] |
| O que espera há mais tempo? Quanto demoramos? | quem aprova | idade dos pendentes; mediana e percentil 90 até decidir | faixas de idade | relatório de tempo de aprovação do Coupa [S] |
| Quem recebe a maior parte do dinheiro? | controladoria | ordenar por valor, percentual acumulado | Pareto | Juran [M] |
| O que merece um olhar? | auditoria | mesmo destinatário e valor repetidos; valor na faixa logo abaixo de um limite; z modificado = 0,6745 × (x − mediana) ÷ DAM, alerta acima de 3,5 | lista de exceções com a prova | Nigrini, *Forensic Analytics* [S]; Iglewicz e Hoaglin, 1993 [S] |
| Os agentes se comportam diferente? | dono | quanto passa sozinho, reversão e valor médio por agente | pequenos múltiplos, mesma escala | Tufte [M] |
| Quando os pedidos se acumulam? | quem aprova | contagem por hora × dia da semana | mapa de calor com o número na célula | Knaflic [M] |
| Quem tenta manipular os agentes? | segurança | pedidos com sinal ÷ total, por destinatário | tabela ordenada | próprio do produto |
| O que o auditor deve testar? | auditoria | amostra por unidade monetária: intervalo = total ÷ n; cada intervalo sorteia um item | lista com evidência assinada | guia de amostragem do AICPA [S] |
| Os valores parecem naturais? | auditoria | primeiro dígito: P(d) = log10(1 + 1/d) | barras com a linha esperada | Nigrini [S] |

Dois cuidados de honestidade:

- "Aprovado mesmo assim" é **taxa de reversão**, não taxa de falso positivo. Quem revisa
  também erra, e o que passou sozinho e estava errado não aparece sem amostragem.
- O teste de Benford só vale com muitos registros e valores que não sejam limitados por um
  teto. Com poucos pedidos, a tela diz que não há amostra suficiente em vez de mostrar barras.

### O que NÃO mostrar, e por quê

| Métrica | O que falta |
| :-- | :-- |
| Prazo médio de recebimento e de pagamento, ciclo de caixa, capital de giro | saldos de balanço (a receber, a pagar, estoque) e vendas. O histórico tem fluxos, e só os que passaram por agentes. |
| Gasto mensal de caixa e fôlego | saldo de caixa e todas as saídas, inclusive folha e impostos. |
| Custo de aquisição, valor do cliente, margem de contribuição, ponto de equilíbrio | gasto de marketing, clientes novos, receita e custos variáveis. |
| Retenção de receita e cancelamento | receita recorrente por cliente ao longo do tempo. |
| Taxa de reembolso, taxa de chargeback, situação nos limites das bandeiras | o total de vendas ou de transações. O histórico só tem o numerador. Um selo "abaixo de 1,5%" calculado assim estaria errado. |
| Taxa de vitória em disputas | o resultado final da bandeira, que chega semanas depois. |
| Perda esperada | um modelo de probabilidade de inadimplência. |

Estas métricas ficam viáveis se um dia o cliente enviar os dados que faltam. Fórmulas de
referência, para quando isso acontecer: ciclo financeiro = prazo médio de estocagem + prazo
médio de recebimento − prazo médio de pagamento (Assaf Neto, citado por terceiros [S]); ponto
de equilíbrio em quantidade = custos fixos ÷ margem de contribuição unitária (Horngren [M]).

### O caminho de um pedido, como diagrama de decisão

Na tela de Regras, um "Mapa" mostra a lista de regras como este fluxo, com o volume real em
cada ramo:

```mermaid
flowchart TD
  IN[Pedido] --> R1{Regra 1 casa?}
  R1 -->|sim| D1[Resultado da regra 1]
  R1 -->|não| R2{Regra 2 casa?}
  R2 -->|sim| D2[Resultado da regra 2]
  R2 -->|não| RN{...}
  RN -->|nenhuma| LM{Limites do agente}
  LM -->|dentro| OK[Passa sozinho]
  LM -->|fora| PS[Pessoa]
```

## 4. O que falta fazer

| Etapa | O que entrega | Estado |
| :-- | :-- | :-- |
| Biblioteca de modelos, campo seu como número | 52 modelos, filtro, busca | feito |
| Histórico nas regras | contadores por destinatário, "já foi enviado antes"; modelos de duplicidade, fatiamento e fornecedor novo | feito |
| Porta "posso fazer isto?" (`POST /requests`) e agentes prontos | cadastro de agentes, as dez receitas, pedidos na fila, no histórico e na análise | feito |
| Análise | aba em Histórico | feito |
| Mapa de decisão em Regras, visão de tentativas de manipulação | | a fazer |

## 5. Fontes principais

- ACFE, *Report to the Nations 2024* [P]: https://www.acfe.com/-/media/files/acfe/pdfs/rttn/2024/2024-report-to-the-nations.pdf
- Appriss Retail, *2024 Consumer Returns Report* [P]: https://info.apprissretail.com/hubfs/Resource-Center/2024-041-2024-consumer-returns-report.pdf
- Mastercard, *Chargeback Guide* [P]: https://www.mastercard.us/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf
- Visa, *Dispute Management Guidelines for Merchants* [P]: https://usa.visa.com/content/dam/VCOM/global/support-legal/documents/merchants-dispute-management-guidelines.pdf
- PayPal, prazos e evidências de disputa [P]: https://www.paypal.com/us/cshelp/article/dispute-filing-timeframes-help1173
- Stripe Radar, regras e análise [P]: https://docs.stripe.com/radar/rules
- Ramp, controles e agente de política [P]: https://support.ramp.com/set-up-policy-agent
- Anthropic, agentes para finanças [P]: https://anthropic.com/news/finance-agents
- FBI IC3 via Nacha [S]: https://www.nacha.org/news/fbis-ic3-finds-almost-85-billion-lost-business-email-compromise-last-three-years
- AFP, pesquisa de fraude em pagamentos 2024 [S]: https://www.financialprofessionals.org/about/learn-more/press-releases/Details/survey-79-percent-of-organizations-were-victims-of-attempted-or-actual-payments-fraud-activity-in-2024
- Febraban sobre boletos [S]: https://www.cnnbrasil.com.br/economia/financas/nao-imprima-boletos-alerta-febraban-entenda/
- Livros citados de memória [M]: Horngren, *Cost Accounting*; Nigrini, *Forensic Analytics*; Montgomery, *Introduction to Statistical Quality Control*; Few, *Information Dashboard Design*; Tufte, *Envisioning Information*; Knaflic, *Storytelling with Data*.
