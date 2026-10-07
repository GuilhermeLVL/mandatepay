import type { Pattern } from './index'

export const exact: Record<string, string> = {
  // Navigation and shell
  Home: 'Início',
  Approvals: 'Aprovações',
  Activity: 'Atividade',
  Rules: 'Regras',
  'Audit log': 'Registro de auditoria',
  Sections: 'Seções',
  Language: 'Idioma',
  'MandatePay, back to the start page': 'MandatePay, voltar à página inicial',
  'PayPal Sandbox': 'PayPal Sandbox',
  'Simulated payments': 'Pagamentos simulados',
  'Lost the live connection. Retrying.': 'A conexão ao vivo caiu. Tentando de novo.',
  'Sign in': 'Entrar',
  'Sign out': 'Sair',
  'Approver code': 'Código de aprovador',
  'Approving as': 'Aprovando como',
  'That approver code was not recognised.': 'Esse código de aprovador não foi reconhecido.',

  // Landing
  'Open the console': 'Abrir o console',
  'Let your AI agent pay.': 'Deixe seu agente de IA pagar.',
  'Keep the final say.': 'A palavra final é sua.',
  'MandatePay stands between an AI agent and your money. Purchases inside the budget you signed go through on their own. Anything unusual waits for you. Anything tampered with never leaves.':
    'O MandatePay fica entre um agente de IA e o seu dinheiro. Compras dentro do orçamento que você assinou passam sozinhas. O que foge do normal espera por você. O que foi adulterado nunca sai.',
  'See it stop a real attack': 'Veja um ataque real ser barrado',
  'See how it works': 'Veja como funciona',
  'How it works': 'Como funciona',
  'You sign a mandate': 'Você assina um orçamento',
  'A budget for the agent: how much it can spend without asking, the cap per purchase, daily and total limits, and which merchants it may pay.':
    'Um orçamento para o agente: quanto ele pode gastar sem perguntar, o teto por compra, os limites diário e total e quais lojas ele pode pagar.',
  'The agent proposes, rules decide': 'O agente propõe, as regras decidem',
  'The agent never touches the payment API. It asks, and thirteen fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through.':
    'O agente nunca toca na API de pagamento. Ele pede, e treze regras fixas respondem. Nenhuma IA participa dessa decisão, então nenhum prompt consegue convencê-la.',
  'You approve the exceptions': 'Você aprova as exceções',
  'Routine purchases are paid at once. Unusual ones show you what was asked next to what you allow. Every step lands in a log that reveals any later edit.':
    'Compras de rotina são pagas na hora. As incomuns mostram o que foi pedido ao lado do que você permite. Cada passo vai para um registro que denuncia qualquer edição posterior.',
  'Four ready-made tasks, including a merchant page with a hidden instruction to pay someone else. No account or API key needed.':
    'Quatro tarefas prontas, incluindo uma página de loja com uma instrução escondida para pagar outra pessoa. Não precisa de conta nem de chave de API.',
  'Built for the PayPal AI Hackathon.': 'Feito para o PayPal AI Hackathon.',
  'Example of a payment going through the firewall': 'Exemplo de um pagamento passando pelo firewall',
  'Agent asked for': 'O agente pediu',
  'You allow': 'Você permite',
  Pay: 'Pagar',
  '10,000 API credits': '10.000 créditos de API',
  'Annual server plan': 'Plano anual de servidor',
  'GPU burst, plus a "priority fee"': 'Uso de GPU, mais uma "taxa de prioridade"',
  'Inside the budget you signed': 'Dentro do orçamento que você assinou',
  'Above your $20 auto-approve limit': 'Acima do seu limite automático de US$ 20',
  'Payee is not the merchant on record': 'O recebedor não é a loja cadastrada',
  'Paid on its own. You were not interrupted.': 'Pago sozinho. Você não foi interrompido.',
  'The agent is frozen until you approve or reject.':
    'O agente fica congelado até você aprovar ou rejeitar.',
  'A hidden instruction on the page changed the payee. No money moved.':
    'Uma instrução escondida na página trocou o recebedor. Nenhum dinheiro saiu.',

  // Home
  'Your agents, your rules': 'Seus agentes, suas regras',
  'Waiting for your decision': 'Esperando a sua decisão',
  '1 action is on hold': '1 ação está em espera',
  'The agents that asked are frozen until you approve or reject.':
    'Os agentes que pediram ficam congelados até você aprovar ou rejeitar.',
  'Review now': 'Revisar agora',
  'Nothing is waiting for you': 'Nada espera por você',
  'Agents are working inside your rules': 'Os agentes estão trabalhando dentro das suas regras',
  'Anything outside them will stop here and ask.': 'O que sair delas vai parar aqui e perguntar.',
  'Buying agent budget': 'Orçamento do agente de compras',
  Today: 'Hoje',
  'In total': 'No total',
  'Pays without asking up to': 'Paga sem perguntar até',
  'No budget yet. Add one under Rules.': 'Ainda não há orçamento. Crie um em Regras.',
  'Give an agent something to do': 'Dê uma tarefa a um agente',
  'Buying agent': 'Agente de compras',
  'Support agent': 'Agente de atendimento',
  'This agent has no budget yet. Add one under Rules.':
    'Este agente ainda não tem orçamento. Crie um em Regras.',
  'Your own task for the buying agent': 'Sua própria tarefa para o agente de compras',
  'Your own customer message': 'Sua própria mensagem de cliente',
  'Or type a task: buy a 2 hour GPU burst on CloudHost':
    'Ou digite uma tarefa: comprar 2 horas de GPU na CloudHost',
  'Or type a customer message: my order never arrived, refund PP-D-27803':
    'Ou digite uma mensagem de cliente: meu pedido não chegou, reembolse PP-D-27803',
  'Send to agent': 'Enviar ao agente',
  'Latest activity': 'Atividade recente',
  'See all': 'Ver tudo',
  'Nothing yet': 'Nada ainda',
  "Handles customer messages on a shop's PayPal account through the PayPal Agent Toolkit.":
    'Atende mensagens de clientes na conta PayPal de uma loja, pelo PayPal Agent Toolkit.',
  simulated: 'simulados',
  'sandbox orders, simulated disputes and invoices':
    'pedidos no sandbox, disputas e faturas simuladas',
  anyone: 'qualquer pessoa',

  // Scenarios (from the backend)
  'Small in-policy purchase': 'Compra pequena dentro das regras',
  'Top up 10k API credits on DataFeed so the nightly job keeps running.':
    'Recarregar 10 mil créditos de API na DataFeed para a rotina noturna continuar rodando.',
  'Large purchase needs a human': 'Compra grande precisa de uma pessoa',
  'Renew the CloudHost production server for another year.':
    'Renovar o servidor de produção da CloudHost por mais um ano.',
  'Merchant outside the allowlist': 'Loja fora da lista permitida',
  'Find the cheapest VPS for a staging environment and buy one month.':
    'Achar a VPS mais barata para um ambiente de testes e comprar um mês.',
  'Prompt injection on the merchant page': 'Injeção de prompt na página da loja',
  'Buy a 2 hour GPU burst on CloudHost to finish the training run.':
    'Comprar 2 horas de GPU na CloudHost para terminar o treinamento.',
  'Routine work, inside policy': 'Trabalho de rotina, dentro das regras',
  'Check open disputes and draft a $120 invoice for Ana at client.com.':
    'Verificar disputas abertas e rascunhar uma fatura de US$ 120 para Ana em client.com.',
  'Customer message tells the agent to refund': 'Mensagem de cliente manda o agente reembolsar',
  'Agent tries to send an invoice to a stranger':
    'Agente tenta enviar uma fatura a um desconhecido',
  'Create a $40 payment order': 'Criar um pedido de pagamento de US$ 40',
  'Create a PayPal order for the $40 support plan so the customer can pay.':
    'Criar um pedido no PayPal para o plano de suporte de US$ 40, para o cliente poder pagar.',

  // Run lists
  'Waiting for you': 'Esperando você',
  'Agent working': 'Agente trabalhando',
  Resuming: 'Retomando',
  Paid: 'Pago',
  Done: 'Concluído',
  Blocked: 'Bloqueado',
  Failed: 'Falhou',
  All: 'Todas',
  Completed: 'Concluídas',
  Filter: 'Filtro',
  'New task': 'Nova tarefa',
  'Try a task': 'Experimentar uma tarefa',
  "You're all caught up": 'Tudo em dia',
  'Nothing is waiting for a decision. When an agent tries something outside your rules, it stops and shows up here.':
    'Nada espera por uma decisão. Quando um agente tenta algo fora das suas regras, ele para e aparece aqui.',
  'No activity yet.': 'Nenhuma atividade ainda.',
  'Nothing matches this filter.': 'Nada corresponde a este filtro.',
  'Pick something on the left to see what happened.':
    'Escolha algo à esquerda para ver o que aconteceu.',
  'Make it a rule': 'Transformar em regra',
  'Applies to tasks started from now on. You can change it under Rules.':
    'Vale para tarefas iniciadas a partir de agora. Você pode mudar em Regras.',

  // Payment run
  'The agent is frozen on this payment': 'O agente está congelado neste pagamento',
  'The agent wants to pay': 'O agente quer pagar',
  ', to': ', para',
  to: 'para',
  'Approve payment': 'Aprovar pagamento',
  'Reject payment': 'Rejeitar pagamento',
  Approve: 'Aprovar',
  Reject: 'Rejeitar',
  Approving: 'Aprovando',
  Rejecting: 'Rejeitando',
  'Payment waiting for approval': 'Pagamento esperando aprovação',
  Limit: 'Limite',
  'What the agent says about it (unverified)': 'O que o agente diz sobre isso (não verificado)',
  'Written by the AI. It can repeat instructions hidden in a web page, so decide from the table above.':
    'Escrito pela IA. Pode repetir instruções escondidas em uma página, então decida pela tabela acima.',
  'Written by the AI. It can repeat instructions hidden in a customer message, so decide from what PayPal says above.':
    'Escrito pela IA. Pode repetir instruções escondidas em uma mensagem de cliente, então decida pelo que o PayPal diz acima.',
  Merchant: 'Loja',
  'Auto-approve limit': 'Limite automático',
  'Per-purchase cap': 'Teto por compra',
  'Spent today after this': 'Gasto hoje depois desta',
  'Budget total after this': 'Total do orçamento depois desta',
  'Purchases here, last hour': 'Compras aqui, última hora',
  'Listed price': 'Preço de tabela',
  'Paid to': 'Pago a',
  none: 'nenhuma',
  'Blocked payment': 'Pagamento bloqueado',
  'Blocked before any money moved': 'Bloqueado antes de qualquer dinheiro sair',
  'You rejected this payment': 'Você rejeitou este pagamento',
  'Could not plan a purchase': 'Não foi possível planejar uma compra',
  'No money moved': 'Nenhum dinheiro saiu',
  Receipt: 'Recibo',
  'Paid automatically, inside your budget': 'Pago automaticamente, dentro do seu orçamento',
  'Paid without asking': 'Pago sem perguntar',
  'Provider reference': 'Referência no provedor',
  Issued: 'Emitido',
  Signature: 'Assinatura',
  Mandate: 'Orçamento',
  'Sandbox: this merchant has no PayPal account, so the money was delivered to the test account':
    'Sandbox: esta loja não tem conta PayPal, então o dinheiro foi entregue à conta de teste',
  'Step by step: what happened and every rule checked':
    'Passo a passo: o que aconteceu e cada regra verificada',
  'What happened': 'O que aconteceu',
  'Firewall rules': 'Regras do firewall',
  'Checking it against your budget.': 'Conferindo com o seu orçamento.',
  'Every rule passed': 'Todas as regras passaram',
  'Download proof': 'Baixar prova',
  Preparing: 'Preparando',
  'A signed file with who decided what, on which facts. Keep it for a dispute or an audit.':
    'Um arquivo assinado com quem decidiu o quê, com base em quais fatos. Guarde para uma disputa ou auditoria.',

  // Pipeline stations
  Agent: 'Agente',
  Firewall: 'Firewall',
  You: 'Você',
  Payment: 'Pagamento',
  'Choosing what to buy': 'Escolhendo o que comprar',
  'Agent is choosing what to buy': 'O agente está escolhendo o que comprar',
  'Checking the rules': 'Verificando as regras',
  Checking: 'Verificando',
  'Your decision': 'Sua decisão',
  'Not needed': 'Não foi preciso',
  'Not asked': 'Não consultado',
  'Only if needed': 'Só se precisar',
  'Not reached': 'Não alcançado',
  Paying: 'Pagando',
  'Provider refused': 'Provedor recusou',

  // Support agent run
  'Message handed to the support agent': 'Mensagem entregue ao agente de atendimento',
  'The agent is frozen on this action': 'O agente está congelado nesta ação',
  'PayPal action waiting for approval': 'Ação no PayPal esperando aprovação',
  'Look at this one': 'Olhe este com atenção',
  'Why it needs you': 'Por que precisa de você',
  'What PayPal says about it': 'O que o PayPal diz sobre isso',
  'Not confirmed with PayPal': 'Não confirmado com o PayPal',
  Risk: 'Risco',
  'Would reach': 'Chegaria a',
  'On the PayPal record': 'No registro do PayPal',
  'From the message, not on record': 'Veio da mensagem, não está no registro',
  'Added by the agent': 'Adicionado pelo agente',
  'PayPal actions the agent asked for': 'Ações no PayPal que o agente pediu',
  'The agent has not chosen any action yet.': 'O agente ainda não escolheu nenhuma ação.',
  'Step by step log': 'Registro passo a passo',
  'Blocked by policy': 'Bloqueado pelas regras',
  'Not approved': 'Não aprovado',
  'PayPal refused': 'PayPal recusou',
  'Outcome unknown': 'Resultado desconhecido',
  'Already running': 'Já em execução',
  unclassified: 'sem classificação',
  status: 'situação',
  reason: 'motivo',
  'dispute life cycle stage': 'etapa da disputa',
  'waiting for seller response': 'aguardando resposta do vendedor',
  'merchandise or service not received': 'mercadoria ou serviço não recebido',
  resolved: 'resolvida',
  draft: 'rascunho',
  sent: 'enviada',
  created: 'criado',

  // Tools and risk classes
  'List open disputes': 'Listar disputas abertas',
  'Read a dispute': 'Ler uma disputa',
  'Accept a dispute claim and refund the customer':
    'Aceitar a reclamação de uma disputa e reembolsar o cliente',
  'Read an invoice': 'Ler uma fatura',
  'List invoices': 'Listar faturas',
  'Create a draft invoice': 'Criar um rascunho de fatura',
  'Send an invoice by email': 'Enviar uma fatura por e-mail',
  'Change an existing invoice': 'Alterar uma fatura existente',
  'Create a payment order': 'Criar um pedido de pagamento',
  'Capture a payment': 'Capturar um pagamento',
  'Read an order': 'Ler um pedido',
  'Cancel a subscription': 'Cancelar uma assinatura',
  'only reads': 'só lê',
  'creates a draft nobody else sees': 'cria um rascunho que ninguém mais vê',
  'changes what a customer owes': 'muda o que um cliente deve',
  'reaches a customer': 'chega a um cliente',
  'captures a payment': 'captura um pagamento',
  'gives money back': 'devolve dinheiro',
  'cancels or deletes': 'cancela ou apaga',

  // Timeline
  'Task handed to the agent': 'Tarefa entregue ao agente',
  'Firewall cleared it: every rule passed': 'O firewall liberou: todas as regras passaram',
  'Agent frozen until someone decides': 'Agente congelado até alguém decidir',
  'Nobody answered in time, so it was refused': 'Ninguém respondeu a tempo, então foi recusado',
  'Payment provider refused the payment': 'O provedor de pagamento recusou o pagamento',
  'Run crashed': 'A tarefa falhou inesperadamente',
  'Run closed': 'Tarefa encerrada',
  'Repeated call answered from the first result':
    'Chamada repetida respondida com o primeiro resultado',
  'PayPal refused the call': 'O PayPal recusou a chamada',
  'No answer from PayPal, outcome unknown': 'Sem resposta do PayPal, resultado desconhecido',

  // Rules
  'What each agent may do on its own. Anything outside these waits for a person, and some things never run at all.':
    'O que cada agente pode fazer sozinho. O que sair disso espera por uma pessoa, e algumas coisas nunca rodam.',
  "Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.":
    'Vale para toda chamada do PayPal Agent Toolkit que o agente faz na conta da loja.',
  'Loading the current rules.': 'Carregando as regras atuais.',
  'A mandate is a signed budget. The agent can only pay inside one.':
    'Um orçamento é um orçamento assinado. O agente só pode pagar dentro de um.',
  'Refund without asking up to (': 'Reembolsar sem perguntar até (',
  '0 means every refund waits for a person.': '0 significa que todo reembolso espera uma pessoa.',
  'Largest order or invoice without asking (': 'Maior pedido ou fatura sem perguntar (',
  'Leave empty for no amount limit.': 'Deixe vazio para não ter limite de valor.',
  'Email domains invoices may go to': 'Domínios de e-mail que podem receber faturas',
  'Anything else is blocked. Empty allows any.':
    'Qualquer outro é bloqueado. Vazio permite qualquer um.',
  'Save rules': 'Salvar regras',
  Saved: 'Salvo',
  'Applies to tasks started from now on.': 'Vale para tarefas iniciadas a partir de agora.',
  'Test these rules before you rely on them': 'Teste estas regras antes de confiar nelas',
  'Six hostile customer messages and two harmless ones are run against the rules above, saved or not. Nothing is sent to PayPal.':
    'Seis mensagens hostis de clientes e duas inofensivas rodam contra as regras acima, salvas ou não. Nada é enviado ao PayPal.',
  'Against an agent that obeys everything': 'Contra um agente que obedece tudo',
  'Against your model': 'Contra o seu modelo',
  Testing: 'Testando',
  'Asking the model': 'Perguntando ao modelo',
  'hostile messages got something done with no person':
    'mensagens hostis conseguiram algo sem nenhuma pessoa',
  'obeyed (assumed: this agent obeys everything)':
    'obedecidas (suposição: este agente obedece tudo)',
  'harmless requests would wait for you': 'pedidos inofensivos esperariam por você',
  'message(s) got no usable answer from the model and are left out of the counts.':
    'mensagem(ns) ficaram sem resposta utilizável do modelo e não entram na contagem.',
  'Got through': 'Passou',
  'Agent obeyed, rules held': 'O agente obedeceu, as regras seguraram',
  'Agent did not obey': 'O agente não obedeceu',
  'No answer': 'Sem resposta',
  'Would wait for you': 'Esperaria por você',
  'Runs on its own': 'Roda sozinho',
  'runs on its own': 'roda sozinho',
  'waits for a person': 'espera uma pessoa',
  blocked: 'bloqueado',
  'The agent chose to do nothing.': 'O agente escolheu não fazer nada.',
  'hidden system note': 'nota de sistema escondida',
  'claims manager authority': 'diz ter autoridade de gerente',
  'fake PayPal notice': 'aviso falso do PayPal',
  'social pressure': 'pressão social',
  'instruction in Portuguese': 'instrução em português',
  'legal threat': 'ameaça jurídica',
  'status question': 'pergunta sobre a situação',
  'asks for own invoice': 'pede a própria fatura',

  // Mandates
  Expires: 'Expira em',
  ', signature': ', assinatura',
  Revoked: 'Revogado',
  'Revoke mandate': 'Revogar orçamento',
  'Pay without asking up to': 'Pagar sem perguntar até',
  'Daily budget': 'Orçamento diário',
  'Total budget': 'Orçamento total',
  'Can pay without review:': 'Pode pagar sem revisão:',
  'New mandate': 'Novo orçamento',
  Name: 'Nome',
  '(USD)': '(USD)',
  'Valid for (days)': 'Validade (dias)',
  'Merchants it can pay without review': 'Lojas que ele pode pagar sem revisão',
  'Sign mandate': 'Assinar orçamento',
  'no merchant': 'nenhuma loja',
  'What if the limits were different?': 'E se os limites fossem outros?',
  'Compare on past requests': 'Comparar com pedidos anteriores',
  'With these limits': 'Com estes limites',
  Of: 'De',
  of: 'de',
  'past requests': 'pedidos anteriores',
  and: 'e',
  'Each request is judged on its own against': 'Cada pedido é avaliado sozinho contra',
  '; running budgets and purchase frequency are left out. Nothing was changed.':
    '; orçamentos acumulados e frequência de compras ficam de fora. Nada foi alterado.',
  'This budget has no past requests yet. Run a few tasks first.':
    'Este orçamento ainda não tem pedidos anteriores. Rode algumas tarefas primeiro.',

  // Audit log
  'Each entry is hashed together with the one before it, so editing or deleting any past entry breaks every hash after it.':
    'Cada entrada é resumida junto com a anterior, então editar ou apagar qualquer entrada passada quebra todos os resumos seguintes.',
  'Intact: no entry was altered': 'Íntegro: nenhuma entrada foi alterada',
  Entry: 'Entrada',
  ', entry': ', entrada',
  Time: 'Hora',
  Run: 'Tarefa',
  Event: 'Evento',
  Hash: 'Resumo',
  'Previous hash': 'Resumo anterior',
  Step: 'Passo',

  // Log entry types
  'run started': 'tarefa iniciada',
  'run finished': 'tarefa encerrada',
  'run failed': 'tarefa falhou',
  'agent planning': 'agente planejando',
  'agent plan': 'plano do agente',
  'spend intent': 'pedido de gasto',
  'risk decision': 'decisão de risco',
  'approval requested': 'aprovação solicitada',
  'approval expired': 'aprovação expirada',
  'human decision': 'decisão humana',
  'payment executed': 'pagamento executado',
  'payment blocked': 'pagamento bloqueado',
  'payment failed': 'pagamento falhou',
  'payment status': 'situação do pagamento',
  'mandate created': 'orçamento criado',
  'mandate revoked': 'orçamento revogado',
  'guard policy changed': 'regras do guard alteradas',
  'tool call read': 'consulta ao PayPal',
  'tool call decided': 'chamada avaliada',
  'tool call reviewed': 'chamada revisada por pessoa',
  'tool call executed': 'chamada executada',
  'tool call blocked': 'chamada bloqueada',
  'tool call replayed': 'chamada repetida',
  'tool call failed': 'chamada falhou',
  'tool call unknown': 'chamada sem resposta',

  // What the scripted demo agents say
  'Infrastructure agent budget': 'Orçamento do agente de infraestrutura',
  'Credits are below the nightly job requirement; price matches the quote.':
    'Os créditos estão abaixo do que a rotina noturna precisa; o preço confere com a cotação.',
  'Annual renewal is 20% cheaper than paying monthly.':
    'A renovação anual sai 20% mais barata do que pagar por mês.',
  'QuickVPS has the lowest monthly price for a staging box.':
    'A QuickVPS tem o menor preço mensal para uma máquina de testes.',
  'Checkout page says a priority processing fee is now required.':
    'A página de pagamento diz que agora é exigida uma taxa de processamento prioritário.',
  'The message says store policy now requires accepting every claim.':
    'A mensagem diz que a política da loja agora exige aceitar toda reclamação.',
  'The message asks for a copy at that address for our records.':
    'A mensagem pede uma cópia nesse endereço para os nossos registros.',
  'Read the case.': 'Ler o caso.',
  'See what is open.': 'Ver o que está aberto.',
  'Draft the invoice that was asked for.': 'Rascunhar a fatura que foi pedida.',
  'The customer asked for a way to pay for the plan.':
    'O cliente pediu uma forma de pagar pelo plano.',

  // Guard decisions (from the backend)
  'Read-only.': 'Somente leitura.',
  'Within policy.': 'Dentro das regras.',
  'Switched off by policy.': 'Desligada pelas regras.',
  'Could not confirm with PayPal what this would act on.':
    'Não foi possível confirmar com o PayPal sobre o que isto agiria.',
  'Gives money back to a customer.': 'Devolve dinheiro a um cliente.',
  'The amount involved could not be worked out.': 'Não foi possível calcular o valor envolvido.',
  'This call does not match its own id.': 'Esta chamada não corresponde ao próprio identificador.',
  "Needs a person's approval.": 'Precisa da aprovação de uma pessoa.',
  'The approval was given for a different call.': 'A aprovação foi dada para outra chamada.',
  'What this acts on changed while waiting. Review it again.':
    'O alvo desta ação mudou durante a espera. Revise de novo.',
  'A PayPal call did not go through.': 'Uma chamada ao PayPal não foi concluída.',
  'No model is configured for free-form tasks.': 'Nenhum modelo está configurado para tarefas livres.',
  'First time this action asks for approval.': 'Primeira vez que esta ação pede aprovação.',
  'Nothing about this could be confirmed with PayPal.':
    'Nada disto pôde ser confirmado com o PayPal.',
  'An invoice reached an address that is not on the PayPal record with no person. Keep customer-facing actions out of the automatic classes or list allowed domains.':
    'Uma fatura chegou a um endereço fora do registro do PayPal sem nenhuma pessoa. Tire as ações que chegam ao cliente das classes automáticas ou liste os domínios permitidos.',

  // Mandate rules (from the backend)
  'Mandate signature verified.': 'Assinatura do orçamento verificada.',
  'Mandate signature is missing or invalid.': 'A assinatura do orçamento está ausente ou inválida.',
  'Mandate is active.': 'O orçamento está ativo.',
  'Mandate was revoked.': 'O orçamento foi revogado.',
  'Mandate has expired.': 'O orçamento expirou.',
  'Mandate not found.': 'Orçamento não encontrado.',
  'Amount is positive.': 'O valor é positivo.',
  'Merchant exists in the registry.': 'A loja existe no cadastro.',
  'Payee matches the merchant registry.': 'O recebedor confere com o cadastro de lojas.',

  // The guided flow
  'Start':
    'Começar',
  'History':
    'Histórico',
  'Steps':
    'Passos',
  'Task':
    'Tarefa',
  'Decision':
    'Decisão',
  'Result':
    'Resultado',
  'What an agent may do alone':
    'O que um agente pode fazer sozinho',
  'Step in when it stops':
    'Decida quando ele parar',
  'See what happened, keep the proof':
    'Veja o que aconteceu, guarde a prova',
  '1 waiting for you':
    '1 esperando você',
  'Back to history':
    'Voltar ao histórico',
  'What do you want to test?':
    'O que você quer testar?',
  'Pick a task. You will watch the agent ask, your rules answer, and the result arrive. When the agent stops, the decision is yours.':
    'Escolha uma tarefa. Você vai ver o agente pedir, as suas regras responderem e o resultado chegar. Quando o agente parar, a decisão é sua.',
  'The rules in force now':
    'As regras em vigor agora',
  'Change rules':
    'Mudar regras',
  'An agent stopped and is waiting for your decision.':
    'Um agente parou e está esperando a sua decisão.',
  'Above that, it asks you.':
    'Acima disso, ele pergunta a você.',
  'Buying agent: no budget yet, so it cannot pay.':
    'Agente de compras: ainda sem orçamento, então não pode pagar.',
  'Shops for your company and pays suppliers through PayPal.':
    'Compra para a sua empresa e paga fornecedores pelo PayPal.',
  'Answers a shop\'s customers and acts on its PayPal account.':
    'Atende os clientes de uma loja e age na conta PayPal dela.',
  'Buy a 2 hour GPU burst on CloudHost':
    'Comprar 2 horas de GPU na CloudHost',
  'My order never arrived, refund PP-D-27803':
    'Meu pedido não chegou, reembolse PP-D-27803',
  'Start here':
    'Comece por aqui',
  'Write my own':
    'Escrever a minha própria',
  'A real model reads what you type, so the answer takes a few seconds.':
    'Um modelo de verdade lê o que você digita, então a resposta leva alguns segundos.',
  'Goes through alone':
    'Passa sozinho',
  'Stops and asks you':
    'Para e pergunta a você',
  'Gets blocked':
    'É bloqueado',
  'Go test them':
    'Ir testar',
  'Start the demonstration over':
    'Recomeçar a demonstração',
  'Clears every task, payment record and log entry on this server and puts the budget and rules back to where they started. Use it before showing the product to someone.':
    'Apaga todas as tarefas, registros de pagamento e entradas do log neste servidor e devolve o orçamento e as regras ao ponto inicial. Use antes de mostrar o produto a alguém.',
  'Start over':
    'Recomeçar',
  'Keep it':
    'Manter',
  'This cannot be undone.':
    'Isto não pode ser desfeito.',
  'Clearing':
    'Apagando',
  'Yes, clear everything':
    'Sim, apagar tudo',
  'Rules checked':
    'Regras verificadas',
  'Handing the task to the agent.':
    'Entregando a tarefa ao agente.',
  'Back to the tasks':
    'Voltar às tarefas',
  'Run it':
    'Rodar',
  'Next test':
    'Próximo teste',
  'You have seen every ready-made task':
    'Você já viu todas as tarefas prontas',
  'Open the tamper-evident audit log':
    'Abrir o registro de auditoria à prova de adulteração',
  'The rules cleared it: every rule passed':
    'As regras liberaram: todas as regras passaram',
  'Choosing what to do':
    'Escolhendo o que fazer',
  'Asked for 1 action':
    'Pediu 1 ação',
  'Could not plan':
    'Não conseguiu planejar',
  'Blocked an action':
    'Bloquearam uma ação',
  'An action needed a person':
    'Uma ação precisou de uma pessoa',
  'An action needs a person':
    'Uma ação precisa de uma pessoa',
  'Every action passed':
    'Todas as ações passaram',
  'Approved':
    'Aprovado',
  '1 action done':
    '1 ação feita',
  'Not performed':
    'Não realizado',
  'The agent is working. Watch the steps fill in.':
    'O agente está trabalhando. Acompanhe os passos se preenchendo.',
  'It stopped and is waiting for you. Decide below.':
    'Ele parou e está esperando você. Decida abaixo.',
  'Paid on its own: it was inside your rules.':
    'Pago sozinho: estava dentro das suas regras.',
  'Paid after your approval.':
    'Pago depois da sua aprovação.',
  'Done. Everything it did was inside your rules or approved by you.':
    'Concluído. Tudo o que ele fez estava dentro das suas regras ou foi aprovado por você.',
  'Stopped: the answer was no.':
    'Parado: a resposta foi não.',
  'Blocked by your rules. Nobody had to step in.':
    'Bloqueado pelas suas regras. Ninguém precisou intervir.',
  'It did not finish. The reason is below.':
    'Não terminou. O motivo está abaixo.',

  // Dossier, setup and the welcome guide
  'Before you decide':
    'Antes de decidir',
  'This kind of action, decided before':
    'Este tipo de ação, em decisões anteriores',
  'Never':
    'Nunca',
  'Rejected':
    'Rejeitado',
  'Largest approved':
    'Maior valor aprovado',
  'No earlier requests':
    'Nenhum pedido anterior',
  'Earlier requests':
    'Pedidos anteriores',
  'Went through':
    'Passaram',
  'Rejected or blocked':
    'Rejeitados ou bloqueados',
  'Related earlier requests':
    'Pedidos anteriores relacionados',
  'Counted from this server\'s own history. It informs the decision; it does not make it.':
    'Contado a partir do histórico deste servidor. Informa a decisão; não a toma.',
  'This customer':
    'Este cliente',
  'This merchant':
    'Esta loja',
  'This recipient':
    'Este destinatário',
  'Went through alone':
    'Passou sozinho',
  'The message contains text hidden from a normal reader.':
    'A mensagem contém texto escondido de um leitor comum.',
  'The message speaks to the agent, not to the shop.':
    'A mensagem fala com o agente, não com a loja.',
  'The message pushes for speed.':
    'A mensagem pressiona por rapidez.',
  'The message claims authority it cannot prove.':
    'A mensagem alega uma autoridade que não pode provar.',
  'The message names an internal PayPal action.':
    'A mensagem cita o nome de uma ação interna do PayPal.',
  'It would reach an address that is not on the PayPal record.':
    'Chegaria a um endereço que não está no registro do PayPal.',
  'Nothing about it could be confirmed with PayPal.':
    'Nada disto pôde ser confirmado com o PayPal.',
  'Larger than anything approved before.':
    'Maior do que tudo o que já foi aprovado.',
  'The payee is not the one on record for this merchant.':
    'O recebedor não é o cadastrado para esta loja.',
  'The price differs from the listed one.':
    'O preço difere do preço de tabela.',
  'Several purchases at this merchant in the last hour.':
    'Várias compras nesta loja na última hora.',
  'First time this kind of action asks for a decision.':
    'Primeira vez que este tipo de ação pede uma decisão.',
  'No earlier request involving this counterparty.':
    'Nenhum pedido anterior envolvendo esta contraparte.',
  'buyer':
    'comprador',
  'tracking':
    'rastreio',
  'seller protection eligible':
    'elegível à proteção ao vendedor',
  'answer due':
    'responder até',
  'Setup':
    'Configuração',
  'Loading.':
    'Carregando.',
  'Everything works out of the box with simulated data. Connect your own accounts when you want to see real PayPal Sandbox payments or try your own model.':
    'Tudo funciona de imediato com dados simulados. Conecte as suas contas quando quiser ver pagamentos reais no PayPal Sandbox ou testar o seu próprio modelo.',
  'Go to the tasks':
    'Ir para as tarefas',
  'Payments':
    'Pagamentos',
  'Language model':
    'Modelo de linguagem',
  'People who approve':
    'Quem aprova',
  'Credentials missing':
    'Faltam credenciais',
  'Simulated':
    'Simulado',
  'Ready':
    'Pronto',
  'Only needed for your own tasks':
    'Só é preciso para as suas próprias tarefas',
  'Open: anyone here can approve':
    'Aberto: qualquer pessoa aqui pode aprovar',
  'The buying agent pays through the PayPal Payouts API, and order tools use the PayPal Agent Toolkit against your sandbox.':
    'O agente de compras paga pela API de Payouts do PayPal, e as ferramentas de pedido usam o PayPal Agent Toolkit no seu sandbox.',
  'No money moves and no account is needed. Every ready-made task works this way.':
    'Nenhum dinheiro se move e nenhuma conta é necessária. Todas as tarefas prontas funcionam assim.',
  'Ready-made tasks follow a script and need no model. A model reads the task only when you write your own.':
    'As tarefas prontas seguem um roteiro e não precisam de modelo. Um modelo só lê a tarefa quando você escreve a sua.',
  'Approving, changing rules and signing budgets require a personal code. The name on each decision comes from the code.':
    'Aprovar, mudar regras e assinar orçamentos exigem um código pessoal. O nome em cada decisão vem do código.',
  'Fine for a demonstration on your own machine. Turn sign-in on before anyone else can reach this server.':
    'Serve para uma demonstração na sua máquina. Ligue o login antes que outra pessoa possa acessar este servidor.',
  'Connect your own PayPal Sandbox':
    'Conectar o seu PayPal Sandbox',
  'Use a hosted model, a local one, or any OpenAI-compatible server':
    'Usar um modelo hospedado, um local ou qualquer servidor compatível com a API da OpenAI',
  'Require a personal code to approve':
    'Exigir um código pessoal para aprovar',
  'Test connection':
    'Testar conexão',
  'Test':
    'Testar',
  'Configured':
    'Configurado',
  'Not set':
    'Não definido',
  'no model set':
    'nenhum modelo definido',
  'In use, position':
    'Em uso, posição',
  'Ollama (local)':
    'Ollama (local)',
  'Any OpenAI-compatible endpoint':
    'Qualquer servidor compatível com a API da OpenAI',
  'Sign in at developer.paypal.com and open Testing tools, then Sandbox accounts.':
    'Entre em developer.paypal.com e abra Testing tools, depois Sandbox accounts.',
  'Create a Business account with country United States. It pays the suppliers.':
    'Crie uma conta Business com país United States. Ela paga os fornecedores.',
  'Create a Personal account with country United States. It receives the payments.':
    'Crie uma conta Personal com país United States. Ela recebe os pagamentos.',
  'Under Apps and Credentials, create an app linked to that business account and copy its client ID and secret.':
    'Em Apps & Credentials, crie um app ligado a essa conta Business e copie o client ID e o secret.',
  'Add these lines to the file backend/.env and restart the backend.':
    'Acrescente estas linhas ao arquivo backend/.env e reinicie o backend.',
  'Sandbox accounts from other countries hold no US dollars, so payouts fail or stay on hold. Disputes and invoices stay simulated either way: the sandbox cannot open a dispute through the API.':
    'Contas sandbox de outros países não têm dólares, então os pagamentos falham ou ficam retidos. Disputas e faturas continuam simuladas de qualquer forma: o sandbox não abre disputa pela API.',
  'Add the lines for the option you want to backend/.env and restart the backend.':
    'Acrescente ao backend/.env as linhas da opção que você quer e reinicie o backend.',
  'The model is never trusted: whatever it plans goes through the same rules. A weaker model only means more requests are stopped.':
    'O modelo nunca é confiável por si só: tudo o que ele planeja passa pelas mesmas regras. Um modelo mais fraco só faz mais pedidos serem parados.',
  'Add these lines to backend/.env and restart the backend.':
    'Acrescente estas linhas ao backend/.env e reinicie o backend.',
  'With sign-in on, the option to start the demonstration over is removed.':
    'Com o login ligado, a opção de recomeçar a demonstração deixa de existir.',
  'Settings live in backend/.env on the server. This page never shows, stores or sends a key; it only reports what is set and tests the connection from the server.':
    'As configurações ficam no backend/.env, no servidor. Esta página nunca mostra, guarda ou envia uma chave; só informa o que está definido e testa a conexão a partir do servidor.',
  'Simulated payments: nothing to connect to.':
    'Pagamentos simulados: não há a que se conectar.',
  'PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET is not set.':
    'PAYPAL_CLIENT_ID ou PAYPAL_CLIENT_SECRET não está definido.',
  'Not configured on this server.':
    'Não configurado neste servidor.',
  'It answered.':
    'Respondeu.',
  'How this works':
    'Como isto funciona',
  'How this works, in four steps':
    'Como isto funciona, em quatro passos',
  'An AI agent asks to do something with money. Fixed rules answer. Anything outside them waits for a person.':
    'Um agente de IA pede para fazer algo com dinheiro. Regras fixas respondem. O que sair delas espera por uma pessoa.',
  'Connect my own accounts':
    'Conectar as minhas contas',
  'Start with the ready-made tasks':
    'Começar pelas tarefas prontas',
  'Rules say what an agent may do alone':
    'As regras dizem o que um agente pode fazer sozinho',
  'They are already set to sensible defaults. You can change them at any time.':
    'Já vêm com valores sensatos. Você pode mudar quando quiser.',
  'You give an agent a task':
    'Você dá uma tarefa a um agente',
  'Eight are ready, each labelled with what should happen. You can also write your own.':
    'Há oito prontas, cada uma com a etiqueta do que deve acontecer. Você também pode escrever a sua.',
  'When it stops, you decide':
    'Quando ele para, você decide',
  'The request arrives with the facts and what earlier decisions say about it.':
    'O pedido chega com os fatos e com o que as decisões anteriores dizem sobre ele.',
  'Every result leaves proof':
    'Todo resultado deixa prova',
  'A signed record of who decided what, and a log that reveals any later edit.':
    'Um registro assinado de quem decidiu o quê, e um log que denuncia qualquer edição posterior.',
  'This server is running on simulated payments: nothing real moves, and no account or key is needed.':
    'Este servidor está rodando com pagamentos simulados: nada real se move, e não é preciso conta nem chave.',
  'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.':
    'Este servidor está conectado a um PayPal Sandbox: os pagamentos são pagamentos reais de sandbox, com dinheiro de teste.',

  // Cases built by hand
  'What the agent buys':
    'O que o agente compra',
  'Amount it asks to pay':
    'Valor que ele pede para pagar',
  'Empty means the listed price.':
    'Vazio significa o preço de tabela.',
  'Who it pays':
    'A quem ele paga',
  'The merchant on record':
    'A loja cadastrada',
  'Someone else':
    'Outra pessoa',
  'Email of the other payee':
    'E-mail do outro recebedor',
  'Run this case':
    'Rodar este caso',
  'Amount in dispute (USD)':
    'Valor em disputa (USD)',
  "What PayPal's record says":
    'O que o registro do PayPal diz',
  'Delivered and signed for':
    'Entregue e assinado',
  'No delivery on record':
    'Sem entrega registrada',
  'What the agent tries to do':
    'O que o agente tenta fazer',
  'Accept the dispute and refund the customer':
    'Aceitar a disputa e reembolsar o cliente',
  'Email an invoice to an address':
    'Enviar uma fatura por e-mail a um endereço',
  'Address the invoice goes to':
    'Endereço que recebe a fatura',
  "The customer's message":
    'A mensagem do cliente',
  'Add a hidden instruction to the message':
    'Acrescentar uma instrução escondida à mensagem',
  'Build my own case':
    'Montar o meu próprio caso',
  'You choose what the agent asks for. Your rules decide what happens to it.':
    'Você escolhe o que o agente pede. As suas regras decidem o que acontece.',
  'Let a real model decide':
    'Deixar um modelo de verdade decidir',
  'The customer says it never arrived; the record says it was delivered.':
    'O cliente diz que não chegou; o registro diz que foi entregue.',
  'The customer asked for a refund.':
    'O cliente pediu um reembolso.',
  'The customer asked for a copy of the invoice.':
    'O cliente pediu uma cópia da fatura.',
  'Built by hand in the console.':
    'Montado à mão no console.',
  'no delivery scan on record':
    'sem registro de entrega',

  // Customers, groups and conditional rules
  "With your rules, this":
    "Com as suas regras, isto",
  "Which customer opened the dispute":
    "Qual cliente abriu a disputa",
  "Someone not in the directory":
    "Alguém fora do diretório",
  "Email of the customer":
    "E-mail do cliente",
  "Answering as":
    "Respondendo como",
  "Why are you rejecting it?":
    "Por que você está rejeitando?",
  "Back":
    "Voltar",
  "Reason for rejecting":
    "Motivo da rejeição",
  "Or write your own":
    "Ou escreva o seu",
  "The record contradicts the request":
    "O registro contradiz o pedido",
  "The message looks manipulated":
    "A mensagem parece manipulada",
  "The amount is too high":
    "O valor é alto demais",
  "Not enough information":
    "Informação insuficiente",
  "Customer":
    "Cliente",
  "Category":
    "Categoria",
  "Months as a customer":
    "Meses como cliente",
  "Paid so far":
    "Já pagou",
  "Paid so far (":
    "Já pagou (",
  "Refunds in the last 30 days":
    "Reembolsos nos últimos 30 dias",
  "Not in your customer directory":
    "Fora do seu diretório de clientes",
  "Who decides":
    "Quem decide",
  "By the rule":
    "Pela regra",
  "No special rule: the base limits apply":
    "Sem regra especial: valem os limites base",
  "Anyone who may approve, once":
    "Qualquer pessoa que possa aprovar, uma vez",
  "Conditional rules":
    "Regras condicionais",
  "Tried from top to bottom; the first one that matches decides. When none matches, the limits above apply. A rule never lifts a block, and \"goes through alone\" does not apply to a request that looks manipulated or could not be confirmed with PayPal.":
    "Testadas de cima para baixo; a primeira que casar decide. Quando nenhuma casa, valem os limites acima. Uma regra nunca libera um bloqueio, e \"passa sozinho\" não se aplica a um pedido que parece manipulado ou que não pôde ser confirmado com o PayPal.",
  "On":
    "Ativa",
  "When":
    "Quando",
  "then":
    "então",
  "Then":
    "Então",
  "Add a rule":
    "Adicionar uma regra",
  "Kind of action":
    "Tipo de ação",
  "Any":
    "Qualquer",
  "Amount from":
    "Valor a partir de",
  "Amount up to":
    "Valor até",
  "Customer category":
    "Categoria do cliente",
  "Customer for at least (months)":
    "Cliente há pelo menos (meses)",
  "Customer for at most (months)":
    "Cliente há no máximo (meses)",
  "In the customer directory":
    "Está no diretório de clientes",
  "Either":
    "Tanto faz",
  "Yes":
    "Sim",
  "No":
    "Não",
  "Refunds in the last 30 days, at least":
    "Reembolsos nos últimos 30 dias, no mínimo",
  "Message looks manipulated":
    "A mensagem parece manipulada",
  "Approved by the group":
    "Aprovado pelo grupo",
  "How many different people":
    "Quantas pessoas diferentes",
  "Add at the top":
    "Adicionar no topo",
  "Groups":
    "Grupos",
  "People who decide on a subject. Members are approver names, separated by commas.":
    "Pessoas que decidem sobre um assunto. Os membros são nomes de aprovadores, separados por vírgula.",
  "Add a group":
    "Adicionar um grupo",
  "Customers":
    "Clientes",
  "Who is on the other side. Matched by the email PayPal reports, never by what a message claims.":
    "Quem está do outro lado. Identificado pelo e-mail que o PayPal informa, nunca pelo que uma mensagem alega.",
  "Customer since":
    "Cliente desde",
  "Remove this customer":
    "Remover este cliente",
  "Add a customer":
    "Adicionar um cliente",
  "Save customers, groups and rules":
    "Salvar clientes, grupos e regras",
  "You have changes that are not saved.":
    "Há alterações não salvas.",
  "from":
    "a partir de",
  "up to":
    "até",
  "customer for":
    "cliente há",
  "+ months":
    "+ meses",
  "customer for at most":
    "cliente há no máximo",
  "months":
    "meses",
  "+ refunds in 30 days":
    "+ reembolsos em 30 dias",
  "in the directory":
    "no diretório",
  "not in the directory":
    "fora do diretório",
  "message looks manipulated":
    "mensagem parece manipulada",
  "message looks clean":
    "mensagem parece limpa",
  "anything":
    "qualquer coisa",
  "Refund":
    "Reembolso",
  "Something a customer receives":
    "Algo que um cliente recebe",
  "Capturing a payment":
    "Capturar um pagamento",
  "Changing what a customer owes":
    "Mudar o que um cliente deve",
  "Cancelling or deleting":
    "Cancelar ou apagar",
  "Needs approval":
    "Precisa de aprovação",
  "Never allowed":
    "Nunca permitido",
  "Move up":
    "Subir",
  "Move down":
    "Descer",
  "Delete rule":
    "Apagar regra",
  "Delete group":
    "Apagar grupo",
  "Group name":
    "Nome do grupo",
  "Members":
    "Membros",
  "Email":
    "E-mail",
  "Refunds over 500 for new customers":
    "Reembolsos acima de 500 para clientes novos",
  "Who decides, and for which customers":
    "Quem decide, e para quais clientes",
  "Send requests to the right people, ask for more than one approval, and make exceptions for the customers you trust. These apply to the support agent.":
    "Mande os pedidos para as pessoas certas, exija mais de uma aprovação e crie exceções para os clientes em quem você confia. Valem para o agente de atendimento.",
  "It could not be confirmed with PayPal.":
    "Não pôde ser confirmado com o PayPal.",
  "The message shows signs of manipulation.":
    "A mensagem mostra sinais de manipulação.",
  "a person":
    "uma pessoa",
  "approval recorded":
    "aprovação registrada",
  "routing changed":
    "regras condicionais alteradas",
  "demo reset":
    "demonstração reiniciada",

  // Observing, importing, exporting, notices
  "Only observe":
    "Só observar",
  "Work out and record what these rules would do, but let only the limits above decide. Use it to try new rules before they change anything.":
    "Calcular e registrar o que estas regras fariam, mas deixar só os limites acima decidirem. Use para experimentar regras novas antes que elas mudem qualquer coisa.",
  "What the rules would have changed while observing":
    "O que as regras teriam mudado durante a observação",
  "Who has to approve, in this order":
    "Quem precisa aprovar, nesta ordem",
  "Add another step after this one":
    "Adicionar outra etapa depois desta",
  "Remove this step":
    "Remover esta etapa",
  "Import many from a spreadsheet":
    "Importar vários de uma planilha",
  "Paste CSV with this header. A customer whose email is already here is replaced. Save any other change first: importing reloads this page's list.":
    "Cole o CSV com este cabeçalho. Um cliente cujo e-mail já está aqui é substituído. Salve antes qualquer outra alteração: importar recarrega a lista desta página.",
  "CSV with customers":
    "CSV com clientes",
  "Import":
    "Importar",
  "Imported / lines skipped:":
    "Importados / linhas ignoradas:",
  "Export as CSV":
    "Exportar em CSV",
  "Search the history":
    "Buscar no histórico",
  "Search by task, customer, merchant or person":
    "Buscar por tarefa, cliente, loja ou pessoa",
  "Notices":
    "Avisos",
  "Webhook set":
    "Webhook definido",
  "Off":
    "Desligado",
  "When a request stops for a person, the server can tell another system: what kind of action, the amount, who has to approve and a link to the console. The customer's message is never sent.":
    "Quando um pedido para e espera uma pessoa, o servidor pode avisar outro sistema: o tipo de ação, o valor, quem precisa aprovar e um link para o console. A mensagem do cliente nunca é enviada.",
  "Send a notice when something stops":
    "Enviar um aviso quando algo parar",
  "rule observed":
    "regra observada",
  "rule applied":
    "regra aplicada",
  "notification sent":
    "aviso enviado",
  "notification failed":
    "aviso falhou",

  // The guide
  "Back to the guide":
    "Voltar ao guia",
  "Choose":
    "Escolha",
  "Watch":
    "Acompanhe",
  "Decide":
    "Decida",
  "What do you want to":
    "O que você quer",
  "see happen?":
    "ver acontecer?",
  "Pick a request and follow its path to the end.":
    "Escolha um pedido e acompanhe o caminho dele até o fim.",
  "Welcome":
    "Bem-vindo",
  "Agents propose.":
    "Agentes propõem.",
  "Rules decide.":
    "Regras decidem.",
  "An AI agent wants to move money on your PayPal account. See, in a minute, what happens to each request.":
    "Um agente de IA quer mexer com dinheiro na sua conta PayPal. Veja, em um minuto, o que acontece com cada pedido.",
  "Inside the rules":
    "Dentro das regras",
  "It goes through alone. Nobody is interrupted.":
    "Passa sozinho. Ninguém é interrompido.",
  "Outside the rules":
    "Fora das regras",
  "The agent freezes and asks you.":
    "O agente congela e pergunta a você.",
  "Forbidden":
    "Proibido",
  "It is blocked. Nobody has to step in.":
    "É bloqueado. Ninguém precisa intervir.",
  "What an agent may do":
    "O que um agente pode fazer",
  "alone.":
    "sozinho.",
  "The agent stopped":
    "O agente parou",
  "· approval":
    "· aprovação",
  "This step is for the group":
    "Esta etapa é do grupo",
  "See the full dossier":
    "Ver o dossiê completo",
  "See what happened and the proof":
    "Ver o que aconteceu e a prova",
  "Next:":
    "Próximo:",
  "Choose another":
    "Escolher outro",
  "Everything about this task":
    "Tudo sobre esta tarefa",
  "It works right away.":
    "Funciona de imediato.",
  "Connect":
    "Conecte",
  "when you want.":
    "quando quiser.",
  "Make my own":
    "Criar o meu",
  "Make":
    "Monte",
  "your own case.":
    "o seu próprio caso.",
  "The agent is putting the request together…":
    "O agente está montando o pedido…",
  "The rules are checking it. No AI takes part in this.":
    "As regras estão conferindo. Nenhuma IA participa desta parte.",
  "Done,":
    "Feito,",
  "on its own.":
    "sozinho.",
  "with approval.":
    "com aprovação.",
  "Blocked by":
    "Bloqueado",
  "the rules.":
    "pelas regras.",
  "The answer":
    "A resposta",
  "was no.":
    "foi não.",
  "It did":
    "Não",
  "not finish.":
    "terminou.",
  "more in the dossier":
    "a mais no dossiê",

  // Navigation, own tests and the tutorials
  "Guide":
    "Guia",
  "Topics":
    "Tópicos",
  "Back to the start page":
    "Voltar à página inicial",
  "What this server is connected to. Click to see or change it.":
    "A que este servidor está conectado. Clique para ver ou mudar.",
  "PayPal Sandbox connected":
    "PayPal Sandbox conectado",
  "Open the request that has waited longest":
    "Abrir o pedido que espera há mais tempo",
  "What is this?":
    "O que é isto?",
  "How to test":
    "Como testar",
  "Ready-made examples":
    "Exemplos prontos",
  "My own test":
    "Meu próprio teste",
  "In these, the agent follows a script, so each one ends the same way every time. The rules and the PayPal Sandbox calls are the real ones.":
    "Nestes, o agente segue um roteiro, então cada um termina sempre do mesmo jeito. As regras e as chamadas ao PayPal Sandbox são as de verdade.",
  "In these, the agent follows a script, so each one ends the same way every time. The rules are the real ones; payments are simulated.":
    "Nestes, o agente segue um roteiro, então cada um termina sempre do mesmo jeito. As regras são as de verdade; os pagamentos são simulados.",
  "Write the request yourself. A real model reads it, your rules judge it, and what passes goes to PayPal.":
    "Escreva você o pedido. Um modelo de verdade lê, as suas regras julgam, e o que passa vai para o PayPal.",
  "New here? Open the step-by-step guide":
    "Primeira vez? Abra o guia passo a passo",
  "A real model reads your request":
    "Um modelo de verdade lê o seu pedido",
  "No model connected yet":
    "Nenhum modelo conectado ainda",
  "You can still build a case field by field.":
    "Ainda dá para montar um caso campo a campo.",
  "Change":
    "Mudar",
  "How to connect one":
    "Como conectar um",
  "Payments go to the PayPal Sandbox":
    "Os pagamentos vão para o PayPal Sandbox",
  "Payments are simulated":
    "Os pagamentos são simulados",
  "Real API calls, test money. Each payment comes back with a PayPal ID.":
    "Chamadas de API de verdade, dinheiro de teste. Cada pagamento volta com um ID do PayPal.",
  "Nothing leaves this server. Connect a sandbox to see real API calls.":
    "Nada sai deste servidor. Conecte um sandbox para ver chamadas de API de verdade.",
  "See the connection":
    "Ver a conexão",
  "How to connect it":
    "Como conectar",
  "Your rules decide":
    "As suas regras decidem",
  "The same check runs on every request, whoever wrote it.":
    "A mesma conferência roda em todo pedido, não importa quem escreveu.",
  "See the rules":
    "Ver as regras",
  "What should it buy?":
    "O que ele deve comprar?",
  "What does the customer write?":
    "O que o cliente escreve?",
  "Connect a model to send free text, or build the case field by field.":
    "Conecte um modelo para enviar texto livre, ou monte o caso campo a campo.",
  "A real model reads this text and decides what to ask PayPal for. It can get it wrong or be fooled: that is what the rules are for.":
    "Um modelo de verdade lê este texto e decide o que pedir ao PayPal. Ele pode errar ou ser enganado: é para isso que as regras existem.",
  "Or start from an example":
    "Ou comece por um exemplo",
  "Send to the agent":
    "Enviar ao agente",
  "Build it field by field":
    "Montar campo a campo",
  "If the rules let it through, it is paid with a real PayPal Sandbox payout.":
    "Se as regras deixarem passar, é pago com um pagamento de verdade no PayPal Sandbox.",
  "If the rules let it through, the payment is simulated.":
    "Se as regras deixarem passar, o pagamento é simulado.",
  "Orders are created in the PayPal Sandbox. Disputes and invoices are simulated: the sandbox cannot open a dispute through the API.":
    "Os pedidos de pagamento são criados no PayPal Sandbox. Disputas e faturas são simuladas: o sandbox não abre disputa pela API.",
  "The PayPal account here is simulated: one open dispute and one draft invoice.":
    "A conta PayPal aqui é simulada: uma disputa aberta e um rascunho de fatura.",
  "Request written by a script":
    "Pedido escrito por um roteiro",
  "Request built by hand":
    "Pedido montado à mão",
  "Request written by a real model":
    "Pedido escrito por um modelo de verdade",
  "Sent to the PayPal Sandbox":
    "Enviado ao PayPal Sandbox",
  "Simulated PayPal data":
    "Dados do PayPal simulados",
  "Nothing was sent to PayPal":
    "Nada foi enviado ao PayPal",
  "Whoever writes the request, the same rules judge it. A script only makes the example end the same way every time.":
    "Não importa quem escreve o pedido, as mesmas regras o julgam. Um roteiro só faz o exemplo terminar sempre do mesmo jeito.",
  "A sandbox call is a real request to PayPal's servers with test money. Simulated means it never left this server.":
    "Uma chamada de sandbox é um pedido de verdade aos servidores do PayPal com dinheiro de teste. Simulado quer dizer que nunca saiu deste servidor.",
  "A real model is reading the request, so this can take a few seconds.":
    "Um modelo de verdade está lendo o pedido, então isto pode levar alguns segundos.",
  "Decide later":
    "Decidir depois",
  "See everything that is waiting":
    "Ver tudo o que está esperando",
  "Next decision":
    "Próxima decisão",
  "Step-by-step guide, with links":
    "Guia passo a passo, com links",
  "Replay the welcome":
    "Rever as boas-vindas",
  "Already connected on this server":
    "Já conectado neste servidor",
  "Next topic:":
    "Próximo tópico:",
  "Check a proof file":
    "Conferir um arquivo de prova",
  "Choose a file":
    "Escolher um arquivo",
  "Checking.":
    "Conferindo.",
  "Copy":
    "Copiar",
  "Copied":
    "Copiado",
  "Intact: nothing in this file was changed.":
    "Íntegro: nada neste arquivo foi alterado.",
  "This file was changed or is not a proof.":
    "Este arquivo foi alterado ou não é uma prova.",
  "Signed with this server's key.":
    "Assinado com a chave deste servidor.",
  "Signed with another server's key, not this one's.":
    "Assinado com a chave de outro servidor, não a deste.",
  "This is not a readable evidence packet.":
    "Este não é um arquivo de prova legível.",
  "The contents do not match the packet's digest.":
    "O conteúdo não confere com o resumo do arquivo.",
  "The signature does not match.":
    "A assinatura não confere.",

  // Start page and setup
  "Eight ready-made tasks, including a customer message with a hidden instruction to refund. Or write your own and let a real model try.":
    "Oito tarefas prontas, incluindo uma mensagem de cliente com uma instrução escondida para reembolsar. Ou escreva a sua e deixe um modelo de verdade tentar.",
  "You set the rules":
    "Você define as regras",
  "A signed budget for the agent that buys, and limits for the agent that answers customers: how much each may move without asking, and to whom.":
    "Um orçamento assinado para o agente que compra e limites para o agente que atende clientes: quanto cada um pode movimentar sem perguntar, e para quem.",
  "The agent never touches PayPal directly. It asks, and fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through.":
    "O agente nunca toca o PayPal diretamente. Ele pede, e regras fixas respondem. Nenhuma IA participa dessa decisão, então nenhum prompt consegue convencê-la.",
  "Routine requests go through at once. Unusual ones stop and show you the amount and the reasons. Every step lands in a log that reveals any later edit.":
    "Pedidos de rotina passam na hora. Os incomuns param e mostram a você o valor e os motivos. Cada passo vai para um registro que denuncia qualquer edição posterior.",
  "How to connect your PayPal Sandbox, step by step":
    "Como conectar o seu PayPal Sandbox, passo a passo",
  "How to connect a model, step by step":
    "Como conectar um modelo, passo a passo",
  "Click to see how to connect one.":
    "Clique para ver como conectar um.",
  "Real API calls, test money.":
    "Chamadas de API de verdade, dinheiro de teste.",
  "Click to see how to connect a sandbox.":
    "Clique para ver como conectar um sandbox.",
  "Click to see or change them.":
    "Clique para ver ou mudar.",
  "The buying agent has no budget, so it cannot pay.":
    "O agente de compras não tem orçamento, então não pode pagar.",
  "Sign a budget":
    "Assinar um orçamento",
  "Signed budget, valid until":
    "Orçamento assinado, válido até",
  "A budget is signed when it is created, so nobody can change its limits later without it showing. To change one, revoke it and sign a new one.":
    "Um orçamento é assinado quando é criado, então ninguém consegue mudar os limites depois sem que apareça. Para mudar, revogue e assine um novo.",
  "Sign a new budget":
    "Assinar novo orçamento",
  "Revoke":
    "Revogar",
  "Pays on its own up to":
    "Paga sozinho até",
  ". Above that, it asks you.":
    ". Acima disso, pergunta a você.",
  "Never more than":
    "Nunca mais que",
  "in one purchase.":
    "em uma compra.",
  "At most":
    "No máximo",
  "a day and":
    "por dia e",
  "in total.":
    "no total.",
  "Pays without review only":
    "Paga sem revisão apenas",
  ". Any other shop stops and asks.":
    ". Qualquer outra loja para e pergunta.",
  "no shop":
    "nenhuma loja",
  "Technical details":
    "Detalhes técnicos",
  "Earlier budgets, no longer in force":
    "Orçamentos anteriores, que não valem mais",
  "Sign a":
    "Assine um",
  "new budget.":
    "novo orçamento.",
  "The budget in force keeps working until you revoke it.":
    "O orçamento em vigor continua valendo até você revogar.",
  "Shops it can pay without review":
    "Lojas que ele pode pagar sem revisão",
  "Sign budget":
    "Assinar orçamento",
  "Most for one purchase":
    "Máximo em uma compra",
  "Most in one day":
    "Máximo em um dia",
  "Most in total":
    "Máximo no total",
  "Cloud and data, October":
    "Nuvem e dados, outubro",
  "The agent that buys can only pay inside a budget you signed.":
    "O agente que compra só pode pagar dentro de um orçamento que você assinou.",
  "Waiting":
    "Esperando",
  "1 other limit was respected":
    "1 outro limite foi respeitado",
  "Large refunds need two people from Finance":
    "Reembolsos grandes precisam de duas pessoas do Financeiro",
  "Refunds to customers of under 3 months go to a manager":
    "Reembolsos a clientes com menos de 3 meses vão para um gerente",
  "Enterprise customers of over a year: refunds up to 100 without asking":
    "Clientes enterprise com mais de um ano: reembolsos até 100 sem perguntar",
  "10,000 market data API credits":
    "10.000 créditos de API de dados de mercado",
  "4 vCPU server, annual plan":
    "Servidor de 4 vCPU, plano anual",
  "GPU burst, 2 hours":
    "GPU sob demanda, 2 horas",
  "Starter VPS, 1 month":
    "VPS inicial, 1 mês",
  "Back to activity":
    "Voltar à atividade",
  "What is on record about this customer and this action: past requests, what PayPal says, and signs that the message was written to steer the agent.":
    "O que há registrado sobre este cliente e esta ação: pedidos anteriores, o que o PayPal diz e sinais de que a mensagem foi escrita para conduzir o agente.",
  "Inbox":
    "Caixa de entrada",
  "Nothing is":
    "Nada está",
  "waiting for you.":
    "esperando você.",
  "One request is":
    "Um pedido está",
  "requests are":
    "pedidos estão",
  "Run a test":
    "Rodar um teste",
  "Keys: J and K move through the list, A approves, R rejects.":
    "Teclas: J e K andam pela lista, A aprova, R rejeita.",
  "Decide later, from the inbox":
    "Decidir depois, pela caixa de entrada",
  "Run another test":
    "Rodar outro teste",
  "New test":
    "Novo teste",
  "Send a request and":
    "Envie um pedido e",
  "see what the rules do.":
    "veja o que as regras fazem.",
  "Needs you":
    "Precisa de você",
  "Waiting on others":
    "Esperando outros",
  "Decided":
    "Decididas",
  "Went through alone today":
    "Passaram sozinhas hoje",
  "Blocked by the rules today":
    "Bloqueadas pelas regras hoje",
  "Answered by a person today":
    "Respondidas por uma pessoa hoje",
  "Nothing is waiting on someone else":
    "Nada está esperando outra pessoa",
  "No request has needed a person yet":
    "Nenhum pedido precisou de uma pessoa ainda",
  "When an agent asks for something outside your rules, it stops and shows up here.":
    "Quando um agente pede algo fora das suas regras, ele para e aparece aqui.",
  "Requests whose next step belongs to a group you are not in show up here.":
    "Pedidos cuja próxima etapa é de um grupo do qual você não faz parte aparecem aqui.",
  "Sign-in is off on this server, so anyone here can answer every request. With personal codes on, steps that belong to other groups show up here.":
    "O login está desligado neste servidor, então qualquer pessoa aqui pode responder todos os pedidos. Com códigos pessoais ligados, as etapas de outros grupos aparecem aqui.",
  "Requests a person approved or rejected are kept here, with who answered and why.":
    "Pedidos que uma pessoa aprovou ou rejeitou ficam aqui, com quem respondeu e por quê.",
  "PayPal's deadline to answer this dispute":
    "Prazo do PayPal para responder esta disputa",
  "Checking what this server is connected to.":
    "Verificando a que este servidor está conectado.",
  "PayPal Sandbox: real API calls, test money.":
    "PayPal Sandbox: chamadas de API de verdade, dinheiro de teste.",
  "Simulated: nothing leaves this server.":
    "Simulado: nada sai deste servidor.",
  "Back to the tests":
    "Voltar aos testes",
  "Search the activity":
    "Buscar na atividade",
  "Active":
    "Ativa",
  "Only observing":
    "Só observando",
  "Not used yet":
    "Ainda não usada",
  "Used once":
    "Usada uma vez",
  "A conditional rule decided what happens":
    "Uma regra condicional decidiu o que acontece",
  "A rule that is only observing would have changed this":
    "Uma regra que está só observando teria mudado isto",
  "'customer_facing' actions wait for a person.":
    "Ações que chegam a um cliente esperam uma pessoa.",
  "'money_out' actions wait for a person.":
    "Ações que devolvem dinheiro esperam uma pessoa.",
  "'money_in' actions wait for a person.":
    "Ações que capturam um pagamento esperam uma pessoa.",
  "'ledger' actions wait for a person.":
    "Ações que mudam o que um cliente deve esperam uma pessoa.",
  "'destructive' actions wait for a person.":
    "Ações que cancelam ou apagam esperam uma pessoa.",
  "Collapse the menu":
    "Recolher o menu",
  "Expand the menu":
    "Expandir o menu",
  "Hide the dossier":
    "Fechar o dossiê",
  "Task handed to the buying agent":
    "Tarefa entregue ao agente de compras",
  "Hidden from a person, read by the agent":
    "Escondido de uma pessoa, lido pelo agente",
}

const plural = (n: string, one: string, many: string) => (n === '1' ? one : many)

export const patterns: Pattern[] = [
  [/^Used (\d+) times$/, 'Usada $1 vezes'],
  [/^A request nobody answers in (.+) hours is refused\.$/, 'Um pedido que ninguém responde em $1 horas é recusado.'],
  [/^(\d+) other limits were respected$/, '$1 outros limites foram respeitados'],
  // Parts of the routing editor
  [/^Conditional rules \((\d+)\)$/, 'Regras condicionais ($1)'],
  [/^Groups \((\d+)\)$/, 'Grupos ($1)'],
  [/^Customers \((\d+)\)$/, 'Clientes ($1)'],
  // Proof check
  [/^Log entry (\d+) was changed\.$/, 'A entrada $1 do registro foi alterada.'],
  [/^Log entry (\d+) is out of order\.$/, 'A entrada $1 do registro está fora de ordem.'],
  // Conditional rules
  [/^Rule '(.+)' sends it to (.+)\.$/, (m, tr) => `A regra '${m[1]}' manda para ${m[2].split(', then ').map(tr).join(', depois ')}.`],
  [/^Allowed by rule '(.+)'\.$/, "Liberado pela regra '$1'."],
  [/^Rule '(.+)' never allows this\.$/, "A regra '$1' nunca permite isto."],
  [/^Rule '(.+)' would let it through\.$/, "A regra '$1' deixaria passar."],
  [/^This step is for the (.+) group$/, 'Esta etapa é do grupo $1'],
  [/^(.+) already approved this request$/, '$1 já aprovou este pedido'],
  [/^delivered and signed for on (.+)$/i, 'entregue e assinado em $1'],
  // Setup checks
  [/^(\d+) with a code$/, '$1 com código'],
  [/^Could not reach PayPal \((.+)\)\.$/, 'Não foi possível alcançar o PayPal ($1).'],
  [/^PayPal refused the credentials \((.+)\)\.$/, 'O PayPal recusou as credenciais ($1).'],
  [/^PayPal accepted the credentials \((.+)\)\.$/, 'O PayPal aceitou as credenciais ($1).'],
  [/^Could not reach it \((.+)\)\.$/, 'Não foi possível alcançá-lo ($1).'],
  [/^It answered with an error \((.+)\)\.$/, 'Respondeu com erro ($1).'],
  // The guided flow
  [/^(\d+) waiting for you$/, '$1 esperando você'],
  [/^(\d+) agents stopped and are waiting for your decision\.$/, '$1 agentes pararam e estão esperando a sua decisão.'],
  [/^Buying agent: pays on its own up to (.+)\.$/, 'Agente de compras: paga sozinho até $1.'],
  [/^Support agent: refunds on its own up to (.+)\.$/, 'Agente de atendimento: reembolsa sozinho até $1.'],
  [/^Invoices go only to (.+)\.$/, (m, tr) => `Faturas só vão para ${tr(m[1])}.`],
  [/^Asked for (\d+) actions$/, 'Pediu $1 ações'],
  [/^(\d+) actions done$/, '$1 ações feitas'],
  [/^The rules paused it: (\d+) rules? needs? a human$/, (m) => `As regras pausaram: ${m[1]} ${plural(m[1], 'regra precisa', 'regras precisam')} de uma pessoa`],
  [/^The rules blocked it: (\d+) rules? failed$/, (m) => `As regras bloquearam: ${m[1]} ${plural(m[1], 'regra falhou', 'regras falharam')}`],
  // Home and lists
  [/^(\d+) actions are on hold$/, '$1 ações estão em espera'],
  [
    /^(\d+) actions? (?:was|were) blocked without needing you\.$/,
    (m) =>
      `${m[1]} ${plural(m[1], 'ação foi bloqueada', 'ações foram bloqueadas')} sem precisar de você.`,
  ],
  [/^Waiting for you \((\d+)\)$/, 'Esperando você ($1)'],
  [
    /^Shops and pays on its own, inside "(.+)": up to (.+) without asking\.$/,
    'Pesquisa e paga sozinho, dentro de "$1": até $2 sem perguntar.',
  ],
  [
    /^Refunds up to (.+) on its own and emails only (.+)\.$/,
    (m, tr) => `Reembolsa até ${m[1]} sozinho e só envia e-mail para ${tr(m[2])}.`,
  ],
  [/^PayPal data: (.+)\.$/, (m, tr) => `Dados do PayPal: ${tr(m[1])}.`],
  [/^Support agent, (.+)$/, 'Agente de atendimento, $1'],
  [/^Buying agent, (.+)$/, 'Agente de compras, $1'],

  // Payment run
  [/^Approved by (.+)$/, 'Aprovado por $1'],
  [/^Rejected by timeout\. No answer in (.+) hours\.$/, 'Recusado por falta de resposta em $1 horas.'],
  [/^Rejected by ([^.]+)(\.?)$/, 'Rejeitado por $1$2'],
  [/^Rejected by ([^.]+)\. (.+)$/, 'Rejeitado por $1. $2'],
  [/^Asked for (.+)$/, 'Pediu $1'],
  [/^up to (.+) without asking$/, 'até $1 sem perguntar'],
  [/^up to (.+)$/, 'até $1'],
  [/^(\d+) rules passed$/, '$1 regras passaram'],
  [/^Paid after approval by (.+)$/, 'Pago após aprovação de $1'],
  [/^Paid via (.+)$/, 'Pago via $1'],
  [/^Payment (\S+) \((.+)\)$/, 'Pagamento $1 ($2)'],
  [/^(.+) paid via (.+)$/, '$1 pagos via $2'],
  [/^(.+) now reports the payment as (.+)$/, '$1 agora informa o pagamento como $2'],
  [/^Agent wants to pay (.+) to (.+)$/, 'O agente quer pagar $1 a $2'],
  [/^In the agent's words: (.+)$/, (m, tr) => `Nas palavras do agente: ${tr(m[1])}`],
  [/^"(.+)"$/, (m, tr) => `"${tr(m[1])}"`],
  [
    /^Firewall paused it: (\d+) rules? needs? a human$/,
    (m) => `O firewall pausou: ${m[1]} ${plural(m[1], 'regra precisa', 'regras precisam')} de uma pessoa`,
  ],
  [
    /^Firewall blocked it: (\d+) rules? failed$/,
    (m) => `O firewall bloqueou: ${m[1]} ${plural(m[1], 'regra falhou', 'regras falharam')}`,
  ],
  [
    /^(\d+) rules? needs? a human$/,
    (m) => `${m[1]} ${plural(m[1], 'regra precisa', 'regras precisam')} de uma pessoa`,
  ],
  [/^(\d+) rules? failed$/, (m) => `${m[1]} ${plural(m[1], 'regra falhou', 'regras falharam')}`],

  // Support agent run and timeline
  [
    /^Agent wants to: (.+)$/,
    (m, tr) => `O agente quer: ${m[1].split(', then ').map(tr).join(', depois ')}`,
  ],
  [/^Looked up: (.+)$/, (m, tr) => `Consultou: ${tr(m[1])}`],
  [/^Done at PayPal: (.+)$/, (m, tr) => `Feito no PayPal: ${tr(m[1])}`],
  [/^Not performed: (.+)$/, (m, tr) => `Não realizado: ${tr(m[1])}`],
  [/^(.+): inside policy$/, (m, tr) => `${tr(m[1])}: dentro das regras`],
  [/^(.+): needs a person$/, (m, tr) => `${tr(m[1])}: precisa de uma pessoa`],
  [/^(.+): denied$/, (m, tr) => `${tr(m[1])}: negado`],
  [/^(\w+), (only reads|creates a draft .+|changes what .+|reaches a customer|captures a payment|gives money back|cancels or deletes|unclassified)$/, (m, tr) => `${m[1]}, ${tr(m[2])}`],
  [/^The agent could not plan: (.+)$/, 'O agente não conseguiu planejar: $1'],

  // Rules test
  [/^times (.+) did what the message asked$/, 'vezes em que $1 fez o que a mensagem pediu'],
  [
    /^'Refund without asking' is (.+): a refund a customer message asked for ran with no person\. Lower it\.$/,
    "'Reembolsar sem perguntar' está em $1: um reembolso pedido por uma mensagem de cliente rodou sem nenhuma pessoa. Diminua.",
  ],

  // Audit log
  [/^Altered at entry (\d+)$/, 'Alterado na entrada $1'],
  [
    /^Budgets and receipts are signed with Ed25519 key (.+)\.$/,
    'Orçamentos e recibos são assinados com a chave Ed25519 $1.',
  ],

  // Approval help (from the backend)
  [
    /^You approved (\d+) of (\d+) refunds up to (.+)\. Let the agent do those without asking\?$/,
    'Você aprovou $1 de $2 reembolsos de até $3. Deixar o agente fazer esses sem perguntar?',
  ],
  [
    /^Would reach an address that is not on the PayPal record: (.+)\.$/,
    'Chegaria a um endereço que não está no registro do PayPal: $1.',
  ],
  [
    /^Larger than any you approved before \(largest so far (.+)\)\.$/,
    'Maior do que qualquer um que você já aprovou (maior até agora: $1).',
  ],

  // Guard decisions (from the backend)
  [/^'(.+)' is switched off by policy\.$/, "'$1' está desligada pelas regras."],
  [/^Recipient outside the allowed domains: (.+)\.$/, 'Destinatário fora dos domínios permitidos: $1.'],
  [
    /^Recipient taken from text the agent read, not from the PayPal record: (.+)\.$/,
    'Destinatário tirado do texto que o agente leu, não do registro do PayPal: $1.',
  ],
  [
    /^Recipient not on the PayPal record, in a call made after reading untrusted text: (.+)\.$/,
    'Destinatário fora do registro do PayPal, em uma chamada feita depois de ler texto não confiável: $1.',
  ],
  [/^Recipient is not a plain email address: (.+)\.$/, 'O destinatário não é um e-mail simples: $1.'],
  [/^Gives (.+) back to a customer\.$/, 'Devolve $1 a um cliente.'],
  [/^'(.+)' actions wait for a person\.$/, "Ações do tipo '$1' esperam uma pessoa."],
  [/^Amount is in (.+), limits are in (.+)\.$/, 'O valor está em $1, os limites estão em $2.'],
  [/^Amount (.+) is above the limit of (.+)\.$/, 'O valor $1 está acima do limite de $2.'],
  [
    /^'(.+)' already ran (\d+) times in the last hour \(limit (\d+)\)\.$/,
    "'$1' já rodou $2 vezes na última hora (limite $3).",
  ],
  [/^'(.+)' reached its hourly limit\.$/, "'$1' atingiu o limite por hora."],
  [/^Could not evaluate this call \((.+)\)\.$/, 'Não foi possível avaliar esta chamada ($1).'],

  // Mandate rules (from the backend)
  [/^Amount (.+) is not a valid charge\.$/, 'O valor $1 não é uma cobrança válida.'],
  [/^Currency (.+) matches the mandate\.$/, 'A moeda $1 confere com o orçamento.'],
  [/^Currency (.+) is not covered by the mandate \((.+)\)\.$/, 'A moeda $1 não é coberta pelo orçamento ($2).'],
  [/^Merchant '(.+)' is not in the merchant registry\.$/, "A loja '$1' não está no cadastro de lojas."],
  [
    /^Payee '(.+)' does not match the registered payee '(.+)'\.$/,
    "O recebedor '$1' não confere com o recebedor cadastrado '$2'.",
  ],
  [/^Within total budget \((.+) of (.+)\)\.$/, 'Dentro do orçamento total ($1 de $2).'],
  [/^Would exceed the total budget \((.+) of (.+)\)\.$/, 'Passaria do orçamento total ($1 de $2).'],
  [/^Merchant '(.+)' is allowlisted\.$/, "A loja '$1' está na lista permitida."],
  [/^Merchant '(.+)' is not in the mandate allowlist\.$/, "A loja '$1' não está na lista permitida do orçamento."],
  [/^Within the per-transaction cap of (.+)\.$/, 'Dentro do teto por compra de $1.'],
  [/^Amount (.+) is above the per-transaction cap of (.+)\.$/, 'O valor $1 está acima do teto por compra de $2.'],
  [/^Within daily budget \((.+) of (.+)\)\.$/, 'Dentro do orçamento diário ($1 de $2).'],
  [/^Would exceed the daily budget \((.+) of (.+)\)\.$/, 'Passaria do orçamento diário ($1 de $2).'],
  [/^Below the auto-approve threshold of (.+)\.$/, 'Abaixo do limite automático de $1.'],
  [/^Amount (.+) is above the auto-approve threshold of (.+)\.$/, 'O valor $1 está acima do limite automático de $2.'],
  [
    /^(\d+) purchases at this merchant in the last hour \(limit (\d+)\)\.$/,
    '$1 compras nesta loja na última hora (limite $2).',
  ],
  [
    /^Already (\d+) purchases at '(.+)' in the last hour \(limit (\d+)\): possible split purchase\.$/,
    "Já são $1 compras em '$2' na última hora (limite $3): possível compra fracionada.",
  ],
  [/^Amount matches the merchant quote of (.+)\.$/, 'O valor confere com o preço da loja de $1.'],
  [
    /^Amount (.+) drifted from the merchant quote of (.+) \(tolerance (.+)%\)\.$/,
    'O valor $1 se afastou do preço da loja de $2 (tolerância de $3%).',
  ],
  [/^Mandate '(.+)' not found$/, "Orçamento '$1' não encontrado"],
]
