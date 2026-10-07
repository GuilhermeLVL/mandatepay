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

## As telas, uma a uma

Todas estão no protótipo; a faixa escura no topo leva a cada uma.

| Tela | Pergunta que responde | O que tem |
| :-- | :-- | :-- |
| **Lista** | O que vale hoje? | Regras em frases, na ordem em que são testadas; estado de cada uma; quanto foi usada; avisos que a própria lista levanta |
| **Editor** | Como eu digo o que quero? | Vale para, Quando, Então, E também; modo Formulário e modo Código; ao lado, o efeito sobre os últimos 30 dias |
| **Modelos** | Por onde eu começo? | Pacotes por tipo de empresa e regras avulsas, nomeadas pela dor |
| **Instalar modelo** | O que este pacote vai fazer comigo? | Quatro perguntas em vez de um formulário; a lista do que será criado; o efeito sobre o histórico antes de instalar |
| **Simular** | Por que este pedido parou (ou não)? | Um pedido montado à mão, do histórico ou colado; o resultado; o caminho regra por regra, com cada condição marcada |
| **Campos** | O que eu posso usar numa condição? | Catálogo por grupo, com tipo e operadores; os campos do usuário aparecem sozinhos |
| **Listas e pessoas** | Onde ficam as peças? | Grupos, listas, clientes, campos, agentes, orçamentos assinados |
| **Alterações** | Quem mexeu, e o que mudou depois? | Cada mudança com autor, porta (tela, API, MCP), diferença, efeito e desfazer |
| **API e MCP** | Como eu faço isso sem a tela? | Enviar campos, regras como arquivo, ferramentas do MCP, webhooks, chaves |

## Detalhes que fazem a diferença

**A lista avisa sozinha.** Três tipos de aviso, calculados sobre o histórico, sem ninguém pedir:

- *Sugestão*: "7 dos 9 pedidos parados eram de até US$ 35 e foram todos aprovados. Subir o limite?" É o que o painel de sugestões já faz hoje, levado para dentro da regra.
- *Regra inalcançável*: uma regra acima sempre decide antes.
- *Regra muda*: ativa há 30 dias e nunca casou.

**O simulador explica.** Não basta dizer o resultado: ele mostra a regra que decidiu, as condições dela marcadas uma a uma, e o que as outras teriam feito sozinhas. É a resposta para "por que isto parou?", que hoje exige ler o dossiê.

**Modelo é pergunta, não formulário.** Instalar um pacote pede as três ou quatro respostas que mudam de empresa para empresa, sugere a faixa que empresas parecidas usam e mostra o efeito sobre o histórico da própria conta antes de valer.

**Mudança de regra é fato auditável.** Cada alteração entra no mesmo registro encadeado dos pedidos, com quem fez e por qual porta. Uma regra afrouxada pelo assistente, por uma chave de API ou por uma pessoa deixa o mesmo rastro, e pode ser desfeita.

**O assistente é um usuário de primeira classe.** "Crie uma regra para reembolsos de madrugada e deixe em observar" precisa funcionar pelo MCP com as mesmas travas da tela: regra criada por assistente nasce em observar, e ativar pede uma pessoa. Esta é uma recomendação, não uma decisão tomada.

## Como uma regra é avaliada

1. As proteções fixas são verificadas. Se uma falha, o pedido não pode "passar sozinho", qualquer que seja a regra.
2. As regras ativas são testadas de cima para baixo. A primeira cujas condições valem decide.
3. Regras em observar são testadas todas, registram o que fariam e não decidem.
4. Se nenhuma casa, vale o padrão da conta. Recomendo "pergunta a alguém": é o que mantém a promessa do produto para quem ainda não configurou nada.
5. As ações de "E também" da regra que decidiu são disparadas depois da decisão e nunca a alteram. Falha num webhook não solta nem prende um pedido.

Um campo que o pedido não trouxe faz a condição falhar, e o simulador mostra isso como "campo ausente", para não parecer que a regra está errada.

## O formato de uma regra

```json
{
  "id": "rule_8f2c",
  "name": "Reembolsos grandes precisam de duas pessoas do Financeiro",
  "state": "active",
  "agents": ["support"],
  "when": { "all": [
    { "field": "action", "op": "is", "value": "refund" },
    { "field": "amount", "op": "gte", "value": "1000.00" },
    { "any": [
      { "field": "customer.tier", "op": "not_in", "list": "vip-customers" },
      { "field": "fields.time", "op": "is", "value": "marketing" }
    ]}
  ]},
  "then": "review",
  "route": [{ "group": "Finance", "approvals": 2 }],
  "timeout": { "hours": 24, "then": "deny" },
  "also": [{ "notify": "slack", "channel": "#financeiro" }]
}
```

`state` é `draft`, `observe` ou `active`. `when` aceita `all` e `any`, um dentro do outro. `then` é `allow`, `review` ou `deny`, os mesmos três do motor de hoje. As regras atuais cabem neste formato sem perda: cada um dos nove campos fixos vira uma condição.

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
