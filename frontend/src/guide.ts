// The tutorials, written out in each language. Unlike the rest of the interface, this is long
// prose with steps, commands and links, so each topic carries its own text rather than going
// through the phrase tables.
import type { Lang } from './i18n'
import type { View } from './route'

export type Text = Record<Lang, string>
const t = (en: string, pt: string, es: string): Text => ({ en, 'pt-BR': pt, es })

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
              'Open Test in the side bar, leave "Ready-made examples" selected and click a card with the green label "Goes through alone".',
              'Abra Testar na barra lateral, deixe "Exemplos prontos" selecionado e clique em um cartão com a etiqueta verde "Passa sozinho".',
              'Abre Probar en la barra lateral, deja "Ejemplos listos" seleccionado y haz clic en una tarjeta con la etiqueta verde "Pasa solo".',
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
              'Go back to Test (step 1 at the top is always clickable) and pick a card labelled "Stops and asks you". The agent freezes. You see the amount, the action and the reasons, and you approve or reject.',
              'Volte para Testar (o passo 1 no topo é sempre clicável) e pegue um cartão com a etiqueta "Para e pergunta a você". O agente congela. Você vê o valor, a ação e os motivos, e aprova ou rejeita.',
              'Vuelve a Probar (el paso 1 de arriba siempre se puede pulsar) y toma una tarjeta con la etiqueta "Se detiene y te pregunta". El agente se congela. Ves el importe, la acción y los motivos, y apruebas o rechazas.',
            ),
            shot: 'decide',
          },
          {
            text: t(
              'The result screen says how it ended, who wrote the request and what reached PayPal. "See what happened and the proof" opens every detail and the signed proof file.',
              'A tela de resultado diz como terminou, quem escreveu o pedido e o que chegou ao PayPal. "Ver o que aconteceu e a prova" abre todos os detalhes e o arquivo de prova assinado.',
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
    action: { label: t('Open Test', 'Abrir Testar', 'Abrir Probar'), view: 'test' },
    next: 'inbox',
  },
  {
    id: 'inbox',
    title: t('Answer what is waiting', 'Responda o que está esperando', 'Responde lo que está esperando'),
    lead: t(
      'The console opens on the inbox: every request an agent could not do alone, with the decision beside the list.',
      'O console abre na caixa de entrada: todo pedido que um agente não pôde fazer sozinho, com a decisão ao lado da lista.',
      'La consola abre en la bandeja de entrada: cada petición que un agente no pudo hacer solo, con la decisión junto a la lista.',
    ),
    time: t('1 minute', '1 minuto', '1 minuto'),
    parts: [
      {
        steps: [
          {
            text: t(
              '"Needs you" lists what is waiting, with the amount, who is on the other side and, for a dispute, PayPal\'s deadline. What is most urgent comes first.',
              '"Precisa de você" lista o que está esperando, com o valor, quem está do outro lado e, numa disputa, o prazo do PayPal. O mais urgente vem primeiro.',
              '"Te necesita" lista lo que está esperando, con el importe, quién está al otro lado y, en una disputa, el plazo de PayPal. Lo más urgente va primero.',
            ),
            shot: 'inbox',
          },
          {
            text: t(
              'Click a request to see why it stopped. Approve or reject on the right. Either answer has a second step that says what will happen and asks you to confirm; rejecting also asks for a reason, which is kept with the record.',
              'Clique em um pedido para ver por que parou. Aprove ou rejeite à direita. As duas respostas têm um segundo passo, que diz o que vai acontecer e pede a sua confirmação; rejeitar também pede um motivo, que fica guardado no registro.',
              'Haz clic en una petición para ver por qué se detuvo. Aprueba o rechaza a la derecha. Las dos respuestas tienen un segundo paso, que dice lo que va a pasar y pide tu confirmación; rechazar también pide un motivo, que queda guardado en el registro.',
            ),
          },
          {
            text: t(
              'With the keyboard: J and K move through the list. A and R open the answer; nothing is sent until you confirm.',
              'Pelo teclado: J e K andam pela lista. A e R abrem a resposta; nada é enviado até você confirmar.',
              'Con el teclado: J y K recorren la lista. A y R abren la respuesta; no se envía nada hasta que confirmes.',
            ),
          },
          {
            text: t(
              '"Waiting on others" holds steps that belong to a group you are not in, when personal codes are on. "Decided" keeps what people answered, with who and why.',
              '"Esperando outros" guarda as etapas de grupos dos quais você não faz parte, quando os códigos pessoais estão ligados. "Decididas" guarda o que as pessoas responderam, com quem e por quê.',
              '"Esperando a otros" guarda los pasos de grupos a los que no perteneces, cuando los códigos personales están activados. "Decididas" guarda lo que respondieron las personas, con quién y por qué.',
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
    action: { label: t('Open the inbox', 'Abrir a caixa de entrada', 'Abrir la bandeja'), view: 'home' },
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
              'In Test, switch to "My own test". Three cards show what is connected: the model, PayPal and your rules.',
              'Em Testar, mude para "Meu próprio teste". Três cartões mostram o que está conectado: o modelo, o PayPal e as suas regras.',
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
    action: { label: t('Open Test', 'Abrir Testar', 'Abrir Probar'), view: 'test' },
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
              'Open Rules in the side bar. The tabs separate the support agent, who decides, the buying agent and starting over.',
              'Abra Regras na barra lateral. As abas separam o agente de atendimento, quem decide, o agente de compras e o recomeço.',
              'Abre Reglas en la barra lateral. Las pestañas separan el agente de soporte, quién decide, el agente de compras y el reinicio.',
            ),
            shot: 'rules',
          },
          {
            text: t(
              'Support agent: set up to what amount it refunds on its own, the most any action may involve, and the email domains invoices may go to. Save. It applies to tasks started from then on.',
              'Agente de atendimento: defina até que valor ele reembolsa sozinho, o máximo que qualquer ação pode envolver e os domínios de e-mail para onde faturas podem ir. Salve. Vale para as tarefas iniciadas a partir daí.',
              'Agente de soporte: define hasta qué importe reembolsa solo, el máximo que puede implicar cualquier acción y los dominios de correo a los que pueden ir las facturas. Guarda. Se aplica a las tareas iniciadas desde entonces.',
            ),
          },
          {
            text: t(
              'Under the limits, the rules test runs a set of attacks against what you just saved and tells you which ones would get through.',
              'Abaixo dos limites, o teste das regras roda um conjunto de ataques contra o que você acabou de salvar e diz quais passariam.',
              'Debajo de los límites, la prueba de reglas ejecuta un conjunto de ataques contra lo que acabas de guardar y te dice cuáles pasarían.',
            ),
          },
          {
            text: t(
              'Who decides: create groups of people (finance, support leads), register customers with their tier and how long they have been with you, and write conditional rules such as "refunds above $100 need two people from finance" or "gold customers pass up to $50".',
              'Quem decide: crie grupos de pessoas (financeiro, líderes de atendimento), cadastre clientes com a categoria e o tempo de casa, e escreva regras condicionais como "reembolsos acima de US$ 100 precisam de duas pessoas do financeiro" ou "clientes ouro passam até US$ 50".',
              'Quién decide: crea grupos de personas (finanzas, líderes de soporte), registra clientes con su categoría y antigüedad, y escribe reglas condicionales como "reembolsos de más de US$ 100 necesitan dos personas de finanzas" o "clientes oro pasan hasta US$ 50".',
            ),
          },
          {
            text: t(
              'Buying agent: its budget is a signed document, so it is not edited. To change it, revoke the current one and sign a new one.',
              'Agente de compras: o orçamento dele é um documento assinado, então não se edita. Para mudar, revogue o atual e assine um novo.',
              'Agente de compras: su presupuesto es un documento firmado, así que no se edita. Para cambiarlo, revoca el actual y firma uno nuevo.',
            ),
          },
          {
            text: t(
              '"Start over" clears every task and puts budget and rules back to the beginning. Use it when the budget runs out or before showing the product to someone.',
              '"Recomeçar" apaga todas as tarefas e devolve orçamento e regras ao início. Use quando o orçamento acabar ou antes de mostrar o produto a alguém.',
              '"Reiniciar" borra todas las tareas y devuelve presupuesto y reglas al inicio. Úsalo cuando se acabe el presupuesto o antes de mostrar el producto a alguien.',
            ),
          },
        ],
      },
    ],
    action: { label: t('Open the rules', 'Abrir as regras', 'Abrir las reglas'), view: 'rules' },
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
          'Where to see it: the bar at the top says what this server is connected to, and every result says who wrote the request and what reached PayPal.',
          'Onde ver: a faixa no topo diz a que este servidor está conectado, e todo resultado diz quem escreveu o pedido e o que chegou ao PayPal.',
          'Dónde verlo: la franja de arriba dice a qué está conectado este servidor, y cada resultado dice quién escribió la petición y qué llegó a PayPal.',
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
              'Open Setup and click "Test connection" on the Payments card. The bar at the top turns green.',
              'Abra Configuração e clique em "Testar conexão" no cartão Pagamentos. A faixa no topo fica verde.',
              'Abre Configuración y haz clic en "Probar conexión" en la tarjeta Pagos. La franja de arriba se pone verde.',
            ),
            shot: 'setup',
          },
          {
            text: t(
              'To see the money arrive, sign in to the sandbox site with the personal account. Each payment shows there with the same ID the result screen gives you.',
              'Para ver o dinheiro chegar, entre no site do sandbox com a conta personal. Cada pagamento aparece lá com o mesmo ID que a tela de resultado mostra.',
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
    action: { label: t('Open Setup', 'Abrir Configuração', 'Abrir Configuración'), view: 'setup' },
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
              'Open Setup and click "Test" next to the provider. "It answered" means it is ready.',
              'Abra Configuração e clique em "Testar" ao lado do provedor. "Respondeu" quer dizer que está pronto.',
              'Abre Configuración y haz clic en "Probar" junto al proveedor. "Respondió" significa que está listo.',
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
    action: { label: t('Open Setup', 'Abrir Configuração', 'Abrir Configuración'), view: 'setup' },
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
              'On any result screen, click "See what happened and the proof", then "Download proof". You get a file with the request, what each rule said, who approved, the receipt and the log entries behind it.',
              'Em qualquer tela de resultado, clique em "Ver o que aconteceu e a prova" e depois em "Baixar prova". Você recebe um arquivo com o pedido, o que cada regra disse, quem aprovou, o recibo e as entradas do registro.',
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
              'For the whole history, open Activity and then "Open the tamper-evident audit log". Each entry is chained to the one before, so a changed or deleted entry shows.',
              'Para o histórico inteiro, abra Atividade e depois "Abrir o registro de auditoria à prova de adulteração". Cada entrada é encadeada à anterior, então uma entrada alterada ou apagada aparece.',
              'Para el historial completo, abre Actividad y luego "Abrir el registro de auditoría a prueba de manipulación". Cada entrada está encadenada a la anterior, así que una entrada cambiada o borrada se nota.',
            ),
          },
        ],
      },
    ],
    action: { label: t('Open the activity', 'Abrir a atividade', 'Abrir la actividad'), view: 'activity' },
    next: 'mcp',
  },
  {
    id: 'mcp',
    title: t('Use it from an AI assistant', 'Use a partir de um assistente de IA', 'Úsalo desde un asistente de IA'),
    lead: t(
      'An assistant that speaks MCP (Claude Desktop, Claude Code, Cursor and others) can set up rules, groups and customers and run test cases for you.',
      'Um assistente que fala MCP (Claude Desktop, Claude Code, Cursor e outros) pode configurar regras, grupos e clientes e rodar casos de teste para você.',
      'Un asistente que habla MCP (Claude Desktop, Claude Code, Cursor y otros) puede configurar reglas, grupos y clientes y ejecutar casos de prueba por ti.',
    ),
    time: t('5 minutes', '5 minutos', '5 minutos'),
    parts: [
      {
        steps: [
          {
            text: t(
              "Add this to your assistant's MCP settings, with the real path to the backend folder, and keep the backend running.",
              'Acrescente isto às configurações de MCP do seu assistente, com o caminho real da pasta backend, e mantenha o backend rodando.',
              'Añade esto a la configuración de MCP de tu asistente, con la ruta real de la carpeta backend, y mantén el backend en marcha.',
            ),
            code: '{\n  "mcpServers": {\n    "mandatepay": {\n      "command": "uv",\n      "args": ["run", "--directory", "/path/to/mandatepay/backend", "python", "mandatepay_mcp.py"],\n      "env": { "MANDATEPAY_URL": "http://127.0.0.1:8000" }\n    }\n  }\n}',
          },
          {
            text: t(
              'Ask in plain words, for example: "Create a finance group with Ana and Rui and require two of them for refunds above $100, then show me what happens to a $150 refund".',
              'Peça em palavras comuns, por exemplo: "Crie um grupo financeiro com Ana e Rui e exija dois deles para reembolsos acima de US$ 100, depois me mostre o que acontece com um reembolso de US$ 150".',
              'Pide con palabras normales, por ejemplo: "Crea un grupo de finanzas con Ana y Rui y exige a dos de ellos para reembolsos de más de US$ 100, luego muéstrame qué pasa con un reembolso de US$ 150".',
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
