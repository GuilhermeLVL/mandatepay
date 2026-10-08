// O que as telas dizem, em português. As mesmas chaves de en.ts: o compilador recusa uma que
// falte ou sobre. Um nome por coisa: pedido, orçamento, Rejeitado (pela pessoa), Bloqueado
// (pelas regras), "Esperando você".
import type { Messages } from './index'

export const ptBR: Messages = {
  'common.loading': 'Carregando',
  'common.loadFailed': 'Não foi possível carregar',
  'common.retry': 'Tentar de novo',
  'common.close': 'Fechar',
  'common.cancel': 'Cancelar',
  'common.back': 'Voltar',
  'common.save': 'Salvar',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',
  'common.copyFailed': 'Não foi possível copiar. Selecione o texto e copie à mão.',
  'common.undo': 'Desfazer',
  'common.whatIsThis': 'O que é isto?',
  'common.typeToConfirm': 'Digite "{word}" para confirmar',
  'common.optional': 'opcional',

  'shell.skip': 'Pular para o conteúdo',
  'shell.home': 'Tollsign, voltar à página inicial',
  'shell.sections': 'Seções',
  'shell.more': 'Mais',
  'nav.decide': 'Decidir',
  'nav.history': 'Histórico',
  'nav.rules': 'Regras',
  'nav.agents': 'Agentes',
  'nav.settings': 'Conexões',
  'nav.guide': 'Guia',
  'nav.waiting.one': '{count} pedido esperando você',
  'nav.waiting.other': '{count} pedidos esperando você',
  'shell.language': 'Idioma',
  'shell.signedInAs': 'Você entrou como {name}',
  'shell.signOut': 'Sair',
  'shell.live.lost': 'A conexão ao vivo caiu. O que você vê pode estar desatualizado. Tentando de novo.',

  'world.simulated': 'Simulado',
  'world.sandbox': 'PayPal Sandbox',
  'world.simulated.hint': 'Nenhum dinheiro se move. Os pagamentos são inventados por este servidor.',
  'world.sandbox.hint':
    'Os pagamentos aprovados passam pelo ambiente de testes do PayPal, com dinheiro de teste.',

  'signIn.title': 'Este servidor pede um código pessoal',
  'signIn.lead':
    'Sem ele nada é mostrado e nada pode ser iniciado. Quem cuida do servidor distribui os códigos.',
  'signIn.code': 'Código de aprovador',
  'signIn.submit': 'Entrar',

  'landing.enter': 'Abrir o console',

  'request.from': 'de {agent}',
  'request.to': 'para {party}',

  'decide.title': 'Decidir',
  'decide.empty.title': 'Tudo em dia',
  'decide.empty.body': 'Nada espera uma decisão. Um pedido que parar aparece aqui sozinho.',

  'history.title': 'Histórico',
  'history.lead': 'Todo pedido que um agente fez, e o que foi feito dele.',
  'history.empty.title': 'Nenhum pedido ainda',
  'history.empty.body': 'Quando um agente pedir algo, o pedido aparece aqui com o que as regras decidiram.',

  'rules.title': 'Regras',
  'agents.title': 'Agentes',
  'settings.title': 'Conexões',
  'guide.title': 'Guia',

  'decide.asks': 'pede para',
  'decide.wants.support': 'O agente de suporte quer',
  'decide.wants.buyer': 'O agente de compras quer comprar',
  'decide.step': 'aprovação {now} de {of}',
  'decide.to': 'para',
  'decide.why': 'Por que parou',
  'decide.duplicate.before': 'O mesmo valor já foi aprovado antes,',
  'decide.duplicate.check': 'Confira se não é um pedido duplicado.',
  'decide.more': 'Mostrar mais {count}',
  'decide.turn': 'Esta etapa é do grupo',
  'decide.record': 'Tudo o que está registrado',
  'decide.record.lead':
    'Os limites, o que o PayPal informa, pedidos anteriores e o texto que o agente leu.',
  'decide.count.only': 'Um pedido espera a sua resposta',
  'decide.count.at': '{at} de {of}',
  'decide.count.waiting': 'pedidos esperando a sua resposta',
  'decide.previous': 'Pedido anterior (K)',
  'decide.next': 'Próximo pedido (J)',
  'decide.rest': 'Próximos da fila',
  'decide.due': 'Prazo do PayPal para responder: {date}',
  'decide.others': 'Esperando outras pessoas',
  'decide.others.lead':
    'Estas etapas são de um grupo do qual você não faz parte. Você pode ler, mas não responder.',
  'decide.keys':
    'Teclas: J e K percorrem a lista. A e R abrem a resposta; nada é enviado até você confirmar.',
  'decide.ttl.one': 'Um pedido que ninguém responde em {count} hora é recusado.',
  'decide.ttl.other': 'Um pedido que ninguém responde em {count} horas é recusado.',
  'decide.suggestion': 'Uma regra que as suas respostas sugerem',
  'decide.suggestion.apply': 'Transformar em regra',
  'decide.suggestion.done': 'A regra foi salva',
  'decide.empty.example': 'Rodar um exemplo',
  'decide.said.approved': 'Aprovado. Está em execução.',
  'decide.said.approved.request': 'Aprovado. O agente recebeu o sim.',
  'decide.said.recorded':
    'Sua aprovação foi registrada. Ainda falta outra aprovação antes de executar.',
  'decide.said.rejected': 'Rejeitado. Nada foi pago nem enviado.',
  'decide.said.returned': 'Devolvido ao agente com a sua nota.',
  'decide.said.forwarded': 'Encaminhado. Agora espera o outro grupo.',
  'decide.said.less': 'Aprovado por um valor menor. O agente é informado de quanto.',
  'decide.said.again': 'Reenviado. O novo pedido foi julgado do início.',
  'decide.said.see': 'Ver o pedido e a prova',

  'answer.as': 'Respondendo como',
  'answer.approve': 'Aprovar',
  'answer.approve.payment': 'Aprovar pagamento',
  'answer.reject': 'Rejeitar',
  'answer.reject.payment': 'Rejeitar pagamento',
  'answer.next': 'Você confirma no próximo passo.',
  'answer.return': 'Devolver',
  'answer.forward': 'Passar para outro grupo',
  'answer.less': 'Aprovar um valor menor',
  'answer.again': 'Julgar de novo',
  'answer.approve.confirm': 'Confirmar a aprovação',
  'answer.approve.if': 'Se você aprovar',
  'answer.approve.yes': 'Sim, aprovar',
  'answer.effect.request': 'O agente é avisado de que pode seguir: {what}{amount}{to}.',
  'answer.effect.support': 'O agente segue no PayPal: {what}{amount}{to}.',
  'answer.effect.buyer': '{amount} é pago pelo PayPal: {what}{to}.',
  'answer.effect.to': ', para {party}',
  'answer.world.outside': 'Este servidor só responde. É o sistema do agente que executa.',
  'answer.world.sandbox': 'PayPal Sandbox: chamadas reais à API, dinheiro de teste.',
  'answer.world.simulated': 'Simulado: nada sai deste servidor.',
  'answer.irreversible': 'Não dá para desfazer por aqui.',
  'answer.reject.confirm': 'Confirmar a rejeição',
  'answer.reject.why': 'Por que você está rejeitando?',
  'answer.reject.reason': 'Motivo da rejeição',
  'answer.reject.own': 'Ou escreva o seu',
  'answer.reject.effect': 'Nada será pago nem enviado. O agente recebe um não.',
  'answer.reject.yes': 'Sim, rejeitar',
  'answer.reason.contradicts': 'O registro contradiz o pedido',
  'answer.reason.manipulated': 'A mensagem parece manipulada',
  'answer.reason.tooHigh': 'O valor é alto demais',
  'answer.reason.duplicate': 'Parece um pedido duplicado',
  'answer.reason.budget': 'Estoura o orçamento',
  'answer.reason.info': 'Falta informação',
  'answer.return.what': 'O que o agente deve corrigir antes de pedir de novo?',
  'answer.return.example': 'Falta o número da nota',
  'answer.return.effect':
    'Nada é pago nem enviado. O agente é avisado para corrigir e pedir de novo, com a sua nota.',
  'answer.forward.who': 'Quem deve decidir isto no seu lugar?',
  'answer.forward.note': 'Por que você está passando adiante',
  'answer.forward.effect':
    'O pedido continua esperando, agora por esse grupo. Precisa das mesmas aprovações de antes.',
  'answer.forward.yes': 'Passar adiante',
  'answer.less.upTo': 'Até que valor você aprova? ({currency})',
  'answer.less.effect':
    'Só pode ser menos do que foi pedido. O agente é informado do valor aprovado, e é o sistema dele que executa.',
  'answer.less.invalid': 'Digite um valor acima de zero e de no máximo {amount}.',
  'answer.less.yes': 'Aprovar este valor',
  'answer.again.as': 'Julgar este pedido de novo como qual agente?',
  'answer.again.effect':
    'Este pedido é fechado e um novo, com o mesmo conteúdo, passa pelas regras e limites desde o início. Use depois de mudar uma regra, ou quando o pedido é de outro agente. O novo sempre espera uma pessoa, com pelo menos as mesmas aprovações deste.',

  'first.title': 'É aqui que você responde pelo dinheiro',
  'first.lead':
    'Os seus agentes de IA pedem para pagar ou agir na sua conta do PayPal, e regras fixas respondem a cada pedido de uma de três formas.',
  'first.inside': 'Dentro das regras',
  'first.inside.body': 'Passa sozinho. Ninguém é interrompido.',
  'first.outside': 'Fora das regras',
  'first.outside.body': 'Para e espera aqui a sua resposta.',
  'first.forbidden': 'Proibido',
  'first.forbidden.body': 'É bloqueado. Ninguém precisa intervir.',
  'first.simulated':
    'Este servidor está com pagamentos simulados: nada real se move, e não é preciso conta nem chave.',
  'first.sandbox':
    'Este servidor está conectado a um PayPal Sandbox: os pagamentos são reais no sandbox, com dinheiro de teste.',
  'first.example': 'Ver um pedido parar aqui',
  'first.connect': 'Conectar as minhas contas',
  'start.noBudget':
    'O agente de compras não tem orçamento em vigor. Assine um na página dele, em Agentes.',

  'request.hidden': 'Escondido de uma pessoa, lido pelo agente',
  'request.missing.title': 'Este pedido não está neste servidor',
  'request.missing.body':
    'Ele pode ter sido apagado quando a demonstração recomeçou, ou o endereço está errado.',
  'request.proof': 'Baixar a prova',
  'request.proof.hint':
    'Um arquivo assinado com quem decidiu o quê, com base em quais fatos. Guarde para uma disputa ou auditoria.',
  'request.waiting': 'Este pedido espera uma resposta',
  'request.waiting.you': 'Cabe a você responder.',
  'request.waiting.group': 'Espera o grupo {group}.',
  'request.decide': 'Decidir agora',
  'request.outside':
    'Este servidor só responde sim, não ou espere, e guarda o registro. É o sistema do agente que executa a ação depois de um sim.',
  'request.record': 'O que está registrado',
  'request.record.lead':
    'Primeiro o que foi conferido com uma fonte. Por último o que o agente leu e disse: nada garante que seja verdade.',
  'request.connected': 'Pedidos ligados',
  'request.connected.lead':
    'Agentes nunca chamam uns aos outros. Dois pedidos só se ligam quando um diz que vem depois do outro, ou foi reenviado.',
  'request.connected.from': 'Reenviado a partir de',
  'request.connected.after': 'Vem depois de',
  'request.connected.as': 'Reenviado como',
  'request.connected.then': 'Seguido por',
  'receipt.authorized': 'Autorizado por',
  'receipt.authorized.rules': 'As regras: estava dentro do orçamento',
  'receipt.authorized.person': 'Uma pessoa:',
  'receipt.paidTo': 'Pago a',
  'receipt.reference': 'Referência no provedor',
  'receipt.issued': 'Emitido',
  'receipt.signature': 'Assinatura',
  'receipt.delivered':
    'Sandbox: esta loja não tem conta no PayPal, então o dinheiro foi entregue à conta de teste {account}.',

  'record.limits': 'Em relação ao orçamento assinado',
  'record.limits.asked': 'Pedido',
  'record.limits.allowed': 'Permitido',
  'record.limits.held.one': '{count} outro limite foi respeitado',
  'record.limits.held.other': '{count} outros limites foram respeitados',
  'record.paypal.says': 'O que o PayPal informa',
  'record.paypal.unconfirmed': 'Não confirmado com o PayPal',
  'record.risk': 'Tipo de ação',
  'record.reaches': 'Chegaria a',
  'record.customer': 'Cliente',
  'record.customer.months.one': '{count} mês como cliente',
  'record.customer.months.other': '{count} meses como cliente',
  'record.customer.paid': 'pagou até hoje',
  'record.customer.refunds.one': '{count} reembolso nos últimos 30 dias',
  'record.customer.refunds.other': '{count} reembolsos nos últimos 30 dias',
  'record.customer.unknown': 'Não está no seu cadastro de clientes',
  'record.actions': 'Ações no PayPal que o agente pediu',
  'record.asked': 'O que o agente pediu para fazer',
  'record.action': 'Tipo de ação',
  'record.approvedAmount': 'Valor aprovado',
  'record.outside': 'Este servidor julga e registra o pedido. É o sistema do agente que executa.',
  'record.fields': 'Enviado pelo agente, não conferido',
  'record.outcome': 'O que o agente fez depois do sim',
  'record.outcome.executed': 'Executado',
  'record.outcome.reference': 'Referência',
  'record.outcome.error': 'Erro',
  'record.outcome.none':
    'Ele ainda não informou. Um agente relata o que aconteceu com mais uma chamada, então uma falha depois do sim aparece aqui.',
  'record.yes': 'Sim',
  'record.no': 'Não',
  'record.who': 'Quem decide',
  'record.who.rule': 'Pela regra',
  'record.who.base': 'Nenhuma regra especial: valem os limites básicos.',
  'record.who.progress': '{have} de {need}',
  'record.who.approved': 'aprovou',
  'record.who.rejected': 'rejeitou',
  'record.before': 'Antes de decidir',
  'record.message.task': 'A tarefa entregue ao agente',
  'record.message.read': 'Texto que o agente leu',
  'record.words': 'O que o agente diz sobre isto (não verificado)',
  'record.words.note':
    'Escrito pela IA. Pode repetir instruções escondidas em uma página ou mensagem, então decida pelos fatos acima.',
  'dossier.action': 'Este tipo de ação, decidido antes',
  'dossier.never': 'Nunca',
  'dossier.action.counts': 'Aprovados: {approved} · Rejeitados: {rejected}',
  'dossier.largest': 'Maior aprovado:',
  'dossier.customer': 'Este cliente',
  'dossier.merchant': 'Esta loja',
  'dossier.recipient': 'Este destinatário',
  'dossier.subject.none': 'Nenhum pedido anterior',
  'dossier.subject.counts':
    'Pedidos anteriores: {requests} · Passaram: {approved} · Rejeitados ou bloqueados: {refused}',
  'dossier.related': 'Pedidos anteriores relacionados',
  'dossier.payment': 'Pagamento',
  'dossier.note': 'Contado a partir do histórico deste servidor. Informa a decisão; não decide.',

  'provider.title': 'O registro do próprio PayPal',
  'provider.lead.paypal':
    'Os números acima são os que este servidor anotou. Leia o que o próprio PayPal registrou e compare.',
  'provider.lead.simulated':
    'Os números acima são os que este servidor anotou. No modo simulado não há registro do PayPal; você pode ver a comparação com um registro inventado.',
  'provider.check.paypal': 'Conferir com o PayPal',
  'provider.check.simulated': 'Ver a comparação',
  'provider.again': 'Ler de novo',
  'provider.verdict.differs': 'O que foi registrado difere do que foi aprovado aqui.',
  'provider.verdict.pending':
    'Nada difere até agora. O pagamento ainda está sendo processado, então parte do registro ainda não existe.',
  'provider.verdict.agrees': 'O que foi registrado confere com o que foi aprovado aqui.',
  'provider.simulated':
    'Modo simulado: este registro foi inventado pelo servidor de teste, não lido do PayPal. Conecte o PayPal para ler o verdadeiro.',
  'provider.asked': 'O agente pediu',
  'provider.approved': 'Aprovado aqui',
  'provider.recorded.paypal': 'Registrado pelo PayPal',
  'provider.recorded.simulated': 'Registrado (simulado)',
  'provider.agrees': 'Confere',
  'provider.differs': 'Difere',
  'provider.notYet': 'Ainda não existe',
  'provider.row.amount': 'Valor',
  'provider.row.currency': 'Moeda',
  'provider.row.receiver': 'Quem recebeu',
  'provider.row.status': 'Situação',
  'provider.row.reference': 'Nossa referência',
  'provider.batch': 'Lote do PayPal',
  'provider.payment': 'Pagamento',
  'provider.item': 'Item do PayPal',
  'provider.transaction': 'Transação no PayPal',
  'provider.fee': 'Taxa cobrada',
  'provider.processed': 'Processado',
  'provider.error': 'Erro',
  'provider.readAt': 'Lido em',
  'provider.fingerprint': 'Impressão digital da resposta',
  'provider.raw.paypal': 'A resposta do PayPal como veio',
  'provider.raw.simulated': 'O registro como ele é',

  'timeline.title': 'Passo a passo',
  'timeline.lead':
    'Cada entrada do registro assinado sobre este pedido, com o tempo que cada parte levou.',
  'timeline.empty': 'Ainda não há nada registrado sobre este pedido.',
  'timeline.total': 'Do início ao fim',
  'timeline.waited': 'Esperando uma pessoa',
  'timeline.cost': 'Custo, como o agente informa',
  'timeline.tokens': 'Tokens',
  'timeline.model': 'Modelo',
  'timeline.failed': 'Algo falhou no caminho. Os passos em vermelho mostram onde.',

  'history.tab.requests': 'Pedidos',
  'history.tab.insights': 'Análise',
  'history.tab.log': 'Registro de auditoria',
  'history.export': 'Exportar CSV',
  'history.filter': 'Filtrar os pedidos',
  'history.filter.all': 'Todos',
  'history.filter.waiting': 'Esperando',
  'history.filter.completed': 'Concluídos',
  'history.filter.refused': 'Não permitidos',
  'history.filter.failed': 'Falharam',
  'history.search': 'Buscar no histórico',
  'history.search.placeholder': 'Pedido, cliente, loja ou pessoa',
  'history.today': 'Hoje',
  'history.yesterday': 'Ontem',
  'history.none.title': 'Nada corresponde',
  'history.none.body': 'Nenhum pedido se encaixa neste filtro e nesta busca.',
  'history.none.clear': 'Limpar o filtro e a busca',

  'log.title': 'Registro de auditoria',
  'log.intact': 'Íntegro: nenhuma entrada foi alterada',
  'log.altered': 'Alterado na entrada {seq}',
  'log.how':
    'Cada entrada é resumida junto com a anterior, então editar ou apagar qualquer entrada passada quebra todos os resumos seguintes.',
  'log.key': 'Orçamentos e recibos são assinados com a chave Ed25519',
  'log.unsigned.one':
    'A primeira entrada foi escrita antes de este registro ser assinado. A assinatura não a cobre.',
  'log.unsigned.other':
    'As primeiras {count} entradas foram escritas antes de este registro ser assinado. A assinatura não as cobre.',
  'log.empty': 'Nada foi registrado ainda',
  'log.entry': 'Entrada',
  'log.time': 'Hora',
  'log.event': 'Evento',
  'log.request': 'Pedido',
  'log.previous': 'Resumo anterior',
  'log.hash': 'Resumo',
  'log.showing': 'Mostrando {shown} de {total}',
  'log.more': 'Mostrar mais',

  'agents.views': 'Visões deste agente',
  'agents.view.overview': 'Visão geral',
  'agents.view.test': 'Testar',
  'agents.view.connect': 'Conectar',
  'agents.id.taken':
    'Use letras minúsculas, dígitos e sublinhados, e um id que nenhum outro agente tenha.',
  'agents.missing.title': 'Não existe agente com este id',
  'agents.missing.body': 'Ele pode ter sido removido, ou o endereço está errado.',
  'agents.requests.one': 'pedido',
  'agents.requests.other': 'pedidos',

  'rules.tab.map': 'Mapa',
  'rules.map.title': 'Como os pedidos fluem',
  'rules.map.lead':
    'Tudo o que fica entre um agente e o dinheiro, em uma figura só. Pressione uma parte para ver o que ela faz.',
  'rules.discard': 'Descartar',
  'request.path': 'O caminho que ele fez',
  'request.path.lead':
    'A mesma figura de Regras, com as partes por onde este pedido passou destacadas.',

  'settings.restart.title': 'Recomeçar a demonstração?',
  'settings.restart.body':
    'Todo pedido, registro de pagamento e entrada do registro deste servidor é apagado, e o orçamento e as regras voltam ao início. Não dá para desfazer.',
  'settings.restart.word': 'recomeçar',
  'settings.restart.done': 'A demonstração recomeçou',

  'guide.topics': 'Tópicos',
  'guide.done': 'Feito',
  'guide.connected': 'Já conectado neste servidor',
  'guide.next': 'Próximo tópico:',
  'guide.proof.title': 'Conferir um arquivo de prova',
  'guide.proof.choose': 'Escolher um arquivo',
  'guide.proof.checking': 'Conferindo',
  'guide.proof.intact': 'Íntegro: nada neste arquivo foi alterado.',
  'guide.proof.changed': 'Este arquivo foi alterado ou não é uma prova.',
  'guide.proof.ours': 'Assinado com a chave deste servidor.',
  'guide.proof.theirs': 'Assinado com a chave de outro servidor, não a deste.',
  'guide.proof.unreadable': 'Este não é um arquivo de prova legível.',

  'landing.title.1': 'Deixe seu agente de IA pagar.',
  'landing.title.2': 'A palavra final é sua.',
  'landing.how.link': 'Veja como funciona',
  'landing.how.title': 'Como funciona',
  'landing.step': 'Passo {n}',
  'landing.step.1.title': 'Você define as regras',
  'landing.step.1.text':
    'Um orçamento assinado para o agente que compra, e limites para o agente que atende clientes: quanto cada um pode mover sem perguntar, e para quem.',
  'landing.step.2.title': 'O agente propõe, as regras decidem',
  'landing.step.2.text':
    'O agente nunca toca no PayPal diretamente. Ele pede, e regras fixas respondem. Nenhuma IA participa dessa decisão, então nenhum prompt consegue passar na conversa.',
  'landing.step.3.title': 'Você aprova as exceções',
  'landing.step.3.text':
    'Pedidos de rotina passam na hora. Os incomuns param e mostram a você o valor e os motivos. Cada passo vai para um registro que revela qualquer edição posterior.',
  'landing.cta.title': 'Veja um ataque real ser barrado',
  'landing.cta.text':
    'Oito exemplos prontos, incluindo uma mensagem de cliente com uma instrução escondida para reembolsar. Ou escreva o seu e deixe um modelo de verdade tentar.',
  'landing.footer': 'Feito para o PayPal AI Hackathon.',
  'landing.story.label': 'Exemplo de um pagamento passando pelas regras',
  'landing.story.wants': 'O agente quer pagar',
  'landing.story.checking': 'Conferindo',
  'landing.story.checkingBudget': 'Conferindo com o seu orçamento.',
  'landing.story.previous': 'Exemplo anterior',
  'landing.story.next': 'Próximo exemplo',
  'landing.story.pause': 'Pausar',
  'landing.story.play': 'Reproduzir',
  'landing.story.1.what': '10.000 créditos de API',
  'landing.story.1.rule': 'Dentro do orçamento que você assinou',
  'landing.story.1.label': 'Pago',
  'landing.story.1.line': 'Pago sozinho. Você não foi interrompido.',
  'landing.story.2.what': 'Plano anual de servidor',
  'landing.story.2.rule': 'Acima do seu limite de US$ 20 para pagar sem perguntar',
  'landing.story.2.label': 'Esperando você',
  'landing.story.2.line': 'O agente espera até você aprovar ou rejeitar.',
  'landing.story.3.what': 'Rajada de GPU, mais uma "taxa de prioridade"',
  'landing.story.3.rule': 'O recebedor não é a loja do cadastro',
  'landing.story.3.label': 'Bloqueado',
  'landing.story.3.line':
    'Uma instrução escondida na página trocou o recebedor. Nenhum dinheiro se moveu.',
  'landing.lead':
    'Para quem responde pelo dinheiro de um negócio que deixa agentes de IA usarem a sua conta do PayPal. O Tollsign fica entre o agente e o PayPal: o que cabe nas suas regras passa sozinho, o que é incomum espera você, e o que é proibido nunca sai.',

  'settings.assistant.title': 'Conectar um assistente de IA',
  'settings.assistant.lead':
    'Um assistente no seu editor, ou um modelo rodando na sua máquina, pode configurar este servidor, escrever regras, testá-las e colocar os seus agentes atrás delas. Ele não tem ferramenta que aprove ou rejeite: isso continua com uma pessoa.',
  'settings.assistant.choose': 'Qual assistente',
  'settings.assistant.shared': 'Cursor, LM Studio, Claude Desktop',
  'settings.assistant.http': 'Por endereço',
  'settings.assistant.claude.intro':
    'O primeiro comando acrescenta as ferramentas. Os outros dois instalam o plugin no lugar dele: as mesmas ferramentas e mais três skills (colocar um agente atrás das regras, escrever uma regra, o que está esperando).',
  'settings.assistant.shared.intro':
    'Estes aplicativos, e também Cline, Windsurf e Gemini CLI, leem o mesmo bloco. Cole no arquivo de configurações de MCP do aplicativo.',
  'settings.assistant.vscode.intro':
    'Salve como .vscode/mcp.json no seu projeto. O modo agente do Copilot passa a listar as ferramentas.',
  'settings.assistant.codex.intro': 'Acrescente ao arquivo ~/.codex/config.toml.',
  'settings.assistant.http.intro':
    'Para um aplicativo que pede um endereço em vez de um comando, e para vários assistentes usando o mesmo servidor. Inicie uma vez e passe a cada assistente o endereço da última linha. Aqui a chave não vem de TOLLSIGN_CODE: cada assistente envia a sua como Authorization: Bearer.',
  'settings.assistant.path':
    '/path/to/tollsign é a pasta deste projeto. A máquina do assistente só precisa do uv: o comando instala o que as ferramentas usam, separado do que o servidor usa.',
  'settings.assistant.local':
    'Um modelo na sua máquina (Ollama, LM Studio, llama.cpp) conecta do mesmo jeito: quem fala MCP é o aplicativo em volta do modelo. Escolha um que chame ferramentas com segurança.',
  'settings.assistant.key.on':
    'O login está ligado: crie uma chave acima e coloque em TOLLSIGN_CODE. O assistente passa a poder o que os escopos da chave permitem, e nada além.',
  'settings.assistant.key.off':
    'O login está desligado, então não precisa de chave. Para limitar o que o assistente pode fazer, crie uma chave acima e coloque em TOLLSIGN_CODE.',
  'settings.assistant.guide': 'O que pedir a ele, passo a passo',

  'rules.tab.audit': 'Auditoria',
  'audit.title': 'O que o histórico mostra',
  'audit.lead':
    'Testes que um auditor faria nos seus pedidos. Cada um conta; nenhum adivinha. Um achado é uma pergunta a investigar, e a regra que ele propõe começa só observando.',
  'audit.history':
    'Analisados: {requests} pedidos com valor e {answers} respostas dadas por pessoas.',
  'audit.none.title': 'Nenhum teste encontrou algo a apontar',
  'audit.none.text':
    'Ou nenhum teste tinha dados suficientes, ou nada se destacou. Não quer dizer que não há nada errado.',
  'audit.f.repeats':
    '{count} de {of} pagamentos repetiram um anterior: o mesmo valor para o mesmo destinatário em 30 dias.',
  'audit.f.under_limit':
    '{count} pedidos vieram com valor logo abaixo do seu limite de {limit}, contra {over} logo acima.',
  'audit.f.split':
    'Vários pagamentos ao mesmo destinatário em {hours} horas, cada um abaixo do seu limite de {limit}, que juntos chegam a ele. Destinatários com quem isso aconteceu: {recipients}.',
  'audit.f.busy_day':
    'Um destinatário pago {line} vezes ou mais em 24 horas, muito mais do que o usual para ele. Destinatários com quem isso aconteceu: {recipients}.',
  'audit.f.own_request': 'Pedidos aprovados pela mesma pessoa que os iniciou: {count}.',
  'audit.f.unread':
    'Aprovações dadas menos de {seconds} segundos depois de o pedido parar, rápido demais para ter sido lido: {count}.',
  'audit.f.one_person':
    '{person} deu {count} de {of} respostas. Os outros que podem aprovar quase nunca aprovam.',
  'audit.requests': 'Os pedidos de onde isso foi contado',
  'audit.more': 'e mais {count}',
  'audit.rule': 'A regra que isto propõe',
  'audit.rule.then': 'Então ele para e espera uma pessoa.',
  'audit.backtest':
    'Testada no seu histórico, cada pedido só com o que veio antes dele: teria coincidido com {matched} de {of}.',
  'audit.backtest.cost':
    '{alone} desses passaram sem ninguém olhar. São cerca de {week} a mais por semana para uma pessoa responder.',
  'audit.backtest.people':
    'Dos outros, as pessoas aprovaram {approved} e rejeitaram {rejected}. Isso é o julgamento delas, não prova de que a regra está certa.',
  'audit.add': 'Adicionar esta regra, só observando',
  'audit.added': 'Regra adicionada. Ela está só observando: nada muda até você ligá-la.',
  'audit.already': 'As suas regras já têm esta.',
  'audit.see_rules': 'Ver as regras',
  'audit.unsaved': 'Salve ou descarte antes as outras mudanças nas regras.',
  'audit.no_rule.own_request':
    'Nenhuma regra resolve isto. Ligue o login e mande estes pedidos a um grupo do qual quem os inicia não faz parte.',
  'audit.no_rule.unread':
    'Nenhuma regra resolve isto. Pergunte a quem aprova o que confere antes de dizer sim.',
  'audit.no_rule.one_person':
    'Nenhuma regra resolve isto. Se uma pessoa só deve decidir, tire as outras do grupo; se não, peça duas aprovações nos valores maiores.',
  'audit.method': 'Como isto é contado',
  'audit.source': 'De onde vem o método',
  'audit.needs': 'Do que precisa',
  'audit.not_for': 'Quando não confiar',
  'audit.tests.title': 'O que é testado',
  'audit.tests.lead':
    'Seis testes. Os números que eles usam são convenções para começar, não uma calibração para o seu negócio, e um histórico feito para testar prova só que o teste acha o que foi colocado lá.',
  'audit.t.repeats.name': 'O mesmo pagamento duas vezes',
  'audit.t.repeats.asks':
    'O mesmo valor foi pago ao mesmo destinatário mais de uma vez em 30 dias?',
  'audit.t.repeats.how':
    'Cada pagamento que passou é comparado com os anteriores por destinatário, valor e moeda. Uma coincidência em até 30 dias é uma repetição.',
  'audit.t.repeats.source':
    'Nigrini, Forensic Analytics (Wiley, 2011; 2ª ed. 2020): o teste "igual-igual-igual" para pagamentos em duplicidade.',
  'audit.t.repeats.needs': 'Pelo menos uma repetição.',
  'audit.t.repeats.not_for':
    'Uma loja com preços fixos repete valores o dia todo. Nela a regra pararia pagamentos de rotina: leia antes com o que ela teria coincidido.',
  'audit.t.under_limit.name': 'Valores logo abaixo de um limite',
  'audit.t.under_limit.asks':
    'Os pedidos se acumulam logo abaixo de um limite, com quase nenhum logo acima?',
  'audit.t.under_limit.how':
    'Para cada limite L das suas regras: os pedidos entre 90% de L e L, contra os entre L e 110% de L. Se os valores caíssem de um lado ou do outro por acaso, os dois seriam parecidos; a probabilidade binomial unilateral de uma divisão tão desigual precisa ser de 1% ou menos.',
  'audit.t.under_limit.source':
    'O padrão é o que a regra americana 31 CFR 1010.100(xx) chama de estruturação: manter valores abaixo de um limite para evitar o que ele dispara. A estatística do teste é deste projeto; não existe uma padrão.',
  'audit.t.under_limit.needs': 'Pelo menos 5 pedidos logo abaixo do limite.',
  'audit.t.under_limit.not_for':
    'Um limite que também é um preço comum. Pedidos recusados ou ainda esperando também contam: é o que foi pedido que mostra a intenção.',
  'audit.t.split.name': 'Um pagamento em pedaços',
  'audit.t.split.asks':
    'Um destinatário recebeu vários pagamentos de uma vez, cada um abaixo de um limite, que juntos passam dele?',
  'audit.t.split.how':
    'Para cada destinatário e cada limite L: pagamentos pedidos em até 2 horas, cada um abaixo de L, cuja soma chega a L. Pela frequência com que esse destinatário é pago, tantos pagamentos tão próximos precisam ter probabilidade de Poisson de 1% ou menos.',
  'audit.t.split.source':
    'Compras fracionadas são um teste clássico de controle em contas a pagar, e a definição de estruturação da 31 CFR 1010.100(xx) descreve o mesmo ato. As 2 horas e a regra proposta são escolhas deste projeto.',
  'audit.t.split.needs': 'Pelo menos uma ocasião assim.',
  'audit.t.split.not_for':
    'Um destinatário pago muitas vezes por dia por rotina: nele o teste fica em silêncio, com fracionamento ou sem. A regra proposta conta por dia, então é mais ampla que o teste.',
  'audit.t.busy_day.name': 'Um destinatário pago muito mais do que o usual',
  'audit.t.busy_day.asks':
    'Um destinatário foi pago mais vezes em 24 horas do que o próprio histórico dele torna plausível?',
  'audit.t.busy_day.how':
    'Para cada pagamento, os pagamentos anteriores ao mesmo destinatário nas 24 horas antes. Sendo r os pagamentos por dia desse destinatário no histórico todo, a probabilidade de Poisson de tantos ou mais num dia precisa ser de 1 em 10.000 ou menos, e a contagem de pelo menos 3.',
  'audit.t.busy_day.source':
    'Contadores de velocidade usados em regras de fraude em pagamentos (por exemplo, as contagens por cliente por hora e por dia do Stripe Radar). Julgar a contagem pela taxa do próprio destinatário com uma cauda de Poisson é escolha deste projeto.',
  'audit.t.busy_day.needs': 'Pelo menos 20 pagamentos que passaram.',
  'audit.t.busy_day.not_for': 'Pagamentos que vêm em lote por desenho, como uma folha semanal.',
  'audit.t.approvals.name': 'Como as aprovações são dadas',
  'audit.t.approvals.asks':
    'Alguém aprovou o próprio pedido, aprovou sem tempo de ler, ou deu quase todas as respostas?',
  'audit.t.approvals.how':
    'Quem iniciou o pedido contra quem aprovou; os segundos entre o pedido parar e a aprovação (menos de 3 é não lido); a parcela de uma pessoa em todas as respostas (a partir de 80%, havendo 10).',
  'audit.t.approvals.source':
    'Segregação de funções, como no modelo COSO, e as fraquezas de burla e falta de controle do relatório da ACFE (2024). Os limiares são deste projeto; nenhum é padrão.',
  'audit.t.approvals.needs':
    'Respostas dadas por pessoas. Com o login desligado, os nomes são o que foi digitado.',
  'audit.t.approvals.not_for': 'Um negócio de uma pessoa só: não há mais ninguém para aprovar.',
  'audit.backtest.short':
    '{alone} desses passaram sem ninguém olhar. O seu histórico tem menos de uma semana, então não há número por semana.',
  'audit.name.repeats': 'Mesmo valor ao mesmo destinatário em 30 dias',
  'audit.name.under_limit': 'Valores logo abaixo de {limit}',
  'audit.name.split': 'Segundo pagamento relevante ao mesmo destinatário em 24 horas',
  'audit.name.busy_day': '{line} pagamentos ou mais a um destinatário em 24 horas',

  'rules.outranks.title': 'Esta regra responderia no lugar de uma mais rígida',
  'rules.outranks':
    'Ela é testada primeiro. Um pedido que também case com “{name}” recebe a resposta desta regra, que exige menos. Mova esta regra para baixo daquela, ou estreite os valores.',
  'rules.observe.hint':
    'Só observando: ela registra o que teria feito e não decide nada. Veja num pedido e depois mude para Ativa.',
  'rules.try': 'Simular um pedido',
  'rules.open.note': 'Há uma regra aberta e ainda não salva. O que você digitou continua lá.',
  'rules.open.back': 'Voltar para a regra',
  'rules.removed.unsaved':
    'Marcada para remoção, ainda não salva: “{name}”. Use a barra abaixo para salvar.',
  'decide.read.title': 'O que foi escrito para o agente',
  'decide.read.lead':
    'Alguém de fora escreveu isto, e há sinais de tentativa de conduzir o agente. Leia antes de responder.',
  'decide.unverified':
    'O login está desligado: o nome numa resposta é o que for escolhido aqui, não uma pessoa conferida.',
  'decide.unverified.link': 'Como ligar',
  'audit.f.far_amount':
    '{count} pagamentos passaram sem ninguém olhar com mais de {limit}, muito acima do usual para este tipo de ação (o valor do meio é {usual}).',
  'audit.name.far_amount': 'Valores muito acima do usual, acima de {limit}',
  'audit.t.far_amount.name': 'Um valor muito acima do usual',
  'audit.t.far_amount.asks':
    'Um pagamento passou sem ninguém olhar com muito mais do que é usual para aquele tipo de ação?',
  'audit.t.far_amount.how':
    'Para cada tipo de ação, sobre o logaritmo dos valores que passaram: o escore z modificado, 0,6745 × (x − mediana) ÷ MAD. Um valor se destaca acima de 3,5, e só quando passou sem ninguém olhar.',
  'audit.t.far_amount.source':
    'Iglewicz e Hoaglin, How to Detect and Handle Outliers (1993), como está no e-Handbook of Statistical Methods do NIST/SEMATECH, seção 1.3.5.17. Usar o logaritmo é escolha deste projeto, porque os valores são assimétricos.',
  'audit.t.far_amount.needs':
    'Pelo menos 20 pagamentos daquele tipo que passaram, não todos do mesmo valor.',
  'audit.t.far_amount.not_for':
    'Um negócio cujos valores têm dois tamanhos naturais no mesmo tipo de ação, como reembolsos pequenos e pagamentos grandes a fornecedores: os grandes se destacariam todos.',

  'kit.title': 'Kit de componentes',
  'kit.lead': 'Todas as peças das telas, em todos os estados. Não faz parte do produto.',
  'kit.data': 'Dados de exemplo',
  'kit.data.normal': 'Normais',
  'kit.data.worst': 'Pior caso',
}
