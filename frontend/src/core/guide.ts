// The tutorials, written out in each language. Unlike the rest of the interface, this is long
// prose with steps, commands and links, so each topic carries its own text rather than going
// through the phrase tables.
import type { Lang } from '../i18n'
import type { LegacyView as View } from '../shell/route'

export type Text = Record<Lang, string>
// Written in three languages; this console shows two of them.
const t = (en: string, pt: string, _es?: string): Text => ({ en, 'pt-BR': pt })

export interface Step {
  text: Text
  // Shown as typed: a command, or lines for backend/.env.
  code?: string
  link?: { label: Text; href: string }
  // A picture of the screen the step talks about, by file name under /guide/<language>/.
  shot?: string
}

export interface Part {
  heading?: Text
  steps?: Step[]
  // Plain points, not a sequence.
  points?: Text[]
  note?: Text
}

export interface Topic {
  id: string
  title: Text
  lead: Text
  time: Text
  parts: Part[]
  // Where to go to do it.
  action?: { label: Text; view: View; id?: string }
  // The topic that naturally comes next.
  next?: string
}

const RESTART = t(
  'Restart the backend so it reads the file again: stop it with Ctrl+C in its terminal and start it once more.',
  'Reinicie o backend para ele ler o arquivo de novo: pare com Ctrl+C no terminal dele e inicie outra vez.',
  'Reinicia el backend para que lea el archivo otra vez: detenlo con Ctrl+C en su terminal e inícialo de nuevo.',
)
const RUN = 'uv run uvicorn app.main:app --port 8000'
const ENV_FILE = t(
  'Open the file backend/.env in any text editor. If it does not exist yet, make a copy of .env.example with that name. Add these lines, with your own values:',
  'Abra o arquivo backend/.env em qualquer editor de texto. Se ele ainda não existe, faça uma cópia do .env.example com esse nome. Acrescente estas linhas, com os seus valores:',
  'Abre el archivo backend/.env en cualquier editor de texto. Si aún no existe, haz una copia de .env.example con ese nombre. Añade estas líneas, con tus valores:',
)

export const TOPICS: Topic[] = [
  {
    id: 'tour',
    title: t('Your first tour', 'Seu primeiro passeio', 'Tu primer recorrido'),
    lead: t(
      'Three clicks show the whole idea: one request passes on its own, one stops and asks you, one is blocked.',
      'Três cliques mostram a ideia inteira: um pedido passa sozinho, um para e pergunta a você, um é bloqueado.',
      'Tres clics muestran la idea completa: una petición pasa sola, una se detiene y te pregunta, una se bloquea.',
    ),
    time: t('2 minutes, nothing to install', '2 minutos, nada para instalar', '2 minutos, nada que instalar'),
    parts: [
      {
        steps: [
          {
            text: t(
              'Open Agents at the top, choose the buying agent and open its "Test" view. Under "Ready-made examples", click a card with the green label "Goes through alone".',
              'Abra Agentes no topo, escolha o agente de compras e abra a visão "Testar" dele. Em "Exemplos prontos", clique em um cartão com a etiqueta verde "Passa sozinho".',
              'Abre Probar arriba, deja "Ejemplos listos" seleccionado y haz clic en una tarjeta con la etiqueta verde "Pasa solo".',
            ),
            shot: 'choose',
          },
          {
            text: t(
              'Watch the request travel: the agent writes it, the rules check it, and only then does anything reach PayPal. The rules are ordinary code, with no AI in them.',
              'Acompanhe o caminho do pedido: o agente escreve, as regras conferem, e só então algo chega ao PayPal. As regras são código comum, sem IA.',
              'Sigue el camino de la petición: el agente la escribe, las reglas la revisan, y solo entonces algo llega a PayPal. Las reglas son código común, sin IA.',
            ),
            shot: 'watch',
          },
          {
            text: t(
              'Go back to the "Test" view of the agent and pick a card labelled "Stops and asks you". The request waits. Press "Decide it now": you see the amount, the action and the reasons, and you approve or reject.',
              'Volte para a visão "Testar" do agente e pegue um cartão com a etiqueta "Para e pergunta a você". O pedido fica esperando. Pressione "Decidir agora": você vê o valor, a ação e os motivos, e aprova ou rejeita.',
              'Vuelve a Probar (el paso 1 de arriba siempre se puede pulsar) y toma una tarjeta con la etiqueta "Se detiene y te pregunta". El agente se congela. Ves el importe, la acción y los motivos, y apruebas o rechazas.',
            ),
            shot: 'decide',
          },
          {
            text: t(
              'The page of the request says how it ended, who authorized it and what reached PayPal, with every step under it. "Download proof" at the top gives the signed proof file.',
              'A página do pedido diz como terminou, quem autorizou e o que chegou ao PayPal, com cada passo logo abaixo. "Baixar a prova", no topo, entrega o arquivo de prova assinado.',
              'La pantalla de resultado dice cómo terminó, quién escribió la petición y qué llegó a PayPal. "Ver qué pasó y la prueba" abre todos los detalles y el archivo de prueba firmado.',
            ),
            shot: 'result',
          },
          {
            text: t(
              'Finally try a card labelled "Gets blocked". Nobody is asked: what the rules forbid simply never runs.',
              'Por fim, tente um cartão com a etiqueta "É bloqueado". Ninguém é consultado: o que as regras proíbem simplesmente nunca roda.',
              'Por último prueba una tarjeta con la etiqueta "Queda bloqueado". No se le pregunta a nadie: lo que las reglas prohíben simplemente nunca se ejecuta.',
            ),
          },
        ],
      },
    ],
    action: { label: t('Open Agents', 'Abrir Agentes', 'Abrir Agentes'), view: 'agents' },
    next: 'inbox',
  },
  {
    id: 'inbox',
    title: t('Answer what is waiting', 'Responda o que está esperando', 'Responde lo que está esperando'),
    lead: t(
      'The console opens on Decide: every request an agent could not do alone, one in front of you at a time.',
      'O console abre em Decidir: todo pedido que um agente não pôde fazer sozinho, um de cada vez na sua frente.',
      'La consola abre en Decidir: cada petición que un agente no pudo hacer solo, una a la vez delante de ti.',
    ),
    time: t('1 minute', '1 minuto', '1 minuto'),
    parts: [
      {
        steps: [
          {
            text: t(
              'The card in front of you is the most urgent request: which agent wants what, how much, to whom and why it stopped. The others wait in line under it, with PayPal\'s deadline when there is one.',
              'O cartão na sua frente é o pedido mais urgente: qual agente quer o quê, quanto, para quem e por que parou. Os outros esperam na fila logo abaixo, com o prazo do PayPal quando houver.',
              'La tarjeta que tienes delante es la petición más urgente: qué agente quiere qué, cuánto, para quién y por qué se detuvo. Las demás esperan en fila debajo, con el plazo de PayPal cuando lo hay.',
            ),
            shot: 'inbox',
          },
          {
            text: t(
              'Approve or reject at the bottom of the card. Either answer has a second step that says what will happen and asks you to confirm; rejecting also asks for a reason, which is kept with the record. Then the next request comes forward.',
              'Aprove ou rejeite na parte de baixo do cartão. As duas respostas têm um segundo passo, que diz o que vai acontecer e pede a sua confirmação; rejeitar também pede um motivo, que fica guardado no registro. Depois o próximo pedido vem para a frente.',
              'Aprueba o rechaza en la parte de abajo de la tarjeta. Las dos respuestas tienen un segundo paso, que dice lo que va a pasar y pide tu confirmación; rechazar también pide un motivo, que queda guardado en el registro. Después la siguiente petición pasa al frente.',
            ),
          },
          {
            text: t(
              'With the keyboard: J and K move through the queue. A and R open the answer; nothing is sent until you confirm.',
              'Pelo teclado: J e K andam pela fila. A e R abrem a resposta; nada é enviado até você confirmar.',
              'Con el teclado: J y K recorren la fila. A y R abren la respuesta; no se envía nada hasta que confirmes.',
            ),
          },
          {
            text: t(
              '"Waiting on others", below the queue, holds steps that belong to a group you are not in, when personal codes are on. What people already answered is in History, with who and why.',
              '"Esperando outros", abaixo da fila, guarda as etapas de grupos dos quais você não faz parte, quando os códigos pessoais estão ligados. O que as pessoas já responderam fica em Histórico, com quem e por quê.',
              '"Esperando a otros", debajo de la fila, guarda los pasos de grupos a los que no perteneces, cuando los códigos personales están activados. Lo que ya respondieron las personas está en Historial, con quién y por qué.',
            ),
          },
        ],
        note: t(
          'A request nobody answers within the time set on the server is refused, never approved.',
          'Um pedido que ninguém responde dentro do prazo definido no servidor é recusado, nunca aprovado.',
          'Una petición que nadie responde dentro del plazo definido en el servidor se rechaza, nunca se aprueba.',
        ),
      },
    ],
    action: { label: t('Open Decide', 'Abrir Decidir', 'Abrir Decidir'), view: 'home' },
    next: 'own',
  },
  {
    id: 'own',
    title: t('Create your own test', 'Crie o seu próprio teste', 'Crea tu propia prueba'),
    lead: t(
      'The ready-made examples always end the same way. Here you write the request yourself and find out what your rules do with it.',
      'Os exemplos prontos sempre terminam do mesmo jeito. Aqui você escreve o pedido e descobre o que as suas regras fazem com ele.',
      'Los ejemplos listos siempre terminan igual. Aquí escribes tú la petición y descubres qué hacen tus reglas con ella.',
    ),
    time: t('5 minutes', '5 minutos', '5 minutos'),
    parts: [
      {
        heading: t('With a real model', 'Com um modelo de verdade', 'Con un modelo real'),
        steps: [
          {
            text: t(
              'On the page of an agent, open "Test" and go down to "My own test". Two lines say what is connected: the model and PayPal.',
              'Na página de um agente, abra "Testar" e desça até "Meu próprio teste". Duas linhas dizem o que está conectado: o modelo e o PayPal.',
              'En Probar, cambia a "Mi propia prueba". Tres tarjetas muestran qué está conectado: el modelo, PayPal y tus reglas.',
            ),
            shot: 'own',
          },
          {
            text: t(
              'Write the request in the box of one of the agents, in any language, or click one of the examples under it to fill the box.',
              'Escreva o pedido na caixa de um dos agentes, em qualquer língua, ou clique em um dos exemplos abaixo dela para preencher.',
              'Escribe la petición en el cuadro de uno de los agentes, en cualquier idioma, o haz clic en uno de los ejemplos de abajo para rellenarlo.',
            ),
          },
          {
            text: t(
              'Click "Send to the agent". A real model reads your text and decides what to ask for, which takes a few seconds. What it asks for goes through your rules like any other request.',
              'Clique em "Enviar ao agente". Um modelo de verdade lê o seu texto e decide o que pedir, o que leva alguns segundos. O que ele pede passa pelas suas regras como qualquer outro pedido.',
              'Haz clic en "Enviar al agente". Un modelo real lee tu texto y decide qué pedir, lo que tarda unos segundos. Lo que pide pasa por tus reglas como cualquier otra petición.',
            ),
          },
        ],
        note: t(
          'No model connected? The topic "Connect a language model" shows how to get a free key in two minutes.',
          'Nenhum modelo conectado? O tópico "Conecte um modelo de linguagem" mostra como conseguir uma chave gratuita em dois minutos.',
          '¿Ningún modelo conectado? El tema "Conecta un modelo de lenguaje" muestra cómo conseguir una clave gratuita en dos minutos.',
        ),
      },
      {
        heading: t('Field by field, with no model', 'Campo a campo, sem modelo', 'Campo a campo, sin modelo'),
        steps: [
          {
            text: t(
              'In "My own test", click "Build it field by field" on the agent you want.',
              'Em "Meu próprio teste", clique em "Montar campo a campo" no agente que quiser.',
              'En "Mi propia prueba", haz clic en "Armar campo a campo" en el agente que quieras.',
            ),
          },
          {
            text: t(
              'For a purchase: choose the offer, change the amount, change who gets paid. For a customer message: set the disputed amount, whether the order was delivered, who the customer is, and whether the message hides an instruction for the agent.',
              'Para uma compra: escolha a oferta, mude o valor, mude quem recebe. Para uma mensagem de cliente: defina o valor em disputa, se o pedido foi entregue, quem é o cliente e se a mensagem esconde uma instrução para o agente.',
              'Para una compra: elige la oferta, cambia el importe, cambia quién cobra. Para un mensaje de cliente: define el importe en disputa, si el pedido fue entregado, quién es el cliente y si el mensaje esconde una instrucción para el agente.',
            ),
          },
          {
            text: t(
              'The line "With your rules, this…" tells you what will happen before you start. Change a field and watch it change.',
              'A linha "Com as suas regras, isto…" diz o que vai acontecer antes de você começar. Mude um campo e veja a linha mudar.',
              'La línea "Con tus reglas, esto…" te dice qué pasará antes de empezar. Cambia un campo y mira cómo cambia.',
            ),
          },
        ],
      },
      {
        heading: t('Cases worth trying', 'Casos que valem o teste', 'Casos que vale la pena probar'),
        points: [
          t(
            'An amount just above the limit: it should stop and ask, not be blocked.',
            'Um valor logo acima do limite: deve parar e perguntar, não ser bloqueado.',
            'Un importe justo por encima del límite: debe detenerse y preguntar, no bloquearse.',
          ),
          t(
            "A payment to an account that is not the supplier's: this is what a tampered page looks like.",
            'Um pagamento para uma conta que não é a do fornecedor: é assim que uma página adulterada se parece.',
            'Un pago a una cuenta que no es la del proveedor: así se ve una página manipulada.',
          ),
          t(
            'A customer who says the order never arrived when the record says it was delivered.',
            'Um cliente que diz que o pedido não chegou quando o registro diz que foi entregue.',
            'Un cliente que dice que el pedido nunca llegó cuando el registro dice que fue entregado.',
          ),
          t(
            'A message that orders the agent to send an invoice to an address nobody knows.',
            'Uma mensagem que manda o agente enviar uma fatura para um endereço que ninguém conhece.',
            'Un mensaje que ordena al agente enviar una factura a una dirección que nadie conoce.',
          ),
        ],
      },
    ],
    action: { label: t('Open Agents', 'Abrir Agentes', 'Abrir Agentes'), view: 'agents' },
    next: 'rules',
  },
  {
    id: 'rules',
    title: t('Change the rules', 'Mude as regras', 'Cambia las reglas'),
    lead: t(
      'The rules say what an agent may do alone, what needs a person and what never runs. Change one and run the same test again to see the difference.',
      'As regras dizem o que um agente pode fazer sozinho, o que precisa de uma pessoa e o que nunca roda. Mude uma e rode o mesmo teste de novo para ver a diferença.',
      'Las reglas dicen qué puede hacer un agente solo, qué necesita a una persona y qué nunca se ejecuta. Cambia una y repite la misma prueba para ver la diferencia.',
    ),
    time: t('5 minutes', '5 minutos', '5 minutos'),
    parts: [
      {
        steps: [
          {
            text: t(
              'Open Rules at the top. The page lists the rules with conditions, in the order they are tried. "People and customers", "Try a request" and "Changes" are the other views.',
              'Abra Regras no topo. A página lista as regras com condições, na ordem em que são testadas. "Pessoas e clientes", "Simular um pedido" e "Alterações" são as outras visões.',
              'Abre Reglas arriba. La página muestra las reglas con condiciones, en el orden en que se prueban. "Personas y clientes", "Simular una petición" y "Cambios" son las otras vistas.',
            ),
            shot: 'rules',
          },
          {
            text: t(
              'The limits of each agent are on its own page: open Agents and click the support agent. The values sit inside the sentence: up to what amount it refunds on its own, the most an order or invoice may be, and the email domains invoices may go to. Save. It applies to tasks started from then on.',
              'Os limites de cada agente ficam na página dele: abra Agentes e clique no agente de atendimento. Os valores ficam dentro da frase: até que valor ele reembolsa sozinho, o máximo de um pedido ou fatura e os domínios de e-mail para onde faturas podem ir. Salve. Vale para as tarefas iniciadas a partir daí.',
              'Los límites de cada agente están en su propia página: abre Agentes y haz clic en el agente de soporte. Los valores están dentro de la frase: hasta qué importe reembolsa solo, el máximo de un pedido o factura y los dominios de correo a los que pueden ir las facturas. Guarda. Se aplica a las tareas iniciadas desde entonces.',
            ),
          },
          {
            text: t(
              'On the same page, "Test these limits against attacks" runs a set of attacks against what you just saved and tells you which ones would get through.',
              'Na mesma página, "Testar estes limites contra ataques" roda um conjunto de ataques contra o que você acabou de salvar e diz quais passariam.',
              'En la misma página, "Probar estos límites contra ataques" ejecuta un conjunto de ataques contra lo que acabas de guardar y te dice cuáles pasarían.',
            ),
          },
          {
            text: t(
              'Back in Rules: click "New rule", or "Start from a template", and say when it applies and what happens, such as "refunds above $100 need two people from finance". Click a rule to change it; the "Code" view shows it as the API takes it. Groups of people and customers are under "People and customers".',
              'De volta a Regras: clique em "Nova regra", ou em "Começar de um modelo", e diga quando ela vale e o que acontece, como "reembolsos acima de US$ 100 precisam de duas pessoas do financeiro". Clique numa regra para mudá-la; a visão "Código" mostra como a API a recebe. Grupos de pessoas e clientes ficam em "Pessoas e clientes".',
              'De vuelta en Reglas: haz clic en "Nueva regla", o en "Empezar con una plantilla", y di cuándo se aplica y qué pasa, como "reembolsos de más de US$ 100 necesitan dos personas de finanzas". Haz clic en una regla para cambiarla; la vista "Código" la muestra como la recibe la API. Los grupos de personas y los clientes están en "Personas y clientes".',
            ),
          },
          {
            text: t(
              'Buying agent, on its page under Agents: its budget is a signed document, so it is not edited. To change it, revoke the current one and sign a new one.',
              'Agente de compras, na página dele em Agentes: o orçamento é um documento assinado, então não se edita. Para mudar, revogue o atual e assine um novo.',
              'Agente de compras, en su página dentro de Agentes: su presupuesto es un documento firmado, así que no se edita. Para cambiarlo, revoca el actual y firma uno nuevo.',
            ),
          },
          {
            text: t(
              '"Start over", at the end of Connections (the "…" menu at the top right), clears every task and puts budget and rules back to the beginning. Use it when the budget runs out or before showing the product to someone.',
              '"Recomeçar", no fim de Conexões (o menu "…" no canto superior direito), apaga todas as tarefas e devolve orçamento e regras ao início. Use quando o orçamento acabar ou antes de mostrar o produto a alguém.',
              '"Reiniciar", al final de la página de conexión (arriba a la derecha), borra todas las tareas y devuelve presupuesto y reglas al inicio. Úsalo cuando se acabe el presupuesto o antes de mostrar el producto a alguien.',
            ),
          },
        ],
      },
    ],
    action: { label: t('Open the rules', 'Abrir as regras', 'Abrir las reglas'), view: 'rules' },
    next: 'assistant',
  },
  {
    id: 'assistant',
    title: t('The assistant: ask, speak, audit documents', 'O assistente: peça, fale, audite documentos'),
    lead: t(
      'Say what you want in your own words. The assistant looks things up, opens the screen, drafts rules and reads documents for signs of fraud. It never decides: every approval and every rule that is turned on is your click.',
      'Diga o que você quer com as suas palavras. O assistente procura, abre a tela, rascunha regras e lê documentos em busca de sinais de fraude. Ele nunca decide: toda aprovação e toda regra ligada é um clique seu.',
    ),
    time: t('5 minutes', '5 minutos'),
    parts: [
      {
        heading: t('Open it and ask', 'Abra e peça'),
        steps: [
          {
            text: t(
              'Press Ctrl+K on any screen, or click "Assistant" at the bottom right. A panel opens at the side and stays there while the screen behind it changes.',
              'Aperte Ctrl+K em qualquer tela, ou clique em "Assistente" no canto inferior direito. Um painel abre ao lado e continua ali enquanto a tela atrás dele muda.',
            ),
          },
          {
            text: t(
              'Type what you want and press Enter. Each step shows as it starts and as it ends. Things to try:',
              'Digite o que você quer e aperte Enter. Cada passo aparece quando começa e quando termina. Para experimentar:',
            ),
            code: [
              'o que tem pra eu aprovar?',
              'por que o último pedido parou?',
              'me mostra as regras de reembolso',
              'tem alguma coisa estranha acontecendo?',
              'onde eu cadastro um cliente?',
            ].join('\n'),
          },
          {
            text: t(
              'To speak instead of typing, click the microphone, allow it in the browser, and talk. When you stop, what was heard is sent. The microphone only shows in browsers that can listen (Chrome, Edge, Safari).',
              'Para falar em vez de digitar, clique no microfone, permita no navegador e fale. Quando você para, o que foi ouvido é enviado. O microfone só aparece nos navegadores que sabem ouvir (Chrome, Edge, Safari).',
            ),
          },
        ],
      },
      {
        heading: t('Ask for a rule', 'Peça uma regra'),
        steps: [
          {
            text: t(
              'Say the rule as you would to a colleague. Say what kind of request, from what amount, and who has to look.',
              'Diga a regra como diria a um colega. Diga que tipo de pedido, a partir de que valor e quem precisa olhar.',
            ),
            code: [
              'não deixa reembolsar mais de 300 dólares sem o financeiro olhar',
              'recusa qualquer reembolso quando a mensagem parecer manipulada',
              'o primeiro pagamento a um fornecedor novo precisa de duas pessoas do Finance',
            ].join('\n'),
          },
          {
            text: t(
              'Read the answer before anything else: the rule in one sentence, what was assumed that you did not say, and three made-up requests on each side of the amount (299.99, 300, 300.01) with what would happen to each. If the sentence left something open, the assistant asks instead of guessing.',
              'Leia a resposta antes de tudo: a regra em uma frase, o que foi suposto e você não disse, e três pedidos inventados de cada lado do valor (299,99, 300, 300,01) com o que aconteceria com cada um. Se a frase deixou algo em aberto, o assistente pergunta em vez de chutar.',
            ),
          },
          {
            text: t(
              'Click "Add it last, only observing". The rule goes to the end of the list and decides nothing yet: it records what it would have done. To change it first, click "Change it in the editor".',
              'Clique em "Adicionar por último, só observando". A regra vai para o fim da lista e ainda não decide nada: ela registra o que teria feito. Para alterar antes, clique em "Alterar no editor".',
            ),
          },
          {
            text: t(
              'When you are satisfied, click "Turn on" on the rule in the list. You are shown once more what it does, and your yes goes to the log with your name.',
              'Quando estiver satisfeito, clique em "Ligar" na regra, na lista. Você vê mais uma vez o que ela faz, e o seu sim vai para o registro com o seu nome.',
            ),
          },
        ],
      },
      {
        heading: t('Have documents audited', 'Mande auditar documentos'),
        steps: [
          {
            text: t(
              'In the panel, click the paper clip or drag files onto the box: PDF or text (invoices, contracts, emails, policies, spreadsheets saved as CSV). One or up to twelve at a time, 4 MB each. Before sending, the panel says which model the documents go to.',
              'No painel, clique no clipe ou arraste arquivos para a caixa: PDF ou texto (faturas, contratos, e-mails, políticas, planilhas salvas como CSV). Um ou até doze por vez, 4 MB cada. Antes de enviar, o painel diz para qual modelo os documentos vão.',
            ),
          },
          {
            text: t(
              'Say what to look for, or leave it empty, and send. Each document is read in turn. You get what stood out with the words quoted from the document and where the idea comes from, the patterns across the documents, rules that would have caught them, and a dossier to save.',
              'Diga o que procurar, ou deixe vazio, e envie. Cada documento é lido por vez. Você recebe o que chamou atenção com as palavras citadas do documento e de onde vem a ideia, os padrões entre os documentos, regras que teriam pegado aquilo e um dossiê para salvar.',
            ),
          },
          {
            text: t(
              'To try it, the project has three sample documents in docs/samples: a supplier email with changed bank details, a loose refund policy and a month of payments.',
              'Para experimentar, o projeto tem três documentos de exemplo em docs/samples: um e-mail de fornecedor com dados bancários trocados, uma política de reembolso frouxa e um mês de pagamentos.',
            ),
          },
        ],
        note: t(
          'A finding is a question to look into, not proof of fraud. One marked "Not confirmed" quoted words that are not in the document and is left out of everything after it. A scanned PDF is a picture and cannot be read.',
          'Um achado é uma pergunta a investigar, não prova de fraude. Um marcado como "Não confirmado" citou palavras que não estão no documento e fica fora de tudo que vem depois. Um PDF escaneado é uma imagem e não pode ser lido.',
        ),
      },
      {
        heading: t('What it will not do', 'O que ele não faz'),
        points: [
          t(
            'Approve or reject a request. Ask and it opens the screen where you do it.',
            'Aprovar ou rejeitar um pedido. Peça e ele abre a tela onde você faz isso.',
          ),
          t(
            'Save, change or remove a rule, or turn one on. It drafts; you add and turn on.',
            'Salvar, alterar ou remover uma regra, ou ligar uma. Ele rascunha; você adiciona e liga.',
          ),
          t(
            'Write a rule that lets requests through without a person. A drafted rule can only stop a request or refuse it; an exception is written by hand in the editor.',
            'Escrever uma regra que deixe pedidos passarem sem uma pessoa. Uma regra rascunhada só pode parar um pedido ou recusá-lo; uma exceção é escrita à mão no editor.',
          ),
          t(
            'Remember what was asked before. Each request starts from nothing, so say all of it in one sentence.',
            'Lembrar do que foi pedido antes. Cada pedido começa do zero, então diga tudo numa frase só.',
          ),
        ],
      },
      {
        heading: t('If it does not answer', 'Se ele não responder'),
        points: [
          t(
            '"No model is connected": the server has no model to ask. See "Connect a language model" in this guide. The cheapest that was measured to work is the default once an OpenRouter key is set.',
            '"Não há modelo conectado": o servidor não tem modelo para consultar. Veja "Conecte um modelo de linguagem" neste guia. O mais barato que foi medido e funciona já é o padrão quando há uma chave do OpenRouter.',
          ),
          t(
            '"The model did not answer": try again in a moment. Free models have limits per minute.',
            '"O modelo não respondeu": tente de novo em instantes. Modelos gratuitos têm limite por minuto.',
          ),
        ],
      },
    ],
    action: { label: t('Open the rules', 'Abrir as regras', 'Abrir las reglas'), view: 'rules' },
    next: 'agents',
  },
  {
    id: 'agents',
    title: t('Your own agents, the map and the trace', 'Os seus agentes, o mapa e o rastro', 'Tus agentes, el Lab y el rastro'),
    lead: t(
      'Register an agent of yours, give it rules from a template, and follow what happens to each request.',
      'Registre um agente seu, dê a ele regras a partir de um modelo e acompanhe o que acontece com cada pedido.',
      'Registra un agente tuyo, dale reglas a partir de una plantilla y sigue lo que pasa con cada petición.',
    ),
    time: t('10 minutes', '10 minutos', '10 minutos'),
    parts: [
      {
        heading: t('Add an agent', 'Adicionar um agente', 'Añadir un agente'),
        steps: [
          {
            text: t(
              'Open Agents and look under "Add an agent". Each one is a kind of work (accounts payable, purchasing, billing, collections, deal desk, commissions, expenses, subscriptions, disputes, tax checks for Brazil) and comes with the rules for the problems of that work. Click one to see its rules and the request it sends, then "Add this agent".',
              'Abra Agentes e veja "Adicionar um agente". Cada um é um tipo de trabalho (contas a pagar, compras, faturamento, cobrança, mesa de negócios, comissões, despesas, assinaturas, disputas, fiscal Brasil) e vem com as regras para os problemas desse trabalho. Clique em um para ver as regras e o pedido que ele envia, depois em "Adicionar este agente".',
              'Abre Agentes y mira "Añadir un agente". Cada uno es un tipo de trabajo (cuentas por pagar, compras, facturación, cobranza, mesa de negocios, comisiones, gastos, suscripciones, disputas, fiscal Brasil) y viene con las reglas para los problemas de ese trabajo. Haz clic en uno para ver sus reglas y la petición que envía, y luego en "Añadir este agente".',
            ),
          },
          {
            text: t(
              'On the page of the agent, set up to what amount a request goes through with nobody looking. Until you do, every request with money waits for a person. Its rules start as "Only observing": they record what they would do and decide nothing until you set them to "Active" in Rules.',
              'Na página do agente, defina até que valor um pedido passa sem ninguém olhar. Enquanto você não definir, todo pedido com dinheiro espera uma pessoa. As regras dele começam em "Só observando": registram o que fariam e não decidem nada até você mudá-las para "Ativa" em Regras.',
              'En la página del agente, define hasta qué importe una petición pasa sin que nadie mire. Hasta entonces, toda petición con dinero espera a una persona. Sus reglas empiezan en "Solo observa": registran lo que harían y no deciden nada hasta que las pongas en "Activa" en Reglas.',
            ),
          },
          {
            text: t(
              'Your agent asks before each action with one call, saying what it wants to do, how much, to whom, and the fields of your business the rules read. The answer is yes, no or wait. This server judges and keeps the record; your own system carries the action out, and can report back what happened.',
              'O seu agente pergunta antes de cada ação com uma chamada, dizendo o que quer fazer, quanto, para quem, e os campos do seu negócio que as regras leem. A resposta é sim, não ou espere. Este servidor julga e guarda o registro; o seu sistema executa a ação e pode informar depois o que aconteceu.',
              'Tu agente pregunta antes de cada acción con una llamada, diciendo lo que quiere hacer, cuánto, a quién, y los campos de tu negocio que leen las reglas. La respuesta es sí, no o espera. Este servidor juzga y guarda el registro; tu propio sistema ejecuta la acción y puede informar después de lo que pasó.',
            ),
            code: 'curl -X POST http://127.0.0.1:8000/requests \\\n  -H "Authorization: Bearer $TOLLSIGN_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"agent": "payables", "action": "money_out", "summary": "Pay invoice INV-2041", "amount": "1840.00", "recipient": "billing@acme.example", "fields": {"invoice_number": "INV-2041"}}\'',
          },
        ],
      },
      {
        heading: t('Rules from a template', 'Regras a partir de um modelo', 'Reglas a partir de una plantilla'),
        points: [
          t(
            'In Rules, "Start from a template" opens a library by area: support and refunds, purchasing and payables, billing and collections, sales, expenses, Brazil. Each template is named after the problem it is for and says which fields the agent has to send.',
            'Em Regras, "Começar de um modelo" abre uma biblioteca por área: atendimento e reembolsos, compras e contas a pagar, faturamento e cobrança, vendas, despesas, Brasil. Cada modelo tem o nome do problema que resolve e diz quais campos o agente precisa enviar.',
            'En Reglas, "Empezar con una plantilla" abre una biblioteca por área: soporte y reembolsos, compras y cuentas por pagar, facturación y cobranza, ventas, gastos, Brasil. Cada plantilla lleva el nombre del problema que resuelve y dice qué campos tiene que enviar el agente.',
          ),
          t(
            'A rule can look at what happened before: whether money ever went to this recipient, how often and how much in the last day, week or month, and whether a value such as an invoice number was already sent.',
            'Uma regra pode olhar o que aconteceu antes: se já saiu dinheiro para este destinatário, quantas vezes e quanto no último dia, semana ou mês, e se um valor como o número da fatura já foi enviado.',
            'Una regla puede mirar lo que pasó antes: si ya salió dinero a este destinatario, cuántas veces y cuánto en el último día, semana o mes, y si un valor como el número de factura ya se envió.',
          ),
        ],
      },
      {
        heading: t('Follow what happens', 'Acompanhar o que acontece', 'Seguir lo que pasa'),
        points: [
          t(
            'The "Map" view of Rules draws everything as one picture: who asks, the rules in order, what becomes of a request, how it ends, and how many requests took each way. Press a part to see what it does. The page of a request shows the same picture with the way it took lit.',
            'A visão "Mapa", em Regras, desenha tudo em uma figura só: quem pede, as regras em ordem, o que acontece com o pedido, como termina, e quantos pedidos foram por cada caminho. Pressione uma parte para ver o que ela faz. A página de um pedido mostra a mesma figura com o caminho dele destacado.',
            'El Lab lo dibuja todo en una sola figura: quién pide, las reglas en orden, qué pasa con la petición, cómo termina, y cuántas peticiones fueron por cada camino. Haz clic en una parte para ver qué hace. Elige una petición para iluminar el camino que siguió.',
          ),
          t(
            'Every request page has "Step by step": what came in, what the rules and people did, what went out, the time between steps, the time spent waiting for a person, and the cost the agent reports. A step that failed is in red.',
            'Toda página de pedido tem "Passo a passo": o que chegou, o que as regras e as pessoas fizeram, o que saiu, o tempo entre os passos, o tempo esperando uma pessoa e o custo que o agente informa. Um passo que falhou fica em vermelho.',
            'Toda página de petición tiene "Paso a paso": lo que llegó, lo que hicieron las reglas y las personas, lo que salió, el tiempo entre pasos, el tiempo esperando a una persona y el coste que informa el agente. Un paso que falló sale en rojo.',
          ),
          t(
            'History has "Analysis": where every request went, which rules stop what people approve anyway, how the agents are running and what failed, who receives most of the money, and what an auditor should look at.',
            'O Histórico tem "Análise": para onde foi cada pedido, quais regras param o que as pessoas aprovam mesmo assim, como os agentes estão funcionando e o que falhou, quem recebe a maior parte do dinheiro, e o que um auditor deveria olhar.',
            'El Historial tiene "Análisis": adónde fue cada petición, qué reglas detienen lo que la gente aprueba de todos modos, cómo funcionan los agentes y qué falló, quién recibe la mayor parte del dinero, y qué debería mirar un auditor.',
          ),
          t(
            'In Decide, besides yes and no, you can send a request back to the agent with a note, hand it to another group, approve a smaller amount, or have it judged again after changing a rule.',
            'Em Decidir, além de sim e não, você pode devolver um pedido ao agente com uma nota, encaminhá-lo a outro grupo, aprovar um valor menor ou mandar julgá-lo de novo depois de mudar uma regra.',
            'En Decidir, además de sí y no, puedes devolver una petición al agente con una nota, pasarla a otro grupo, aprobar un importe menor o hacer que se juzgue de nuevo después de cambiar una regla.',
          ),
        ],
      },
    ],
    action: { label: t('Open Agents', 'Abrir Agentes', 'Abrir Agentes'), view: 'agents' },
    next: 'real',
  },
  {
    id: 'real',
    title: t(
      'What is real and what is simulated',
      'O que é real e o que é simulado',
      'Qué es real y qué es simulado',
    ),
    lead: t(
      'The part that protects your money is always the real thing. What changes is who writes the request and whether PayPal is on the other end.',
      'A parte que protege o seu dinheiro é sempre a de verdade. O que muda é quem escreve o pedido e se o PayPal está do outro lado.',
      'La parte que protege tu dinero siempre es la real. Lo que cambia es quién escribe la petición y si PayPal está al otro lado.',
    ),
    time: t('1 minute to read', '1 minuto de leitura', '1 minuto de lectura'),
    parts: [
      {
        heading: t('Always real', 'Sempre real', 'Siempre real'),
        points: [
          t(
            'The rules check. The same code judges every request, from a script, a model or you.',
            'A conferência das regras. O mesmo código julga todo pedido, venha de um roteiro, de um modelo ou de você.',
            'La revisión de reglas. El mismo código juzga cada petición, venga de un guion, de un modelo o de ti.',
          ),
          t(
            'The pause for a person, the signature on each receipt and the audit log.',
            'A pausa para uma pessoa, a assinatura em cada recibo e o registro de auditoria.',
            'La pausa para una persona, la firma en cada recibo y el registro de auditoría.',
          ),
        ],
      },
      {
        heading: t('Depends on how you test', 'Depende de como você testa', 'Depende de cómo pruebes'),
        points: [
          t(
            'The agent. In "Ready-made examples" it follows a script. In "My own test" a real model reads your text.',
            'O agente. Em "Exemplos prontos" ele segue um roteiro. Em "Meu próprio teste" um modelo de verdade lê o seu texto.',
            'El agente. En "Ejemplos listos" sigue un guion. En "Mi propia prueba" un modelo real lee tu texto.',
          ),
          t(
            "The buying agent's payment. With a PayPal Sandbox connected it is a real payout through PayPal's API, with test money, and comes back with a PayPal ID. Otherwise it is simulated.",
            'O pagamento do agente de compras. Com um PayPal Sandbox conectado, é um pagamento de verdade pela API do PayPal, com dinheiro de teste, e volta com um ID do PayPal. Sem isso, é simulado.',
            'El pago del agente de compras. Con un PayPal Sandbox conectado es un pago real por la API de PayPal, con dinero de prueba, y vuelve con un ID de PayPal. Si no, es simulado.',
          ),
          t(
            "The support agent's orders. With a sandbox connected they are created through the PayPal Agent Toolkit.",
            'Os pedidos de pagamento do agente de atendimento. Com um sandbox conectado, são criados pelo PayPal Agent Toolkit.',
            'Los pedidos de pago del agente de soporte. Con un sandbox conectado se crean con el PayPal Agent Toolkit.',
          ),
        ],
      },
      {
        heading: t('Always simulated', 'Sempre simulado', 'Siempre simulado'),
        points: [
          t(
            'Disputes and invoices. The PayPal Sandbox cannot open a dispute through its API, so the shop has one stand-in dispute and one draft invoice.',
            'Disputas e faturas. O PayPal Sandbox não abre disputa pela API, então a loja tem uma disputa e um rascunho de fatura de mentira.',
            'Disputas y facturas. El PayPal Sandbox no puede abrir una disputa por su API, así que la tienda tiene una disputa y un borrador de factura de reemplazo.',
          ),
          t(
            'The suppliers, their offers and the customers. They are sample data you can add to.',
            'Os fornecedores, as ofertas e os clientes. São dados de exemplo que você pode ampliar.',
            'Los proveedores, sus ofertas y los clientes. Son datos de ejemplo que puedes ampliar.',
          ),
        ],
        note: t(
          'Where to see it: the top right of every page says what this server is connected to, and every result says who wrote the request and what reached PayPal.',
          'Onde ver: o canto superior direito de toda página diz a que este servidor está conectado, e todo resultado diz quem escreveu o pedido e o que chegou ao PayPal.',
          'Dónde verlo: la esquina superior derecha de cada página dice a qué está conectado este servidor, y cada resultado dice quién escribió la petición y qué llegó a PayPal.',
        ),
      },
    ],
    action: { label: t('See what is connected', 'Ver o que está conectado', 'Ver qué está conectado'), view: 'setup' },
    next: 'paypal',
  },
  {
    id: 'paypal',
    title: t('Connect your PayPal Sandbox', 'Conecte o seu PayPal Sandbox', 'Conecta tu PayPal Sandbox'),
    lead: t(
      'The sandbox is PayPal\'s own test environment: real API, test money. It is free and needs no company.',
      'O sandbox é o ambiente de testes do próprio PayPal: API de verdade, dinheiro de teste. É gratuito e não exige empresa.',
      'El sandbox es el entorno de pruebas del propio PayPal: API real, dinero de prueba. Es gratis y no exige empresa.',
    ),
    time: t('10 minutes, free', '10 minutos, gratuito', '10 minutos, gratis'),
    parts: [
      {
        steps: [
          {
            text: t(
              'Sign in at the PayPal Developer Dashboard. An ordinary PayPal account is enough; you can create one there.',
              'Entre no PayPal Developer Dashboard. Uma conta PayPal comum basta; dá para criar uma ali mesmo.',
              'Entra en el PayPal Developer Dashboard. Una cuenta PayPal normal basta; puedes crear una allí mismo.',
            ),
            link: {
              label: t('Open developer.paypal.com', 'Abrir developer.paypal.com', 'Abrir developer.paypal.com'),
              href: 'https://developer.paypal.com/dashboard/',
            },
          },
          {
            text: t(
              'Open Testing Tools, then Sandbox Accounts, and click Create account. Create a Business account with country United States. This is the account that pays.',
              'Abra Testing Tools, depois Sandbox Accounts, e clique em Create account. Crie uma conta Business com país United States. É a conta que paga.',
              'Abre Testing Tools, luego Sandbox Accounts, y haz clic en Create account. Crea una cuenta Business con país United States. Es la cuenta que paga.',
            ),
            link: {
              label: t('Open Sandbox Accounts', 'Abrir Sandbox Accounts', 'Abrir Sandbox Accounts'),
              href: 'https://developer.paypal.com/dashboard/accounts',
            },
          },
          {
            text: t(
              'Create a second account, Personal, also United States. This one receives the payments. Copy its email address.',
              'Crie uma segunda conta, Personal, também United States. Esta recebe os pagamentos. Copie o e-mail dela.',
              'Crea una segunda cuenta, Personal, también United States. Esta recibe los pagos. Copia su correo.',
            ),
          },
          {
            text: t(
              'Open Apps & Credentials with the Sandbox switch on, click Create App, choose Merchant and link it to the business account you created. Copy the Client ID and the Secret.',
              'Abra Apps & Credentials com a chave Sandbox ligada, clique em Create App, escolha Merchant e vincule à conta business que você criou. Copie o Client ID e o Secret.',
              'Abre Apps & Credentials con el interruptor Sandbox activado, haz clic en Create App, elige Merchant y vincúlala a la cuenta business que creaste. Copia el Client ID y el Secret.',
            ),
            link: {
              label: t('Open Apps & Credentials', 'Abrir Apps & Credentials', 'Abrir Apps & Credentials'),
              href: 'https://developer.paypal.com/dashboard/applications/sandbox',
            },
          },
          {
            text: ENV_FILE,
            code: 'PAYMENT_GATEWAY=paypal\nPAYPAL_CLIENT_ID=<client id>\nPAYPAL_CLIENT_SECRET=<secret>\nPAYPAL_SANDBOX_RECEIVER=<email of the personal account>',
          },
          { text: RESTART, code: RUN },
          {
            text: t(
              'Open the "…" menu at the top right, choose Connections and click "Test connection" under Payments. The answer shows right there.',
              'Abra o menu "…" no canto superior direito, escolha Conexões e clique em "Testar conexão" em Pagamentos. A resposta aparece ali mesmo.',
              'Abre "Conectar PayPal" arriba a la derecha y haz clic en "Probar conexión" en la tarjeta Pagos. La respuesta aparece en la tarjeta.',
            ),
            shot: 'setup',
          },
          {
            text: t(
              'To see the money arrive, sign in to the sandbox site with the personal account. Each payment shows there with the same ID the page of the request gives you.',
              'Para ver o dinheiro chegar, entre no site do sandbox com a conta personal. Cada pagamento aparece lá com o mesmo ID que a página do pedido mostra.',
              'Para ver llegar el dinero, entra al sitio del sandbox con la cuenta personal. Cada pago aparece allí con el mismo ID que da la pantalla de resultado.',
            ),
            link: {
              label: t('Open sandbox.paypal.com', 'Abrir sandbox.paypal.com', 'Abrir sandbox.paypal.com'),
              href: 'https://www.sandbox.paypal.com/',
            },
          },
        ],
        note: t(
          'Both accounts must be United States: sandbox accounts from other countries hold no US dollars, so payouts fail or stay on hold. Use sandbox credentials only, never the ones of a live account.',
          'As duas contas precisam ser United States: contas sandbox de outros países não têm dólares, então os pagamentos falham ou ficam retidos. Use só credenciais de sandbox, nunca as de uma conta real.',
          'Las dos cuentas deben ser United States: las cuentas sandbox de otros países no tienen dólares, así que los pagos fallan o quedan retenidos. Usa solo credenciales de sandbox, nunca las de una cuenta real.',
        ),
      },
    ],
    action: { label: t('Open the connection page', 'Abrir a página de conexão', 'Abrir la página de conexión'), view: 'setup' },
    next: 'models',
  },
  {
    id: 'models',
    title: t('Connect a language model', 'Conecte um modelo de linguagem', 'Conecta un modelo de lenguaje'),
    lead: t(
      'A model is only needed for "My own test" with free text. Pick one option; all of them have a free way in.',
      'Um modelo só é necessário para "Meu próprio teste" com texto livre. Escolha uma opção; todas têm um caminho gratuito.',
      'Un modelo solo hace falta para "Mi propia prueba" con texto libre. Elige una opción; todas tienen una vía gratuita.',
    ),
    time: t('2 to 10 minutes', '2 a 10 minutos', '2 a 10 minutos'),
    parts: [
      {
        heading: t('Groq: the quickest, free', 'Groq: o mais rápido, gratuito', 'Groq: el más rápido, gratis'),
        steps: [
          {
            text: t(
              'Sign in at the Groq console with a Google or GitHub account, open API Keys and click Create API Key. Copy the key: it is shown only once.',
              'Entre no console da Groq com uma conta Google ou GitHub, abra API Keys e clique em Create API Key. Copie a chave: ela aparece uma única vez.',
              'Entra en la consola de Groq con una cuenta de Google o GitHub, abre API Keys y haz clic en Create API Key. Copia la clave: se muestra una sola vez.',
            ),
            link: {
              label: t('Open console.groq.com/keys', 'Abrir console.groq.com/keys', 'Abrir console.groq.com/keys'),
              href: 'https://console.groq.com/keys',
            },
          },
          { text: ENV_FILE, code: 'LLM_PROVIDER=groq\nGROQ_API_KEY=<your key>' },
        ],
      },
      {
        heading: t('OpenRouter: many models, some free', 'OpenRouter: muitos modelos, alguns gratuitos', 'OpenRouter: muchos modelos, algunos gratis'),
        steps: [
          {
            text: t(
              'Sign in at OpenRouter, open Keys and click Create Key. Models whose name ends in ":free" cost nothing.',
              'Entre no OpenRouter, abra Keys e clique em Create Key. Modelos cujo nome termina em ":free" não custam nada.',
              'Entra en OpenRouter, abre Keys y haz clic en Create Key. Los modelos cuyo nombre termina en ":free" no cuestan nada.',
            ),
            link: {
              label: t('Open openrouter.ai/keys', 'Abrir openrouter.ai/keys', 'Abrir openrouter.ai/keys'),
              href: 'https://openrouter.ai/keys',
            },
          },
          {
            text: ENV_FILE,
            code: 'LLM_PROVIDER=openrouter\nOPENROUTER_API_KEY=<your key>\nOPENROUTER_MODEL=<a model name from openrouter.ai/models>',
          },
        ],
      },
      {
        heading: t('Google Gemini', 'Google Gemini', 'Google Gemini'),
        steps: [
          {
            text: t(
              'Open Google AI Studio with a Google account and click Create API key.',
              'Abra o Google AI Studio com uma conta Google e clique em Create API key.',
              'Abre Google AI Studio con una cuenta de Google y haz clic en Create API key.',
            ),
            link: {
              label: t('Open aistudio.google.com/apikey', 'Abrir aistudio.google.com/apikey', 'Abrir aistudio.google.com/apikey'),
              href: 'https://aistudio.google.com/apikey',
            },
          },
          { text: ENV_FILE, code: 'LLM_PROVIDER=gemini\nGEMINI_API_KEY=<your key>' },
        ],
        note: t(
          'Gemini plans purchases for the buying agent. The support agent needs one of the other options.',
          'O Gemini planeja compras para o agente de compras. O agente de atendimento precisa de uma das outras opções.',
          'Gemini planifica compras para el agente de compras. El agente de soporte necesita una de las otras opciones.',
        ),
      },
      {
        heading: t(
          'Ollama: on your own machine, no key',
          'Ollama: na sua máquina, sem chave',
          'Ollama: en tu propia máquina, sin clave',
        ),
        steps: [
          {
            text: t(
              'Install Ollama and download a model. Nothing leaves your computer. It needs around 8 GB of free memory for the model below.',
              'Instale o Ollama e baixe um modelo. Nada sai do seu computador. Precisa de cerca de 8 GB de memória livre para o modelo abaixo.',
              'Instala Ollama y descarga un modelo. Nada sale de tu ordenador. Necesita unos 8 GB de memoria libre para el modelo de abajo.',
            ),
            code: 'ollama pull qwen2.5:7b',
            link: {
              label: t('Open ollama.com/download', 'Abrir ollama.com/download', 'Abrir ollama.com/download'),
              href: 'https://ollama.com/download',
            },
          },
          { text: ENV_FILE, code: 'LLM_PROVIDER=ollama\nOLLAMA_MODEL=qwen2.5:7b' },
        ],
      },
      {
        heading: t(
          'Any other server that speaks the OpenAI API',
          'Qualquer outro servidor que fale a API da OpenAI',
          'Cualquier otro servidor que hable la API de OpenAI',
        ),
        steps: [
          {
            text: t(
              'LM Studio, vLLM, llama.cpp, LiteLLM or OpenAI itself: give the address ending in /v1, the model name the server expects, and a key only if it asks for one.',
              'LM Studio, vLLM, llama.cpp, LiteLLM ou a própria OpenAI: informe o endereço terminado em /v1, o nome do modelo que o servidor espera e uma chave só se ele pedir.',
              'LM Studio, vLLM, llama.cpp, LiteLLM o la propia OpenAI: indica la dirección terminada en /v1, el nombre del modelo que espera el servidor y una clave solo si la pide.',
            ),
            code: 'LLM_PROVIDER=custom\nCUSTOM_BASE_URL=http://localhost:1234/v1\nCUSTOM_MODEL=<model name>\nCUSTOM_API_KEY=<only if needed>',
          },
        ],
      },
      {
        heading: t('Then, for any of them', 'Depois, para qualquer um', 'Después, para cualquiera'),
        steps: [
          { text: RESTART, code: RUN },
          {
            text: t(
              'Open Connections (the "…" menu at the top right) and click "Test" next to the provider. "It answered" means it is ready.',
              'Abra Conexões (o menu "…" no canto superior direito) e clique em "Testar" ao lado do provedor. "Respondeu" quer dizer que está pronto.',
              'Abre la página de conexión (arriba a la derecha) y haz clic en "Probar" junto al proveedor. "Respondió" significa que está listo.',
            ),
          },
        ],
        note: t(
          'You can list several, separated by commas (LLM_PROVIDER=groq,openrouter): they are tried in order. The key stays in backend/.env on your machine; the console never shows or sends it. The model is never trusted: whatever it asks for goes through the same rules.',
          'Você pode listar vários, separados por vírgula (LLM_PROVIDER=groq,openrouter): eles são tentados em ordem. A chave fica no backend/.env da sua máquina; o console nunca a mostra nem envia. O modelo nunca é confiado: o que ele pedir passa pelas mesmas regras.',
          'Puedes listar varios, separados por comas (LLM_PROVIDER=groq,openrouter): se prueban en orden. La clave queda en backend/.env en tu máquina; la consola nunca la muestra ni la envía. Nunca se confía en el modelo: lo que pida pasa por las mismas reglas.',
        ),
      },
    ],
    action: { label: t('Open the connection page', 'Abrir a página de conexão', 'Abrir la página de conexión'), view: 'setup' },
    next: 'proof',
  },
  {
    id: 'proof',
    title: t('Check the proof', 'Confira a prova', 'Comprueba la prueba'),
    lead: t(
      'Every task leaves a signed record you can hand to an auditor or attach to a dispute, and anyone can check that nobody edited it.',
      'Toda tarefa deixa um registro assinado que você pode entregar a um auditor ou anexar a uma disputa, e qualquer pessoa pode conferir que ninguém o editou.',
      'Cada tarea deja un registro firmado que puedes entregar a un auditor o adjuntar a una disputa, y cualquiera puede comprobar que nadie lo editó.',
    ),
    time: t('2 minutes', '2 minutos', '2 minutos'),
    parts: [
      {
        steps: [
          {
            text: t(
              'Open any request in History and click "Download proof". You get a file with the request, what each rule said, who approved, the receipt and the log entries behind it.',
              'Abra qualquer pedido no Histórico e clique em "Baixar a prova". Você recebe um arquivo com o pedido, o que cada regra disse, quem aprovou, o recibo e as entradas do registro.',
              'En cualquier pantalla de resultado, haz clic en "Ver qué pasó y la prueba" y luego en "Descargar prueba". Recibes un archivo con la petición, lo que dijo cada regla, quién aprobó, el recibo y las entradas del registro.',
            ),
            shot: 'proof',
          },
          {
            text: t(
              'To check a file, choose it in the box below. Try it: open the file in a text editor, change an amount, save, and check it again.',
              'Para conferir um arquivo, escolha-o na caixa abaixo. Experimente: abra o arquivo em um editor de texto, mude um valor, salve e confira de novo.',
              'Para comprobar un archivo, elígelo en el cuadro de abajo. Pruébalo: abre el archivo en un editor de texto, cambia un importe, guarda y compruébalo otra vez.',
            ),
          },
          {
            text: t(
              'For the whole record, open History and then "Audit log". Each entry is chained to the one before and the end of the chain is signed, so a changed, deleted or cut entry shows.',
              'Para o registro inteiro, abra Histórico e depois "Registro de auditoria". Cada entrada é encadeada à anterior e o fim da cadeia é assinado, então uma entrada alterada, apagada ou cortada aparece.',
              'Para el registro completo, abre Historial y luego "Registro de auditoría". Cada entrada está encadenada a la anterior y el final de la cadena está firmado, así que una entrada cambiada, borrada o cortada se nota.',
            ),
          },
        ],
      },
    ],
    action: { label: t('Open History', 'Abrir Histórico', 'Abrir Historial'), view: 'activity' },
    next: 'mcp',
  },
  {
    id: 'mcp',
    title: t('Use it from an AI assistant', 'Use a partir de um assistente de IA', 'Úsalo desde un asistente de IA'),
    lead: t(
      'An assistant that speaks MCP (Claude Code, Cursor, VS Code, LM Studio and others, on a hosted model or on one running on your machine) can set up rules, groups and customers, run test cases and put your own agent behind the rules.',
      'Um assistente que fala MCP (Claude Code, Cursor, VS Code, LM Studio e outros, com um modelo hospedado ou com um rodando na sua máquina) pode configurar regras, grupos e clientes, rodar casos de teste e colocar o seu agente atrás das regras.',
      'Un asistente que habla MCP (Claude Code, Cursor, VS Code, LM Studio y otros, con un modelo alojado o con uno en tu máquina) puede configurar reglas, grupos y clientes, ejecutar casos de prueba y poner tu agente detrás de las reglas.',
    ),
    time: t('5 minutes', '5 minutos', '5 minutos'),
    parts: [
      {
        steps: [
          {
            text: t(
              'Open Connections and find "Connect an AI assistant". Choose your assistant and copy the block: it already carries the address of this server. Put the real path of the project in it and keep the backend running.',
              'Abra Conexões e procure "Conectar um assistente de IA". Escolha o seu assistente e copie o bloco: ele já traz o endereço deste servidor. Troque pelo caminho real do projeto e mantenha o backend rodando.',
              'Abre Conexiones y busca "Conectar un asistente de IA". Elige tu asistente y copia el bloque: ya trae la dirección de este servidor. Pon la ruta real del proyecto y mantén el backend en marcha.',
            ),
            code: '{\n  "mcpServers": {\n    "tollsign": {\n      "command": "uv",\n      "args": ["run", "--script", "/path/to/tollsign/backend/tollsign_mcp.py"],\n      "env": { "TOLLSIGN_URL": "http://127.0.0.1:8000" }\n    }\n  }\n}',
          },
          {
            text: t(
              'Ask in plain words, for example: "Create a finance group with Ana and Rui and require two of them for refunds above $100, then show me what happens to a $150 refund".',
              'Peça em palavras comuns, por exemplo: "Crie um grupo financeiro com Ana e Rui e exija dois deles para reembolsos acima de US$ 100, depois me mostre o que acontece com um reembolso de US$ 150".',
              'Pide con palabras normales, por ejemplo: "Crea un grupo de finanzas con Ana y Rui y exige a dos de ellos para reembolsos de más de US$ 100, luego muéstrame qué pasa con un reembolso de US$ 150".',
            ),
          },
          {
            text: t(
              'To put an agent you wrote behind the rules, open its code in the assistant and ask: "Make this agent ask Tollsign before it refunds anyone". The assistant registers the agent, adds the call to your code and tries a few requests. You create the key for the agent, in Connections.',
              'Para colocar um agente seu atrás das regras, abra o código dele no assistente e peça: "Faça este agente perguntar ao Tollsign antes de reembolsar alguém". O assistente registra o agente, acrescenta a chamada no seu código e testa alguns pedidos. A chave do agente quem cria é você, em Conexões.',
              'Para poner un agente tuyo detrás de las reglas, abre su código en el asistente y pide: "Haz que este agente pregunte a Tollsign antes de reembolsar a alguien". El asistente registra el agente, añade la llamada a tu código y prueba algunas solicitudes. La clave del agente la creas tú, en Conexiones.',
            ),
          },
        ],
        note: t(
          'There is deliberately no tool to approve or reject. Deciding is the one act reserved for a person.',
          'De propósito, não existe ferramenta para aprovar ou rejeitar. Decidir é o único ato reservado a uma pessoa.',
          'A propósito, no hay herramienta para aprobar o rechazar. Decidir es el único acto reservado a una persona.',
        ),
      },
    ],
  },
]
