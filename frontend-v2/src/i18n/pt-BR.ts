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
  'shell.home': 'MandatePay, voltar à página inicial',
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
  'world.open': 'Ver o que está conectado',

  'signIn.title': 'Este servidor pede um código pessoal',
  'signIn.lead':
    'Sem ele nada é mostrado e nada pode ser iniciado. Quem cuida do servidor distribui os códigos.',
  'signIn.code': 'Código de aprovador',
  'signIn.submit': 'Entrar',
  'signIn.wrong': 'Esse código de aprovador não foi reconhecido.',

  'landing.title': 'Deixe seu agente de IA pagar. A palavra final é sua.',
  'landing.lead':
    'Para quem responde pelo dinheiro de um negócio que deixa agentes de IA agirem na sua conta do PayPal. O agente propõe, regras fixas decidem, e o que para espera você.',
  'landing.enter': 'Abrir o console',

  'request.from': 'de {agent}',
  'request.to': 'para {party}',

  'decide.title': 'Decidir',
  'decide.lead': 'O que um agente não pôde fazer sozinho, esperando uma pessoa.',
  'decide.empty.title': 'Tudo em dia',
  'decide.empty.body': 'Nada espera uma decisão. Um pedido que parar aparece aqui sozinho.',

  'history.title': 'Histórico',
  'history.lead': 'Todo pedido que um agente fez, e o que foi feito dele.',
  'history.empty.title': 'Nenhum pedido ainda',
  'history.empty.body': 'Quando um agente pedir algo, o pedido aparece aqui com o que as regras decidiram.',

  'soon.title': 'Esta tela está sendo refeita',
  'soon.body': 'Ela chega em uma etapa seguinte do console novo. Até lá, continua no console atual.',
  'rules.title': 'Regras',
  'rules.lead': 'O que passa sozinho, o que para e espera uma pessoa, e o que nunca é permitido.',
  'agents.title': 'Agentes',
  'agents.lead': 'Os agentes que este servidor controla, e o que cada um pode fazer sozinho.',
  'settings.title': 'Conexões',
  'settings.lead': 'A que este servidor está conectado: PayPal, modelos de linguagem, pessoas e chaves.',
  'guide.title': 'Guia',
  'guide.lead': 'Como fazer cada coisa, passo a passo.',

  'kit.title': 'Kit de componentes',
  'kit.lead': 'Todas as peças das telas, em todos os estados. Não faz parte do produto.',
  'kit.data': 'Dados de exemplo',
  'kit.data.normal': 'Normais',
  'kit.data.worst': 'Pior caso',
}
