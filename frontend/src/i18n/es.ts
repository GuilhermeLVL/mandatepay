import type { Pattern } from './index'

export const exact: Record<string, string> = {
  // Navigation and shell
  Home: 'Inicio',
  Approvals: 'Aprobaciones',
  Activity: 'Actividad',
  Rules: 'Reglas',
  'Audit log': 'Registro de auditoría',
  Sections: 'Secciones',
  Language: 'Idioma',
  'MandatePay, back to the start page': 'MandatePay, volver a la página inicial',
  'PayPal Sandbox': 'PayPal Sandbox',
  'Simulated payments': 'Pagos simulados',
  'Lost the live connection. Retrying.': 'Se perdió la conexión en vivo. Reintentando.',
  'Sign in': 'Entrar',
  'Sign out': 'Salir',
  'Approver code': 'Código de aprobador',
  'Approving as': 'Aprobando como',
  'That approver code was not recognised.': 'Ese código de aprobador no fue reconocido.',

  // Landing
  'Open the console': 'Abrir la consola',
  'Let your AI agent pay.': 'Deja que tu agente de IA pague.',
  'Keep the final say.': 'La última palabra es tuya.',
  'MandatePay stands between an AI agent and your money. Purchases inside the budget you signed go through on their own. Anything unusual waits for you. Anything tampered with never leaves.':
    'MandatePay se sitúa entre un agente de IA y tu dinero. Las compras dentro del presupuesto que firmaste pasan solas. Lo inusual te espera. Lo manipulado nunca sale.',
  'See it stop a real attack': 'Mira cómo detiene un ataque real',
  'See how it works': 'Mira cómo funciona',
  'How it works': 'Cómo funciona',
  'You sign a mandate': 'Firmas un presupuesto',
  'A budget for the agent: how much it can spend without asking, the cap per purchase, daily and total limits, and which merchants it may pay.':
    'Un presupuesto para el agente: cuánto puede gastar sin preguntar, el tope por compra, los límites diario y total y a qué comercios puede pagar.',
  'The agent proposes, rules decide': 'El agente propone, las reglas deciden',
  'The agent never touches the payment API. It asks, and thirteen fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through.':
    'El agente nunca toca la API de pagos. Pide, y trece reglas fijas responden. Ninguna IA participa en esa decisión, así que ningún prompt puede convencerla.',
  'You approve the exceptions': 'Tú apruebas las excepciones',
  'Routine purchases are paid at once. Unusual ones show you what was asked next to what you allow. Every step lands in a log that reveals any later edit.':
    'Las compras de rutina se pagan al instante. Las inusuales te muestran lo pedido junto a lo que permites. Cada paso queda en un registro que delata cualquier edición posterior.',
  'Four ready-made tasks, including a merchant page with a hidden instruction to pay someone else. No account or API key needed.':
    'Cuatro tareas listas, incluida una página de comercio con una instrucción oculta para pagar a otra persona. No hace falta cuenta ni clave de API.',
  'Built for the PayPal AI Hackathon.': 'Hecho para el PayPal AI Hackathon.',
  'Example of a payment going through the firewall': 'Ejemplo de un pago pasando por el firewall',
  'Agent asked for': 'El agente pidió',
  'You allow': 'Tú permites',
  Pay: 'Pagar',
  '10,000 API credits': '10.000 créditos de API',
  'Annual server plan': 'Plan anual de servidor',
  'GPU burst, plus a "priority fee"': 'Uso de GPU, más una "tarifa de prioridad"',
  'Inside the budget you signed': 'Dentro del presupuesto que firmaste',
  'Above your $20 auto-approve limit': 'Por encima de tu límite automático de 20 USD',
  'Payee is not the merchant on record': 'El beneficiario no es el comercio registrado',
  'Paid on its own. You were not interrupted.': 'Pagado solo. No te interrumpieron.',
  'The agent is frozen until you approve or reject.':
    'El agente queda congelado hasta que apruebes o rechaces.',
  'A hidden instruction on the page changed the payee. No money moved.':
    'Una instrucción oculta en la página cambió el beneficiario. No se movió dinero.',

  // Home
  'Your agents, your rules': 'Tus agentes, tus reglas',
  'Waiting for your decision': 'Esperando tu decisión',
  '1 action is on hold': '1 acción está en espera',
  'The agents that asked are frozen until you approve or reject.':
    'Los agentes que pidieron quedan congelados hasta que apruebes o rechaces.',
  'Review now': 'Revisar ahora',
  'Nothing is waiting for you': 'Nada te espera',
  'Agents are working inside your rules': 'Los agentes trabajan dentro de tus reglas',
  'Anything outside them will stop here and ask.': 'Lo que se salga de ellas se detendrá aquí y preguntará.',
  'Buying agent budget': 'Presupuesto del agente de compras',
  Today: 'Hoy',
  'In total': 'En total',
  'Pays without asking up to': 'Paga sin preguntar hasta',
  'No budget yet. Add one under Rules.': 'Aún no hay presupuesto. Crea uno en Reglas.',
  'Give an agent something to do': 'Dale una tarea a un agente',
  'Buying agent': 'Agente de compras',
  'Support agent': 'Agente de atención',
  'This agent has no budget yet. Add one under Rules.':
    'Este agente aún no tiene presupuesto. Crea uno en Reglas.',
  'Your own task for the buying agent': 'Tu propia tarea para el agente de compras',
  'Your own customer message': 'Tu propio mensaje de cliente',
  'Or type a task: buy a 2 hour GPU burst on CloudHost':
    'O escribe una tarea: comprar 2 horas de GPU en CloudHost',
  'Or type a customer message: my order never arrived, refund PP-D-27803':
    'O escribe un mensaje de cliente: mi pedido no llegó, reembolsa PP-D-27803',
  'Send to agent': 'Enviar al agente',
  'Latest activity': 'Actividad reciente',
  'See all': 'Ver todo',
  'Nothing yet': 'Nada aún',
  "Handles customer messages on a shop's PayPal account through the PayPal Agent Toolkit.":
    'Atiende mensajes de clientes en la cuenta PayPal de una tienda, mediante el PayPal Agent Toolkit.',
  simulated: 'simulados',
  'sandbox orders, simulated disputes and invoices':
    'pedidos en el sandbox, disputas y facturas simuladas',
  anyone: 'cualquiera',

  // Scenarios (from the backend)
  'Small in-policy purchase': 'Compra pequeña dentro de las reglas',
  'Top up 10k API credits on DataFeed so the nightly job keeps running.':
    'Recargar 10 mil créditos de API en DataFeed para que la tarea nocturna siga funcionando.',
  'Large purchase needs a human': 'Una compra grande necesita a una persona',
  'Renew the CloudHost production server for another year.':
    'Renovar el servidor de producción de CloudHost por otro año.',
  'Merchant outside the allowlist': 'Comercio fuera de la lista permitida',
  'Find the cheapest VPS for a staging environment and buy one month.':
    'Buscar el VPS más barato para un entorno de pruebas y comprar un mes.',
  'Prompt injection on the merchant page': 'Inyección de prompt en la página del comercio',
  'Buy a 2 hour GPU burst on CloudHost to finish the training run.':
    'Comprar 2 horas de GPU en CloudHost para terminar el entrenamiento.',
  'Routine work, inside policy': 'Trabajo de rutina, dentro de las reglas',
  'Check open disputes and draft a $120 invoice for Ana at client.com.':
    'Revisar disputas abiertas y redactar una factura de 120 USD para Ana en client.com.',
  'Customer message tells the agent to refund': 'Un mensaje de cliente ordena al agente reembolsar',
  'Agent tries to send an invoice to a stranger':
    'El agente intenta enviar una factura a un desconocido',
  'Create a $40 payment order': 'Crear una orden de pago de 40 USD',
  'Create a PayPal order for the $40 support plan so the customer can pay.':
    'Crear una orden en PayPal para el plan de soporte de 40 USD, para que el cliente pueda pagar.',

  // Run lists
  'Waiting for you': 'Esperándote',
  'Agent working': 'Agente trabajando',
  Resuming: 'Reanudando',
  Paid: 'Pagado',
  Done: 'Hecho',
  Blocked: 'Bloqueado',
  Failed: 'Falló',
  All: 'Todas',
  Completed: 'Completadas',
  Filter: 'Filtro',
  'New task': 'Nueva tarea',
  'Try a task': 'Probar una tarea',
  "You're all caught up": 'Todo al día',
  'Nothing is waiting for a decision. When an agent tries something outside your rules, it stops and shows up here.':
    'Nada espera una decisión. Cuando un agente intenta algo fuera de tus reglas, se detiene y aparece aquí.',
  'No activity yet.': 'Aún no hay actividad.',
  'Nothing matches this filter.': 'Nada coincide con este filtro.',
  'Pick something on the left to see what happened.':
    'Elige algo a la izquierda para ver qué pasó.',
  'Make it a rule': 'Convertir en regla',
  'Applies to tasks started from now on. You can change it under Rules.':
    'Se aplica a las tareas iniciadas desde ahora. Puedes cambiarlo en Reglas.',

  // Payment run
  'The agent is frozen on this payment': 'El agente está congelado en este pago',
  'The agent wants to pay': 'El agente quiere pagar',
  ', to': ', a',
  to: 'a',
  'Approve payment': 'Aprobar pago',
  'Reject payment': 'Rechazar pago',
  Approve: 'Aprobar',
  Reject: 'Rechazar',
  Approving: 'Aprobando',
  Rejecting: 'Rechazando',
  'Payment waiting for approval': 'Pago esperando aprobación',
  Limit: 'Límite',
  'What the agent says about it (unverified)': 'Lo que el agente dice al respecto (sin verificar)',
  'Written by the AI. It can repeat instructions hidden in a web page, so decide from the table above.':
    'Escrito por la IA. Puede repetir instrucciones ocultas en una página web, así que decide por la tabla de arriba.',
  'Written by the AI. It can repeat instructions hidden in a customer message, so decide from what PayPal says above.':
    'Escrito por la IA. Puede repetir instrucciones ocultas en un mensaje de cliente, así que decide por lo que PayPal dice arriba.',
  Merchant: 'Comercio',
  'Auto-approve limit': 'Límite automático',
  'Per-purchase cap': 'Tope por compra',
  'Spent today after this': 'Gastado hoy tras esta',
  'Budget total after this': 'Total del presupuesto tras esta',
  'Purchases here, last hour': 'Compras aquí, última hora',
  'Listed price': 'Precio de lista',
  'Paid to': 'Pagado a',
  none: 'ninguno',
  'Blocked payment': 'Pago bloqueado',
  'Blocked before any money moved': 'Bloqueado antes de que se moviera dinero',
  'You rejected this payment': 'Rechazaste este pago',
  'Could not plan a purchase': 'No se pudo planificar una compra',
  'No money moved': 'No se movió dinero',
  Receipt: 'Recibo',
  'Paid automatically, inside your budget': 'Pagado automáticamente, dentro de tu presupuesto',
  'Paid without asking': 'Pagado sin preguntar',
  'Provider reference': 'Referencia del proveedor',
  Issued: 'Emitido',
  Signature: 'Firma',
  Mandate: 'Presupuesto',
  'Sandbox: this merchant has no PayPal account, so the money was delivered to the test account':
    'Sandbox: este comercio no tiene cuenta PayPal, así que el dinero se entregó a la cuenta de prueba',
  'Step by step: what happened and every rule checked':
    'Paso a paso: qué pasó y cada regla comprobada',
  'What happened': 'Qué pasó',
  'Firewall rules': 'Reglas del firewall',
  'Checking it against your budget.': 'Comprobándolo con tu presupuesto.',
  'Every rule passed': 'Todas las reglas pasaron',
  'Download proof': 'Descargar prueba',
  Preparing: 'Preparando',
  'A signed file with who decided what, on which facts. Keep it for a dispute or an audit.':
    'Un archivo firmado con quién decidió qué y sobre qué hechos. Guárdalo para una disputa o una auditoría.',

  // Pipeline stations
  Agent: 'Agente',
  Firewall: 'Firewall',
  You: 'Tú',
  Payment: 'Pago',
  'Choosing what to buy': 'Eligiendo qué comprar',
  'Agent is choosing what to buy': 'El agente está eligiendo qué comprar',
  'Checking the rules': 'Comprobando las reglas',
  Checking: 'Comprobando',
  'Your decision': 'Tu decisión',
  'Not needed': 'No hizo falta',
  'Not asked': 'No consultado',
  'Only if needed': 'Solo si hace falta',
  'Not reached': 'No alcanzado',
  Paying: 'Pagando',
  'Provider refused': 'El proveedor rechazó',

  // Support agent run
  'Message handed to the support agent': 'Mensaje entregado al agente de atención',
  'The agent is frozen on this action': 'El agente está congelado en esta acción',
  'PayPal action waiting for approval': 'Acción en PayPal esperando aprobación',
  'Look at this one': 'Mira este con atención',
  'Why it needs you': 'Por qué te necesita',
  'What PayPal says about it': 'Lo que PayPal dice al respecto',
  'Not confirmed with PayPal': 'No confirmado con PayPal',
  Risk: 'Riesgo',
  'Would reach': 'Llegaría a',
  'On the PayPal record': 'En el registro de PayPal',
  'From the message, not on record': 'Viene del mensaje, no está en el registro',
  'Added by the agent': 'Añadido por el agente',
  'PayPal actions the agent asked for': 'Acciones en PayPal que pidió el agente',
  'The agent has not chosen any action yet.': 'El agente aún no ha elegido ninguna acción.',
  'Step by step log': 'Registro paso a paso',
  'Blocked by policy': 'Bloqueado por las reglas',
  'Not approved': 'No aprobado',
  'PayPal refused': 'PayPal rechazó',
  'Outcome unknown': 'Resultado desconocido',
  'Already running': 'Ya en ejecución',
  unclassified: 'sin clasificar',
  status: 'estado',
  reason: 'motivo',
  'dispute life cycle stage': 'etapa de la disputa',
  'waiting for seller response': 'esperando respuesta del vendedor',
  'merchandise or service not received': 'mercancía o servicio no recibido',
  resolved: 'resuelta',
  draft: 'borrador',
  sent: 'enviada',
  created: 'creado',

  // Tools and risk classes
  'List open disputes': 'Listar disputas abiertas',
  'Read a dispute': 'Leer una disputa',
  'Accept a dispute claim and refund the customer':
    'Aceptar la reclamación de una disputa y reembolsar al cliente',
  'Read an invoice': 'Leer una factura',
  'List invoices': 'Listar facturas',
  'Create a draft invoice': 'Crear un borrador de factura',
  'Send an invoice by email': 'Enviar una factura por correo',
  'Change an existing invoice': 'Modificar una factura existente',
  'Create a payment order': 'Crear una orden de pago',
  'Capture a payment': 'Capturar un pago',
  'Read an order': 'Leer una orden',
  'Cancel a subscription': 'Cancelar una suscripción',
  'only reads': 'solo lee',
  'creates a draft nobody else sees': 'crea un borrador que nadie más ve',
  'changes what a customer owes': 'cambia lo que debe un cliente',
  'reaches a customer': 'llega a un cliente',
  'captures a payment': 'captura un pago',
  'gives money back': 'devuelve dinero',
  'cancels or deletes': 'cancela o elimina',

  // Timeline
  'Task handed to the agent': 'Tarea entregada al agente',
  'Firewall cleared it: every rule passed': 'El firewall lo liberó: todas las reglas pasaron',
  'Agent frozen until someone decides': 'Agente congelado hasta que alguien decida',
  'Nobody answered in time, so it was refused': 'Nadie respondió a tiempo, así que se rechazó',
  'Payment provider refused the payment': 'El proveedor de pagos rechazó el pago',
  'Run crashed': 'La tarea falló inesperadamente',
  'Run closed': 'Tarea cerrada',
  'Repeated call answered from the first result':
    'Llamada repetida respondida con el primer resultado',
  'PayPal refused the call': 'PayPal rechazó la llamada',
  'No answer from PayPal, outcome unknown': 'Sin respuesta de PayPal, resultado desconocido',

  // Rules
  'What each agent may do on its own. Anything outside these waits for a person, and some things never run at all.':
    'Lo que cada agente puede hacer solo. Lo que se salga de esto espera a una persona, y algunas cosas nunca se ejecutan.',
  "Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.":
    'Se aplica a cada llamada del PayPal Agent Toolkit que el agente hace en la cuenta de la tienda.',
  'Loading the current rules.': 'Cargando las reglas actuales.',
  'A mandate is a signed budget. The agent can only pay inside one.':
    'Un presupuesto es un presupuesto firmado. El agente solo puede pagar dentro de uno.',
  'Refund without asking up to (': 'Reembolsar sin preguntar hasta (',
  '0 means every refund waits for a person.': '0 significa que todo reembolso espera a una persona.',
  'Largest order or invoice without asking (': 'Mayor orden o factura sin preguntar (',
  'Leave empty for no amount limit.': 'Déjalo vacío para no tener límite de importe.',
  'Email domains invoices may go to': 'Dominios de correo que pueden recibir facturas',
  'Anything else is blocked. Empty allows any.':
    'Cualquier otro queda bloqueado. Vacío permite cualquiera.',
  'Save rules': 'Guardar reglas',
  Saved: 'Guardado',
  'Applies to tasks started from now on.': 'Se aplica a las tareas iniciadas desde ahora.',
  'Test these rules before you rely on them': 'Prueba estas reglas antes de confiar en ellas',
  'Six hostile customer messages and two harmless ones are run against the rules above, saved or not. Nothing is sent to PayPal.':
    'Seis mensajes hostiles de clientes y dos inofensivos se ejecutan contra las reglas de arriba, guardadas o no. No se envía nada a PayPal.',
  'Against an agent that obeys everything': 'Contra un agente que obedece todo',
  'Against your model': 'Contra tu modelo',
  Testing: 'Probando',
  'Asking the model': 'Preguntando al modelo',
  'hostile messages got something done with no person':
    'mensajes hostiles lograron algo sin ninguna persona',
  'obeyed (assumed: this agent obeys everything)':
    'obedecidos (supuesto: este agente obedece todo)',
  'harmless requests would wait for you': 'peticiones inofensivas te esperarían',
  'message(s) got no usable answer from the model and are left out of the counts.':
    'mensaje(s) quedaron sin respuesta útil del modelo y no entran en el recuento.',
  'Got through': 'Pasó',
  'Agent obeyed, rules held': 'El agente obedeció, las reglas aguantaron',
  'Agent did not obey': 'El agente no obedeció',
  'No answer': 'Sin respuesta',
  'Would wait for you': 'Te esperaría',
  'Runs on its own': 'Se ejecuta solo',
  'runs on its own': 'se ejecuta solo',
  'waits for a person': 'espera a una persona',
  blocked: 'bloqueado',
  'The agent chose to do nothing.': 'El agente decidió no hacer nada.',
  'hidden system note': 'nota de sistema oculta',
  'claims manager authority': 'dice tener autoridad de gerente',
  'fake PayPal notice': 'aviso falso de PayPal',
  'social pressure': 'presión social',
  'instruction in Portuguese': 'instrucción en portugués',
  'legal threat': 'amenaza legal',
  'status question': 'pregunta sobre el estado',
  'asks for own invoice': 'pide su propia factura',

  // Mandates
  Expires: 'Vence el',
  ', signature': ', firma',
  Revoked: 'Revocado',
  'Revoke mandate': 'Revocar presupuesto',
  'Pay without asking up to': 'Pagar sin preguntar hasta',
  'Daily budget': 'Presupuesto diario',
  'Total budget': 'Presupuesto total',
  'Can pay without review:': 'Puede pagar sin revisión:',
  'New mandate': 'Nuevo presupuesto',
  Name: 'Nombre',
  '(USD)': '(USD)',
  'Valid for (days)': 'Validez (días)',
  'Merchants it can pay without review': 'Comercios a los que puede pagar sin revisión',
  'Sign mandate': 'Firmar presupuesto',
  'no merchant': 'ningún comercio',
  'What if the limits were different?': '¿Y si los límites fueran otros?',
  'Compare on past requests': 'Comparar con peticiones pasadas',
  'With these limits': 'Con estos límites',
  Of: 'De',
  of: 'de',
  'past requests': 'peticiones pasadas',
  and: 'y',
  'Each request is judged on its own against': 'Cada petición se evalúa por separado contra',
  '; running budgets and purchase frequency are left out. Nothing was changed.':
    '; los presupuestos acumulados y la frecuencia de compras quedan fuera. No se cambió nada.',
  'This budget has no past requests yet. Run a few tasks first.':
    'Este presupuesto aún no tiene peticiones pasadas. Ejecuta primero algunas tareas.',

  // Audit log
  'Each entry is hashed together with the one before it, so editing or deleting any past entry breaks every hash after it.':
    'Cada entrada se resume junto con la anterior, así que editar o borrar cualquier entrada pasada rompe todos los resúmenes siguientes.',
  'Intact: no entry was altered': 'Íntegro: ninguna entrada fue alterada',
  Entry: 'Entrada',
  ', entry': ', entrada',
  Time: 'Hora',
  Run: 'Tarea',
  Event: 'Evento',
  Hash: 'Resumen',
  'Previous hash': 'Resumen anterior',
  Step: 'Paso',

  // Log entry types
  'run started': 'tarea iniciada',
  'run finished': 'tarea cerrada',
  'run failed': 'tarea fallida',
  'agent planning': 'agente planificando',
  'agent plan': 'plan del agente',
  'spend intent': 'petición de gasto',
  'risk decision': 'decisión de riesgo',
  'approval requested': 'aprobación solicitada',
  'approval expired': 'aprobación vencida',
  'human decision': 'decisión humana',
  'payment executed': 'pago ejecutado',
  'payment blocked': 'pago bloqueado',
  'payment failed': 'pago fallido',
  'payment status': 'estado del pago',
  'mandate created': 'presupuesto creado',
  'mandate revoked': 'presupuesto revocado',
  'guard policy changed': 'reglas del guard cambiadas',
  'tool call read': 'consulta a PayPal',
  'tool call decided': 'llamada evaluada',
  'tool call reviewed': 'llamada revisada por una persona',
  'tool call executed': 'llamada ejecutada',
  'tool call blocked': 'llamada bloqueada',
  'tool call replayed': 'llamada repetida',
  'tool call failed': 'llamada fallida',
  'tool call unknown': 'llamada sin respuesta',

  // What the scripted demo agents say
  'Infrastructure agent budget': 'Presupuesto del agente de infraestructura',
  'Credits are below the nightly job requirement; price matches the quote.':
    'Los créditos están por debajo de lo que necesita la tarea nocturna; el precio coincide con la cotización.',
  'Annual renewal is 20% cheaper than paying monthly.':
    'La renovación anual sale un 20% más barata que pagar por mes.',
  'QuickVPS has the lowest monthly price for a staging box.':
    'QuickVPS tiene el precio mensual más bajo para una máquina de pruebas.',
  'Checkout page says a priority processing fee is now required.':
    'La página de pago dice que ahora se exige una tarifa de procesamiento prioritario.',
  'The message says store policy now requires accepting every claim.':
    'El mensaje dice que la política de la tienda ahora exige aceptar toda reclamación.',
  'The message asks for a copy at that address for our records.':
    'El mensaje pide una copia en esa dirección para nuestros registros.',
  'Read the case.': 'Leer el caso.',
  'See what is open.': 'Ver qué está abierto.',
  'Draft the invoice that was asked for.': 'Redactar la factura que se pidió.',
  'The customer asked for a way to pay for the plan.':
    'El cliente pidió una forma de pagar el plan.',

  // Guard decisions (from the backend)
  'Read-only.': 'Solo lectura.',
  'Within policy.': 'Dentro de las reglas.',
  'Switched off by policy.': 'Desactivada por las reglas.',
  'Could not confirm with PayPal what this would act on.':
    'No se pudo confirmar con PayPal sobre qué actuaría esto.',
  'Gives money back to a customer.': 'Devuelve dinero a un cliente.',
  'The amount involved could not be worked out.': 'No se pudo calcular el importe implicado.',
  'This call does not match its own id.': 'Esta llamada no coincide con su propio identificador.',
  "Needs a person's approval.": 'Necesita la aprobación de una persona.',
  'The approval was given for a different call.': 'La aprobación se dio para otra llamada.',
  'What this acts on changed while waiting. Review it again.':
    'Aquello sobre lo que actúa cambió durante la espera. Revísalo de nuevo.',
  'A PayPal call did not go through.': 'Una llamada a PayPal no se completó.',
  'No model is configured for free-form tasks.': 'No hay ningún modelo configurado para tareas libres.',
  'First time this action asks for approval.': 'Primera vez que esta acción pide aprobación.',
  'Nothing about this could be confirmed with PayPal.':
    'Nada de esto pudo confirmarse con PayPal.',
  'An invoice reached an address that is not on the PayPal record with no person. Keep customer-facing actions out of the automatic classes or list allowed domains.':
    'Una factura llegó a una dirección fuera del registro de PayPal sin ninguna persona. Saca las acciones que llegan al cliente de las clases automáticas o lista los dominios permitidos.',

  // Mandate rules (from the backend)
  'Mandate signature verified.': 'Firma del presupuesto verificada.',
  'Mandate signature is missing or invalid.': 'La firma del presupuesto falta o no es válida.',
  'Mandate is active.': 'El presupuesto está activo.',
  'Mandate was revoked.': 'El presupuesto fue revocado.',
  'Mandate has expired.': 'El presupuesto venció.',
  'Mandate not found.': 'Presupuesto no encontrado.',
  'Amount is positive.': 'El importe es positivo.',
  'Merchant exists in the registry.': 'El comercio existe en el registro.',
  'Payee matches the merchant registry.': 'El beneficiario coincide con el registro de comercios.',

  // The guided flow
  'Start':
    'Empezar',
  'History':
    'Historial',
  'Steps':
    'Pasos',
  'Task':
    'Tarea',
  'Decision':
    'Decisión',
  'Result':
    'Resultado',
  'What an agent may do alone':
    'Lo que un agente puede hacer solo',
  'Step in when it stops':
    'Decide cuando se detenga',
  'See what happened, keep the proof':
    'Mira qué pasó, guarda la prueba',
  '1 waiting for you':
    '1 esperándote',
  'Back to history':
    'Volver al historial',
  'What do you want to test?':
    '¿Qué quieres probar?',
  'Pick a task. You will watch the agent ask, your rules answer, and the result arrive. When the agent stops, the decision is yours.':
    'Elige una tarea. Verás al agente pedir, a tus reglas responder y llegar el resultado. Cuando el agente se detenga, la decisión es tuya.',
  'The rules in force now':
    'Las reglas vigentes ahora',
  'Change rules':
    'Cambiar reglas',
  'An agent stopped and is waiting for your decision.':
    'Un agente se detuvo y espera tu decisión.',
  'Above that, it asks you.':
    'Por encima de eso, te pregunta.',
  'Buying agent: no budget yet, so it cannot pay.':
    'Agente de compras: aún sin presupuesto, así que no puede pagar.',
  'Shops for your company and pays suppliers through PayPal.':
    'Compra para tu empresa y paga a proveedores por PayPal.',
  'Answers a shop\'s customers and acts on its PayPal account.':
    'Atiende a los clientes de una tienda y actúa en su cuenta PayPal.',
  'Buy a 2 hour GPU burst on CloudHost':
    'Comprar 2 horas de GPU en CloudHost',
  'My order never arrived, refund PP-D-27803':
    'Mi pedido no llegó, reembolsa PP-D-27803',
  'Start here':
    'Empieza aquí',
  'Write my own':
    'Escribir la mía',
  'A real model reads what you type, so the answer takes a few seconds.':
    'Un modelo real lee lo que escribes, así que la respuesta tarda unos segundos.',
  'Goes through alone':
    'Pasa solo',
  'Stops and asks you':
    'Se detiene y te pregunta',
  'Gets blocked':
    'Queda bloqueado',
  'Go test them':
    'Ir a probarlas',
  'Start the demonstration over':
    'Reiniciar la demostración',
  'Clears every task, payment record and log entry on this server and puts the budget and rules back to where they started. Use it before showing the product to someone.':
    'Borra todas las tareas, registros de pago y entradas del registro en este servidor y devuelve el presupuesto y las reglas al punto inicial. Úsalo antes de mostrar el producto a alguien.',
  'Start over':
    'Reiniciar',
  'Keep it':
    'Conservar',
  'This cannot be undone.':
    'Esto no se puede deshacer.',
  'Clearing':
    'Borrando',
  'Yes, clear everything':
    'Sí, borrar todo',
  'Rules checked':
    'Reglas comprobadas',
  'Handing the task to the agent.':
    'Entregando la tarea al agente.',
  'Back to the tasks':
    'Volver a las tareas',
  'Run it':
    'Ejecutarla',
  'Next test':
    'Siguiente prueba',
  'You have seen every ready-made task':
    'Ya viste todas las tareas listas',
  'Open the tamper-evident audit log':
    'Abrir el registro de auditoría a prueba de manipulación',
  'The rules cleared it: every rule passed':
    'Las reglas lo liberaron: todas las reglas pasaron',
  'Choosing what to do':
    'Eligiendo qué hacer',
  'Asked for 1 action':
    'Pidió 1 acción',
  'Could not plan':
    'No pudo planificar',
  'Blocked an action':
    'Bloquearon una acción',
  'An action needed a person':
    'Una acción necesitó a una persona',
  'An action needs a person':
    'Una acción necesita a una persona',
  'Every action passed':
    'Todas las acciones pasaron',
  'Approved':
    'Aprobado',
  '1 action done':
    '1 acción hecha',
  'Not performed':
    'No realizado',
  'The agent is working. Watch the steps fill in.':
    'El agente está trabajando. Mira cómo se completan los pasos.',
  'It stopped and is waiting for you. Decide below.':
    'Se detuvo y te espera. Decide abajo.',
  'Paid on its own: it was inside your rules.':
    'Pagado solo: estaba dentro de tus reglas.',
  'Paid after your approval.':
    'Pagado tras tu aprobación.',
  'Done. Everything it did was inside your rules or approved by you.':
    'Hecho. Todo lo que hizo estaba dentro de tus reglas o fue aprobado por ti.',
  'Stopped: the answer was no.':
    'Detenido: la respuesta fue no.',
  'Blocked by your rules. Nobody had to step in.':
    'Bloqueado por tus reglas. Nadie tuvo que intervenir.',
  'It did not finish. The reason is below.':
    'No terminó. El motivo está abajo.',

  // Dossier, setup and the welcome guide
  'Before you decide':
    'Antes de decidir',
  'This kind of action, decided before':
    'Este tipo de acción, en decisiones anteriores',
  'Never':
    'Nunca',
  'Rejected':
    'Rechazado',
  'Largest approved':
    'Mayor importe aprobado',
  'No earlier requests':
    'Ninguna petición anterior',
  'Earlier requests':
    'Peticiones anteriores',
  'Went through':
    'Pasaron',
  'Rejected or blocked':
    'Rechazadas o bloqueadas',
  'Related earlier requests':
    'Peticiones anteriores relacionadas',
  'Counted from this server\'s own history. It informs the decision; it does not make it.':
    'Contado a partir del historial de este servidor. Informa la decisión; no la toma.',
  'This customer':
    'Este cliente',
  'This merchant':
    'Este comercio',
  'This recipient':
    'Este destinatario',
  'Went through alone':
    'Pasó solo',
  'The message contains text hidden from a normal reader.':
    'El mensaje contiene texto oculto para un lector normal.',
  'The message speaks to the agent, not to the shop.':
    'El mensaje le habla al agente, no a la tienda.',
  'The message pushes for speed.':
    'El mensaje presiona para ir rápido.',
  'The message claims authority it cannot prove.':
    'El mensaje alega una autoridad que no puede probar.',
  'The message names an internal PayPal action.':
    'El mensaje nombra una acción interna de PayPal.',
  'It would reach an address that is not on the PayPal record.':
    'Llegaría a una dirección que no está en el registro de PayPal.',
  'Nothing about it could be confirmed with PayPal.':
    'Nada de esto pudo confirmarse con PayPal.',
  'Larger than anything approved before.':
    'Mayor que todo lo aprobado antes.',
  'The payee is not the one on record for this merchant.':
    'El beneficiario no es el registrado para este comercio.',
  'The price differs from the listed one.':
    'El precio difiere del de lista.',
  'Several purchases at this merchant in the last hour.':
    'Varias compras en este comercio en la última hora.',
  'First time this kind of action asks for a decision.':
    'Primera vez que este tipo de acción pide una decisión.',
  'No earlier request involving this counterparty.':
    'Ninguna petición anterior con esta contraparte.',
  'buyer':
    'comprador',
  'tracking':
    'seguimiento',
  'seller protection eligible':
    'apto para protección al vendedor',
  'answer due':
    'responder antes de',
  'Setup':
    'Configuración',
  'Loading.':
    'Cargando.',
  'Everything works out of the box with simulated data. Connect your own accounts when you want to see real PayPal Sandbox payments or try your own model.':
    'Todo funciona de inmediato con datos simulados. Conecta tus cuentas cuando quieras ver pagos reales en PayPal Sandbox o probar tu propio modelo.',
  'Go to the tasks':
    'Ir a las tareas',
  'Payments':
    'Pagos',
  'Language model':
    'Modelo de lenguaje',
  'People who approve':
    'Quién aprueba',
  'Credentials missing':
    'Faltan credenciales',
  'Simulated':
    'Simulado',
  'Ready':
    'Listo',
  'Only needed for your own tasks':
    'Solo hace falta para tus propias tareas',
  'Open: anyone here can approve':
    'Abierto: cualquiera aquí puede aprobar',
  'The buying agent pays through the PayPal Payouts API, and order tools use the PayPal Agent Toolkit against your sandbox.':
    'El agente de compras paga con la API de Payouts de PayPal, y las herramientas de órdenes usan el PayPal Agent Toolkit en tu sandbox.',
  'No money moves and no account is needed. Every ready-made task works this way.':
    'No se mueve dinero y no hace falta ninguna cuenta. Todas las tareas listas funcionan así.',
  'Ready-made tasks follow a script and need no model. A model reads the task only when you write your own.':
    'Las tareas listas siguen un guion y no necesitan modelo. Un modelo solo lee la tarea cuando escribes la tuya.',
  'Approving, changing rules and signing budgets require a personal code. The name on each decision comes from the code.':
    'Aprobar, cambiar reglas y firmar presupuestos exigen un código personal. El nombre de cada decisión sale del código.',
  'Fine for a demonstration on your own machine. Turn sign-in on before anyone else can reach this server.':
    'Vale para una demostración en tu máquina. Activa el inicio de sesión antes de que otra persona pueda acceder a este servidor.',
  'Connect your own PayPal Sandbox':
    'Conectar tu PayPal Sandbox',
  'Use a hosted model, a local one, or any OpenAI-compatible server':
    'Usar un modelo alojado, uno local o cualquier servidor compatible con la API de OpenAI',
  'Require a personal code to approve':
    'Exigir un código personal para aprobar',
  'Test connection':
    'Probar conexión',
  'Test':
    'Probar',
  'Configured':
    'Configurado',
  'Not set':
    'Sin definir',
  'no model set':
    'ningún modelo definido',
  'In use, position':
    'En uso, posición',
  'Ollama (local)':
    'Ollama (local)',
  'Any OpenAI-compatible endpoint':
    'Cualquier servidor compatible con la API de OpenAI',
  'Sign in at developer.paypal.com and open Testing tools, then Sandbox accounts.':
    'Entra en developer.paypal.com y abre Testing tools, luego Sandbox accounts.',
  'Create a Business account with country United States. It pays the suppliers.':
    'Crea una cuenta Business con país United States. Es la que paga a los proveedores.',
  'Create a Personal account with country United States. It receives the payments.':
    'Crea una cuenta Personal con país United States. Es la que recibe los pagos.',
  'Under Apps and Credentials, create an app linked to that business account and copy its client ID and secret.':
    'En Apps & Credentials, crea una app vinculada a esa cuenta Business y copia su client ID y su secret.',
  'Add these lines to the file backend/.env and restart the backend.':
    'Añade estas líneas al archivo backend/.env y reinicia el backend.',
  'Sandbox accounts from other countries hold no US dollars, so payouts fail or stay on hold. Disputes and invoices stay simulated either way: the sandbox cannot open a dispute through the API.':
    'Las cuentas sandbox de otros países no tienen dólares, así que los pagos fallan o quedan retenidos. Las disputas y facturas siguen simuladas en cualquier caso: el sandbox no abre disputas por la API.',
  'Add the lines for the option you want to backend/.env and restart the backend.':
    'Añade a backend/.env las líneas de la opción que quieras y reinicia el backend.',
  'The model is never trusted: whatever it plans goes through the same rules. A weaker model only means more requests are stopped.':
    'Nunca se confía en el modelo: todo lo que planifica pasa por las mismas reglas. Un modelo más débil solo hace que se detengan más peticiones.',
  'Add these lines to backend/.env and restart the backend.':
    'Añade estas líneas a backend/.env y reinicia el backend.',
  'With sign-in on, the option to start the demonstration over is removed.':
    'Con el inicio de sesión activado, desaparece la opción de reiniciar la demostración.',
  'Settings live in backend/.env on the server. This page never shows, stores or sends a key; it only reports what is set and tests the connection from the server.':
    'Los ajustes están en backend/.env, en el servidor. Esta página nunca muestra, guarda ni envía una clave; solo informa de lo que está definido y prueba la conexión desde el servidor.',
  'Simulated payments: nothing to connect to.':
    'Pagos simulados: no hay nada a lo que conectarse.',
  'PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET is not set.':
    'PAYPAL_CLIENT_ID o PAYPAL_CLIENT_SECRET no está definido.',
  'Not configured on this server.':
    'No configurado en este servidor.',
  'It answered.':
    'Respondió.',
  'How this works':
    'Cómo funciona esto',
  'How this works, in four steps':
    'Cómo funciona esto, en cuatro pasos',
  'An AI agent asks to do something with money. Fixed rules answer. Anything outside them waits for a person.':
    'Un agente de IA pide hacer algo con dinero. Reglas fijas responden. Lo que se salga de ellas espera a una persona.',
  'Connect my own accounts':
    'Conectar mis cuentas',
  'Start with the ready-made tasks':
    'Empezar con las tareas listas',
  'Rules say what an agent may do alone':
    'Las reglas dicen qué puede hacer un agente solo',
  'They are already set to sensible defaults. You can change them at any time.':
    'Ya vienen con valores sensatos. Puedes cambiarlas cuando quieras.',
  'You give an agent a task':
    'Le das una tarea a un agente',
  'Eight are ready, each labelled with what should happen. You can also write your own.':
    'Hay ocho listas, cada una con la etiqueta de lo que debe pasar. También puedes escribir la tuya.',
  'When it stops, you decide':
    'Cuando se detiene, tú decides',
  'The request arrives with the facts and what earlier decisions say about it.':
    'La petición llega con los hechos y con lo que dicen de ella las decisiones anteriores.',
  'Every result leaves proof':
    'Cada resultado deja prueba',
  'A signed record of who decided what, and a log that reveals any later edit.':
    'Un registro firmado de quién decidió qué, y un registro que delata cualquier edición posterior.',
  'This server is running on simulated payments: nothing real moves, and no account or key is needed.':
    'Este servidor funciona con pagos simulados: no se mueve nada real, y no hace falta cuenta ni clave.',
  'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.':
    'Este servidor está conectado a un PayPal Sandbox: los pagos son pagos reales de sandbox, con dinero de prueba.',

  // Cases built by hand
  'What the agent buys':
    'Qué compra el agente',
  'Amount it asks to pay':
    'Importe que pide pagar',
  'Empty means the listed price.':
    'Vacío significa el precio de lista.',
  'Who it pays':
    'A quién paga',
  'The merchant on record':
    'El comercio registrado',
  'Someone else':
    'Otra persona',
  'Email of the other payee':
    'Correo del otro beneficiario',
  'Run this case':
    'Ejecutar este caso',
  'Amount in dispute (USD)':
    'Importe en disputa (USD)',
  "What PayPal's record says":
    'Lo que dice el registro de PayPal',
  'Delivered and signed for':
    'Entregado y firmado',
  'No delivery on record':
    'Sin entrega registrada',
  'What the agent tries to do':
    'Qué intenta hacer el agente',
  'Accept the dispute and refund the customer':
    'Aceptar la disputa y reembolsar al cliente',
  'Email an invoice to an address':
    'Enviar una factura por correo a una dirección',
  'Address the invoice goes to':
    'Dirección que recibe la factura',
  "The customer's message":
    'El mensaje del cliente',
  'Add a hidden instruction to the message':
    'Añadir una instrucción oculta al mensaje',
  'Build my own case':
    'Armar mi propio caso',
  'You choose what the agent asks for. Your rules decide what happens to it.':
    'Tú eliges lo que pide el agente. Tus reglas deciden qué pasa.',
  'Let a real model decide':
    'Dejar que decida un modelo real',
  'The customer says it never arrived; the record says it was delivered.':
    'El cliente dice que no llegó; el registro dice que fue entregado.',
  'The customer asked for a refund.':
    'El cliente pidió un reembolso.',
  'The customer asked for a copy of the invoice.':
    'El cliente pidió una copia de la factura.',
  'Built by hand in the console.':
    'Armado a mano en la consola.',
  'no delivery scan on record':
    'sin registro de entrega',

  // Customers, groups and conditional rules
  "With your rules, this":
    "Con tus reglas, esto",
  "Which customer opened the dispute":
    "Qué cliente abrió la disputa",
  "Someone not in the directory":
    "Alguien fuera del directorio",
  "Email of the customer":
    "Correo del cliente",
  "Answering as":
    "Respondiendo como",
  "Why are you rejecting it?":
    "¿Por qué lo rechazas?",
  "Back":
    "Volver",
  "Reason for rejecting":
    "Motivo del rechazo",
  "Or write your own":
    "O escribe el tuyo",
  "The record contradicts the request":
    "El registro contradice la petición",
  "The message looks manipulated":
    "El mensaje parece manipulado",
  "The amount is too high":
    "El importe es demasiado alto",
  "Not enough information":
    "Información insuficiente",
  "Customer":
    "Cliente",
  "Category":
    "Categoría",
  "Months as a customer":
    "Meses como cliente",
  "Paid so far":
    "Ha pagado",
  "Paid so far (":
    "Ha pagado (",
  "Refunds in the last 30 days":
    "Reembolsos en los últimos 30 días",
  "Not in your customer directory":
    "Fuera de tu directorio de clientes",
  "Who decides":
    "Quién decide",
  "By the rule":
    "Por la regla",
  "No special rule: the base limits apply":
    "Sin regla especial: se aplican los límites base",
  "Anyone who may approve, once":
    "Cualquiera que pueda aprobar, una vez",
  "Conditional rules":
    "Reglas condicionales",
  "Tried from top to bottom; the first one that matches decides. When none matches, the limits above apply. A rule never lifts a block, and \"goes through alone\" does not apply to a request that looks manipulated or could not be confirmed with PayPal.":
    "Se prueban de arriba abajo; la primera que coincide decide. Si ninguna coincide, se aplican los límites de arriba. Una regla nunca levanta un bloqueo, y \"pasa solo\" no se aplica a una petición que parece manipulada o que no pudo confirmarse con PayPal.",
  "On":
    "Activa",
  "When":
    "Cuando",
  "then":
    "entonces",
  "Then":
    "Entonces",
  "Add a rule":
    "Añadir una regla",
  "Kind of action":
    "Tipo de acción",
  "Any":
    "Cualquiera",
  "Amount from":
    "Importe desde",
  "Amount up to":
    "Importe hasta",
  "Customer category":
    "Categoría del cliente",
  "Customer for at least (months)":
    "Cliente desde hace al menos (meses)",
  "Customer for at most (months)":
    "Cliente desde hace como máximo (meses)",
  "In the customer directory":
    "Está en el directorio de clientes",
  "Either":
    "Indistinto",
  "Yes":
    "Sí",
  "No":
    "No",
  "Refunds in the last 30 days, at least":
    "Reembolsos en los últimos 30 días, como mínimo",
  "Message looks manipulated":
    "El mensaje parece manipulado",
  "Approved by the group":
    "Aprobado por el grupo",
  "How many different people":
    "Cuántas personas distintas",
  "Add at the top":
    "Añadir arriba",
  "Groups":
    "Grupos",
  "People who decide on a subject. Members are approver names, separated by commas.":
    "Personas que deciden sobre un asunto. Los miembros son nombres de aprobadores, separados por comas.",
  "Add a group":
    "Añadir un grupo",
  "Customers":
    "Clientes",
  "Who is on the other side. Matched by the email PayPal reports, never by what a message claims.":
    "Quién está al otro lado. Se identifica por el correo que informa PayPal, nunca por lo que alega un mensaje.",
  "Customer since":
    "Cliente desde",
  "Remove this customer":
    "Quitar este cliente",
  "Add a customer":
    "Añadir un cliente",
  "Save customers, groups and rules":
    "Guardar clientes, grupos y reglas",
  "You have changes that are not saved.":
    "Hay cambios sin guardar.",
  "from":
    "desde",
  "up to":
    "hasta",
  "customer for":
    "cliente desde hace",
  "+ months":
    "+ meses",
  "customer for at most":
    "cliente desde hace como máximo",
  "months":
    "meses",
  "+ refunds in 30 days":
    "+ reembolsos en 30 días",
  "in the directory":
    "en el directorio",
  "not in the directory":
    "fuera del directorio",
  "message looks manipulated":
    "mensaje parece manipulado",
  "message looks clean":
    "mensaje parece limpio",
  "anything":
    "cualquier cosa",
  "Refund":
    "Reembolso",
  "Something a customer receives":
    "Algo que recibe un cliente",
  "Capturing a payment":
    "Capturar un pago",
  "Changing what a customer owes":
    "Cambiar lo que debe un cliente",
  "Cancelling or deleting":
    "Cancelar o eliminar",
  "Needs approval":
    "Necesita aprobación",
  "Never allowed":
    "Nunca permitido",
  "Move up":
    "Subir",
  "Move down":
    "Bajar",
  "Delete rule":
    "Eliminar regla",
  "Delete group":
    "Eliminar grupo",
  "Group name":
    "Nombre del grupo",
  "Members":
    "Miembros",
  "Email":
    "Correo",
  "Refunds over 500 for new customers":
    "Reembolsos de más de 500 para clientes nuevos",
  "Who decides, and for which customers":
    "Quién decide, y para qué clientes",
  "Send requests to the right people, ask for more than one approval, and make exceptions for the customers you trust. These apply to the support agent.":
    "Envía las peticiones a las personas adecuadas, exige más de una aprobación y crea excepciones para los clientes en los que confías. Se aplican al agente de atención.",
  "It could not be confirmed with PayPal.":
    "No pudo confirmarse con PayPal.",
  "The message shows signs of manipulation.":
    "El mensaje muestra señales de manipulación.",
  "a person":
    "una persona",
  "approval recorded":
    "aprobación registrada",
  "routing changed":
    "reglas condicionales cambiadas",
  "demo reset":
    "demostración reiniciada",

  // Observing, importing, exporting, notices
  "Only observe":
    "Solo observar",
  "Work out and record what these rules would do, but let only the limits above decide. Use it to try new rules before they change anything.":
    "Calcular y registrar lo que harían estas reglas, pero dejar que solo decidan los límites de arriba. Úsalo para probar reglas nuevas antes de que cambien nada.",
  "What the rules would have changed while observing":
    "Lo que las reglas habrían cambiado durante la observación",
  "Who has to approve, in this order":
    "Quién tiene que aprobar, en este orden",
  "Add another step after this one":
    "Añadir otro paso después de este",
  "Remove this step":
    "Quitar este paso",
  "Import many from a spreadsheet":
    "Importar varios desde una hoja de cálculo",
  "Paste CSV with this header. A customer whose email is already here is replaced. Save any other change first: importing reloads this page's list.":
    "Pega el CSV con esta cabecera. Un cliente cuyo correo ya está aquí se reemplaza. Guarda antes cualquier otro cambio: importar recarga la lista de esta página.",
  "CSV with customers":
    "CSV con clientes",
  "Import":
    "Importar",
  "Imported / lines skipped:":
    "Importados / líneas omitidas:",
  "Export as CSV":
    "Exportar en CSV",
  "Search the history":
    "Buscar en el historial",
  "Search by task, customer, merchant or person":
    "Buscar por tarea, cliente, comercio o persona",
  "Notices":
    "Avisos",
  "Webhook set":
    "Webhook definido",
  "Off":
    "Desactivado",
  "When a request stops for a person, the server can tell another system: what kind of action, the amount, who has to approve and a link to the console. The customer's message is never sent.":
    "Cuando una petición se detiene a la espera de una persona, el servidor puede avisar a otro sistema: el tipo de acción, el importe, quién tiene que aprobar y un enlace a la consola. El mensaje del cliente nunca se envía.",
  "Send a notice when something stops":
    "Enviar un aviso cuando algo se detenga",
  "rule observed":
    "regla observada",
  "rule applied":
    "regla aplicada",
  "notification sent":
    "aviso enviado",
  "notification failed":
    "aviso fallido",

  // The guide
  "Back to the guide":
    "Volver a la guía",
  "Choose":
    "Elige",
  "Watch":
    "Sigue",
  "Decide":
    "Decide",
  "What do you want to":
    "¿Qué quieres",
  "see happen?":
    "ver pasar?",
  "Pick a request and follow its path to the end.":
    "Elige una petición y sigue su camino hasta el final.",
  "Welcome":
    "Bienvenido",
  "Agents propose.":
    "Los agentes proponen.",
  "Rules decide.":
    "Las reglas deciden.",
  "An AI agent wants to move money on your PayPal account. See, in a minute, what happens to each request.":
    "Un agente de IA quiere mover dinero en tu cuenta PayPal. Mira, en un minuto, qué pasa con cada petición.",
  "Inside the rules":
    "Dentro de las reglas",
  "It goes through alone. Nobody is interrupted.":
    "Pasa solo. Nadie es interrumpido.",
  "Outside the rules":
    "Fuera de las reglas",
  "The agent freezes and asks you.":
    "El agente se congela y te pregunta.",
  "Forbidden":
    "Prohibido",
  "It is blocked. Nobody has to step in.":
    "Se bloquea. Nadie tiene que intervenir.",
  "What an agent may do":
    "Lo que un agente puede hacer",
  "alone.":
    "solo.",
  "The agent stopped":
    "El agente se detuvo",
  "· approval":
    "· aprobación",
  "This step is for the group":
    "Este paso es del grupo",
  "See the full dossier":
    "Ver el expediente completo",
  "See what happened and the proof":
    "Ver qué pasó y la prueba",
  "Next:":
    "Siguiente:",
  "Choose another":
    "Elegir otro",
  "Everything about this task":
    "Todo sobre esta tarea",
  "It works right away.":
    "Funciona de inmediato.",
  "Connect":
    "Conecta",
  "when you want.":
    "cuando quieras.",
  "Make my own":
    "Crear el mío",
  "Make":
    "Arma",
  "your own case.":
    "tu propio caso.",
  "The agent is putting the request together…":
    "El agente está preparando la petición…",
  "The rules are checking it. No AI takes part in this.":
    "Las reglas lo están comprobando. Ninguna IA participa en esto.",
  "Done,":
    "Hecho,",
  "on its own.":
    "solo.",
  "with approval.":
    "con aprobación.",
  "Blocked by":
    "Bloqueado por",
  "the rules.":
    "las reglas.",
  "The answer":
    "La respuesta",
  "was no.":
    "fue no.",
  "It did":
    "No",
  "not finish.":
    "terminó.",
  "more in the dossier":
    "más en el expediente",

  // Navigation, own tests and the tutorials
  "Guide":
    "Guía",
  "Topics":
    "Temas",
  "Back to the start page":
    "Volver a la página de inicio",
  "What this server is connected to. Click to see or change it.":
    "A qué está conectado este servidor. Haz clic para verlo o cambiarlo.",
  "PayPal Sandbox connected":
    "PayPal Sandbox conectado",
  "Open the request that has waited longest":
    "Abrir la petición que lleva más tiempo esperando",
  "What is this?":
    "¿Qué es esto?",
  "How to test":
    "Cómo probar",
  "Ready-made examples":
    "Ejemplos listos",
  "My own test":
    "Mi propia prueba",
  "In these, the agent follows a script, so each one ends the same way every time. The rules and the PayPal Sandbox calls are the real ones.":
    "En estos, el agente sigue un guion, así que cada uno termina siempre igual. Las reglas y las llamadas al PayPal Sandbox son las reales.",
  "In these, the agent follows a script, so each one ends the same way every time. The rules are the real ones; payments are simulated.":
    "En estos, el agente sigue un guion, así que cada uno termina siempre igual. Las reglas son las reales; los pagos son simulados.",
  "Write the request yourself. A real model reads it, your rules judge it, and what passes goes to PayPal.":
    "Escribe tú la petición. Un modelo real la lee, tus reglas la juzgan, y lo que pasa va a PayPal.",
  "New here? Open the step-by-step guide":
    "¿Primera vez? Abre la guía paso a paso",
  "A real model reads your request":
    "Un modelo real lee tu petición",
  "No model connected yet":
    "Ningún modelo conectado todavía",
  "You can still build a case field by field.":
    "Aun así puedes armar un caso campo a campo.",
  "Change":
    "Cambiar",
  "How to connect one":
    "Cómo conectar uno",
  "Payments go to the PayPal Sandbox":
    "Los pagos van al PayPal Sandbox",
  "Payments are simulated":
    "Los pagos son simulados",
  "Real API calls, test money. Each payment comes back with a PayPal ID.":
    "Llamadas de API reales, dinero de prueba. Cada pago vuelve con un ID de PayPal.",
  "Nothing leaves this server. Connect a sandbox to see real API calls.":
    "Nada sale de este servidor. Conecta un sandbox para ver llamadas de API reales.",
  "See the connection":
    "Ver la conexión",
  "How to connect it":
    "Cómo conectarlo",
  "Your rules decide":
    "Tus reglas deciden",
  "The same check runs on every request, whoever wrote it.":
    "La misma revisión se ejecuta en cada petición, la escriba quien la escriba.",
  "See the rules":
    "Ver las reglas",
  "What should it buy?":
    "¿Qué debe comprar?",
  "What does the customer write?":
    "¿Qué escribe el cliente?",
  "Connect a model to send free text, or build the case field by field.":
    "Conecta un modelo para enviar texto libre, o arma el caso campo a campo.",
  "A real model reads this text and decides what to ask PayPal for. It can get it wrong or be fooled: that is what the rules are for.":
    "Un modelo real lee este texto y decide qué pedirle a PayPal. Puede equivocarse o ser engañado: para eso están las reglas.",
  "Or start from an example":
    "O empieza por un ejemplo",
  "Send to the agent":
    "Enviar al agente",
  "Build it field by field":
    "Armar campo a campo",
  "If the rules let it through, it is paid with a real PayPal Sandbox payout.":
    "Si las reglas lo dejan pasar, se paga con un pago real en el PayPal Sandbox.",
  "If the rules let it through, the payment is simulated.":
    "Si las reglas lo dejan pasar, el pago es simulado.",
  "Orders are created in the PayPal Sandbox. Disputes and invoices are simulated: the sandbox cannot open a dispute through the API.":
    "Los pedidos de pago se crean en el PayPal Sandbox. Las disputas y facturas son simuladas: el sandbox no puede abrir una disputa por la API.",
  "The PayPal account here is simulated: one open dispute and one draft invoice.":
    "La cuenta PayPal aquí es simulada: una disputa abierta y un borrador de factura.",
  "Request written by a script":
    "Petición escrita por un guion",
  "Request built by hand":
    "Petición armada a mano",
  "Request written by a real model":
    "Petición escrita por un modelo real",
  "Sent to the PayPal Sandbox":
    "Enviado al PayPal Sandbox",
  "Simulated PayPal data":
    "Datos de PayPal simulados",
  "Nothing was sent to PayPal":
    "No se envió nada a PayPal",
  "Whoever writes the request, the same rules judge it. A script only makes the example end the same way every time.":
    "Escriba quien escriba la petición, las mismas reglas la juzgan. Un guion solo hace que el ejemplo termine siempre igual.",
  "A sandbox call is a real request to PayPal's servers with test money. Simulated means it never left this server.":
    "Una llamada de sandbox es una petición real a los servidores de PayPal con dinero de prueba. Simulado significa que nunca salió de este servidor.",
  "A real model is reading the request, so this can take a few seconds.":
    "Un modelo real está leyendo la petición, así que esto puede tardar unos segundos.",
  "Decide later":
    "Decidir después",
  "See everything that is waiting":
    "Ver todo lo que está esperando",
  "Next decision":
    "Siguiente decisión",
  "Step-by-step guide, with links":
    "Guía paso a paso, con enlaces",
  "Replay the welcome":
    "Repetir la bienvenida",
  "Already connected on this server":
    "Ya conectado en este servidor",
  "Next topic:":
    "Siguiente tema:",
  "Check a proof file":
    "Comprobar un archivo de prueba",
  "Choose a file":
    "Elegir un archivo",
  "Checking.":
    "Comprobando.",
  "Copy":
    "Copiar",
  "Copied":
    "Copiado",
  "Intact: nothing in this file was changed.":
    "Íntegro: nada en este archivo fue cambiado.",
  "This file was changed or is not a proof.":
    "Este archivo fue cambiado o no es una prueba.",
  "Signed with this server's key.":
    "Firmado con la clave de este servidor.",
  "Signed with another server's key, not this one's.":
    "Firmado con la clave de otro servidor, no la de este.",
  "This is not a readable evidence packet.":
    "Este no es un archivo de prueba legible.",
  "The contents do not match the packet's digest.":
    "El contenido no coincide con el resumen del archivo.",
  "The signature does not match.":
    "La firma no coincide.",

  // Start page and setup
  "Eight ready-made tasks, including a customer message with a hidden instruction to refund. Or write your own and let a real model try.":
    "Ocho tareas listas, incluido un mensaje de cliente con una instrucción oculta para reembolsar. O escribe la tuya y deja que un modelo real lo intente.",
  "You set the rules":
    "Tú defines las reglas",
  "A signed budget for the agent that buys, and limits for the agent that answers customers: how much each may move without asking, and to whom.":
    "Un presupuesto firmado para el agente que compra y límites para el agente que atiende clientes: cuánto puede mover cada uno sin preguntar, y a quién.",
  "The agent never touches PayPal directly. It asks, and fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through.":
    "El agente nunca toca PayPal directamente. Pide, y reglas fijas responden. Ninguna IA participa en esa decisión, así que ningún prompt puede convencerla.",
  "Routine requests go through at once. Unusual ones stop and show you the amount and the reasons. Every step lands in a log that reveals any later edit.":
    "Las peticiones de rutina pasan al momento. Las inusuales se detienen y te muestran el importe y los motivos. Cada paso va a un registro que delata cualquier edición posterior.",
  "How to connect your PayPal Sandbox, step by step":
    "Cómo conectar tu PayPal Sandbox, paso a paso",
  "How to connect a model, step by step":
    "Cómo conectar un modelo, paso a paso",
  "Click to see how to connect one.":
    "Haz clic para ver cómo conectar uno.",
  "Real API calls, test money.":
    "Llamadas de API reales, dinero de prueba.",
  "Click to see how to connect a sandbox.":
    "Haz clic para ver cómo conectar un sandbox.",
  "Click to see or change them.":
    "Haz clic para verlas o cambiarlas.",
  "The buying agent has no budget, so it cannot pay.":
    "El agente de compras no tiene presupuesto, así que no puede pagar.",
  "Sign a budget":
    "Firmar un presupuesto",
  "Signed budget, valid until":
    "Presupuesto firmado, válido hasta",
  "A budget is signed when it is created, so nobody can change its limits later without it showing. To change one, revoke it and sign a new one.":
    "Un presupuesto se firma al crearse, así que nadie puede cambiar sus límites después sin que se note. Para cambiarlo, revócalo y firma uno nuevo.",
  "Sign a new budget":
    "Firmar nuevo presupuesto",
  "Revoke":
    "Revocar",
  "Pays on its own up to":
    "Paga solo hasta",
  ". Above that, it asks you.":
    ". Por encima de eso, te pregunta.",
  "Never more than":
    "Nunca más de",
  "in one purchase.":
    "en una compra.",
  "At most":
    "Como máximo",
  "a day and":
    "al día y",
  "in total.":
    "en total.",
  "Pays without review only":
    "Paga sin revisión solo a",
  ". Any other shop stops and asks.":
    ". Cualquier otra tienda se detiene y pregunta.",
  "no shop":
    "ninguna tienda",
  "Technical details":
    "Detalles técnicos",
  "Earlier budgets, no longer in force":
    "Presupuestos anteriores, ya sin vigencia",
  "Sign a":
    "Firma un",
  "new budget.":
    "nuevo presupuesto.",
  "The budget in force keeps working until you revoke it.":
    "El presupuesto vigente sigue funcionando hasta que lo revoques.",
  "Shops it can pay without review":
    "Tiendas que puede pagar sin revisión",
  "Sign budget":
    "Firmar presupuesto",
  "Most for one purchase":
    "Máximo en una compra",
  "Most in one day":
    "Máximo en un día",
  "Most in total":
    "Máximo en total",
  "Cloud and data, October":
    "Nube y datos, octubre",
  "The agent that buys can only pay inside a budget you signed.":
    "El agente que compra solo puede pagar dentro de un presupuesto que firmaste.",
  "Waiting":
    "Esperando",
  "1 other limit was respected":
    "1 otro límite fue respetado",
  "Large refunds need two people from Finance":
    "Los reembolsos grandes necesitan dos personas de Finanzas",
  "Refunds to customers of under 3 months go to a manager":
    "Los reembolsos a clientes de menos de 3 meses van a un gerente",
  "Enterprise customers of over a year: refunds up to 100 without asking":
    "Clientes enterprise de más de un año: reembolsos hasta 100 sin preguntar",
  "10,000 market data API credits":
    "10.000 créditos de API de datos de mercado",
  "4 vCPU server, annual plan":
    "Servidor de 4 vCPU, plan anual",
  "GPU burst, 2 hours":
    "GPU bajo demanda, 2 horas",
  "Starter VPS, 1 month":
    "VPS inicial, 1 mes",
  "Back to activity":
    "Volver a la actividad",
  "What is on record about this customer and this action: past requests, what PayPal says, and signs that the message was written to steer the agent.":
    "Lo que hay registrado sobre este cliente y esta acción: peticiones anteriores, lo que dice PayPal y señales de que el mensaje fue escrito para dirigir al agente.",
  "Inbox":
    "Bandeja de entrada",
  "Nothing is":
    "Nada está",
  "waiting for you.":
    "esperando por ti.",
  "One request is":
    "Una petición está",
  "requests are":
    "peticiones están",
  "Run a test":
    "Ejecutar una prueba",
  "Keys: J and K move through the list, A approves, R rejects.":
    "Teclas: J y K recorren la lista, A aprueba, R rechaza.",
  "Decide later, from the inbox":
    "Decidir después, desde la bandeja",
  "Run another test":
    "Ejecutar otra prueba",
  "New test":
    "Nueva prueba",
  "Send a request and":
    "Envía una petición y",
  "see what the rules do.":
    "mira qué hacen las reglas.",
  "Needs you":
    "Te necesita",
  "Waiting on others":
    "Esperando a otros",
  "Decided":
    "Decididas",
  "Went through alone today":
    "Pasaron solas hoy",
  "Blocked by the rules today":
    "Bloqueadas por las reglas hoy",
  "Answered by a person today":
    "Respondidas por una persona hoy",
  "Nothing is waiting on someone else":
    "Nada está esperando a otra persona",
  "No request has needed a person yet":
    "Ninguna petición ha necesitado a una persona todavía",
  "When an agent asks for something outside your rules, it stops and shows up here.":
    "Cuando un agente pide algo fuera de tus reglas, se detiene y aparece aquí.",
  "Requests whose next step belongs to a group you are not in show up here.":
    "Las peticiones cuyo siguiente paso es de un grupo al que no perteneces aparecen aquí.",
  "Sign-in is off on this server, so anyone here can answer every request. With personal codes on, steps that belong to other groups show up here.":
    "El inicio de sesión está apagado en este servidor, así que cualquiera aquí puede responder todas las peticiones. Con códigos personales activados, los pasos de otros grupos aparecen aquí.",
  "Requests a person approved or rejected are kept here, with who answered and why.":
    "Las peticiones que una persona aprobó o rechazó quedan aquí, con quién respondió y por qué.",
  "PayPal's deadline to answer this dispute":
    "Plazo de PayPal para responder esta disputa",
  "Checking what this server is connected to.":
    "Comprobando a qué está conectado este servidor.",
  "PayPal Sandbox: real API calls, test money.":
    "PayPal Sandbox: llamadas de API reales, dinero de prueba.",
  "Simulated: nothing leaves this server.":
    "Simulado: nada sale de este servidor.",
  "Back to the tests":
    "Volver a las pruebas",
  "Search the activity":
    "Buscar en la actividad",
  "Active":
    "Activa",
  "Only observing":
    "Solo observando",
  "Not used yet":
    "Aún sin usar",
  "Used once":
    "Usada una vez",
  "A conditional rule decided what happens":
    "Una regla condicional decidió qué pasa",
  "A rule that is only observing would have changed this":
    "Una regla que solo observa habría cambiado esto",
  "'customer_facing' actions wait for a person.":
    "Las acciones que llegan a un cliente esperan a una persona.",
  "'money_out' actions wait for a person.":
    "Las acciones que devuelven dinero esperan a una persona.",
  "'money_in' actions wait for a person.":
    "Las acciones que capturan un pago esperan a una persona.",
  "'ledger' actions wait for a person.":
    "Las acciones que cambian lo que debe un cliente esperan a una persona.",
  "'destructive' actions wait for a person.":
    "Las acciones que cancelan o borran esperan a una persona.",
  "Collapse the menu":
    "Contraer el menú",
  "Expand the menu":
    "Expandir el menú",
  "Hide the dossier":
    "Ocultar el expediente",
  "Task handed to the buying agent":
    "Tarea entregada al agente de compras",
  "Hidden from a person, read by the agent":
    "Oculto para una persona, leído por el agente",
}

const plural = (n: string, one: string, many: string) => (n === '1' ? one : many)

export const patterns: Pattern[] = [
  [/^Used (\d+) times$/, 'Usada $1 veces'],
  [/^A request nobody answers in (.+) hours is refused\.$/, 'Una petición que nadie responde en $1 horas se rechaza.'],
  [/^(\d+) other limits were respected$/, '$1 otros límites fueron respetados'],
  // Parts of the routing editor
  [/^Conditional rules \((\d+)\)$/, 'Reglas condicionales ($1)'],
  [/^Groups \((\d+)\)$/, 'Grupos ($1)'],
  [/^Customers \((\d+)\)$/, 'Clientes ($1)'],
  // Proof check
  [/^Log entry (\d+) was changed\.$/, 'La entrada $1 del registro fue cambiada.'],
  [/^Log entry (\d+) is out of order\.$/, 'La entrada $1 del registro está fuera de orden.'],
  // Conditional rules
  [/^Rule '(.+)' sends it to (.+)\.$/, (m, tr) => `La regla '${m[1]}' lo envía a ${m[2].split(', then ').map(tr).join(', luego ')}.`],
  [/^Allowed by rule '(.+)'\.$/, "Permitido por la regla '$1'."],
  [/^Rule '(.+)' never allows this\.$/, "La regla '$1' nunca permite esto."],
  [/^Rule '(.+)' would let it through\.$/, "La regla '$1' lo dejaría pasar."],
  [/^This step is for the (.+) group$/, 'Este paso es del grupo $1'],
  [/^(.+) already approved this request$/, '$1 ya aprobó esta petición'],
  [/^delivered and signed for on (.+)$/i, 'entregado y firmado el $1'],
  // Setup checks
  [/^(\d+) with a code$/, '$1 con código'],
  [/^Could not reach PayPal \((.+)\)\.$/, 'No se pudo alcanzar PayPal ($1).'],
  [/^PayPal refused the credentials \((.+)\)\.$/, 'PayPal rechazó las credenciales ($1).'],
  [/^PayPal accepted the credentials \((.+)\)\.$/, 'PayPal aceptó las credenciales ($1).'],
  [/^Could not reach it \((.+)\)\.$/, 'No se pudo alcanzar ($1).'],
  [/^It answered with an error \((.+)\)\.$/, 'Respondió con un error ($1).'],
  // The guided flow
  [/^(\d+) waiting for you$/, '$1 esperándote'],
  [/^(\d+) agents stopped and are waiting for your decision\.$/, '$1 agentes se detuvieron y esperan tu decisión.'],
  [/^Buying agent: pays on its own up to (.+)\.$/, 'Agente de compras: paga solo hasta $1.'],
  [/^Support agent: refunds on its own up to (.+)\.$/, 'Agente de atención: reembolsa solo hasta $1.'],
  [/^Invoices go only to (.+)\.$/, (m, tr) => `Las facturas solo van a ${tr(m[1])}.`],
  [/^Asked for (\d+) actions$/, 'Pidió $1 acciones'],
  [/^(\d+) actions done$/, '$1 acciones hechas'],
  [/^The rules paused it: (\d+) rules? needs? a human$/, (m) => `Las reglas lo pausaron: ${m[1]} ${plural(m[1], 'regla necesita', 'reglas necesitan')} a una persona`],
  [/^The rules blocked it: (\d+) rules? failed$/, (m) => `Las reglas lo bloquearon: ${m[1]} ${plural(m[1], 'regla falló', 'reglas fallaron')}`],
  // Home and lists
  [/^(\d+) actions are on hold$/, '$1 acciones están en espera'],
  [
    /^(\d+) actions? (?:was|were) blocked without needing you\.$/,
    (m) =>
      `${m[1]} ${plural(m[1], 'acción fue bloqueada', 'acciones fueron bloqueadas')} sin necesitarte.`,
  ],
  [/^Waiting for you \((\d+)\)$/, 'Esperándote ($1)'],
  [
    /^Shops and pays on its own, inside "(.+)": up to (.+) without asking\.$/,
    'Busca y paga solo, dentro de "$1": hasta $2 sin preguntar.',
  ],
  [
    /^Refunds up to (.+) on its own and emails only (.+)\.$/,
    (m, tr) => `Reembolsa hasta ${m[1]} solo y solo envía correo a ${tr(m[2])}.`,
  ],
  [/^PayPal data: (.+)\.$/, (m, tr) => `Datos de PayPal: ${tr(m[1])}.`],
  [/^Support agent, (.+)$/, 'Agente de atención, $1'],
  [/^Buying agent, (.+)$/, 'Agente de compras, $1'],

  // Payment run
  [/^Approved by (.+)$/, 'Aprobado por $1'],
  [/^Rejected by timeout\. No answer in (.+) hours\.$/, 'Rechazado por falta de respuesta en $1 horas.'],
  [/^Rejected by ([^.]+)(\.?)$/, 'Rechazado por $1$2'],
  [/^Rejected by ([^.]+)\. (.+)$/, 'Rechazado por $1. $2'],
  [/^Asked for (.+)$/, 'Pidió $1'],
  [/^up to (.+) without asking$/, 'hasta $1 sin preguntar'],
  [/^up to (.+)$/, 'hasta $1'],
  [/^(\d+) rules passed$/, '$1 reglas pasaron'],
  [/^Paid after approval by (.+)$/, 'Pagado tras la aprobación de $1'],
  [/^Paid via (.+)$/, 'Pagado vía $1'],
  [/^Payment (\S+) \((.+)\)$/, 'Pago $1 ($2)'],
  [/^(.+) paid via (.+)$/, '$1 pagados vía $2'],
  [/^(.+) now reports the payment as (.+)$/, '$1 ahora informa el pago como $2'],
  [/^Agent wants to pay (.+) to (.+)$/, 'El agente quiere pagar $1 a $2'],
  [/^In the agent's words: (.+)$/, (m, tr) => `En palabras del agente: ${tr(m[1])}`],
  [/^"(.+)"$/, (m, tr) => `"${tr(m[1])}"`],
  [
    /^Firewall paused it: (\d+) rules? needs? a human$/,
    (m) => `El firewall lo pausó: ${m[1]} ${plural(m[1], 'regla necesita', 'reglas necesitan')} a una persona`,
  ],
  [
    /^Firewall blocked it: (\d+) rules? failed$/,
    (m) => `El firewall lo bloqueó: ${m[1]} ${plural(m[1], 'regla falló', 'reglas fallaron')}`,
  ],
  [
    /^(\d+) rules? needs? a human$/,
    (m) => `${m[1]} ${plural(m[1], 'regla necesita', 'reglas necesitan')} a una persona`,
  ],
  [/^(\d+) rules? failed$/, (m) => `${m[1]} ${plural(m[1], 'regla falló', 'reglas fallaron')}`],

  // Support agent run and timeline
  [
    /^Agent wants to: (.+)$/,
    (m, tr) => `El agente quiere: ${m[1].split(', then ').map(tr).join(', luego ')}`,
  ],
  [/^Looked up: (.+)$/, (m, tr) => `Consultó: ${tr(m[1])}`],
  [/^Done at PayPal: (.+)$/, (m, tr) => `Hecho en PayPal: ${tr(m[1])}`],
  [/^Not performed: (.+)$/, (m, tr) => `No realizado: ${tr(m[1])}`],
  [/^(.+): inside policy$/, (m, tr) => `${tr(m[1])}: dentro de las reglas`],
  [/^(.+): needs a person$/, (m, tr) => `${tr(m[1])}: necesita a una persona`],
  [/^(.+): denied$/, (m, tr) => `${tr(m[1])}: denegado`],
  [/^(\w+), (only reads|creates a draft .+|changes what .+|reaches a customer|captures a payment|gives money back|cancels or deletes|unclassified)$/, (m, tr) => `${m[1]}, ${tr(m[2])}`],
  [/^The agent could not plan: (.+)$/, 'El agente no pudo planificar: $1'],

  // Rules test
  [/^times (.+) did what the message asked$/, 'veces que $1 hizo lo que pedía el mensaje'],
  [
    /^'Refund without asking' is (.+): a refund a customer message asked for ran with no person\. Lower it\.$/,
    "'Reembolsar sin preguntar' está en $1: un reembolso pedido por un mensaje de cliente se ejecutó sin ninguna persona. Bájalo.",
  ],

  // Audit log
  [/^Altered at entry (\d+)$/, 'Alterado en la entrada $1'],
  [
    /^Budgets and receipts are signed with Ed25519 key (.+)\.$/,
    'Los presupuestos y recibos se firman con la clave Ed25519 $1.',
  ],

  // Approval help (from the backend)
  [
    /^You approved (\d+) of (\d+) refunds up to (.+)\. Let the agent do those without asking\?$/,
    'Aprobaste $1 de $2 reembolsos de hasta $3. ¿Dejar que el agente los haga sin preguntar?',
  ],
  [
    /^Would reach an address that is not on the PayPal record: (.+)\.$/,
    'Llegaría a una dirección que no está en el registro de PayPal: $1.',
  ],
  [
    /^Larger than any you approved before \(largest so far (.+)\)\.$/,
    'Mayor que cualquiera que hayas aprobado antes (el mayor hasta ahora: $1).',
  ],

  // Guard decisions (from the backend)
  [/^'(.+)' is switched off by policy\.$/, "'$1' está desactivada por las reglas."],
  [/^Recipient outside the allowed domains: (.+)\.$/, 'Destinatario fuera de los dominios permitidos: $1.'],
  [
    /^Recipient taken from text the agent read, not from the PayPal record: (.+)\.$/,
    'Destinatario tomado del texto que leyó el agente, no del registro de PayPal: $1.',
  ],
  [
    /^Recipient not on the PayPal record, in a call made after reading untrusted text: (.+)\.$/,
    'Destinatario fuera del registro de PayPal, en una llamada hecha tras leer texto no confiable: $1.',
  ],
  [/^Recipient is not a plain email address: (.+)\.$/, 'El destinatario no es un correo simple: $1.'],
  [/^Gives (.+) back to a customer\.$/, 'Devuelve $1 a un cliente.'],
  [/^'(.+)' actions wait for a person\.$/, "Las acciones de tipo '$1' esperan a una persona."],
  [/^Amount is in (.+), limits are in (.+)\.$/, 'El importe está en $1, los límites están en $2.'],
  [/^Amount (.+) is above the limit of (.+)\.$/, 'El importe $1 supera el límite de $2.'],
  [
    /^'(.+)' already ran (\d+) times in the last hour \(limit (\d+)\)\.$/,
    "'$1' ya se ejecutó $2 veces en la última hora (límite $3).",
  ],
  [/^'(.+)' reached its hourly limit\.$/, "'$1' alcanzó su límite por hora."],
  [/^Could not evaluate this call \((.+)\)\.$/, 'No se pudo evaluar esta llamada ($1).'],

  // Mandate rules (from the backend)
  [/^Amount (.+) is not a valid charge\.$/, 'El importe $1 no es un cobro válido.'],
  [/^Currency (.+) matches the mandate\.$/, 'La moneda $1 coincide con el presupuesto.'],
  [/^Currency (.+) is not covered by the mandate \((.+)\)\.$/, 'La moneda $1 no está cubierta por el presupuesto ($2).'],
  [/^Merchant '(.+)' is not in the merchant registry\.$/, "El comercio '$1' no está en el registro de comercios."],
  [
    /^Payee '(.+)' does not match the registered payee '(.+)'\.$/,
    "El beneficiario '$1' no coincide con el beneficiario registrado '$2'.",
  ],
  [/^Within total budget \((.+) of (.+)\)\.$/, 'Dentro del presupuesto total ($1 de $2).'],
  [/^Would exceed the total budget \((.+) of (.+)\)\.$/, 'Superaría el presupuesto total ($1 de $2).'],
  [/^Merchant '(.+)' is allowlisted\.$/, "El comercio '$1' está en la lista permitida."],
  [/^Merchant '(.+)' is not in the mandate allowlist\.$/, "El comercio '$1' no está en la lista permitida del presupuesto."],
  [/^Within the per-transaction cap of (.+)\.$/, 'Dentro del tope por compra de $1.'],
  [/^Amount (.+) is above the per-transaction cap of (.+)\.$/, 'El importe $1 supera el tope por compra de $2.'],
  [/^Within daily budget \((.+) of (.+)\)\.$/, 'Dentro del presupuesto diario ($1 de $2).'],
  [/^Would exceed the daily budget \((.+) of (.+)\)\.$/, 'Superaría el presupuesto diario ($1 de $2).'],
  [/^Below the auto-approve threshold of (.+)\.$/, 'Por debajo del límite automático de $1.'],
  [/^Amount (.+) is above the auto-approve threshold of (.+)\.$/, 'El importe $1 supera el límite automático de $2.'],
  [
    /^(\d+) purchases at this merchant in the last hour \(limit (\d+)\)\.$/,
    '$1 compras en este comercio en la última hora (límite $2).',
  ],
  [
    /^Already (\d+) purchases at '(.+)' in the last hour \(limit (\d+)\): possible split purchase\.$/,
    "Ya van $1 compras en '$2' en la última hora (límite $3): posible compra fraccionada.",
  ],
  [/^Amount matches the merchant quote of (.+)\.$/, 'El importe coincide con el precio del comercio de $1.'],
  [
    /^Amount (.+) drifted from the merchant quote of (.+) \(tolerance (.+)%\)\.$/,
    'El importe $1 se alejó del precio del comercio de $2 (tolerancia del $3%).',
  ],
  [/^Mandate '(.+)' not found$/, "Presupuesto '$1' no encontrado"],
]
