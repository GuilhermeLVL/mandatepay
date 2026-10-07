# Conceito: regras abertas

Protótipo clicável: `design/v3/regras.html` (Lista, Editor, Modelos, Listas e pessoas).

## O problema de hoje

A tela de Regras tem três modelos diferentes, um por aba, e cada um é um formulário fechado:

| Aba | O que dá para configurar | Onde trava |
| :-- | :-- | :-- |
| Agente de atendimento | Três campos fixos: limite de reembolso, limite de fatura, domínios | Qualquer outra condição não existe |
| Quem decide | Regras "quando / então", mas com nove condições fixas no código (`backend/app/routing.py`, classe `Condition`) | Só vale para o agente de atendimento; não aceita campo novo |
| Agente de compras | Quatro limites dentro de um orçamento assinado | Mudar exige assinar outro orçamento |

Quem tem uma necessidade fora desses campos (centro de custo, horário, país, um dado do próprio ERP) não tem o que fazer. O produto decide por ele como usar.

## O que os produtos parecidos fazem

- **Stripe Radar.** Regra é uma frase: ação (bloquear, revisar, permitir) + condição sobre atributos. O cliente manda dados próprios em `metadata` e escreve regras sobre eles. Listas com nome são reutilizadas entre regras. Dá para testar a regra contra pagamentos passados antes de ligar.
- **Lithic, Sardine, Flagright.** Biblioteca de regras prontas, cada uma descrevendo o cenário de fraude que ataca. Toda regra nova entra primeiro em modo sombra: avalia o tráfego real sem mudar decisão. A Lithic mostra a mesma regra como condições ou como código.
- **Ferramentas de aprovação de despesas.** Fluxo montado com blocos: etapas de aprovação por pessoa, papel ou grupo, ramos condicionais por valor ou campo, notificações. Começa de um modelo ou em branco.
- **Pagamentos por agentes (AP2 do Google, Payman, Skyfire, cartões da Visa e Mastercard).** Os controles se resumem a quatro perguntas: quanto, para quem, até quando, e se precisa de uma pessoa. O AP2 chama a autorização assinada de "mandate", que é o que o orçamento assinado já é aqui.

O que se repete em todos: um modelo só de regra, dados do próprio cliente como matéria-prima, modelos prontos como ponto de partida, teste antes de ligar, e a mesma regra acessível pela tela e por API.

## O conceito

**Uma lista só de regras.** Os três formulários de hoje viram regras comuns, já instaladas. "Reembolsar sem perguntar até US$ 20" deixa de ser um campo e passa a ser uma regra que a pessoa pode editar, duplicar ou apagar.

Uma regra tem quatro partes:

1. **Vale para**: todos os agentes ou alguns.
2. **Quando**: condições no formato campo, operador, valor, combinadas com "e" e "ou".
3. **Então**: um de três resultados, sempre os mesmos do resto do produto: passa sozinho, pergunta a alguém, barra. "Pergunta a alguém" abre as etapas: qual grupo, quantas aprovações, o que acontece sem resposta.
4. **E também**: ações que não mudam a decisão: avisar num canal, chamar um webhook, marcar o pedido.

**O que uma regra pode olhar.** O pedido (agente, ação, valor, moeda, destinatário), o cliente (qualquer coluna importada), o histórico (contagens e somas numa janela de tempo), a hora, os sinais na mensagem e **campos do próprio usuário**, enviados junto com o pedido pela API. É este último que tira o teto: a empresa traz o dado dela e escreve a regra sobre ele.

**Peças reutilizáveis.** Grupos de aprovação, listas com nome (lojas permitidas, clientes VIP, domínios), clientes, agentes e orçamentos assinados ficam numa aba "Listas e pessoas". Mudar uma lista muda todas as regras que a citam.

**Modelos.** Uma galeria organizada pela dor, nas palavras de quem sente ("o mesmo cliente pede reembolso toda semana"), e pacotes por tipo de empresa. Instalar um modelo cria regras normais, editáveis, em modo observar.

**Ciclo de uma regra.** Rascunho, observando, ativa. O editor mostra ao lado quantos pedidos dos últimos 30 dias a regra teria mudado, e deixa testar com um pedido de exemplo. A lista mostra quanto cada regra foi usada.

**Três portas, um modelo.** O editor tem dois modos, Formulário e Código, que mostram a mesma regra. O modo Código é exatamente o que a API e o MCP recebem. Tudo que a tela faz, a API e o MCP fazem, e o contrário.

**Proteções fixas, à vista.** Três coisas continuam fora do alcance das regras e aparecem no fim da lista: pedido não confirmado no PayPal nunca passa sozinho, mensagem com sinal de manipulação nunca passa sozinha, e o agente de compras nunca passa do orçamento assinado. É o que impede uma regra mal escrita de virar um buraco.

## O que isso custa

Parte existe, parte não.

| Peça | Hoje |
| :-- | :-- |
| Regras "quando / então" com etapas e grupos | Existe, só para o agente de atendimento |
| Modo observar | Existe, mas é um botão para todas as regras, não por regra |
| Relatório do que as regras teriam feito | Existe (`/routing/observed`) |
| Simular limites contra o histórico | Existe só para o orçamento de compras |
| Regras por API e MCP | Existe (`PUT /routing`, `save_rule`) |
| Condição genérica (campo, operador, valor) e grupos "ou" | Não existe: as condições são nove campos fixos |
| Campos do usuário e listas com nome | Não existe |
| Regras para o agente de compras na mesma lista | Não existe: hoje é outro motor |
| Ações (aviso, webhook), prazo por regra, histórico de alterações | Não existe |
| Mais de dois agentes | Não existe: os dois tipos estão no código |

## Ordem sugerida

1. **Uma tela, o motor de hoje.** Lista única em frases, editor novo limitado às condições que já existem, modo Código, galeria de modelos, os três campos do atendimento convertidos em regras. Quase só frontend.
2. **Abrir as condições.** Condição genérica, "ou", listas com nome, campos do usuário, colunas livres de cliente, observar por regra, teste contra o histórico para qualquer regra. Mexe no motor e nos testes.
3. **Abrir o resto.** Compras na mesma lista, ações e webhooks, prazo por regra, histórico de alterações, cadastro de agentes.

## Decisões que são suas

- **Proteções fixas.** Recomendo manter as três. Se a ideia de "não limitar" incluir poder desligá-las, isso muda o que o produto promete.
- **Ordem ou prioridade.** Hoje a primeira regra que casa decide. A alternativa é "a mais restritiva vence", que é mais segura e menos previsível. Recomendo manter a ordem e mostrar no teste qual regra decidiu.
- **Orçamento assinado.** Recomendo mantê-lo como teto separado, porque é o que o AP2 e os concorrentes também têm, e deixar os limites do dia a dia virarem regras.
- **Até onde ir agora.** O passo 1 já muda a tela inteira. Os passos 2 e 3 são trabalho de backend.

## Fontes

- [Stripe Radar: regras](https://docs.stripe.com/radar/rules) e [Rules 101](https://stripe.com/en-ca/guides/radar-rules-101)
- [Lithic: Rule Library](https://docs.lithic.com/docs/rule-library) e [anúncio](https://www.lithic.com/blog/kickstart-fraud-risk-strategy-with-the-lithic-rule-library)
- [Sardine: Rules Engine](https://sardine.ai/rules-engine)
- [Flagright: gestão de regras](https://www.flagright.com/post/intelligent-rule-management-for-financial-crime-compliance-teams)
- [DualEntry: construtor de fluxos por modelo](https://docs.dualentry.com/accountants/platform-configuration/templated-workflow-builder)
- [Eco: controles de gasto para agentes](https://eco.com/support/en/articles/14839409-ai-agent-spend-controls)
- [Hackernoon: guardrails para agentes que gastam dinheiro](https://hackernoon.com/designing-guardrails-for-ai-agents-that-spend-real-money)
