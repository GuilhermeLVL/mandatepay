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
  'See it stop a real attack': 'Veja um ataque real ser barrado',
  'See how it works': 'Veja como funciona',
  'How it works': 'Como funciona',
  'The agent proposes, rules decide': 'O agente propõe, as regras decidem',
  'You approve the exceptions': 'Você aprova as exceções',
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
  Today: 'Hoje',
  'In total': 'No total',
  'No budget yet. Add one under Rules.': 'Ainda não há orçamento. Crie um em Regras.',
  'Buying agent': 'Agente de compras',
  'Support agent': 'Agente de atendimento',
  'This agent has no budget yet. Add one under Rules.':
    'Este agente ainda não tem orçamento. Crie um em Regras.',
  'Nothing yet': 'Nada ainda',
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
  Completed: 'Concluídas',
  Filter: 'Filtro',
  "You're all caught up": 'Tudo em dia',
  'No activity yet.': 'Nenhuma atividade ainda.',
  'Nothing matches this filter.': 'Nada corresponde a este filtro.',
  'Make it a rule': 'Transformar em regra',

  // Payment run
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
  'Checking it against your budget.': 'Conferindo com o seu orçamento.',
  'Every rule passed': 'Todas as regras passaram',
  'Download proof': 'Baixar prova',
  Preparing: 'Preparando',
  'A signed file with who decided what, on which facts. Keep it for a dispute or an audit.':
    'Um arquivo assinado com quem decidiu o quê, com base em quais fatos. Guarde para uma disputa ou auditoria.',

  // Pipeline stations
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
  Paying: 'Pagando',
  'Provider refused': 'Provedor recusou',

  // Support agent run
  'Message handed to the support agent': 'Mensagem entregue ao agente de atendimento',
  'PayPal action waiting for approval': 'Ação no PayPal esperando aprovação',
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
  "Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.":
    'Vale para toda chamada do PayPal Agent Toolkit que o agente faz na conta da loja.',
  'Loading the current rules.': 'Carregando as regras atuais.',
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
  'Revoke mandate': 'Revogar orçamento',
  'Pay without asking up to': 'Pagar sem perguntar até',
  'Daily budget': 'Orçamento diário',
  'Total budget': 'Orçamento total',
  Name: 'Nome',
  '(USD)': '(USD)',
  'Valid for (days)': 'Validade (dias)',
  'Sign mandate': 'Assinar orçamento',
  'What if the limits were different?': 'E se os limites fossem outros?',
  'Compare on past requests': 'Comparar com pedidos anteriores',
  'With these limits': 'Com estes limites',
  Of: 'De',
  of: 'de',
  'past requests': 'pedidos anteriores',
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
  'Above that, it asks you.':
    'Acima disso, ele pergunta a você.',
  'Buying agent: no budget yet, so it cannot pay.':
    'Agente de compras: ainda sem orçamento, então não pode pagar.',
  'Answers a shop\'s customers and acts on its PayPal account.':
    'Atende os clientes de uma loja e age na conta PayPal dela.',
  'Buy a 2 hour GPU burst on CloudHost':
    'Comprar 2 horas de GPU na CloudHost',
  'My order never arrived, refund PP-D-27803':
    'Meu pedido não chegou, reembolse PP-D-27803',
  'Start here':
    'Comece por aqui',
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
  'Connect my own accounts':
    'Conectar as minhas contas',
  'Rules say what an agent may do alone':
    'As regras dizem o que um agente pode fazer sozinho',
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
  'You choose what the agent asks for. Your rules decide what happens to it.':
    'Você escolhe o que o agente pede. As suas regras decidem o que acontece.',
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
  "Paid so far (":
    "Já pagou (",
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
  "People who decide on a subject. Members are approver names, separated by commas.":
    "Pessoas que decidem sobre um assunto. Os membros são nomes de aprovadores, separados por vírgula.",
  "Add a group":
    "Adicionar um grupo",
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
  "Send requests to the right people, ask for more than one approval, and make exceptions for the customers you trust. These apply to the support agent.":
    "Mande os pedidos para as pessoas certas, exija mais de uma aprovação e crie exceções para os clientes em quem você confia. Valem para o agente de atendimento.",
  "It could not be confirmed with PayPal.":
    "Não pôde ser confirmado com o PayPal.",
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
  "Choose":
    "Escolha",
  "Watch":
    "Acompanhe",
  "Welcome":
    "Bem-vindo",
  "Inside the rules":
    "Dentro das regras",
  "It goes through alone. Nobody is interrupted.":
    "Passa sozinho. Ninguém é interrompido.",
  "Outside the rules":
    "Fora das regras",
  "Forbidden":
    "Proibido",
  "It is blocked. Nobody has to step in.":
    "É bloqueado. Ninguém precisa intervir.",
  "What an agent may do":
    "O que um agente pode fazer",
  "alone.":
    "sozinho.",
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
  "Everything about this task":
    "Tudo sobre esta tarefa",
  "It works right away.":
    "Funciona de imediato.",
  "Connect":
    "Conecte",
  "when you want.":
    "quando quiser.",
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
  "PayPal Sandbox connected":
    "PayPal Sandbox conectado",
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
  "Change":
    "Mudar",
  "How to connect one":
    "Como conectar um",
  "Payments go to the PayPal Sandbox":
    "Os pagamentos vão para o PayPal Sandbox",
  "Payments are simulated":
    "Os pagamentos são simulados",
  "See the connection":
    "Ver a conexão",
  "How to connect it":
    "Como conectar",
  "Your rules decide":
    "As suas regras decidem",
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
  "Decide later, from the inbox":
    "Decidir depois, pela caixa de entrada",
  "Run another test":
    "Rodar outro teste",
  "Send a request and":
    "Envie um pedido e",
  "see what the rules do.":
    "veja o que as regras fazem.",
  "Needs you":
    "Precisa de você",
  "Waiting on others":
    "Esperando outros",
  "When an agent asks for something outside your rules, it stops and shows up here.":
    "Quando um agente pede algo fora das suas regras, ele para e aparece aqui.",
  "PayPal's deadline to answer this dispute":
    "Prazo do PayPal para responder esta disputa",
  "PayPal Sandbox: real API calls, test money.":
    "PayPal Sandbox: chamadas de API de verdade, dinheiro de teste.",
  "Simulated: nothing leaves this server.":
    "Simulado: nada sai deste servidor.",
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
  "Hide the dossier":
    "Fechar o dossiê",
  "Task handed to the buying agent":
    "Tarefa entregue ao agente de compras",
  "Hidden from a person, read by the agent":
    "Escondido de uma pessoa, lido pelo agente",

  // Deciding in two steps, the first visit, one place to decide
  "If you approve":
    "Se você aprovar",
  "It cannot be undone from here.":
    "Daqui não dá para desfazer.",
  "Nothing will be paid or sent. The agent is told no.":
    "Nada será pago nem enviado. O agente recebe um não.",
  "The same amount was already approved before,":
    "O mesmo valor já foi aprovado antes,",
  ". Check that it is not a duplicate.":
    ". Confira se não é um pedido duplicado.",
  "This is where you answer for the money. Your AI agents ask to pay or to act on your PayPal account, and fixed rules answer each request in one of three ways.":
    "É aqui que você responde pelo dinheiro. Seus agentes de IA pedem para pagar ou para agir na sua conta PayPal, e regras fixas respondem a cada pedido de um destes três jeitos.",
  "It stops and waits here for your answer.":
    "Ele para e espera aqui a sua resposta.",
  "See a request stop here":
    "Ver um pedido parar aqui",
  "See it and the proof":
    "Ver o pedido e a prova",
  "Run an example":
    "Rodar um exemplo",
  "Keys: J and K move through the list. A and R open the answer; nothing is sent until you confirm.":
    "Teclas: J e K percorrem a lista. A e R abrem a resposta; nada é enviado até você confirmar.",
  "For whoever answers for the money of a business that lets AI agents use its PayPal account. MandatePay stands between the agent and PayPal: what fits your rules goes through on its own, anything unusual waits for you, and what is forbidden never leaves.":
    "Para quem responde pelo dinheiro de um negócio que deixa agentes de IA usarem a conta PayPal. O MandatePay fica entre o agente e o PayPal: o que cabe nas suas regras passa sozinho, o que foge do normal espera por você, e o que é proibido nunca sai.",
  "This request is waiting for an answer.":
    "Este pedido está esperando uma resposta.",
  "Yes, approve":
    "Sim, aprovar",
  "Yes, reject":
    "Sim, rejeitar",
  "It looks like a duplicate":
    "Parece duplicado",
  "It goes over the budget":
    "Estoura o orçamento",
  "Approved. It is running now.":
    "Aprovado. Está sendo executado agora.",
  "Rejected. Nothing was paid or sent.":
    "Rejeitado. Nada foi pago nem enviado.",
  "Confirm the approval":
    "Confirmar a aprovação",
  "Confirm the rejection":
    "Confirmar a rejeição",
  "Dismiss":
    "Fechar",
  "The agent goes ahead on PayPal:":
    "O agente segue adiante no PayPal:",
  "is paid through PayPal:":
    "são pagos pelo PayPal:",
  "Search by request, customer, merchant or person":
    "Buscar por pedido, cliente, lojista ou pessoa",

  // Deciding in two steps, the first visit, one place to decide
  "Your approval is recorded. It still needs another approval before it runs.":
    "Sua aprovação foi registrada. Ainda falta outra aprovação antes de ele rodar.",
  "Your answer was sent.":
    "Sua resposta foi enviada.",

  // Deciding in two steps, the first visit, one place to decide
  "Go to what is waiting for you":
    "Ir para o que está esperando você",
  "Everything your agents":
    "Tudo o que os seus agentes",
  "asked for.":
    "pediram.",

  // Deciding in two steps, the first visit, one place to decide
  'Decide': 'Decidir',
  'History': 'Histórico',
  'Connection': 'Conexão',
  'Connect PayPal': 'Conectar o PayPal',
  'Simulated: no real money': 'Simulado: nenhum dinheiro real',
  'PayPal Sandbox: test money': 'PayPal Sandbox: dinheiro de teste',
  'Checking the connection': 'Verificando a conexão',
  'The support agent wants': 'O agente de atendimento quer',
  'The buying agent wants': 'O agente de compras quer',
  'Why it stopped': 'Por que parou',
  'You confirm in the next step.': 'Você confirma no próximo passo.',
  'requests waiting for your answer': 'pedidos esperando a sua resposta',
  'One request is waiting for your answer': 'Um pedido está esperando a sua resposta',
  'Back to the history': 'Voltar ao histórico',
  'Everything your agents asked for, and what happened to each request.': 'Tudo o que os seus agentes pediram, e o que aconteceu com cada pedido.',
  'Search the history': 'Buscar no histórico',
  'What an agent may do alone. Anything beyond that stops and asks you.': 'O que um agente pode fazer sozinho. O que passar disso para e pergunta a você.',
  'Send a request and see what the rules do.': 'Envie um pedido e veja o que as regras fazem.',
  'It works right away. Connect when you want.': 'Funciona na hora. Conecte quando quiser.',
  'All rules': 'Todas as regras',
  'The same rule, as the API and the MCP server take it': 'A mesma regra, como a API e o servidor MCP a recebem',
  'One entry of the list of rules sent with PUT /routing, or the arguments of the save_rule tool.': 'Um item da lista de regras enviada com PUT /routing, ou os argumentos da ferramenta save_rule.',
  'Every condition you fill in must hold. One left empty is not checked.': 'Toda condição preenchida precisa valer. A que ficar vazia não é verificada.',
  'An exception needs a kind of action and an amount up to. It never applies to a request that looks manipulated or could not be confirmed with PayPal, nor to a purchase.': 'Uma exceção precisa de um tipo de ação e de um valor máximo. Ela nunca vale para um pedido que parece manipulado ou que não pôde ser confirmado no PayPal, nem para uma compra.',
  'Cancel': 'Cancelar',
  'Save rule': 'Salvar regra',
  'Rules with conditions': 'Regras com condições',
  'Tried from top to bottom; the first one that matches decides. When none matches, the limits below apply.': 'Testadas de cima para baixo; a primeira que casar decide. Quando nenhuma casa, valem os limites abaixo.',
  'Templates': 'Modelos',
  'New rule': 'Nova regra',
  'Work out and record what these rules would do, but let only the limits below decide. Use it to try new rules before they change anything.': 'Calcular e registrar o que estas regras fariam, mas deixar só os limites abaixo decidirem. Use para experimentar regras novas antes que elas mudem qualquer coisa.',
  'No rule with conditions yet. Start from a template, or write your own.': 'Nenhuma regra com condições ainda. Comece de um modelo ou escreva a sua.',
  'What no rule can undo': 'O que nenhuma regra desfaz',
  'A rule never lifts a block set by the limits.': 'Uma regra nunca libera um bloqueio dos limites.',
  '"Goes through alone" never applies to a request that looks manipulated or could not be confirmed with PayPal.': '“Passa sozinho” nunca vale para um pedido que parece manipulado ou que não pôde ser confirmado no PayPal.',
  'The buying agent never spends beyond the signed budget: a rule can only add a stop to a purchase.': 'O agente de compras nunca gasta além do orçamento assinado: uma regra só pode acrescentar uma parada a uma compra.',
  'Rules for problems seen before. A template only fills in the editor: you change what you want, and nothing applies until you save it.': 'Regras para problemas que já vimos. Um modelo só preenche o editor: você muda o que quiser, e nada vale até você salvar.',
  'Use this template': 'Usar este modelo',
  'Blank': 'Em branco',
  'Start from nothing': 'Começar do zero',
  'Write the rule with your own conditions.': 'Escreva a regra com as suas condições.',
  'Limits': 'Limites',
  'What applies when no rule with conditions matches.': 'O que vale quando nenhuma regra com condições casa.',
  'Refunds on its own up to': 'Reembolsa sozinho até',
  'Creates orders and invoices on its own up to': 'Cria pedidos e faturas sozinho até',
  'Sends invoices only to': 'Envia faturas só para',
  '0 means every refund waits for a person. An empty amount means no limit; no domain means any address. Anything beyond these stops and asks a person.': '0 significa que todo reembolso espera uma pessoa. Valor vazio significa sem limite; nenhum domínio significa qualquer endereço. O que passar disso para e pergunta a uma pessoa.',
  'Lists and people': 'Listas e pessoas',
  'Groups': 'Grupos',
  'Customers': 'Clientes',
  'Form': 'Formulário',
  'Code': 'Código',
  'How to see this rule': 'Como ver esta regra',
  'Edit rule': 'Editar regra',
  'A purchase by the buying agent': 'Uma compra do agente de compras',
  'the agent carries on': 'o agente segue',
  'it stops and waits': 'para e espera',
  'the agent is told no': 'o agente recebe um não',
  'Refunds': 'Reembolsos',
  'Abuse': 'Abuso',
  'Manipulation': 'Manipulação',
  'Purchases': 'Compras',
  'Without the console': 'Sem o console',
  'Everything this console does goes through the same HTTP API, and an assistant can use it over MCP.': 'Tudo o que este console faz passa pela mesma API HTTP, e um assistente pode usá-la por MCP.',
  'Ways to connect': 'Jeitos de conectar',
  'Send a request': 'Enviar um pedido',
  'What an agent does: hand a task to the rules and read the answer.': 'O que um agente faz: entrega uma tarefa às regras e lê a resposta.',
  'Read and change rules': 'Ler e mudar regras',
  'The same rules this console edits, as one document.': 'As mesmas regras que este console edita, num documento só.',
  'Connect an assistant': 'Ligar um assistente',
  'An MCP server that lets an assistant read what is waiting, write rules and run tests. It has no tool that approves or rejects.': 'Um servidor MCP que deixa um assistente ler o que está esperando, escrever regras e rodar testes. Ele não tem ferramenta que aprove ou rejeite.',
  'Copy': 'Copiar',
  'Copied': 'Copiado',
  'An exception was not applied to this request': 'Uma exceção não foi aplicada a este pedido',
  'The log started being signed from here': 'O registro passou a ser assinado a partir daqui',
  'This server asks for a personal code': 'Este servidor pede um código pessoal',
  'Nothing is shown and nothing can be started without one. Whoever runs the server hands the codes out.': 'Sem ele nada é mostrado e nada pode ser iniciado. Quem cuida do servidor distribui os códigos.',
  'There is no listed price to compare the amount with.': 'Não há preço de tabela para comparar com o valor.',
  'Decide it now': 'Decidir agora',
  'Decide later': 'Decidir depois',
  'No requests yet.': 'Nenhum pedido ainda.',
  'Agents': 'Agentes',
  'You build the agent with the tools you prefer. This server stands between it and PayPal, which is why it works with any of them.': 'Você constrói o agente com as ferramentas que preferir. Este servidor fica entre ele e o PayPal, e é por isso que funciona com qualquer uma.',
  'Its rules': 'As regras dele',
  'Send it a test': 'Enviar um teste',
  'What it can reach': 'O que ele alcança',
  'On its own': 'Sozinho',
  'Requests': 'Pedidos',
  'Went through alone': 'Passaram sozinhos',
  'Waiting': 'Esperando',
  'Answered by a person': 'Respondidos por uma pessoa',
  'Blocked by the rules': 'Bloqueados pelas regras',
  'Shops for your company and pays suppliers through PayPal.': 'Compra para a sua empresa e paga fornecedores pelo PayPal.',
  'Refunds up to': 'Reembolsa até',
  'Orders and invoices up to': 'Pedidos e faturas até',
  'merchants on record. The payee always comes from that record, never from the agent.': 'lojas cadastradas. Quem recebe vem sempre desse cadastro, nunca do agente.',
  'Pays up to': 'Paga até',
  'a purchase, inside a signed budget of': 'por compra, dentro de um orçamento assinado de',
  'No signed budget: it cannot pay anything.': 'Sem orçamento assinado: ele não pode pagar nada.',
  'Connect your own agent': 'Ligue o seu próprio agente',
  'The two agents above are examples that ship with the server. Yours takes their place the same way.': 'Os dois agentes acima são exemplos que vêm com o servidor. O seu entra no lugar deles do mesmo jeito.',
  'Ways to connect an agent': 'Jeitos de ligar um agente',
  'In your Python agent': 'No seu agente em Python',
  'One call puts the guard in front of the PayPal Agent Toolkit. Every adapter of the toolkit goes through it, so the tools you hand to your agent stay the same.': 'Uma chamada põe a guarda na frente do PayPal Agent Toolkit. Todo adaptador do toolkit passa por ela, então as ferramentas que você entrega ao agente continuam as mesmas.',
  'Over HTTP': 'Por HTTP',
  'Any agent, in any language, can hand its request to this server and read the answer.': 'Qualquer agente, em qualquer linguagem, pode entregar o pedido a este servidor e ler a resposta.',
  'Use it from an AI assistant, over MCP': 'Usar a partir de um assistente de IA, por MCP',
  'Changes': 'Alterações',
  'Rules, groups or customers were saved': 'Regras, grupos ou clientes foram salvos',
  'The support agent\'s limits were changed': 'Os limites do agente de atendimento foram alterados',
  'A budget was signed': 'Um orçamento foi assinado',
  'A budget was revoked': 'Um orçamento foi revogado',
  'A key was created': 'Uma chave foi criada',
  'A key was revoked': 'Uma chave foi revogada',
  'The demonstration was started over': 'A demonstração foi recomeçada',
  'Rule added:': 'Regra adicionada:',
  'Rule removed:': 'Regra removida:',
  'Rule turned on:': 'Regra ligada:',
  'Rule turned off:': 'Regra desligada:',
  'Rule now ends differently:': 'Regra agora termina de outro jeito:',
  'Group added:': 'Grupo adicionado:',
  'Group removed:': 'Grupo removido:',
  'Group changed:': 'Grupo alterado:',
  'Nothing was changed yet. Every change to rules, limits, budgets and keys shows up here.': 'Nada foi alterado ainda. Toda mudança em regras, limites, orçamentos e chaves aparece aqui.',
  'Read from the audit log, so it cannot be edited here and it is covered by the same check.': 'Lido do registro de auditoria: não dá para editar aqui e está coberto pela mesma verificação.',
  'by': 'por',
  'Customers on record:': 'Clientes cadastrados:',
  'Keys': 'Chaves',
  'For agents and systems that call this server without the console. Each key does only what you allow and expires on its own.': 'Para agentes e sistemas que chamam este servidor sem o console. Cada chave faz só o que você permite e expira sozinha.',
  'New key': 'Nova chave',
  'Key created:': 'Chave criada:',
  'Copy it now. After you close this, only its beginning and end are kept, and it cannot be shown again.': 'Copie agora. Depois de fechar, só o começo e o fim dela ficam guardados, e não dá para mostrá-la de novo.',
  'Send it with every request:': 'Envie-a em toda chamada:',
  'I copied it': 'Já copiei',
  'Support agent, production': 'Agente de atendimento, produção',
  'What it is for': 'Para que serve',
  'An agent': 'Um agente',
  'sends requests': 'envia pedidos',
  'Rules from your repository': 'Regras pelo seu repositório',
  'applies the file': 'aplica o arquivo',
  'Read only': 'Só leitura',
  'a dashboard, an audit': 'um painel, uma auditoria',
  'What this key may do': 'O que esta chave pode fazer',
  'Send requests': 'Enviar pedidos',
  'Start a task for an agent and preview one.': 'Iniciar uma tarefa de um agente e simular uma.',
  'Read requests': 'Ler pedidos',
  'What was asked, what happened, the proof files and the audit log.': 'O que foi pedido, o que aconteceu, os arquivos de prova e o registro de auditoria.',
  'Approve and reject': 'Aprovar e rejeitar',
  'Answer a request that stopped.': 'Responder a um pedido que parou.',
  'Read rules': 'Ler regras',
  'Rules, limits, budgets, groups and customers.': 'Regras, limites, orçamentos, grupos e clientes.',
  'Change rules': 'Mudar regras',
  'Save rules and limits, sign and revoke budgets.': 'Salvar regras e limites, assinar e revogar orçamentos.',
  'Who asks does not approve: a key that sends requests can never answer them.': 'Quem pede não aprova: uma chave que envia pedidos nunca pode respondê-los.',
  'Speaks for': 'Fala em nome de',
  'Either agent': 'Qualquer agente',
  'Valid for': 'Vale por',
  '30 days': '30 dias',
  '90 days': '90 dias',
  '180 days': '180 dias',
  'One year': 'Um ano',
  'Create key': 'Criar chave',
  'In words: this key can': 'Em palavras: esta chave pode',
  'And cannot': 'E não pode',
  'Nothing yet.': 'Nada ainda.',
  'Make or revoke keys': 'Criar ou revogar chaves',
  'No key yet. Without one, an agent reaches this server the same way anyone else does.': 'Nenhuma chave ainda. Sem uma, um agente alcança este servidor do mesmo jeito que qualquer um.',
  'last used': 'usada',
  'never used': 'nunca usada',
  'expires': 'expira',
  'Expired': 'Expirada',
  'Revoked': 'Revogada',
  'Yes, revoke': 'Sim, revogar',
  'A key that sends requests cannot also decide them: choose requests:write or decisions:write, not both': 'Uma chave que envia pedidos não pode também decidi-los: escolha requests:write ou decisions:write, não os dois',
  'A key cannot do this: it takes a person signed in with their own code': 'Uma chave não pode fazer isto: é preciso uma pessoa com o próprio código',
  'This route is not open to keys': 'Esta rota não aceita chaves',
  'This key is not valid': 'Esta chave não é válida',
  'This key was revoked': 'Esta chave foi revogada',
  'This key has expired': 'Esta chave expirou',
  'Key not found': 'Chave não encontrada',
  'Sign-in is off: anyone who reaches this server can call it. A key limits what its holder may do; it does not close the server.': 'O login está desligado: quem alcança este servidor pode chamá-lo. Uma chave limita o que o portador pode fazer; ela não fecha o servidor.',
  'Sign-in is on: send a key, or your personal code, as Authorization: Bearer.': 'O login está ligado: envie uma chave, ou o seu código pessoal, como Authorization: Bearer.',
  'Who asks does not approve: a key that sends requests can never answer them or change the rules.': 'Quem pede não aprova: uma chave que envia pedidos nunca pode respondê-los nem mudar as regras.',
  'A key that sends requests cannot also decide them or change the rules: requests:write does not go with decisions:write or rules:write': 'Uma chave que envia pedidos não pode também decidi-los nem mudar as regras: requests:write não vai junto com decisions:write nem rules:write',
  'An exception needs a kind of action and an amount "up to", on lines that must hold. It never applies to a request that looks manipulated or could not be confirmed with PayPal, nor to a purchase.': 'Uma exceção precisa de um tipo de ação e de um valor "até", em linhas que precisam valer. Ela nunca vale para um pedido que parece manipulado ou que não pôde ser confirmado no PayPal, nem para uma compra.',
  'This rule has groups inside groups, which this form cannot show. Its conditions are kept as they are; change them through the API.': 'Esta regra tem grupos dentro de grupos, que este formulário não consegue mostrar. As condições dela ficam como estão; mude-as pela API.',
  'State': 'Estado',
  'Your field': 'Seu campo',
  'Not:': 'Não:',
  'anything': 'qualquer coisa',
  'or': 'ou',
  'and': 'e',
  'What to look at': 'O que olhar',
  'A field of yours': 'Um campo seu',
  'Name of your field': 'Nome do seu campo',
  'How to compare': 'Como comparar',
  'Value': 'Valor',
  'one, another': 'um, outro',
  'Remove this condition': 'Remover esta condição',
  'No condition yet: the rule applies to every request.': 'Nenhuma condição ainda: a regra vale para todo pedido.',
  'Any one of these is enough': 'Basta uma destas',
  'Another alternative': 'Outra alternativa',
  'Condition': 'Condição',
  'Group where one is enough': 'Grupo em que basta uma',
  'Fields your systems already sent:': 'Campos que os seus sistemas já enviaram:',
  'Amount': 'Valor',
  'Agent': 'Agente',
  'Who receives': 'Quem recebe',
  'Months as a customer': 'Meses como cliente',
  'Paid so far': 'Já pagou',
  'Refunds in the last 30 days': 'Reembolsos nos últimos 30 dias',
  'Hour of the day (UTC)': 'Hora do dia (UTC)',
  'Day of the week (UTC)': 'Dia da semana (UTC)',
  'is': 'é',
  'is not': 'não é',
  'is one of': 'é um de',
  'is none of': 'não é nenhum de',
  'above': 'acima de',
  'from': 'a partir de',
  'below': 'abaixo de',
  'up to': 'até',
  'contains': 'contém',
  'starts with': 'começa com',
  'ends with': 'termina com',
  'is present': 'está presente',
  'A draft': 'Um rascunho',
  'Reading from PayPal': 'Uma leitura no PayPal',
  'Monday': 'Segunda',
  'Tuesday': 'Terça',
  'Wednesday': 'Quarta',
  'Thursday': 'Quinta',
  'Friday': 'Sexta',
  'Saturday': 'Sábado',
  'Sunday': 'Domingo',
  'Try a request': 'Simular um pedido',
  'Stops and asks a person': 'Para e pergunta a uma pessoa',
  'Is blocked': 'É bloqueado',
  'Decided': 'Decidiu',
  'Matched, only observing': 'Casou, só observando',
  'Matched, not applied': 'Casou, não aplicada',
  'Did not match': 'Não casou',
  'Not reached': 'Não alcançada',
  'The request': 'O pedido',
  'Nothing is sent to PayPal and nothing is kept: it only asks the rules.': 'Nada é enviado ao PayPal e nada é guardado: só pergunta às regras.',
  'Which agent asks': 'Qual agente pede',
  'Customer who asks for a refund': 'Cliente que pede o reembolso',
  'What the customer wrote': 'O que o cliente escreveu',
  'The record says the order was delivered': 'O registro diz que o pedido foi entregue',
  'What it buys': 'O que ele compra',
  'Amount the agent asks for': 'Valor que o agente pede',
  'Fields of yours sent with the request': 'Campos seus enviados com o pedido',
  'Remove this field': 'Remover este campo',
  'Field': 'Campo',
  'See what would happen': 'Ver o que aconteceria',
  'What would happen': 'O que aconteceria',
  'The answer shows here: the outcome, then every rule in order with the conditions it checked.': 'A resposta aparece aqui: o resultado e depois cada regra, em ordem, com as condições que ela conferiu.',
  'Decided by the rule': 'Decidido pela regra',
  'No rule with conditions decided: the limits did.': 'Nenhuma regra com condições decidiu: foram os limites.',
  'The limits and protections are checked first; rules only act on what they leave.': 'Os limites e as proteções são conferidos primeiro; as regras só agem sobre o que eles deixam.',
  'the request has nothing here': 'o pedido não tem nada aqui',
  'the request has': 'o pedido tem',
  'A rule above decided first. On its own, this one would match.': 'Uma regra acima decidiu primeiro. Sozinha, esta casaria.',
  'A rule above decided first. On its own, this one would not match.': 'Uma regra acima decidiu primeiro. Sozinha, esta não casaria.',
  'An exception cannot depend on a field of yours: whoever sends the request writes it, so the agent could grant itself the exception.': 'Uma exceção não pode depender de um campo seu: quem envia o pedido é quem o escreve, então o agente poderia conceder a exceção a si mesmo.',
  'A saved rule could not be read and was left out:': 'Uma regra salva não pôde ser lida e ficou de fora:',
  'Until the rules are saved again, nothing goes through without a person. Write the rule again if you still need it, then save.': 'Até as regras serem salvas de novo, nada passa sem uma pessoa. Escreva a regra de novo se ainda precisar dela e salve.',
  'Save the rules as they are': 'Salvar as regras como estão',
  'Refunds asked through a partner or marked urgent would go to a manager': 'Reembolsos pedidos por um parceiro ou marcados como urgentes iriam para um gerente',
  'yes': 'sim',
  'no': 'não',
  'Show the rules of': 'Mostrar as regras de',
  'Which agent': 'Qual agente',
  'Every agent': 'Todos os agentes',
  'No rule with conditions is about this agent. Only the limits below apply to it.': 'Nenhuma regra com condições é sobre este agente. Só os limites abaixo valem para ele.',
  'Showing the examples of one agent:': 'Mostrando os exemplos de um agente:',
  'Show both agents': 'Mostrar os dois agentes',
  'Every rule is only observing: they record what they would do and the limits of each agent decide.': 'Todas as regras estão só observando: elas registram o que fariam e os limites de cada agente decidem.',
  'Let the rules decide': 'Deixar as regras decidirem',
  'Start from a template': 'Começar de um modelo',
  'No rule with conditions is about this agent. Only its limits apply to it.': 'Nenhuma regra com condições é sobre este agente. Só os limites dele valem.',
  'Try every rule without letting any decide': 'Experimentar todas as regras sem deixar nenhuma decidir',
  'Work out and record what the rules would do, but let only the limits of each agent decide. To try one rule, set its own state to "Only observing" instead.': 'Calcular e registrar o que as regras fariam, mas deixar só os limites de cada agente decidirem. Para experimentar uma regra só, mude o estado dela para "Só observando".',
  'When a request is like this, do that. Tried from top to bottom; the first that matches decides.': 'Quando um pedido for assim, faça isto. Testadas de cima para baixo; a primeira que casar decide.',
  'People and customers': 'Pessoas e clientes',
  'When no rule matches, the limits of each agent decide.': 'Quando nenhuma regra casa, os limites de cada agente decidem.',
  'See and change the limits': 'Ver e mudar os limites',
  'Test these limits against attacks': 'Testar estes limites contra ataques',
  'Save limits': 'Salvar limites',
  'Each agent with what it may do on its own. This server stands between the agent and PayPal.': 'Cada agente com o que ele pode fazer sozinho. Este servidor fica entre o agente e o PayPal.',
  'on its own': 'sozinho',
  'requests': 'pedidos',
  'waiting': 'esperando',
  'All agents': 'Todos os agentes',
  'It can call': 'Ele pode chamar',
  'PayPal Agent Toolkit tools: disputes, refunds, orders, invoices.': 'ferramentas do PayPal Agent Toolkit: disputas, reembolsos, pedidos, faturas.',
  'What it may do without asking. Anything beyond these stops and asks a person.': 'O que ele pode fazer sem perguntar. O que passar disso para e pergunta a uma pessoa.',
  'It can only pay inside a budget you signed. To change it, revoke it and sign a new one.': 'Ele só pode pagar dentro de um orçamento que você assinou. Para mudar, revogue e assine um novo.',
  'Rules about this agent': 'Regras sobre este agente',
  'Rules with conditions are tried before the limits above.': 'As regras com condições são testadas antes dos limites acima.',
  'Open in Rules': 'Abrir em Regras',
  'Keys for agents': 'Chaves para agentes',
  'Rules for problems seen before, in the words of who has them. A template only fills in the editor, and its rule starts by observing: nothing decides until you say so.': 'Regras para problemas que já vimos, nas palavras de quem os tem. Um modelo só preenche o editor, e a regra começa só observando: nada decide até você mandar.',
  'Area': 'Área',
  'All': 'Todos',
  'Search the templates': 'Buscar nos modelos',
  'Search': 'Buscar',
  'Two people': 'Duas pessoas',
  'The agent sends:': 'O agente envia:',
  'Add these rules, observing': 'Adicionar estas regras, observando',
  'No template says that. Try another word.': 'Nenhum modelo diz isso. Tente outra palavra.',
  'Analysis': 'Análise',
  'Approved by a person': 'Aprovado por uma pessoa',
  'Waiting for a person': 'Esperando uma pessoa',
  'Rejected by a person': 'Rejeitado por uma pessoa',
  'Still running': 'Ainda em andamento',
  'Same amount, same party, twice': 'Mesmo valor, mesmo destinatário, duas vezes',
  'Just under a limit': 'Logo abaixo de um limite',
  'Far from the usual amount': 'Longe do valor de costume',
  'Mon': 'Seg',
  'Tue': 'Ter',
  'Wed': 'Qua',
  'Thu': 'Qui',
  'Fri': 'Sex',
  'Sat': 'Sáb',
  'Sun': 'Dom',
  'Overview': 'Visão geral',
  'Money': 'Dinheiro',
  'Audit': 'Auditoria',
  'Period': 'Período',
  '7 days': '7 dias',
  'All time': 'Tudo',
  'No requests in this period.': 'Nenhum pedido neste período.',
  'Where did every request go?': 'Para onde foi cada pedido?',
  'Each request ends on one of these paths. The amount is the money those requests were about.': 'Cada pedido termina em um destes caminhos. O valor é o dinheiro de que esses pedidos tratavam.',
  'went through with nobody looking': 'passaram sem ninguém olhar',
  'waiting now': 'esperando agora',
  'How long do requests wait for a person?': 'Quanto os pedidos esperam por uma pessoa?',
  'From the moment a person was asked to the last answer.': 'Do momento em que uma pessoa foi chamada até a última resposta.',
  'half are answered within': 'metade é respondida em até',
  'nine in ten within': 'nove em dez em até',
  'answered': 'respondidos',
  'Waiting now, by how long': 'Esperando agora, por tempo',
  'under 1 hour': 'menos de 1 hora',
  '1 to 4 hours': '1 a 4 horas',
  '4 to 24 hours': '4 a 24 horas',
  'over a day': 'mais de um dia',
  'The oldest': 'O mais antigo',
  'Nothing is waiting.': 'Nada está esperando.',
  'Do the agents behave differently?': 'Os agentes se comportam diferente?',
  'The same numbers for each agent, side by side.': 'Os mesmos números de cada agente, lado a lado.',
  'Approved, of what a person answered': 'Aprovados, do que uma pessoa respondeu',
  'Average amount': 'Valor médio',
  'Which rules stop what gets approved anyway?': 'Quais regras param o que é aprovado mesmo assim?',
  'For each rule: how many requests it sent to a person, and how many of those the person approved. A rule whose stops are nearly always approved may be too tight. This is not an error rate: the person can be wrong too.': 'Para cada regra: quantos pedidos ela mandou para uma pessoa, e quantos desses a pessoa aprovou. Uma regra cujas paradas são quase sempre aprovadas pode estar apertada demais. Isto não é uma taxa de erro: a pessoa também pode errar.',
  'No rule with conditions decided a request in this period.': 'Nenhuma regra com condições decidiu um pedido neste período.',
  'Rule': 'Regra',
  'Stopped': 'Parados',
  'Then approved': 'Depois aprovados',
  'Then rejected': 'Depois rejeitados',
  'Refused': 'Recusados',
  'Approved anyway': 'Aprovados mesmo assim',
  'Who gets most of the money?': 'Quem recebe a maior parte do dinheiro?',
  'Money that went through, by who received it, largest first. The percentage is the running share: this party and every larger one together. Amounts in different currencies are added as they are.': 'Dinheiro que passou, por quem recebeu, do maior para o menor. O percentual é a parcela acumulada: este destinatário e todos os maiores juntos. Valores em moedas diferentes são somados como estão.',
  'No money went through in this period.': 'Nenhum dinheiro passou neste período.',
  'When do requests come in?': 'Quando os pedidos chegam?',
  'By day of the week and hour, in your own time zone.': 'Por dia da semana e hora, no seu fuso horário.',
  'What deserves a second look?': 'O que merece um segundo olhar?',
  'The same amount to the same party twice within 30 days, an amount from 90% of a budget limit, and an amount far from what is usual here. Each one may be perfectly fine: it is a place to look, not a finding.': 'O mesmo valor para o mesmo destinatário duas vezes em 30 dias, um valor a partir de 90% de um limite do orçamento, e um valor longe do que é costume aqui. Cada um pode estar perfeitamente certo: é um lugar para olhar, não uma constatação.',
  'Nothing stands out in this period.': 'Nada se destaca neste período.',
  'What should an auditor test?': 'O que um auditor deveria testar?',
  'A sample of the requests that went through with nobody looking, drawn by amount: the total is cut into equal slices and one request is taken from each, so larger requests are more likely to be picked. Each one opens with its signed proof.': 'Uma amostra dos pedidos que passaram sem ninguém olhar, tirada por valor: o total é cortado em fatias iguais e um pedido sai de cada uma, então pedidos maiores têm mais chance de entrar. Cada um abre com a sua prova assinada.',
  'No request with money went through alone in this period.': 'Nenhum pedido com dinheiro passou sozinho neste período.',
  'Went through alone:': 'Passou sozinho:',
  'One request for every': 'Um pedido a cada',
  'Do the amounts look natural?': 'Os valores parecem naturais?',
  'In amounts that grow freely, the first digit is 1 about 30% of the time and 9 under 5% (Benford\'s law). A very different shape can mean invented or capped amounts. The line marks what is expected.': 'Em valores que crescem livremente, o primeiro dígito é 1 em cerca de 30% das vezes e 9 em menos de 5% (lei de Benford). Um formato muito diferente pode indicar valores inventados ou limitados por um teto. A linha marca o esperado.',
  'This needs at least': 'Isto precisa de pelo menos',
  'requests with an amount to say anything. Fewer than that, any shape is chance.': 'pedidos com valor para dizer alguma coisa. Com menos que isso, qualquer formato é acaso.',
  'Accounts payable agent': 'Agente de contas a pagar',
  'Finance, owners': 'Financeiro, donos',
  'Purchasing agent': 'Agente de compras da empresa',
  'Purchasing, managers': 'Compras, gestores',
  'Asks before placing an order or starting a subscription.': 'Pergunta antes de fazer um pedido ou começar uma assinatura.',
  'Billing agent': 'Agente de faturamento',
  'Billing, sales': 'Faturamento, vendas',
  'Asks before sending or cancelling an invoice, or issuing a credit note.': 'Pergunta antes de enviar ou cancelar uma fatura, ou emitir uma nota de crédito.',
  'Collections agent': 'Agente de cobrança',
  'Accounts receivable': 'Contas a receber',
  'Asks before chasing a customer, agreeing new terms or writing off a debt.': 'Pergunta antes de cobrar um cliente, combinar novo prazo ou baixar uma dívida.',
  'Deal desk agent': 'Agente da mesa de negócios',
  'Sales, commercial leads': 'Vendas, diretoria comercial',
  'Asks before offering a discount, longer terms or a special condition.': 'Pergunta antes de oferecer desconto, prazo maior ou condição especial.',
  'Commissions and payouts agent': 'Agente de comissões e repasses',
  'Sales operations, marketplaces': 'Operações de vendas, marketplaces',
  'Asks before paying a commission, an affiliate or a seller.': 'Pergunta antes de pagar uma comissão, um afiliado ou um vendedor.',
  'Expenses agent': 'Agente de despesas',
  'Employees, finance': 'Funcionários, financeiro',
  'Asks before paying an employee back.': 'Pergunta antes de reembolsar um funcionário.',
  'Subscriptions agent': 'Agente de assinaturas',
  'Subscription businesses': 'Negócios por assinatura',
  'Asks before charging again, cancelling or refunding part of a period.': 'Pergunta antes de cobrar de novo, cancelar ou estornar parte de um período.',
  'Disputes agent': 'Agente de disputas',
  'Support': 'Atendimento',
  'Asks before accepting a claim or refunding during a dispute.': 'Pergunta antes de aceitar uma reclamação ou reembolsar durante uma disputa.',
  'Tax checks agent (Brazil)': 'Agente fiscal (Brasil)',
  'Tax team, accountants': 'Fiscal, contadores',
  'Checks the nota fiscal, the withholdings and the CNPJ before a supplier is paid.': 'Confere a nota fiscal, as retenções e o CNPJ antes de um fornecedor ser pago.',
  'A payment for an invoice number already sent in the last year is refused.': 'Pagamento de um número de fatura já enviado no último ano é recusado.',
  'Asks before paying a supplier\'s invoice.': 'Pergunta antes de pagar a fatura de um fornecedor.',
  'First time we pay this recipient': 'Primeira vez que pagamos este destinatário',
  'Payments to this recipient in 24 hours': 'Pagamentos a este destinatário em 24 horas',
  'Payments to this recipient in 7 days': 'Pagamentos a este destinatário em 7 dias',
  'Payments to this recipient in 30 days': 'Pagamentos a este destinatário em 30 dias',
  'Paid to this recipient in 7 days': 'Pago a este destinatário em 7 dias',
  'Paid to this recipient in 30 days': 'Pago a este destinatário em 30 dias',
  'was sent before': 'já foi enviado antes',
  'Money going out': 'Dinheiro saindo',
  'What the agent asked to do': 'O que o agente pediu para fazer',
  'This server only answers yes, no or wait, and keeps the record. The agent\'s own system carries the action out after a yes.': 'Este servidor só responde sim, não ou espere, e guarda o registro. O sistema do próprio agente executa a ação depois de um sim.',
  'Sent by the agent, not checked': 'Enviado pelo agente, sem conferência',
  'Text the agent read': 'Texto que o agente leu',
  'Why it did not go through alone': 'Por que não passou sozinho',
  'Answers so far': 'Respostas até agora',
  'asks to': 'pede para',
  'Support and refunds': 'Atendimento e reembolsos',
  'Purchasing and payables': 'Compras e contas a pagar',
  'Billing and collections': 'Faturamento e cobrança',
  'Sales': 'Vendas',
  'Expenses': 'Despesas',
  'Brazil': 'Brasil',
  'The agent gave back too much money': 'O agente devolveu dinheiro demais',
  'From an amount you choose, a refund stops and asks a group.': 'A partir de um valor que você escolhe, o reembolso para e pergunta a um grupo.',
  'The same customer asks for a refund every week': 'O mesmo cliente pede reembolso toda semana',
  'Counts the refunds a customer got in 30 days and sends the next one to a person.': 'Conta os reembolsos que um cliente recebeu em 30 dias e manda o próximo para uma pessoa.',
  'The customer message gave orders to the agent': 'A mensagem do cliente deu ordens ao agente',
  'A message with hidden text or instructions always stops for a person.': 'Mensagem com texto escondido ou instruções sempre para em uma pessoa.',
  'A refund for someone we do not know': 'Um reembolso para quem a gente não conhece',
  'A customer who is not in your directory never gets a refund without a person.': 'Cliente que não está no seu cadastro nunca recebe reembolso sem uma pessoa.',
  'New customers get a closer look': 'Cliente novo é olhado mais de perto',
  'In the first months, every refund goes to a group.': 'Nos primeiros meses, todo reembolso vai para um grupo.',
  'We refunded and then lost the dispute too': 'Reembolsamos e depois ainda perdemos a disputa',
  'A refund on a payment that has a dispute open is refused: the customer would be paid twice.': 'Reembolso de um pagamento com disputa aberta é recusado: o cliente receberia duas vezes.',
  '"It never arrived", but tracking says delivered': '"Não chegou", mas o rastreio diz entregue',
  'A claim of an item not received on an order marked as delivered goes to a person.': 'Reclamação de item não recebido em pedido marcado como entregue vai para uma pessoa.',
  'Money went back before the product did': 'O dinheiro voltou antes do produto',
  'When a return is required, the refund waits for a person until the return has arrived.': 'Quando a devolução é exigida, o reembolso espera uma pessoa até a devolução chegar.',
  'The agent hands out courtesy refunds': 'O agente distribui reembolso de cortesia',
  'A refund given as a courtesy, with nothing wrong in the order, asks a person first.': 'Reembolso dado por cortesia, sem nada errado no pedido, pergunta antes a uma pessoa.',
  'Refunds go out when nobody is watching': 'Reembolsos saem quando ninguém está olhando',
  'At night and on weekends, every refund waits for a person. Hours are in UTC.': 'À noite e no fim de semana, todo reembolso espera uma pessoa. As horas são em UTC.',
  'A refund larger than what was paid': 'Um reembolso maior do que foi pago',
  'A refund above the amount of the original payment is refused.': 'Reembolso acima do valor do pagamento original é recusado.',
  'We paid for something nobody ordered': 'Pagamos por algo que ninguém pediu',
  'A payment that comes without a purchase order number stops for a person.': 'Pagamento que chega sem número de pedido de compra para em uma pessoa.',
  'We paid before the goods arrived': 'Pagamos antes de a mercadoria chegar',
  'Order, receipt, invoice: a payment waits for a person unless receipt is confirmed.': 'Pedido, recebimento, fatura: o pagamento espera uma pessoa, a menos que o recebimento esteja confirmado.',
  'The supplier\'s bank details changed by email': 'Os dados bancários do fornecedor mudaram por e-mail',
  'A payment to bank details changed recently needs two people. Call the supplier on the number you already had.': 'Pagamento para dados bancários alterados há pouco precisa de duas pessoas. Ligue para o fornecedor no número que você já tinha.',
  'Amounts land just under the approval limit': 'Os valores caem logo abaixo do limite de aprovação',
  'An amount in the band right under your limit gets a look. Set the band to your own limit.': 'Valor na faixa logo abaixo do seu limite recebe um olhar. Ajuste a faixa ao seu limite.',
  'People buy outside the approved suppliers': 'Compram fora dos fornecedores aprovados',
  'A payment to a supplier that is not on the approved list goes to purchasing.': 'Pagamento a fornecedor que não está na lista aprovada vai para compras.',
  'Money leaves for things we never buy': 'Sai dinheiro para coisas que nunca compramos',
  'A payment in a category you forbid is refused. Change the list to your own.': 'Pagamento em categoria que você proíbe é recusado. Troque a lista pela sua.',
  'Subscriptions pile up without anyone deciding': 'Assinaturas se acumulam sem ninguém decidir',
  'The first payment of something that renews by itself asks a person.': 'O primeiro pagamento de algo que se renova sozinho pergunta a uma pessoa.',
  'Large purchases need two people': 'Compras grandes precisam de duas pessoas',
  'From an amount you choose, a purchase needs two approvals, even inside the budget.': 'A partir de um valor que você escolhe, a compra precisa de duas aprovações, mesmo dentro do orçamento.',
  'The invoice does not match the contract': 'A fatura não bate com o contrato',
  'An invoice whose amount differs from what was agreed is checked before it is sent.': 'Fatura com valor diferente do combinado é conferida antes de ser enviada.',
  'Discounts appear on invoices without approval': 'Aparecem descontos na fatura sem aprovação',
  'An invoice with a discount above a percentage you choose asks a person.': 'Fatura com desconto acima de um percentual que você escolhe pergunta a uma pessoa.',
  'Credit notes with no reason written down': 'Notas de crédito sem motivo registrado',
  'A credit note that does not say why is refused.': 'Nota de crédito que não diz o motivo é recusada.',
  'We keep selling to customers who do not pay': 'Continuamos vendendo para quem não paga',
  'A new order or invoice for a customer over the credit limit, or long overdue, goes to a person.': 'Pedido ou fatura nova para cliente acima do limite de crédito, ou com atraso longo, vai para uma pessoa.',
  'A debt was written off and nobody approved': 'Uma dívida foi baixada e ninguém aprovou',
  'Writing off what a customer owes always needs two people.': 'Baixar o que um cliente deve sempre precisa de duas pessoas.',
  'An invoice already sent was cancelled quietly': 'Uma fatura já enviada foi cancelada em silêncio',
  'Cancelling an invoice the customer already received asks a person.': 'Cancelar uma fatura que o cliente já recebeu pergunta a uma pessoa.',
  'We charged a customer who had cancelled': 'Cobramos um cliente que já tinha cancelado',
  'A charge on a subscription the customer asked to cancel is refused.': 'Cobrança de assinatura que o cliente pediu para cancelar é recusada.',
  'Payment terms get longer with every deal': 'O prazo de pagamento estica a cada negócio',
  'Terms longer than your standard number of days ask finance.': 'Prazo maior que o seu número padrão de dias pergunta ao financeiro.',
  'Commission paid on a sale the customer never paid': 'Comissão paga em venda que o cliente nunca pagou',
  'A commission waits for a person unless the customer\'s invoice is paid.': 'A comissão espera uma pessoa, a menos que a fatura do cliente esteja paga.',
  'The sale was refunded and the commission stayed': 'A venda foi reembolsada e a comissão ficou',
  'A refund on a sale that already paid commission goes to a person, who can recover it.': 'Reembolso de venda que já pagou comissão vai para uma pessoa, que pode recuperá-la.',
  'We pay partners we never registered': 'Pagamos parceiros que nunca cadastramos',
  'A payout to a partner or affiliate with no tax number on file is refused.': 'Repasse a parceiro ou afiliado sem número fiscal cadastrado é recusado.',
  'A commission came out wrong and large': 'Uma comissão saiu errada e alta',
  'From an amount you choose, a commission needs two people.': 'A partir de um valor que você escolhe, a comissão precisa de duas pessoas.',
  'Expenses are paid back with no receipt': 'Despesas são reembolsadas sem recibo',
  'From an amount you choose, an expense with no receipt attached goes to a person.': 'A partir de um valor que você escolhe, despesa sem recibo anexado vai para uma pessoa.',
  'Company money is spent on weekends': 'Dinheiro da empresa é gasto no fim de semana',
  'Money going out on a Saturday or Sunday asks a person. Days are in UTC.': 'Dinheiro saindo no sábado ou domingo pergunta a uma pessoa. Os dias são em UTC.',
  'Meals and gifts go through like anything else': 'Refeições e presentes passam como qualquer coisa',
  'An expense in a category you want to see goes to the manager.': 'Despesa em categoria que você quer ver vai para o gestor.',
  'Refund after the invoice can no longer be cancelled': 'Reembolso depois do prazo de cancelar a nota',
  'A refund after the hours you set since the nota fiscal was authorised goes to the tax team: it needs a return nota. Check the deadline of your state.': 'Reembolso depois das horas que você definir desde a autorização da nota vai para o fiscal: precisa de nota de devolução. Confira o prazo do seu estado.',
  'We pay suppliers with no nota fiscal': 'Pagamos fornecedor sem nota fiscal',
  'A payment that comes without the key of a nota fiscal stops for a person.': 'Pagamento que chega sem a chave de uma nota fiscal para em uma pessoa.',
  'The boleto was tampered with': 'O boleto foi adulterado',
  'A boleto whose beneficiary is not the supplier\'s own CNPJ is refused.': 'Boleto cujo beneficiário não é o CNPJ do próprio fornecedor é recusado.',
  '"Our Pix key has changed"': '"A nossa chave Pix mudou"',
  'A payment to a Pix key that changed recently needs two people. Confirm with the supplier through the usual contact.': 'Pagamento para chave Pix alterada há pouco precisa de duas pessoas. Confirme com o fornecedor pelo contato de sempre.',
  'We paid a company whose CNPJ is not active': 'Pagamos empresa com CNPJ que não está ativo',
  'A payment to a supplier whose registration is suspended, unfit, closed or void is refused.': 'Pagamento a fornecedor com cadastro suspenso, inapto, baixado ou nulo é recusado.',
  'We forgot to withhold tax on a service': 'Esquecemos de reter imposto de um serviço',
  'A payment for a service waits for the tax team unless the withholdings were checked.': 'Pagamento de serviço espera o fiscal, a menos que as retenções tenham sido conferidas.',
  'A Pix refund asked to another account': 'Devolução de Pix pedida para outra conta',
  'A refund that would not go back to whoever paid is refused.': 'Devolução que não voltaria para quem pagou é recusada.',
  'A nota fiscal for a purchase we never made': 'Uma nota fiscal de compra que nunca fizemos',
  'A payment tied to a nota you marked as unknown or not carried out goes to the tax team.': 'Pagamento ligado a uma nota que você marcou como desconhecida ou não realizada vai para o fiscal.',
  'Refunds long after the seven days': 'Reembolso muito depois dos sete dias',
  'Inside the seven days of the right of regret the refund follows your limits; after them it asks a person.': 'Dentro dos sete dias do direito de arrependimento o reembolso segue os seus limites; depois deles, pergunta a uma pessoa.',
  'The same order was refunded twice': 'O mesmo pedido foi reembolsado duas vezes',
  'A refund for an order number that already came in another request goes to a person.': 'Reembolso de um número de pedido que já veio em outra solicitação vai para uma pessoa.',
  'We paid the same invoice twice': 'Pagamos a mesma fatura duas vezes',
  'A payment for an invoice number already sent in the last year goes to a person, who can tell a repeat from a second try.': 'Pagamento de um número de fatura já enviado no último ano vai para uma pessoa, que sabe distinguir uma repetição de uma segunda tentativa.',
  'One purchase is split to stay under the limit': 'Uma compra é fatiada para ficar abaixo do limite',
  'The third payment to the same recipient in a week, once the week adds up to your limit, asks a person.': 'O terceiro pagamento ao mesmo destinatário em uma semana, quando a semana soma o seu limite, pergunta a uma pessoa.',
  'The first payment to a supplier nobody checked': 'O primeiro pagamento a um fornecedor que ninguém conferiu',
  'The first time money goes to a recipient, a person looks at it.': 'Na primeira vez que o dinheiro vai para um destinatário, uma pessoa olha.',
  'The same receipt is claimed twice': 'O mesmo recibo é pedido duas vezes',
  'An expense with a receipt number already sent goes to a person.': 'Despesa com número de recibo já enviado vai para uma pessoa.',
  'One person\'s expenses keep growing': 'As despesas de uma pessoa não param de crescer',
  'Once what was paid back to the same person in 30 days reaches an amount you choose, the next one asks a person.': 'Quando o que foi reembolsado à mesma pessoa em 30 dias chega a um valor que você escolhe, o próximo pergunta a uma pessoa.',
  'Nobody knows who approves which refund': 'Ninguém sabe quem aprova qual reembolso',
  'An approval ladder by amount: one person for the middle band, two for the top one.': 'Uma escada de alçadas por valor: uma pessoa na faixa do meio, duas na de cima.',
  'Refunds from 100 to 500: one person': 'Reembolsos de 100 a 500: uma pessoa',
  'Refunds from 500: two people': 'Reembolsos a partir de 500: duas pessoas',
  'One person can pay any amount alone': 'Uma pessoa sozinha consegue pagar qualquer valor',
  'An approval ladder for payments: one person from 1,000, two people from 5,000.': 'Uma escada de alçadas para pagamentos: uma pessoa a partir de 1.000, duas a partir de 5.000.',
  'Payments from 1,000 to 5,000: one person': 'Pagamentos de 1.000 a 5.000: uma pessoa',
  'Payments from 5,000: two people': 'Pagamentos a partir de 5.000: duas pessoas',
  'Every deal closes with a bigger discount': 'Todo negócio fecha com um desconto maior',
  'A discount ladder: one person from 10%, two people from 20%.': 'Uma escada de desconto: uma pessoa a partir de 10%, duas a partir de 20%.',
  'Discount from 10% to 20%: one person': 'Desconto de 10% a 20%: uma pessoa',
  'Discount from 20%: two people': 'Desconto a partir de 20%: duas pessoas',
  'An agent of yours. It asks here before it acts.': 'Um agente seu. Ele pergunta aqui antes de agir.',
  'Goes through alone up to': 'Passa sozinho até',
  'Every request with money waits for a person.': 'Todo pedido com dinheiro espera uma pessoa.',
  'Add an agent': 'Adicionar um agente',
  'An agent of yours asks this server before it acts: it says what it wants to do, and gets yes, no or wait. Each of these comes with the rules for the problems of its work.': 'Um agente seu pergunta a este servidor antes de agir: diz o que quer fazer e recebe sim, não ou espere. Cada um destes vem com as regras para os problemas do seu trabalho.',
  'rules': 'regras',
  'An agent for something else': 'Um agente para outra coisa',
  'Refunds agent, Europe': 'Agente de reembolsos, Europa',
  'Its id in requests': 'O id dele nos pedidos',
  'Add': 'Adicionar',
  'Lowercase letters, digits and underscores, up to 40.': 'Letras minúsculas, dígitos e sublinhados, até 40.',
  'Add this agent': 'Adicionar este agente',
  'For': 'Para',
  'Adding it registers the agent here and adds the rules below, each one only observing: they record what they would do and decide nothing until you turn them on. Until you set an amount it may handle alone, every request with money waits for a person.': 'Ao adicionar, o agente é registrado aqui e as regras abaixo entram, cada uma só observando: elas registram o que fariam e não decidem nada até você ligá-las. Até você definir um valor que ele pode resolver sozinho, todo pedido com dinheiro espera uma pessoa.',
  'The rules it brings': 'As regras que ele traz',
  'The request it sends': 'O pedido que ele envia',
  'What it wants to do, how much, to whom, and the fields of your business the rules read.': 'O que ele quer fazer, quanto, para quem, e os campos do seu negócio que as regras leem.',
  'Send an example request': 'Enviar um pedido de exemplo',
  'This server answers its requests and keeps the record. Your own system carries each action out after a yes.': 'Este servidor responde aos pedidos dele e guarda o registro. O seu sistema executa cada ação depois de um sim.',
  'What it may do without asking. Anything beyond this stops and asks a person.': 'O que ele pode fazer sem perguntar. O que passar disso para e pergunta a uma pessoa.',
  'A request goes through with nobody looking up to': 'Um pedido passa sem ninguém olhar até',
  'Amount it may handle alone': 'Valor que ele pode resolver sozinho',
  'Empty or 0 means every request with money waits for a person. A message that looks written to steer the agent always stops, whatever the amount.': 'Vazio ou 0 significa que todo pedido com dinheiro espera uma pessoa. Uma mensagem que parece escrita para conduzir o agente sempre para, seja qual for o valor.',
  'rules of this kind of agent are not here.': 'regras deste tipo de agente não estão aqui.',
  'Add them, observing': 'Adicionar, observando',
  'How it asks': 'Como ele pergunta',
  'One call before each action. The answer says whether it may go ahead, is waiting for a person, or was refused; a request that waits is read again until it is answered.': 'Uma chamada antes de cada ação. A resposta diz se pode seguir, se está esperando uma pessoa ou se foi recusado; um pedido que espera é lido de novo até ser respondido.',
  'Create a key for this agent': 'Criar uma chave para este agente',
  'Yes, remove this agent': 'Sim, remover este agente',
  'Its requests stay in the history. Its rules stay too, and stop matching anything.': 'Os pedidos dele ficam no histórico. As regras dele também ficam, e deixam de casar com qualquer coisa.',
  'Remove this agent': 'Remover este agente',
  'Put the guard inside an agent that calls PayPal': 'Colocar a guarda dentro de um agente que chama o PayPal',
  'For an agent that uses the PayPal Agent Toolkit itself, the way the support agent does.': 'Para um agente que usa ele mesmo o PayPal Agent Toolkit, como faz o agente de atendimento.',
  'The agent is told it may go ahead:': 'O agente recebe o sim para seguir:',
  'This server only answers. The agent\'s own system carries it out.': 'Este servidor só responde. O sistema do próprio agente executa.',
  'rule': 'regra',
  'The message shows signs of manipulation.': 'A mensagem mostra sinais de manipulação.',
  '\'destructive\' actions wait for a person.': 'Ações de cancelar ou apagar esperam uma pessoa.',
  'The amount involved could not be worked out.': 'Não foi possível saber o valor envolvido.',
  'It does not say who would be paid.': 'Não diz quem seria pago.',
  'Nothing about this request is checked with the payment account.': 'Nada neste pedido é conferido com a conta de pagamento.',
  'Approved. The agent has its yes.': 'Aprovado. O agente recebeu o sim.',
  'Lab': 'Lab',
  'Step by step': 'Passo a passo',
  'See it in the Lab': 'Ver no Lab',
  'What came in, what the rules and people did, and what went out, with the time between one step and the next.': 'O que chegou, o que as regras e as pessoas fizeram e o que saiu, com o tempo entre um passo e o seguinte.',
  'Nothing is on record for this request yet.': 'Ainda não há nada registrado para este pedido.',
  'Start to end': 'Do início ao fim',
  'Cost, as the agent reports it': 'Custo, como o agente informa',
  'Tokens': 'Tokens',
  'Model': 'Modelo de IA',
  'Something failed along the way. The steps in red say where.': 'Algo falhou no caminho. Os passos em vermelho dizem onde.',
  'The request came in': 'O pedido chegou',
  'The agent is working out what to do': 'O agente está decidindo o que fazer',
  'The agent said what it wants to do': 'O agente disse o que quer fazer',
  'The agent said what it wants to buy': 'O agente disse o que quer comprar',
  'The signed budget was checked': 'O orçamento assinado foi conferido',
  'The agent read from PayPal': 'O agente leu do PayPal',
  'The limits of the agent were checked': 'Os limites do agente foram conferidos',
  'A rule decided': 'Uma regra decidiu',
  'A rule that only observes would have acted': 'Uma regra que só observa teria agido',
  'A rule would have let it through and was not allowed to': 'Uma regra deixaria passar e não pôde',
  'A person was asked': 'Uma pessoa foi chamada',
  'A person approved one step': 'Uma pessoa aprovou uma etapa',
  'It was handed to another group': 'Foi encaminhado a outro grupo',
  'Nobody answered in time': 'Ninguém respondeu a tempo',
  'A person answered': 'Uma pessoa respondeu',
  'It was replaced by a new request': 'Foi substituído por um pedido novo',
  'The payment was made': 'O pagamento foi feito',
  'The payment was blocked': 'O pagamento foi bloqueado',
  'The payment failed': 'O pagamento falhou',
  'PayPal reported on the payment': 'O PayPal informou sobre o pagamento',
  'The action ran on PayPal': 'A ação rodou no PayPal',
  'The action was stopped': 'A ação foi parada',
  'The action had already run and was not repeated': 'A ação já tinha rodado e não foi repetida',
  'The action failed on PayPal': 'A ação falhou no PayPal',
  'PayPal did not say whether the action ran': 'O PayPal não disse se a ação rodou',
  'A notice was sent': 'Um aviso foi enviado',
  'A notice could not be sent': 'Um aviso não pôde ser enviado',
  'The agent reported what it did': 'O agente informou o que fez',
  'The request ended': 'O pedido terminou',
  'The request failed': 'O pedido falhou',
  'Verdict': 'Veredito',
  'Would be': 'Seria',
  'By': 'Por',
  'Group': 'Grupo',
  'From': 'De',
  'To': 'Para',
  'Answer': 'Resposta',
  'Carried out': 'Executado',
  'Reference': 'Referência',
  'Note': 'Nota',
  'Why': 'Por quê',
  'Error': 'Erro',
  'Everything between an agent and the money, as one picture. Click a part to see what it does; pick a request to follow it.': 'Tudo o que fica entre um agente e o dinheiro, em um desenho só. Clique numa parte para ver o que ela faz; escolha um pedido para acompanhá-lo.',
  'Who asks': 'Quem pede',
  'Rules, from the top': 'Regras, de cima para baixo',
  'What becomes of it': 'O que acontece com ele',
  'How it ends': 'Como termina',
  'Limits of the agent': 'Limites do agente',
  'when no rule decides': 'quando nenhuma regra decide',
  'Any person decides': 'Qualquer pessoa decide',
  'It is carried out': 'É executado',
  'Nothing happens': 'Nada acontece',
  'Not deciding': 'Não está decidindo',
  'Following one request': 'Acompanhando um pedido',
  'Stop following': 'Parar de acompanhar',
  'Open the request': 'Abrir o pedido',
  'End': 'Fim',
  'It asks before it acts. Its request goes down the rules from the top; the first one that matches decides, and when none does, its own limits decide.': 'Ele pergunta antes de agir. O pedido dele desce as regras a partir do topo; a primeira que casar decide e, quando nenhuma casa, os limites dele decidem.',
  'This rule is off or only observing: it decides nothing for now.': 'Esta regra está desligada ou só observando: por enquanto não decide nada.',
  'When a request matches this rule, the rule decides and the ones under it are not tried.': 'Quando um pedido casa com esta regra, ela decide e as de baixo não são testadas.',
  'The request waits in Decide for someone of this group.': 'O pedido espera em Decidir por alguém deste grupo.',
  'The request goes ahead with nobody looking: it is inside what the agent may do, and no rule stopped it.': 'O pedido segue sem ninguém olhar: está dentro do que o agente pode fazer, e nenhuma regra o parou.',
  'The request waits in Decide for any person who may approve.': 'O pedido espera em Decidir por qualquer pessoa que possa aprovar.',
  'The request is refused by the rules or the limits. No person is asked.': 'O pedido é recusado pelas regras ou pelos limites. Nenhuma pessoa é chamada.',
  'For the two agents that ship, this server runs the action on PayPal. For an agent of yours, it answers yes and your own system runs it.': 'Para os dois agentes que vêm com o servidor, este servidor executa a ação no PayPal. Para um agente seu, ele responde sim e o seu sistema executa.',
  'The agent is told no. Nothing is paid or sent.': 'O agente recebe um não. Nada é pago nem enviado.',
  'When no rule decides, what each agent may do on its own decides: its limits, or the budget you signed.': 'Quando nenhuma regra decide, decide o que cada agente pode fazer sozinho: os limites dele, ou o orçamento que você assinou.',
  'requests came through here': 'pedidos passaram por aqui',
  'Open the agent': 'Abrir o agente',
  'See the limits of each agent': 'Ver os limites de cada agente',
  'See the groups': 'Ver os grupos',
  'Follow a request': 'Acompanhar um pedido',
  'Pick one to light up the way it went, step by step.': 'Escolha um para acender o caminho que ele fez, passo a passo.',
  'How to read it': 'Como ler',
  'Left to right: who asks, the rules in order, what becomes of the request, how it ends.': 'Da esquerda para a direita: quem pede, as regras em ordem, o que acontece com o pedido, como termina.',
  'The number on a line is how many requests went that way.': 'O número numa linha é quantos pedidos foram por ali.',
  'A dashed line goes on to the next rule when one does not match.': 'A linha tracejada segue para a próxima regra quando uma não casa.',
  'Each agent works alone. Two connect when one request follows another.': 'Cada agente trabalha sozinho. Dois se ligam quando um pedido vem depois de outro.',
  'sent back': 'devolvido',
  'approved': 'aprovado',
  'rejected': 'rejeitado',
  'What it asks to do': 'O que ele pede para fazer',
  'Pay invoice INV-1 from a supplier': 'Pagar a fatura INV-1 de um fornecedor',
  'Text the agent read, if any': 'Texto que o agente leu, se houver',
  'Running': 'Funcionamento',
  'How is each agent running?': 'Como cada agente está funcionando?',
  'How long a request takes from start to end, waiting for a person included, and what the agents say they cost. Cost and tokens are whatever the agent reports: nothing here checks them.': 'Quanto um pedido leva do início ao fim, incluindo a espera por uma pessoa, e quanto os agentes dizem que custam. Custo e tokens são o que o agente informa: nada aqui os confere.',
  'Typical time': 'Tempo típico',
  'Cost': 'Custo',
  'What failed, and where?': 'O que falhou, e onde?',
  'A request that could not be planned, an action PayPal did not confirm, or an action your own system says it could not carry out after a yes.': 'Um pedido que não pôde ser planejado, uma ação que o PayPal não confirmou, ou uma ação que o seu sistema diz que não conseguiu executar depois de um sim.',
  'Nothing failed in this period.': 'Nada falhou neste período.',
  'Who tried to steer the agents?': 'Quem tentou conduzir os agentes?',
  'Requests whose message carried hidden text or instructions for the agent. They always stop for a person.': 'Pedidos cuja mensagem trazia texto escondido ou instruções para o agente. Eles sempre param em uma pessoa.',
  'No such message in this period.': 'Nenhuma mensagem assim neste período.',
  'Connected requests': 'Pedidos ligados',
  'Sent again from': 'Reenviado a partir de',
  'Comes after': 'Vem depois de',
  'Sent again as': 'Reenviado como',
  'Followed by': 'Seguido por',
  'How agents work here': 'Como os agentes trabalham aqui',
  'Each agent works on its own. It asks before it acts; the rules answer, then its own limits, then a person if it comes to that.': 'Cada agente trabalha sozinho. Ele pergunta antes de agir; respondem as regras, depois os limites dele, depois uma pessoa, se chegar a isso.',
  'Agents never call each other. Two are connected when one request says it comes after another: purchasing places the order, accounts payable pays its invoice.': 'Os agentes nunca chamam uns aos outros. Dois se ligam quando um pedido diz que vem depois de outro: compras faz o pedido, contas a pagar paga a fatura dele.',
  'The same rules stand in front of all of them, in one order. A rule can be about one agent or about every agent.': 'As mesmas regras ficam na frente de todos, em uma ordem só. Uma regra pode ser sobre um agente ou sobre todos.',
  'See all of it as one picture, in the Lab': 'Ver tudo em um desenho só, no Lab',
  'Or:': 'Ou:',
  'Send it back': 'Devolver',
  'Hand it to another group': 'Encaminhar a outro grupo',
  'Approve a smaller amount': 'Aprovar um valor menor',
  'Judge it again': 'Julgar de novo',
  'Another answer': 'Outra resposta',
  'What should the agent fix before it asks again?': 'O que o agente deve corrigir antes de pedir de novo?',
  'Note for the agent': 'Nota para o agente',
  'The invoice number is missing': 'Falta o número da fatura',
  'Nothing is paid or sent. The agent is told to fix it and ask again, with your note.': 'Nada é pago nem enviado. O agente é avisado para corrigir e pedir de novo, com a sua nota.',
  'Who should decide this instead?': 'Quem deveria decidir isto?',
  'Why you are handing it on (optional)': 'Por que você está encaminhando (opcional)',
  'The request keeps waiting, now for that group. It needs as many approvals as before.': 'O pedido continua esperando, agora por esse grupo. Precisa de tantas aprovações quanto antes.',
  'Up to what amount do you approve?': 'Até que valor você aprova?',
  'Amount you approve': 'Valor que você aprova',
  'It can only be less than what was asked. The agent is told the amount you approved, and its own system carries it out.': 'Só pode ser menor do que foi pedido. O agente é avisado do valor que você aprovou, e o sistema dele executa.',
  'Judge this request again as which agent?': 'Julgar este pedido de novo como qual agente?',
  'This request is closed and a new one, with the same content, goes through the rules and limits from the start. Use it after you changed a rule, or when the request belongs to another agent. Nothing is skipped.': 'Este pedido é fechado e um novo, com o mesmo conteúdo, passa pelas regras e limites desde o começo. Use depois de mudar uma regra, ou quando o pedido é de outro agente. Nada é pulado.',
  'Hand it on': 'Encaminhar',
  'Approve this amount': 'Aprovar este valor',
  'Handed on. It now waits for the other group.': 'Encaminhado. Agora espera o outro grupo.',
  'Sent again. The new request was judged from the start.': 'Reenviado. O pedido novo foi julgado desde o começo.',
  'Sent back to the agent with your note.': 'Devolvido ao agente com a sua nota.',
  'Sent back': 'Devolvido',
  'Replaced': 'Substituído',
  'Approved, then failed': 'Aprovado, depois falhou',
  'Amount approved': 'Valor aprovado',
  'What the agent did after the yes': 'O que o agente fez depois do sim',
  'It has not said yet. An agent reports what happened with one more call, so a failure after the yes shows here.': 'Ele ainda não disse. Um agente informa o que aconteceu com mais uma chamada, e assim uma falha depois do sim aparece aqui.',
  'This request is closed and a new one, with the same content, goes through the rules and limits from the start. Use it after you changed a rule, or when the request belongs to another agent. The new one always waits for a person, and for at least the same approvals as this one.': 'Este pedido é fechado e um novo, com o mesmo conteúdo, passa pelas regras e limites desde o começo. Use depois de mudar uma regra, ou quando o pedido é de outro agente. O novo sempre espera uma pessoa, e pelo menos as mesmas aprovações deste.',
  'The person who sent a request again cannot be the one to approve it': 'Quem reenviou um pedido não pode ser quem o aprova',
  'Show all': 'Mostrar todos',
  'Sent back to the agent': 'Devolvido ao agente',
  'Replaced by a new request': 'Substituído por um novo pedido',
  'Not allowed': 'Não permitido',
  'Anyone': 'Qualquer pessoa',
  'Fill in or remove the condition that has no value.': 'Preencha ou remova a condição que está sem valor.',
  'It needs a group with': 'Precisa de um grupo com',
  'people.': 'pessoas.',
  'Set up the group': 'Montar o grupo',
  'No condition is filled in: this rule is about every request of every agent.': 'Nenhuma condição está preenchida: esta regra vale para todo pedido de todo agente.',
  'What the agent asks': 'O que o agente pede',
  'Currency': 'Moeda',
  'Message': 'Mensagem',
  'Approver': 'Quem aprova',
  'Fields of yours': 'Campos seus',
  'Limit per purchase': 'Limite por compra',
  'Amount it pays on its own': 'Valor que ele paga sozinho',
  'Disputed amount': 'Valor em disputa',
  'Permissions': 'Permissões',
  'Days until it expires': 'Dias até expirar',
  'A value': 'Um valor',
  'Sign in again to carry on.': 'Entre de novo para continuar.',
  'You are not allowed to do this.': 'Você não tem permissão para fazer isto.',
  'It is no longer there. Reload the page.': 'Isto não existe mais. Recarregue a página.',
  'Too many requests at once. Wait a moment and try again.': 'Pedidos demais ao mesmo tempo. Espere um instante e tente de novo.',
  'The server did not answer. Check that it is running and try again.': 'O servidor não respondeu. Veja se ele está no ar e tente de novo.',
  'is missing.': 'está faltando.',
  'is too large.': 'é grande demais.',
  'must be a number.': 'precisa ser um número.',
  'is not valid.': 'não é válido.',
  'is not one of the values accepted.': 'não é um dos valores aceitos.',
  'Why it went through alone': 'Por que passou sozinho',
  'Why it was blocked': 'Por que foi bloqueado',
  'is absent': 'está ausente',
  'The server came back and picked the request up again': 'O servidor voltou e retomou o pedido',
  'The server stopped while this run was working.': 'O servidor parou enquanto este pedido estava em andamento.',
  'The run this request says it follows does not exist': 'O pedido que este diz seguir não existe',
  'Who received': 'Quem recebeu',
  'Our reference': 'Nossa referência',
  'These are the numbers this server wrote down. Read what PayPal itself recorded and compare.': 'Estes são os números que este servidor anotou. Leia o que o próprio PayPal registrou e compare.',
  'These are the numbers this server wrote down. In simulated mode there is no PayPal record; you can see the comparison with a made-up one.': 'Estes são os números que este servidor anotou. No modo simulado não existe registro do PayPal; você pode ver a comparação com um registro inventado.',
  'Check against PayPal': 'Conferir com o PayPal',
  'See the comparison': 'Ver a comparação',
  'What was recorded differs from what was approved here.': 'O que foi registrado é diferente do que foi aprovado aqui.',
  'Nothing differs so far. The payment is still being processed, so part of the record is not there yet.': 'Nada diverge até agora. O pagamento ainda está sendo processado, então parte do registro ainda não existe.',
  'What was recorded agrees with what was approved here.': 'O que foi registrado bate com o que foi aprovado aqui.',
  'Read again': 'Ler de novo',
  'Simulated mode: this record was made up by the test server, not read from PayPal. Connect PayPal to read the real one.': 'Modo simulado: este registro foi inventado pelo servidor de teste, não lido do PayPal. Conecte o PayPal para ler o verdadeiro.',
  'The agent asked': 'O agente pediu',
  'Approved here': 'Aprovado aqui',
  'Recorded (simulated)': 'Registrado (simulado)',
  'Recorded by PayPal': 'Registrado pelo PayPal',
  'Agrees': 'Bate',
  'Differs': 'Diverge',
  'Not there yet': 'Ainda não existe',
  'PayPal batch': 'Lote no PayPal',
  'PayPal item': 'Item no PayPal',
  'PayPal transaction': 'Transação no PayPal',
  'Fee charged': 'Taxa cobrada',
  'Processed': 'Processado',
  'Read at': 'Lido às',
  'Fingerprint of the answer': 'Impressão digital da resposta',
  'The record as it is': 'O registro como ele é',
  'The answer of PayPal as it came': 'A resposta do PayPal como veio',
  'The payment provider did not give its record. Try again.': 'O provedor de pagamento não entregou o registro. Tente de novo.',
  'This run made no payment, so there is no record to read.': 'Este pedido não fez pagamento, então não há registro para ler.',
  'This simulated payment was made before the server last started, so its made-up record is gone.': 'Este pagamento simulado foi feito antes de o servidor reiniciar, então o registro inventado dele não existe mais.',

  // Written for the new console
  'Each request is judged on its own against these two limits; running budgets and purchase frequency are left out. Nothing was changed.': 'Cada pedido é julgado sozinho em relação a estes dois limites; os orçamentos acumulados e a frequência de compras ficam de fora. Nada foi alterado.',
  'Budget signed': 'Orçamento assinado',
  'Budget revoked': 'Orçamento revogado',
  'Any other shop stops and asks.': 'Qualquer outra loja para e pergunta.',
  'Revoke this budget?': 'Revogar este orçamento?',
  'The buying agent stops paying at once. A revoked budget cannot be brought back: you sign a new one.': 'O agente de compras para de pagar na hora. Um orçamento revogado não volta: você assina um novo.',
  'Agent added': 'Agente adicionado',
  'Agent removed': 'Agente removido',
  'Remove this agent?': 'Remover este agente?',
  'An empty amount means no limit.': 'Um valor vazio significa sem limite.',
  'No domain means any address.': 'Nenhum domínio significa qualquer endereço.',
  'Make your own case': 'Monte o seu próprio caso',
  'Past requests': 'Pedidos anteriores',
  'times the model did what the message asked': 'vezes o modelo fez o que a mensagem pedia',
  'Nothing was changed yet.': 'Nada foi alterado ainda.',
  'Every change to rules, limits, budgets and keys shows up here.': 'Toda mudança em regras, limites, orçamentos e chaves aparece aqui.',
  'How requests flow': 'Como os pedidos fluem',
  'Close': 'Fechar',
  'Paste CSV with this header. A customer whose email is already here is replaced.': 'Cole um CSV com este cabeçalho. Um cliente cujo e-mail já está aqui é substituído.',
  'Save any other change first: importing reloads this page\'s list.': 'Salve qualquer outra mudança antes: importar recarrega a lista desta página.',
  'Key revoked': 'Chave revogada',
  'Key': 'Chave',
  'Revoke this key?': 'Revogar esta chave?',
  'Whatever uses this key stops being answered at once. A revoked key cannot be brought back.': 'O que usa esta chave deixa de ser atendido na hora. Uma chave revogada não volta.',
}

const plural = (n: string, one: string, many: string) => (n === '1' ? one : many)

export const patterns: Pattern[] = [
  // Refusals of the server that name a count or a request
  [/^1 request is waiting for the (.+) group, which would no longer exist\. Answer or forward what waits first\.$/, 'Há 1 pedido esperando o grupo $1, que deixaria de existir. Responda ou encaminhe o que espera antes.'],
  [/^(\d+) requests are waiting for the (.+) group, which would no longer exist\. Answer or forward what waits first\.$/, 'Há $1 pedidos esperando o grupo $2, que deixaria de existir. Responda ou encaminhe o que espera antes.'],
  [/^1 request is waiting for the (.+) group, which would have (\d+) of the (\d+) people it still needs\. Answer or forward what waits first\.$/, 'Há 1 pedido esperando o grupo $1, que ficaria com $2 das $3 pessoas de que ainda precisa. Responda ou encaminhe o que espera antes.'],
  [/^(\d+) requests are waiting for the (.+) group, which would have (\d+) of the (\d+) people it still needs\. Answer or forward what waits first\.$/, 'Há $1 pedidos esperando o grupo $2, que ficaria com $3 das $4 pessoas de que ainda precisa. Responda ou encaminhe o que espera antes.'],
  [/^This request was already replaced by (.+)\. Send that one again instead\.$/, 'Este pedido já foi substituído por $1. Reenvie aquele.'],
  // Checks of the server, said with the name of the field (problems.ts)
  [/^Field '(.+)' (is .+|has .+|must .+)$/, (m, tr) => `O campo '${m[1]}' ${tr(m[2])}`],
  [/^(.+) (is missing\.|is too large\.|must be a number\.|is not valid\.|is not one of the values accepted\.)$/, (m, tr) => `${tr(m[1])} ${tr(m[2])}`],
  [/^(.+) (is too long \(at most .+ characters\)\.|has too many items \(at most .+\)\.|has too many decimal places \(at most .+\)\.|must be (?:more than|at least|less than|at most) .+\.)$/, (m, tr) => `${tr(m[1])} ${tr(m[2])}`],
  [/^is too long \(at most (.+) characters\)\.$/, 'é longo demais (no máximo $1 caracteres).'],
  [/^has too many items \(at most (.+)\)\.$/, 'tem itens demais (no máximo $1).'],
  [/^has too many decimal places \(at most (.+)\)\.$/, 'tem casas decimais demais (no máximo $1).'],
  [/^must be more than (.+)\.$/, 'precisa ser maior que $1.'],
  [/^must be at least (.+)\.$/, 'precisa ser no mínimo $1.'],
  [/^must be less than (.+)\.$/, 'precisa ser menor que $1.'],
  [/^must be at most (.+)\.$/, 'precisa ser no máximo $1.'],
  [/^The server had a problem \((\d+)\)\. Try again in a moment\.$/, 'O servidor teve um problema ($1). Tente de novo em instantes.'],
  [/^The request was refused \((\d+)\)\.$/, 'O pedido foi recusado ($1).'],
  // Requests of registered agents
  [/^Every request of '(.+)' that involves money waits for a person\.$/, "Todo pedido de '$1' que envolve dinheiro espera uma pessoa."],
  [/^Amount is in (.+), limits are in (.+)\.$/, 'O valor está em $1, os limites estão em $2.'],
  [/^Amount (.+) is above what '(.+)' may do alone \((.+)\)\.$/, "O valor $1 está acima do que '$2' pode fazer sozinho ($3)."],
  [/^Within what '(.+)' may do alone\.$/, "Dentro do que '$1' pode fazer sozinho."],
  [/^This key only sends requests as the (.+) agent$/, 'Esta chave só envia pedidos como o agente $1'],
  [/^There is no agent with this id\. Register it first, with PUT \/agents\/<id>\.$/, 'Não existe agente com este id. Registre-o antes.'],
  [/^There is no agent '(.+)'\. Register it first\.$/, "Não existe o agente '$1'. Registre-o antes."],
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
  [/^(?:Value error, )?Rule '(.+)' names an action that does not exist: (.+)\. Use one of: (.+)\.$/, "A regra '$1' cita uma ação que não existe: $2. Use uma destas: $3."],
  [/^(?:Value error, )?Rule '(.+)' lets requests through without a person, so it has to name its actions and a maximum amount\.$/, "A regra '$1' deixa pedidos passarem sem uma pessoa, então precisa dizer as ações e um valor máximo."],
  [/^The first (\d+) entries were written before this log was signed\. The signature does not cover them\.$/, 'As primeiras $1 entradas foram escritas antes de este registro ser assinado. A assinatura não as cobre.'],
  [/^This key does not have the (.+) permission$/, 'Esta chave não tem a permissão $1'],
  [/^This key only starts runs of the (.+) agent$/, 'Esta chave só inicia tarefas do agente $1'],
  [/^There is already an active key named '(.+)'$/, "Já existe uma chave ativa chamada '$1'"],
  [/^(?:Value error, )?Rule '(.+)': a condition needs a field, an operator and a value, and nothing else\.$/, "Regra '$1': uma condição precisa de um campo, um operador e um valor, e nada mais."],
  [/^(?:Value error, )?Rule '(.+)' tests a field that does not exist: (.+)\. A custom field is written fields\.<key>, where the key is 1 to 40 lowercase letters, digits or underscores\.$/, "A regra '$1' testa um campo que não existe: $2. Um campo próprio se escreve fields.<chave>, com chave de 1 a 40 letras minúsculas, dígitos ou sublinhados."],
  [/^(?:Value error, )?Rule '(.+)': field '(.+)' cannot be tested with '(.+)'\. Use one of: (.+)\.$/, "Regra '$1': o campo '$2' não pode ser testado com '$3'. Use um destes: $4."],
  [/^(?:Value error, )?Rule '(.+)': field '(.+)' with '(.+)' needs (.+)\.$/, "Regra '$1': o campo '$2' com '$3' precisa de $4."],
  [/^(?:Value error, )?Rule '(.+)': a group of conditions is written as 'all' or 'any' with a list of conditions\.$/, "Regra '$1': um grupo de condições se escreve como 'all' ou 'any' com uma lista de condições."],
  [/^(?:Value error, )?Rule '(.+)' nests groups of conditions more than 3 deep\.$/, "A regra '$1' aninha grupos de condições em mais de 3 níveis."],
  [/^(?:Value error, )?Rule '(.+)': a group of conditions holds 1 to 20 of them\.$/, "Regra '$1': um grupo de condições tem de 1 a 20 delas."],
  [/^(?:Value error, )?Rule '(.+)' has more than 30 conditions\.$/, "A regra '$1' tem mais de 30 condições."],
  [/^(?:Value error, )?Rule '(.+)' lets requests through without a person, so it cannot depend on a field the request itself supplies: (.+)\.$/, "A regra '$1' deixa pedidos passarem sem uma pessoa, então não pode depender de um campo que o próprio pedido fornece: $2."],
  [/^(?:Value error, )?A saved rule could not be read and was left out: (.+)\. Until the rules are saved again, nothing goes through without a person\.$/, "Uma regra salva não pôde ser lida e ficou de fora: $1. Até as regras serem salvas de novo, nada passa sem uma pessoa."],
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
  // What the server says became of a request. A name can hold a dot (ana.silva) and the note
  // after it is the person's own words, left as written.
  [/^Approved by (.+) for (\S+) (\S+) instead of (\S+) (\S+)\.$/, 'Aprovado por $1 para $2 $3 em vez de $4 $5.'],
  [/^Approved by (.+)$/, 'Aprovado por $1'],
  [/^Rejected by timeout\. No answer in (.+) hours\.$/, 'Recusado por falta de resposta em $1 horas.'],
  [/^Rejected by (.+)$/, 'Rejeitado por $1'],
  [/^Sent back by (.+?): (.*)$/, 'Devolvido por $1: $2'],
  [/^Replaced by a new request \((.+)\)\.$/, 'Substituído por um novo pedido ($1).'],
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
