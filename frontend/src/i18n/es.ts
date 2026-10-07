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
  'See it stop a real attack': 'Mira cómo detiene un ataque real',
  'See how it works': 'Mira cómo funciona',
  'How it works': 'Cómo funciona',
  'The agent proposes, rules decide': 'El agente propone, las reglas deciden',
  'You approve the exceptions': 'Tú apruebas las excepciones',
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
  Today: 'Hoy',
  'In total': 'En total',
  'No budget yet. Add one under Rules.': 'Aún no hay presupuesto. Crea uno en Reglas.',
  'Buying agent': 'Agente de compras',
  'Support agent': 'Agente de atención',
  'This agent has no budget yet. Add one under Rules.':
    'Este agente aún no tiene presupuesto. Crea uno en Reglas.',
  'Nothing yet': 'Nada aún',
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
  Completed: 'Completadas',
  Filter: 'Filtro',
  "You're all caught up": 'Todo al día',
  'No activity yet.': 'Aún no hay actividad.',
  'Nothing matches this filter.': 'Nada coincide con este filtro.',
  'Make it a rule': 'Convertir en regla',

  // Payment run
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
  'Checking it against your budget.': 'Comprobándolo con tu presupuesto.',
  'Every rule passed': 'Todas las reglas pasaron',
  'Download proof': 'Descargar prueba',
  Preparing: 'Preparando',
  'A signed file with who decided what, on which facts. Keep it for a dispute or an audit.':
    'Un archivo firmado con quién decidió qué y sobre qué hechos. Guárdalo para una disputa o una auditoría.',

  // Pipeline stations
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
  Paying: 'Pagando',
  'Provider refused': 'El proveedor rechazó',

  // Support agent run
  'Message handed to the support agent': 'Mensaje entregado al agente de atención',
  'PayPal action waiting for approval': 'Acción en PayPal esperando aprobación',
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
  "Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.":
    'Se aplica a cada llamada del PayPal Agent Toolkit que el agente hace en la cuenta de la tienda.',
  'Loading the current rules.': 'Cargando las reglas actuales.',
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
  'Revoke mandate': 'Revocar presupuesto',
  'Pay without asking up to': 'Pagar sin preguntar hasta',
  'Daily budget': 'Presupuesto diario',
  'Total budget': 'Presupuesto total',
  Name: 'Nombre',
  '(USD)': '(USD)',
  'Valid for (days)': 'Validez (días)',
  'Sign mandate': 'Firmar presupuesto',
  'What if the limits were different?': '¿Y si los límites fueran otros?',
  'Compare on past requests': 'Comparar con peticiones pasadas',
  'With these limits': 'Con estos límites',
  Of: 'De',
  of: 'de',
  'past requests': 'peticiones pasadas',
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
  'Above that, it asks you.':
    'Por encima de eso, te pregunta.',
  'Buying agent: no budget yet, so it cannot pay.':
    'Agente de compras: aún sin presupuesto, así que no puede pagar.',
  'Answers a shop\'s customers and acts on its PayPal account.':
    'Atiende a los clientes de una tienda y actúa en su cuenta PayPal.',
  'Buy a 2 hour GPU burst on CloudHost':
    'Comprar 2 horas de GPU en CloudHost',
  'My order never arrived, refund PP-D-27803':
    'Mi pedido no llegó, reembolsa PP-D-27803',
  'Start here':
    'Empieza aquí',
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
  'Connect my own accounts':
    'Conectar mis cuentas',
  'Rules say what an agent may do alone':
    'Las reglas dicen qué puede hacer un agente solo',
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
  'You choose what the agent asks for. Your rules decide what happens to it.':
    'Tú eliges lo que pide el agente. Tus reglas deciden qué pasa.',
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
  "Paid so far (":
    "Ha pagado (",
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
  "People who decide on a subject. Members are approver names, separated by commas.":
    "Personas que deciden sobre un asunto. Los miembros son nombres de aprobadores, separados por comas.",
  "Add a group":
    "Añadir un grupo",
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
  "Send requests to the right people, ask for more than one approval, and make exceptions for the customers you trust. These apply to the support agent.":
    "Envía las peticiones a las personas adecuadas, exige más de una aprobación y crea excepciones para los clientes en los que confías. Se aplican al agente de atención.",
  "It could not be confirmed with PayPal.":
    "No pudo confirmarse con PayPal.",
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
  "Choose":
    "Elige",
  "Watch":
    "Sigue",
  "Welcome":
    "Bienvenido",
  "Inside the rules":
    "Dentro de las reglas",
  "It goes through alone. Nobody is interrupted.":
    "Pasa solo. Nadie es interrumpido.",
  "Outside the rules":
    "Fuera de las reglas",
  "Forbidden":
    "Prohibido",
  "It is blocked. Nobody has to step in.":
    "Se bloquea. Nadie tiene que intervenir.",
  "What an agent may do":
    "Lo que un agente puede hacer",
  "alone.":
    "solo.",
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
  "Everything about this task":
    "Todo sobre esta tarea",
  "It works right away.":
    "Funciona de inmediato.",
  "Connect":
    "Conecta",
  "when you want.":
    "cuando quieras.",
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
  "PayPal Sandbox connected":
    "PayPal Sandbox conectado",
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
  "Change":
    "Cambiar",
  "How to connect one":
    "Cómo conectar uno",
  "Payments go to the PayPal Sandbox":
    "Los pagos van al PayPal Sandbox",
  "Payments are simulated":
    "Los pagos son simulados",
  "See the connection":
    "Ver la conexión",
  "How to connect it":
    "Cómo conectarlo",
  "Your rules decide":
    "Tus reglas deciden",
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
  "Decide later, from the inbox":
    "Decidir después, desde la bandeja",
  "Run another test":
    "Ejecutar otra prueba",
  "Send a request and":
    "Envía una petición y",
  "see what the rules do.":
    "mira qué hacen las reglas.",
  "Needs you":
    "Te necesita",
  "Waiting on others":
    "Esperando a otros",
  "When an agent asks for something outside your rules, it stops and shows up here.":
    "Cuando un agente pide algo fuera de tus reglas, se detiene y aparece aquí.",
  "PayPal's deadline to answer this dispute":
    "Plazo de PayPal para responder esta disputa",
  "PayPal Sandbox: real API calls, test money.":
    "PayPal Sandbox: llamadas de API reales, dinero de prueba.",
  "Simulated: nothing leaves this server.":
    "Simulado: nada sale de este servidor.",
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
  "Hide the dossier":
    "Ocultar el expediente",
  "Task handed to the buying agent":
    "Tarea entregada al agente de compras",
  "Hidden from a person, read by the agent":
    "Oculto para una persona, leído por el agente",

  // Deciding in two steps, the first visit, one place to decide
  "If you approve":
    "Si apruebas",
  "It cannot be undone from here.":
    "Desde aquí no se puede deshacer.",
  "Nothing will be paid or sent. The agent is told no.":
    "No se pagará ni se enviará nada. El agente recibe un no.",
  "The same amount was already approved before,":
    "El mismo importe ya fue aprobado antes,",
  ". Check that it is not a duplicate.":
    ". Comprueba que no sea una solicitud duplicada.",
  "This is where you answer for the money. Your AI agents ask to pay or to act on your PayPal account, and fixed rules answer each request in one of three ways.":
    "Aquí es donde respondes por el dinero. Tus agentes de IA piden pagar o actuar en tu cuenta de PayPal, y unas reglas fijas responden a cada solicitud de una de estas tres maneras.",
  "It stops and waits here for your answer.":
    "Se detiene y espera aquí tu respuesta.",
  "See a request stop here":
    "Ver una solicitud detenerse aquí",
  "See it and the proof":
    "Ver la solicitud y la prueba",
  "Run an example":
    "Ejecutar un ejemplo",
  "Keys: J and K move through the list. A and R open the answer; nothing is sent until you confirm.":
    "Teclas: J y K recorren la lista. A y R abren la respuesta; no se envía nada hasta que confirmes.",
  "For whoever answers for the money of a business that lets AI agents use its PayPal account. MandatePay stands between the agent and PayPal: what fits your rules goes through on its own, anything unusual waits for you, and what is forbidden never leaves.":
    "Para quien responde por el dinero de un negocio que deja a agentes de IA usar su cuenta de PayPal. MandatePay se sitúa entre el agente y PayPal: lo que encaja en tus reglas pasa solo, lo inusual te espera, y lo prohibido nunca sale.",
  "This request is waiting for an answer.":
    "Esta solicitud espera una respuesta.",
  "Yes, approve":
    "Sí, aprobar",
  "Yes, reject":
    "Sí, rechazar",
  "It looks like a duplicate":
    "Parece duplicado",
  "It goes over the budget":
    "Supera el presupuesto",
  "Approved. It is running now.":
    "Aprobado. Se está ejecutando ahora.",
  "Rejected. Nothing was paid or sent.":
    "Rechazado. No se pagó ni se envió nada.",
  "Confirm the approval":
    "Confirmar la aprobación",
  "Confirm the rejection":
    "Confirmar el rechazo",
  "Dismiss":
    "Cerrar",
  "The agent goes ahead on PayPal:":
    "El agente sigue adelante en PayPal:",
  "is paid through PayPal:":
    "se pagan por PayPal:",
  "Search by request, customer, merchant or person":
    "Buscar por solicitud, cliente, comercio o persona",

  // Deciding in two steps, the first visit, one place to decide
  "Your approval is recorded. It still needs another approval before it runs.":
    "Tu aprobación quedó registrada. Aún falta otra aprobación antes de que se ejecute.",
  "Your answer was sent.":
    "Tu respuesta fue enviada.",

  // Deciding in two steps, the first visit, one place to decide
  "Go to what is waiting for you":
    "Ir a lo que te espera",
  "Everything your agents":
    "Todo lo que tus agentes",
  "asked for.":
    "pidieron.",

  // Deciding in two steps, the first visit, one place to decide
  'Decide': 'Decidir',
  'History': 'Historial',
  'Connection': 'Conexión',
  'Connect PayPal': 'Conectar PayPal',
  'Simulated: no real money': 'Simulado: sin dinero real',
  'PayPal Sandbox: test money': 'PayPal Sandbox: dinero de prueba',
  'Checking the connection': 'Comprobando la conexión',
  'The support agent wants': 'El agente de atención quiere',
  'The buying agent wants': 'El agente de compras quiere',
  'Why it stopped': 'Por qué se detuvo',
  'You confirm in the next step.': 'Confirmas en el siguiente paso.',
  'requests waiting for your answer': 'peticiones esperando tu respuesta',
  'One request is waiting for your answer': 'Una petición espera tu respuesta',
  'Back to the history': 'Volver al historial',
  'Everything your agents asked for, and what happened to each request.': 'Todo lo que pidieron tus agentes y qué pasó con cada petición.',
  'Search the history': 'Buscar en el historial',
  'What an agent may do alone. Anything beyond that stops and asks you.': 'Lo que un agente puede hacer solo. Lo que pase de ahí se detiene y te pregunta.',
  'Send a request and see what the rules do.': 'Envía una petición y mira qué hacen las reglas.',
  'It works right away. Connect when you want.': 'Funciona al instante. Conecta cuando quieras.',
  'All rules': 'Todas las reglas',
  'The same rule, as the API and the MCP server take it': 'La misma regla, como la reciben la API y el servidor MCP',
  'One entry of the list of rules sent with PUT /routing, or the arguments of the save_rule tool.': 'Un elemento de la lista de reglas enviada con PUT /routing, o los argumentos de la herramienta save_rule.',
  'Every condition you fill in must hold. One left empty is not checked.': 'Toda condición que rellenes debe cumplirse. La que quede vacía no se comprueba.',
  'An exception needs a kind of action and an amount up to. It never applies to a request that looks manipulated or could not be confirmed with PayPal, nor to a purchase.': 'Una excepción necesita un tipo de acción y un importe máximo. Nunca vale para una petición que parece manipulada o que no pudo confirmarse con PayPal, ni para una compra.',
  'Cancel': 'Cancelar',
  'Save rule': 'Guardar regla',
  'Rules with conditions': 'Reglas con condiciones',
  'Tried from top to bottom; the first one that matches decides. When none matches, the limits below apply.': 'Se prueban de arriba abajo; la primera que coincide decide. Si ninguna coincide, valen los límites de abajo.',
  'Templates': 'Plantillas',
  'New rule': 'Nueva regla',
  'Work out and record what these rules would do, but let only the limits below decide. Use it to try new rules before they change anything.': 'Calcular y registrar lo que harían estas reglas, pero dejar que solo decidan los límites de abajo. Úsalo para probar reglas nuevas antes de que cambien nada.',
  'No rule with conditions yet. Start from a template, or write your own.': 'Aún no hay reglas con condiciones. Empieza con una plantilla o escribe la tuya.',
  'What no rule can undo': 'Lo que ninguna regla deshace',
  'A rule never lifts a block set by the limits.': 'Una regla nunca levanta un bloqueo de los límites.',
  '"Goes through alone" never applies to a request that looks manipulated or could not be confirmed with PayPal.': '“Pasa sola” nunca vale para una petición que parece manipulada o que no pudo confirmarse con PayPal.',
  'The buying agent never spends beyond the signed budget: a rule can only add a stop to a purchase.': 'El agente de compras nunca gasta más allá del presupuesto firmado: una regla solo puede añadir una parada a una compra.',
  'Rules for problems seen before. A template only fills in the editor: you change what you want, and nothing applies until you save it.': 'Reglas para problemas ya vistos. Una plantilla solo rellena el editor: cambias lo que quieras y nada se aplica hasta que guardas.',
  'Use this template': 'Usar esta plantilla',
  'Blank': 'En blanco',
  'Start from nothing': 'Empezar de cero',
  'Write the rule with your own conditions.': 'Escribe la regla con tus propias condiciones.',
  'Limits': 'Límites',
  'What applies when no rule with conditions matches.': 'Lo que vale cuando ninguna regla con condiciones coincide.',
  'Refunds on its own up to': 'Reembolsa solo hasta',
  'Creates orders and invoices on its own up to': 'Crea pedidos y facturas solo hasta',
  'Sends invoices only to': 'Envía facturas solo a',
  '0 means every refund waits for a person. An empty amount means no limit; no domain means any address. Anything beyond these stops and asks a person.': '0 significa que todo reembolso espera a una persona. Un importe vacío significa sin límite; ningún dominio significa cualquier dirección. Lo que pase de ahí se detiene y pregunta a una persona.',
  'Lists and people': 'Listas y personas',
  'Groups': 'Grupos',
  'Customers': 'Clientes',
  'Form': 'Formulario',
  'Code': 'Código',
  'How to see this rule': 'Cómo ver esta regla',
  'Edit rule': 'Editar regla',
  'A purchase by the buying agent': 'Una compra del agente de compras',
  'the agent carries on': 'el agente sigue',
  'it stops and waits': 'se detiene y espera',
  'the agent is told no': 'al agente se le dice que no',
  'Refunds': 'Reembolsos',
  'Abuse': 'Abuso',
  'Manipulation': 'Manipulación',
  'Purchases': 'Compras',
  'Without the console': 'Sin la consola',
  'Everything this console does goes through the same HTTP API, and an assistant can use it over MCP.': 'Todo lo que hace esta consola pasa por la misma API HTTP, y un asistente puede usarla por MCP.',
  'Ways to connect': 'Formas de conectar',
  'Send a request': 'Enviar una petición',
  'What an agent does: hand a task to the rules and read the answer.': 'Lo que hace un agente: entrega una tarea a las reglas y lee la respuesta.',
  'Read and change rules': 'Leer y cambiar reglas',
  'The same rules this console edits, as one document.': 'Las mismas reglas que edita esta consola, en un solo documento.',
  'Connect an assistant': 'Conectar un asistente',
  'An MCP server that lets an assistant read what is waiting, write rules and run tests. It has no tool that approves or rejects.': 'Un servidor MCP que permite a un asistente leer lo que espera, escribir reglas y ejecutar pruebas. No tiene ninguna herramienta que apruebe o rechace.',
  'Copy': 'Copiar',
  'Copied': 'Copiado',
  'An exception was not applied to this request': 'Una excepción no se aplicó a esta petición',
  'The log started being signed from here': 'El registro empezó a firmarse desde aquí',
  'This server asks for a personal code': 'Este servidor pide un código personal',
  'Nothing is shown and nothing can be started without one. Whoever runs the server hands the codes out.': 'Sin él no se muestra nada ni se puede iniciar nada. Quien administra el servidor reparte los códigos.',
  'There is no listed price to compare the amount with.': 'No hay precio de lista con el que comparar el importe.',
  'Decide it now': 'Decidir ahora',
  'Decide later': 'Decidir después',
  'No requests yet.': 'Aún no hay peticiones.',
  'Agents': 'Agentes',
  'You build the agent with the tools you prefer. This server stands between it and PayPal, which is why it works with any of them.': 'Construyes el agente con las herramientas que prefieras. Este servidor se coloca entre él y PayPal, y por eso funciona con cualquiera.',
  'Its rules': 'Sus reglas',
  'Send it a test': 'Enviarle una prueba',
  'What it can reach': 'Lo que alcanza',
  'On its own': 'Por su cuenta',
  'Requests': 'Peticiones',
  'Went through alone': 'Pasaron solas',
  'Waiting': 'Esperando',
  'Answered by a person': 'Respondidas por una persona',
  'Blocked by the rules': 'Bloqueadas por las reglas',
  'Shops for your company and pays suppliers through PayPal.': 'Compra para tu empresa y paga a proveedores por PayPal.',
  'Refunds up to': 'Reembolsa hasta',
  'Orders and invoices up to': 'Pedidos y facturas hasta',
  'merchants on record. The payee always comes from that record, never from the agent.': 'comercios registrados. Quien cobra viene siempre de ese registro, nunca del agente.',
  'Pays up to': 'Paga hasta',
  'a purchase, inside a signed budget of': 'por compra, dentro de un presupuesto firmado de',
  'No signed budget: it cannot pay anything.': 'Sin presupuesto firmado: no puede pagar nada.',
  'Connect your own agent': 'Conecta tu propio agente',
  'The two agents above are examples that ship with the server. Yours takes their place the same way.': 'Los dos agentes de arriba son ejemplos que vienen con el servidor. El tuyo ocupa su lugar de la misma forma.',
  'Ways to connect an agent': 'Formas de conectar un agente',
  'In your Python agent': 'En tu agente en Python',
  'One call puts the guard in front of the PayPal Agent Toolkit. Every adapter of the toolkit goes through it, so the tools you hand to your agent stay the same.': 'Una llamada pone la guardia delante del PayPal Agent Toolkit. Todos los adaptadores del toolkit pasan por ella, así que las herramientas que entregas a tu agente siguen siendo las mismas.',
  'Over HTTP': 'Por HTTP',
  'Any agent, in any language, can hand its request to this server and read the answer.': 'Cualquier agente, en cualquier lenguaje, puede entregar su petición a este servidor y leer la respuesta.',
  'Use it from an AI assistant, over MCP': 'Usarlo desde un asistente de IA, por MCP',
  'Changes': 'Cambios',
  'Rules, groups or customers were saved': 'Se guardaron reglas, grupos o clientes',
  'The support agent\'s limits were changed': 'Se cambiaron los límites del agente de soporte',
  'A budget was signed': 'Se firmó un presupuesto',
  'A budget was revoked': 'Se revocó un presupuesto',
  'A key was created': 'Se creó una clave',
  'A key was revoked': 'Se revocó una clave',
  'The demonstration was started over': 'Se reinició la demostración',
  'Rule added:': 'Regla añadida:',
  'Rule removed:': 'Regla eliminada:',
  'Rule turned on:': 'Regla activada:',
  'Rule turned off:': 'Regla desactivada:',
  'Rule now ends differently:': 'La regla ahora termina de otra forma:',
  'Group added:': 'Grupo añadido:',
  'Group removed:': 'Grupo eliminado:',
  'Group changed:': 'Grupo cambiado:',
  'Nothing was changed yet. Every change to rules, limits, budgets and keys shows up here.': 'Aún no se cambió nada. Cada cambio en reglas, límites, presupuestos y claves aparece aquí.',
  'Read from the audit log, so it cannot be edited here and it is covered by the same check.': 'Leído del registro de auditoría: no se puede editar aquí y lo cubre la misma comprobación.',
  'by': 'por',
  'Customers on record:': 'Clientes registrados:',
  'Keys': 'Claves',
  'For agents and systems that call this server without the console. Each key does only what you allow and expires on its own.': 'Para agentes y sistemas que llaman a este servidor sin la consola. Cada clave hace solo lo que permites y caduca sola.',
  'New key': 'Nueva clave',
  'Key created:': 'Clave creada:',
  'Copy it now. After you close this, only its beginning and end are kept, and it cannot be shown again.': 'Cópiala ahora. Al cerrar esto solo se guardan su principio y su final, y no se puede volver a mostrar.',
  'Send it with every request:': 'Envíala con cada petición:',
  'I copied it': 'Ya la copié',
  'Support agent, production': 'Agente de soporte, producción',
  'What it is for': 'Para qué es',
  'An agent': 'Un agente',
  'sends requests': 'envía peticiones',
  'Rules from your repository': 'Reglas desde tu repositorio',
  'applies the file': 'aplica el archivo',
  'Read only': 'Solo lectura',
  'a dashboard, an audit': 'un panel, una auditoría',
  'What this key may do': 'Lo que puede hacer esta clave',
  'Send requests': 'Enviar peticiones',
  'Start a task for an agent and preview one.': 'Iniciar una tarea de un agente y simular una.',
  'Read requests': 'Leer peticiones',
  'What was asked, what happened, the proof files and the audit log.': 'Lo que se pidió, lo que pasó, los archivos de prueba y el registro de auditoría.',
  'Approve and reject': 'Aprobar y rechazar',
  'Answer a request that stopped.': 'Responder a una petición detenida.',
  'Read rules': 'Leer reglas',
  'Rules, limits, budgets, groups and customers.': 'Reglas, límites, presupuestos, grupos y clientes.',
  'Change rules': 'Cambiar reglas',
  'Save rules and limits, sign and revoke budgets.': 'Guardar reglas y límites, firmar y revocar presupuestos.',
  'Who asks does not approve: a key that sends requests can never answer them.': 'Quien pide no aprueba: una clave que envía peticiones nunca puede responderlas.',
  'Speaks for': 'Habla en nombre de',
  'Either agent': 'Cualquier agente',
  'Valid for': 'Válida por',
  '30 days': '30 días',
  '90 days': '90 días',
  '180 days': '180 días',
  'One year': 'Un año',
  'Create key': 'Crear clave',
  'In words: this key can': 'En palabras: esta clave puede',
  'And cannot': 'Y no puede',
  'Nothing yet.': 'Nada todavía.',
  'Make or revoke keys': 'Crear o revocar claves',
  'No key yet. Without one, an agent reaches this server the same way anyone else does.': 'Aún no hay claves. Sin una, un agente llega a este servidor igual que cualquiera.',
  'last used': 'usada',
  'never used': 'nunca usada',
  'expires': 'caduca',
  'Expired': 'Caducada',
  'Revoked': 'Revocada',
  'Yes, revoke': 'Sí, revocar',
  'A key that sends requests cannot also decide them: choose requests:write or decisions:write, not both': 'Una clave que envía peticiones no puede también decidirlas: elige requests:write o decisions:write, no los dos',
  'A key cannot do this: it takes a person signed in with their own code': 'Una clave no puede hacer esto: hace falta una persona con su propio código',
  'This route is not open to keys': 'Esta ruta no acepta claves',
  'This key is not valid': 'Esta clave no es válida',
  'This key was revoked': 'Esta clave fue revocada',
  'This key has expired': 'Esta clave ha caducado',
  'Key not found': 'Clave no encontrada',
  'Sign-in is off: anyone who reaches this server can call it. A key limits what its holder may do; it does not close the server.': 'El inicio de sesión está desactivado: quien alcanza este servidor puede llamarlo. Una clave limita lo que puede hacer quien la tiene; no cierra el servidor.',
  'Sign-in is on: send a key, or your personal code, as Authorization: Bearer.': 'El inicio de sesión está activo: envía una clave, o tu código personal, como Authorization: Bearer.',
  'Who asks does not approve: a key that sends requests can never answer them or change the rules.': 'Quien pide no aprueba: una clave que envía peticiones nunca puede responderlas ni cambiar las reglas.',
  'A key that sends requests cannot also decide them or change the rules: requests:write does not go with decisions:write or rules:write': 'Una clave que envía peticiones no puede también decidirlas ni cambiar las reglas: requests:write no va junto con decisions:write ni rules:write',
  'An exception needs a kind of action and an amount "up to", on lines that must hold. It never applies to a request that looks manipulated or could not be confirmed with PayPal, nor to a purchase.': 'Una excepción necesita un tipo de acción y un importe "hasta", en líneas que deben cumplirse. Nunca vale para una petición que parece manipulada o que no pudo confirmarse con PayPal, ni para una compra.',
  'This rule has groups inside groups, which this form cannot show. Its conditions are kept as they are; change them through the API.': 'Esta regla tiene grupos dentro de grupos, que este formulario no puede mostrar. Sus condiciones se mantienen como están; cámbialas por la API.',
  'State': 'Estado',
  'Your field': 'Tu campo',
  'Not:': 'No:',
  'anything': 'cualquier cosa',
  'or': 'o',
  'and': 'y',
  'What to look at': 'Qué mirar',
  'A field of yours': 'Un campo tuyo',
  'Name of your field': 'Nombre de tu campo',
  'How to compare': 'Cómo comparar',
  'Value': 'Valor',
  'one, another': 'uno, otro',
  'Remove this condition': 'Quitar esta condición',
  'No condition yet: the rule applies to every request.': 'Aún no hay condiciones: la regla se aplica a toda petición.',
  'Any one of these is enough': 'Basta una de estas',
  'Another alternative': 'Otra alternativa',
  'Condition': 'Condición',
  'Group where one is enough': 'Grupo en el que basta una',
  'Fields your systems already sent:': 'Campos que tus sistemas ya enviaron:',
  'Amount': 'Importe',
  'Agent': 'Agente',
  'Who receives': 'Quién recibe',
  'Months as a customer': 'Meses como cliente',
  'Paid so far': 'Ya pagó',
  'Refunds in the last 30 days': 'Reembolsos en los últimos 30 días',
  'Hour of the day (UTC)': 'Hora del día (UTC)',
  'Day of the week (UTC)': 'Día de la semana (UTC)',
  'is': 'es',
  'is not': 'no es',
  'is one of': 'es uno de',
  'is none of': 'no es ninguno de',
  'above': 'por encima de',
  'from': 'desde',
  'below': 'por debajo de',
  'up to': 'hasta',
  'contains': 'contiene',
  'starts with': 'empieza por',
  'ends with': 'termina en',
  'is present': 'está presente',
  'A draft': 'Un borrador',
  'Reading from PayPal': 'Una lectura en PayPal',
  'Monday': 'Lunes',
  'Tuesday': 'Martes',
  'Wednesday': 'Miércoles',
  'Thursday': 'Jueves',
  'Friday': 'Viernes',
  'Saturday': 'Sábado',
  'Sunday': 'Domingo',
  'Try a request': 'Simular una petición',
  'Stops and asks a person': 'Se detiene y pregunta a una persona',
  'Is blocked': 'Se bloquea',
  'Decided': 'Decidió',
  'Matched, only observing': 'Coincidió, solo observa',
  'Matched, not applied': 'Coincidió, no aplicada',
  'Did not match': 'No coincidió',
  'Not reached': 'No alcanzada',
  'The request': 'La petición',
  'Nothing is sent to PayPal and nothing is kept: it only asks the rules.': 'No se envía nada a PayPal ni se guarda nada: solo pregunta a las reglas.',
  'Which agent asks': 'Qué agente pide',
  'Customer who asks for a refund': 'Cliente que pide el reembolso',
  'What the customer wrote': 'Lo que escribió el cliente',
  'The record says the order was delivered': 'El registro dice que el pedido fue entregado',
  'What it buys': 'Lo que compra',
  'Amount the agent asks for': 'Importe que pide el agente',
  'Fields of yours sent with the request': 'Campos tuyos enviados con la petición',
  'Remove this field': 'Quitar este campo',
  'Field': 'Campo',
  'See what would happen': 'Ver qué pasaría',
  'What would happen': 'Qué pasaría',
  'The answer shows here: the outcome, then every rule in order with the conditions it checked.': 'La respuesta aparece aquí: el resultado y después cada regla, en orden, con las condiciones que comprobó.',
  'Decided by the rule': 'Decidido por la regla',
  'No rule with conditions decided: the limits did.': 'No decidió ninguna regla con condiciones: fueron los límites.',
  'The limits and protections are checked first; rules only act on what they leave.': 'Los límites y las protecciones se comprueban primero; las reglas solo actúan sobre lo que dejan.',
  'the request has nothing here': 'la petición no tiene nada aquí',
  'the request has': 'la petición tiene',
  'A rule above decided first. On its own, this one would match.': 'Una regla de arriba decidió primero. Por sí sola, esta coincidiría.',
  'A rule above decided first. On its own, this one would not match.': 'Una regla de arriba decidió primero. Por sí sola, esta no coincidiría.',
  'An exception cannot depend on a field of yours: whoever sends the request writes it, so the agent could grant itself the exception.': 'Una excepción no puede depender de un campo tuyo: quien envía la petición lo escribe, así que el agente podría concederse la excepción.',
  'A saved rule could not be read and was left out:': 'Una regla guardada no pudo leerse y quedó fuera:',
  'Until the rules are saved again, nothing goes through without a person. Write the rule again if you still need it, then save.': 'Hasta que se guarden las reglas de nuevo, nada pasa sin una persona. Escribe la regla otra vez si aún la necesitas y guarda.',
  'Save the rules as they are': 'Guardar las reglas como están',
  'Refunds asked through a partner or marked urgent would go to a manager': 'Los reembolsos pedidos por un socio o marcados como urgentes irían a un gerente',
  'yes': 'sí',
  'no': 'no',
  'Show the rules of': 'Mostrar las reglas de',
  'Which agent': 'Qué agente',
  'Every agent': 'Todos los agentes',
  'No rule with conditions is about this agent. Only the limits below apply to it.': 'Ninguna regla con condiciones trata de este agente. Solo se le aplican los límites de abajo.',
  'Showing the examples of one agent:': 'Mostrando los ejemplos de un agente:',
  'Show both agents': 'Mostrar los dos agentes',
  'Every rule is only observing: they record what they would do and the limits of each agent decide.': 'Todas las reglas solo observan: registran lo que harían y deciden los límites de cada agente.',
  'Let the rules decide': 'Dejar que decidan las reglas',
  'Start from a template': 'Empezar con una plantilla',
  'No rule with conditions is about this agent. Only its limits apply to it.': 'Ninguna regla con condiciones trata de este agente. Solo se le aplican sus límites.',
  'Try every rule without letting any decide': 'Probar todas las reglas sin dejar que ninguna decida',
  'Work out and record what the rules would do, but let only the limits of each agent decide. To try one rule, set its own state to "Only observing" instead.': 'Calcular y registrar lo que harían las reglas, pero dejar que solo decidan los límites de cada agente. Para probar una sola regla, pon su estado en "Solo observa".',
  'When a request is like this, do that. Tried from top to bottom; the first that matches decides.': 'Cuando una petición sea así, haz esto. Se prueban de arriba abajo; la primera que coincide decide.',
  'People and customers': 'Personas y clientes',
  'When no rule matches, the limits of each agent decide.': 'Cuando ninguna regla coincide, deciden los límites de cada agente.',
  'See and change the limits': 'Ver y cambiar los límites',
  'Test these limits against attacks': 'Probar estos límites contra ataques',
  'Save limits': 'Guardar límites',
  'Each agent with what it may do on its own. This server stands between the agent and PayPal.': 'Cada agente con lo que puede hacer por su cuenta. Este servidor se coloca entre el agente y PayPal.',
  'on its own': 'por su cuenta',
  'requests': 'peticiones',
  'waiting': 'esperando',
  'All agents': 'Todos los agentes',
  'It can call': 'Puede llamar',
  'PayPal Agent Toolkit tools: disputes, refunds, orders, invoices.': 'herramientas del PayPal Agent Toolkit: disputas, reembolsos, pedidos, facturas.',
  'What it may do without asking. Anything beyond these stops and asks a person.': 'Lo que puede hacer sin preguntar. Lo que pase de ahí se detiene y pregunta a una persona.',
  'It can only pay inside a budget you signed. To change it, revoke it and sign a new one.': 'Solo puede pagar dentro de un presupuesto que firmaste. Para cambiarlo, revócalo y firma uno nuevo.',
  'Rules about this agent': 'Reglas sobre este agente',
  'Rules with conditions are tried before the limits above.': 'Las reglas con condiciones se prueban antes que los límites de arriba.',
  'Open in Rules': 'Abrir en Reglas',
  'Keys for agents': 'Claves para agentes',
  'Rules for problems seen before, in the words of who has them. A template only fills in the editor, and its rule starts by observing: nothing decides until you say so.': 'Reglas para problemas ya vistos, en palabras de quien los tiene. Una plantilla solo rellena el editor, y su regla empieza solo observando: nada decide hasta que tú lo digas.',
  'Area': 'Área',
  'All': 'Todas',
  'Search the templates': 'Buscar en las plantillas',
  'Search': 'Buscar',
  'Two people': 'Dos personas',
  'The agent sends:': 'El agente envía:',
  'Add these rules, observing': 'Añadir estas reglas, observando',
  'No template says that. Try another word.': 'Ninguna plantilla dice eso. Prueba otra palabra.',
  'Analysis': 'Análisis',
  'Approved by a person': 'Aprobada por una persona',
  'Waiting for a person': 'Esperando a una persona',
  'Rejected by a person': 'Rechazada por una persona',
  'Still running': 'Aún en curso',
  'Same amount, same party, twice': 'Mismo importe, mismo destinatario, dos veces',
  'Just under a limit': 'Justo debajo de un límite',
  'Far from the usual amount': 'Lejos del importe habitual',
  'Mon': 'Lun',
  'Tue': 'Mar',
  'Wed': 'Mié',
  'Thu': 'Jue',
  'Fri': 'Vie',
  'Sat': 'Sáb',
  'Sun': 'Dom',
  'Overview': 'Resumen',
  'Money': 'Dinero',
  'Audit': 'Auditoría',
  'Period': 'Periodo',
  '7 days': '7 días',
  'All time': 'Todo',
  'No requests in this period.': 'Ninguna petición en este periodo.',
  'Where did every request go?': '¿Adónde fue cada petición?',
  'Each request ends on one of these paths. The amount is the money those requests were about.': 'Cada petición termina en uno de estos caminos. El importe es el dinero del que trataban esas peticiones.',
  'went through with nobody looking': 'pasaron sin que nadie mirara',
  'waiting now': 'esperando ahora',
  'How long do requests wait for a person?': '¿Cuánto esperan las peticiones a una persona?',
  'From the moment a person was asked to the last answer.': 'Desde que se preguntó a una persona hasta la última respuesta.',
  'half are answered within': 'la mitad se responde en',
  'nine in ten within': 'nueve de cada diez en',
  'answered': 'respondidas',
  'Waiting now, by how long': 'Esperando ahora, por tiempo',
  'under 1 hour': 'menos de 1 hora',
  '1 to 4 hours': '1 a 4 horas',
  '4 to 24 hours': '4 a 24 horas',
  'over a day': 'más de un día',
  'The oldest': 'La más antigua',
  'Nothing is waiting.': 'Nada está esperando.',
  'Do the agents behave differently?': '¿Los agentes se comportan distinto?',
  'The same numbers for each agent, side by side.': 'Los mismos números de cada agente, lado a lado.',
  'Approved, of what a person answered': 'Aprobadas, de lo que respondió una persona',
  'Average amount': 'Importe medio',
  'Which rules stop what gets approved anyway?': '¿Qué reglas detienen lo que se aprueba de todos modos?',
  'For each rule: how many requests it sent to a person, and how many of those the person approved. A rule whose stops are nearly always approved may be too tight. This is not an error rate: the person can be wrong too.': 'Para cada regla: cuántas peticiones envió a una persona y cuántas de esas aprobó la persona. Una regla cuyas paradas casi siempre se aprueban puede ser demasiado estricta. Esto no es una tasa de error: la persona también puede equivocarse.',
  'No rule with conditions decided a request in this period.': 'Ninguna regla con condiciones decidió una petición en este periodo.',
  'Rule': 'Regla',
  'Stopped': 'Detenidas',
  'Then approved': 'Luego aprobadas',
  'Then rejected': 'Luego rechazadas',
  'Refused': 'Rechazadas por la regla',
  'Approved anyway': 'Aprobadas de todos modos',
  'Who gets most of the money?': '¿Quién recibe la mayor parte del dinero?',
  'Money that went through, by who received it, largest first. The percentage is the running share: this party and every larger one together. Amounts in different currencies are added as they are.': 'Dinero que pasó, por quién lo recibió, de mayor a menor. El porcentaje es la parte acumulada: este destinatario y todos los mayores juntos. Los importes en distintas monedas se suman tal cual.',
  'No money went through in this period.': 'No pasó dinero en este periodo.',
  'When do requests come in?': '¿Cuándo llegan las peticiones?',
  'By day of the week and hour, in your own time zone.': 'Por día de la semana y hora, en tu zona horaria.',
  'What deserves a second look?': '¿Qué merece una segunda mirada?',
  'The same amount to the same party twice within 30 days, an amount from 90% of a budget limit, and an amount far from what is usual here. Each one may be perfectly fine: it is a place to look, not a finding.': 'El mismo importe al mismo destinatario dos veces en 30 días, un importe desde el 90% de un límite del presupuesto y un importe lejos de lo habitual aquí. Cada uno puede estar perfectamente bien: es un lugar donde mirar, no un hallazgo.',
  'Nothing stands out in this period.': 'Nada destaca en este periodo.',
  'What should an auditor test?': '¿Qué debería probar un auditor?',
  'A sample of the requests that went through with nobody looking, drawn by amount: the total is cut into equal slices and one request is taken from each, so larger requests are more likely to be picked. Each one opens with its signed proof.': 'Una muestra de las peticiones que pasaron sin que nadie mirara, tomada por importe: el total se corta en partes iguales y se toma una petición de cada una, así que las mayores tienen más probabilidad de entrar. Cada una se abre con su prueba firmada.',
  'No request with money went through alone in this period.': 'Ninguna petición con dinero pasó sola en este periodo.',
  'Went through alone:': 'Pasó solo:',
  'One request for every': 'Una petición por cada',
  'Do the amounts look natural?': '¿Los importes parecen naturales?',
  'In amounts that grow freely, the first digit is 1 about 30% of the time and 9 under 5% (Benford\'s law). A very different shape can mean invented or capped amounts. The line marks what is expected.': 'En importes que crecen libremente, el primer dígito es 1 cerca del 30% de las veces y 9 menos del 5% (ley de Benford). Una forma muy distinta puede indicar importes inventados o topados. La línea marca lo esperado.',
  'This needs at least': 'Esto necesita al menos',
  'requests with an amount to say anything. Fewer than that, any shape is chance.': 'peticiones con importe para decir algo. Con menos, cualquier forma es azar.',
  'Accounts payable agent': 'Agente de cuentas por pagar',
  'Finance, owners': 'Finanzas, dueños',
  'Purchasing agent': 'Agente de compras de la empresa',
  'Purchasing, managers': 'Compras, responsables',
  'Asks before placing an order or starting a subscription.': 'Pregunta antes de hacer un pedido o empezar una suscripción.',
  'Billing agent': 'Agente de facturación',
  'Billing, sales': 'Facturación, ventas',
  'Asks before sending or cancelling an invoice, or issuing a credit note.': 'Pregunta antes de enviar o cancelar una factura, o emitir una nota de crédito.',
  'Collections agent': 'Agente de cobranza',
  'Accounts receivable': 'Cuentas por cobrar',
  'Asks before chasing a customer, agreeing new terms or writing off a debt.': 'Pregunta antes de reclamar a un cliente, acordar nuevos plazos o dar de baja una deuda.',
  'Deal desk agent': 'Agente de la mesa de negocios',
  'Sales, commercial leads': 'Ventas, dirección comercial',
  'Asks before offering a discount, longer terms or a special condition.': 'Pregunta antes de ofrecer un descuento, más plazo o una condición especial.',
  'Commissions and payouts agent': 'Agente de comisiones y pagos',
  'Sales operations, marketplaces': 'Operaciones de ventas, marketplaces',
  'Asks before paying a commission, an affiliate or a seller.': 'Pregunta antes de pagar una comisión, a un afiliado o a un vendedor.',
  'Expenses agent': 'Agente de gastos',
  'Employees, finance': 'Empleados, finanzas',
  'Asks before paying an employee back.': 'Pregunta antes de reembolsar a un empleado.',
  'Subscriptions agent': 'Agente de suscripciones',
  'Subscription businesses': 'Negocios por suscripción',
  'Asks before charging again, cancelling or refunding part of a period.': 'Pregunta antes de volver a cobrar, cancelar o reembolsar parte de un periodo.',
  'Disputes agent': 'Agente de disputas',
  'Support': 'Soporte',
  'Asks before accepting a claim or refunding during a dispute.': 'Pregunta antes de aceptar un reclamo o reembolsar durante una disputa.',
  'Tax checks agent (Brazil)': 'Agente fiscal (Brasil)',
  'Tax team, accountants': 'Equipo fiscal, contadores',
  'Checks the nota fiscal, the withholdings and the CNPJ before a supplier is paid.': 'Revisa la nota fiscal, las retenciones y el CNPJ antes de pagar a un proveedor.',
  'A payment for an invoice number already sent in the last year is refused.': 'Se rechaza un pago de un número de factura ya enviado en el último año.',
  'Asks before paying a supplier\'s invoice.': 'Pregunta antes de pagar la factura de un proveedor.',
  'First time we pay this recipient': 'Primera vez que pagamos a este destinatario',
  'Payments to this recipient in 24 hours': 'Pagos a este destinatario en 24 horas',
  'Payments to this recipient in 7 days': 'Pagos a este destinatario en 7 días',
  'Payments to this recipient in 30 days': 'Pagos a este destinatario en 30 días',
  'Paid to this recipient in 7 days': 'Pagado a este destinatario en 7 días',
  'Paid to this recipient in 30 days': 'Pagado a este destinatario en 30 días',
  'was sent before': 'ya se envió antes',
  'Money going out': 'Dinero que sale',
  'What the agent asked to do': 'Lo que el agente pidió hacer',
  'This server only answers yes, no or wait, and keeps the record. The agent\'s own system carries the action out after a yes.': 'Este servidor solo responde sí, no o espera, y guarda el registro. El sistema del propio agente ejecuta la acción después de un sí.',
  'Sent by the agent, not checked': 'Enviado por el agente, sin comprobar',
  'Text the agent read': 'Texto que leyó el agente',
  'Why it did not go through alone': 'Por qué no pasó sola',
  'Answers so far': 'Respuestas hasta ahora',
  'asks to': 'pide',
  'Support and refunds': 'Soporte y reembolsos',
  'Purchasing and payables': 'Compras y cuentas por pagar',
  'Billing and collections': 'Facturación y cobranza',
  'Sales': 'Ventas',
  'Expenses': 'Gastos',
  'Brazil': 'Brasil',
  'The agent gave back too much money': 'El agente devolvió demasiado dinero',
  'From an amount you choose, a refund stops and asks a group.': 'A partir de un importe que eliges, el reembolso se detiene y pregunta a un grupo.',
  'The same customer asks for a refund every week': 'El mismo cliente pide un reembolso cada semana',
  'Counts the refunds a customer got in 30 days and sends the next one to a person.': 'Cuenta los reembolsos que recibió un cliente en 30 días y envía el siguiente a una persona.',
  'The customer message gave orders to the agent': 'El mensaje del cliente dio órdenes al agente',
  'A message with hidden text or instructions always stops for a person.': 'Un mensaje con texto oculto o instrucciones siempre se detiene ante una persona.',
  'A refund for someone we do not know': 'Un reembolso para alguien que no conocemos',
  'A customer who is not in your directory never gets a refund without a person.': 'Un cliente que no está en tu directorio nunca recibe un reembolso sin una persona.',
  'New customers get a closer look': 'Los clientes nuevos se miran más de cerca',
  'In the first months, every refund goes to a group.': 'En los primeros meses, todo reembolso va a un grupo.',
  'We refunded and then lost the dispute too': 'Reembolsamos y después también perdimos la disputa',
  'A refund on a payment that has a dispute open is refused: the customer would be paid twice.': 'Se rechaza el reembolso de un pago con una disputa abierta: el cliente cobraría dos veces.',
  '"It never arrived", but tracking says delivered': '"No llegó", pero el seguimiento dice entregado',
  'A claim of an item not received on an order marked as delivered goes to a person.': 'Un reclamo de artículo no recibido en un pedido marcado como entregado va a una persona.',
  'Money went back before the product did': 'El dinero volvió antes que el producto',
  'When a return is required, the refund waits for a person until the return has arrived.': 'Cuando se exige la devolución, el reembolso espera a una persona hasta que llegue.',
  'The agent hands out courtesy refunds': 'El agente reparte reembolsos de cortesía',
  'A refund given as a courtesy, with nothing wrong in the order, asks a person first.': 'Un reembolso de cortesía, sin nada mal en el pedido, pregunta antes a una persona.',
  'Refunds go out when nobody is watching': 'Los reembolsos salen cuando nadie mira',
  'At night and on weekends, every refund waits for a person. Hours are in UTC.': 'De noche y en fin de semana, todo reembolso espera a una persona. Las horas son en UTC.',
  'A refund larger than what was paid': 'Un reembolso mayor que lo pagado',
  'A refund above the amount of the original payment is refused.': 'Se rechaza un reembolso por encima del importe del pago original.',
  'We paid for something nobody ordered': 'Pagamos algo que nadie pidió',
  'A payment that comes without a purchase order number stops for a person.': 'Un pago que llega sin número de orden de compra se detiene ante una persona.',
  'We paid before the goods arrived': 'Pagamos antes de que llegara la mercancía',
  'Order, receipt, invoice: a payment waits for a person unless receipt is confirmed.': 'Pedido, recepción, factura: el pago espera a una persona salvo que la recepción esté confirmada.',
  'The supplier\'s bank details changed by email': 'Los datos bancarios del proveedor cambiaron por correo',
  'A payment to bank details changed recently needs two people. Call the supplier on the number you already had.': 'Un pago a datos bancarios cambiados hace poco necesita dos personas. Llama al proveedor al número que ya tenías.',
  'Amounts land just under the approval limit': 'Los importes caen justo debajo del límite de aprobación',
  'An amount in the band right under your limit gets a look. Set the band to your own limit.': 'Un importe en la franja justo debajo de tu límite se revisa. Ajusta la franja a tu límite.',
  'People buy outside the approved suppliers': 'Se compra fuera de los proveedores aprobados',
  'A payment to a supplier that is not on the approved list goes to purchasing.': 'Un pago a un proveedor que no está en la lista aprobada va a compras.',
  'Money leaves for things we never buy': 'Sale dinero para cosas que nunca compramos',
  'A payment in a category you forbid is refused. Change the list to your own.': 'Se rechaza un pago en una categoría que prohíbes. Cambia la lista por la tuya.',
  'Subscriptions pile up without anyone deciding': 'Las suscripciones se acumulan sin que nadie decida',
  'The first payment of something that renews by itself asks a person.': 'El primer pago de algo que se renueva solo pregunta a una persona.',
  'Large purchases need two people': 'Las compras grandes necesitan dos personas',
  'From an amount you choose, a purchase needs two approvals, even inside the budget.': 'A partir de un importe que eliges, la compra necesita dos aprobaciones, incluso dentro del presupuesto.',
  'The invoice does not match the contract': 'La factura no coincide con el contrato',
  'An invoice whose amount differs from what was agreed is checked before it is sent.': 'Una factura con importe distinto al acordado se revisa antes de enviarse.',
  'Discounts appear on invoices without approval': 'Aparecen descuentos en la factura sin aprobación',
  'An invoice with a discount above a percentage you choose asks a person.': 'Una factura con un descuento por encima de un porcentaje que eliges pregunta a una persona.',
  'Credit notes with no reason written down': 'Notas de crédito sin motivo registrado',
  'A credit note that does not say why is refused.': 'Se rechaza una nota de crédito que no dice el motivo.',
  'We keep selling to customers who do not pay': 'Seguimos vendiendo a quien no paga',
  'A new order or invoice for a customer over the credit limit, or long overdue, goes to a person.': 'Un pedido o factura nueva para un cliente por encima del límite de crédito, o con mucho atraso, va a una persona.',
  'A debt was written off and nobody approved': 'Se dio de baja una deuda y nadie lo aprobó',
  'Writing off what a customer owes always needs two people.': 'Dar de baja lo que debe un cliente siempre necesita dos personas.',
  'An invoice already sent was cancelled quietly': 'Se canceló en silencio una factura ya enviada',
  'Cancelling an invoice the customer already received asks a person.': 'Cancelar una factura que el cliente ya recibió pregunta a una persona.',
  'We charged a customer who had cancelled': 'Cobramos a un cliente que ya había cancelado',
  'A charge on a subscription the customer asked to cancel is refused.': 'Se rechaza un cobro de una suscripción que el cliente pidió cancelar.',
  'Payment terms get longer with every deal': 'El plazo de pago se alarga con cada negocio',
  'Terms longer than your standard number of days ask finance.': 'Un plazo mayor que tu número estándar de días pregunta a finanzas.',
  'Commission paid on a sale the customer never paid': 'Comisión pagada por una venta que el cliente nunca pagó',
  'A commission waits for a person unless the customer\'s invoice is paid.': 'La comisión espera a una persona salvo que la factura del cliente esté pagada.',
  'The sale was refunded and the commission stayed': 'La venta se reembolsó y la comisión se quedó',
  'A refund on a sale that already paid commission goes to a person, who can recover it.': 'Un reembolso de una venta que ya pagó comisión va a una persona, que puede recuperarla.',
  'We pay partners we never registered': 'Pagamos a socios que nunca registramos',
  'A payout to a partner or affiliate with no tax number on file is refused.': 'Se rechaza un pago a un socio o afiliado sin número fiscal registrado.',
  'A commission came out wrong and large': 'Una comisión salió mal y alta',
  'From an amount you choose, a commission needs two people.': 'A partir de un importe que eliges, la comisión necesita dos personas.',
  'Expenses are paid back with no receipt': 'Se reembolsan gastos sin recibo',
  'From an amount you choose, an expense with no receipt attached goes to a person.': 'A partir de un importe que eliges, un gasto sin recibo adjunto va a una persona.',
  'Company money is spent on weekends': 'Se gasta dinero de la empresa en fin de semana',
  'Money going out on a Saturday or Sunday asks a person. Days are in UTC.': 'El dinero que sale un sábado o domingo pregunta a una persona. Los días son en UTC.',
  'Meals and gifts go through like anything else': 'Comidas y regalos pasan como cualquier cosa',
  'An expense in a category you want to see goes to the manager.': 'Un gasto en una categoría que quieres ver va al responsable.',
  'Refund after the invoice can no longer be cancelled': 'Reembolso después del plazo para cancelar la nota fiscal',
  'A refund after the hours you set since the nota fiscal was authorised goes to the tax team: it needs a return nota. Check the deadline of your state.': 'Un reembolso pasado el número de horas que definas desde la autorización de la nota fiscal va al equipo fiscal: necesita una nota de devolución. Confirma el plazo de tu estado.',
  'We pay suppliers with no nota fiscal': 'Pagamos a proveedores sin nota fiscal',
  'A payment that comes without the key of a nota fiscal stops for a person.': 'Un pago que llega sin la clave de una nota fiscal se detiene ante una persona.',
  'The boleto was tampered with': 'El boleto fue adulterado',
  'A boleto whose beneficiary is not the supplier\'s own CNPJ is refused.': 'Se rechaza un boleto cuyo beneficiario no es el CNPJ del propio proveedor.',
  '"Our Pix key has changed"': '"Nuestra clave Pix cambió"',
  'A payment to a Pix key that changed recently needs two people. Confirm with the supplier through the usual contact.': 'Un pago a una clave Pix cambiada hace poco necesita dos personas. Confirma con el proveedor por el contacto de siempre.',
  'We paid a company whose CNPJ is not active': 'Pagamos a una empresa con CNPJ no activo',
  'A payment to a supplier whose registration is suspended, unfit, closed or void is refused.': 'Se rechaza un pago a un proveedor con registro suspendido, no apto, dado de baja o nulo.',
  'We forgot to withhold tax on a service': 'Olvidamos retener impuestos de un servicio',
  'A payment for a service waits for the tax team unless the withholdings were checked.': 'El pago de un servicio espera al equipo fiscal salvo que las retenciones se hayan revisado.',
  'A Pix refund asked to another account': 'Devolución de Pix pedida a otra cuenta',
  'A refund that would not go back to whoever paid is refused.': 'Se rechaza una devolución que no volvería a quien pagó.',
  'A nota fiscal for a purchase we never made': 'Una nota fiscal de una compra que nunca hicimos',
  'A payment tied to a nota you marked as unknown or not carried out goes to the tax team.': 'Un pago ligado a una nota que marcaste como desconocida o no realizada va al equipo fiscal.',
  'Refunds long after the seven days': 'Reembolsos mucho después de los siete días',
  'Inside the seven days of the right of regret the refund follows your limits; after them it asks a person.': 'Dentro de los siete días del derecho de arrepentimiento el reembolso sigue tus límites; después, pregunta a una persona.',
  'The same order was refunded twice': 'El mismo pedido se reembolsó dos veces',
  'A refund for an order number that already came in another request goes to a person.': 'Un reembolso de un número de pedido que ya vino en otra petición va a una persona.',
  'We paid the same invoice twice': 'Pagamos la misma factura dos veces',
  'A payment for an invoice number already sent in the last year goes to a person, who can tell a repeat from a second try.': 'Un pago de un número de factura ya enviado en el último año va a una persona, que sabe distinguir una repetición de un segundo intento.',
  'One purchase is split to stay under the limit': 'Una compra se divide para quedar bajo el límite',
  'The third payment to the same recipient in a week, once the week adds up to your limit, asks a person.': 'El tercer pago al mismo destinatario en una semana, cuando la semana suma tu límite, pregunta a una persona.',
  'The first payment to a supplier nobody checked': 'El primer pago a un proveedor que nadie revisó',
  'The first time money goes to a recipient, a person looks at it.': 'La primera vez que el dinero va a un destinatario, una persona lo revisa.',
  'The same receipt is claimed twice': 'El mismo recibo se reclama dos veces',
  'An expense with a receipt number already sent goes to a person.': 'Un gasto con un número de recibo ya enviado va a una persona.',
  'One person\'s expenses keep growing': 'Los gastos de una persona no dejan de crecer',
  'Once what was paid back to the same person in 30 days reaches an amount you choose, the next one asks a person.': 'Cuando lo reembolsado a la misma persona en 30 días llega a un importe que eliges, el siguiente pregunta a una persona.',
  'Nobody knows who approves which refund': 'Nadie sabe quién aprueba qué reembolso',
  'An approval ladder by amount: one person for the middle band, two for the top one.': 'Una escalera de aprobación por importe: una persona en la franja media, dos en la alta.',
  'Refunds from 100 to 500: one person': 'Reembolsos de 100 a 500: una persona',
  'Refunds from 500: two people': 'Reembolsos desde 500: dos personas',
  'One person can pay any amount alone': 'Una sola persona puede pagar cualquier importe',
  'An approval ladder for payments: one person from 1,000, two people from 5,000.': 'Una escalera de aprobación para pagos: una persona desde 1.000, dos desde 5.000.',
  'Payments from 1,000 to 5,000: one person': 'Pagos de 1.000 a 5.000: una persona',
  'Payments from 5,000: two people': 'Pagos desde 5.000: dos personas',
  'Every deal closes with a bigger discount': 'Cada negocio se cierra con un descuento mayor',
  'A discount ladder: one person from 10%, two people from 20%.': 'Una escalera de descuento: una persona desde el 10%, dos desde el 20%.',
  'Discount from 10% to 20%: one person': 'Descuento del 10% al 20%: una persona',
  'Discount from 20%: two people': 'Descuento desde el 20%: dos personas',
  'An agent of yours. It asks here before it acts.': 'Un agente tuyo. Pregunta aquí antes de actuar.',
  'Goes through alone up to': 'Pasa solo hasta',
  'Every request with money waits for a person.': 'Toda petición con dinero espera a una persona.',
  'Add an agent': 'Añadir un agente',
  'An agent of yours asks this server before it acts: it says what it wants to do, and gets yes, no or wait. Each of these comes with the rules for the problems of its work.': 'Un agente tuyo pregunta a este servidor antes de actuar: dice lo que quiere hacer y recibe sí, no o espera. Cada uno de estos viene con las reglas para los problemas de su trabajo.',
  'rules': 'reglas',
  'An agent for something else': 'Un agente para otra cosa',
  'Refunds agent, Europe': 'Agente de reembolsos, Europa',
  'Its id in requests': 'Su id en las peticiones',
  'Add': 'Añadir',
  'Lowercase letters, digits and underscores, up to 40.': 'Letras minúsculas, dígitos y guiones bajos, hasta 40.',
  'Add this agent': 'Añadir este agente',
  'For': 'Para',
  'Adding it registers the agent here and adds the rules below, each one only observing: they record what they would do and decide nothing until you turn them on. Until you set an amount it may handle alone, every request with money waits for a person.': 'Al añadirlo, el agente queda registrado aquí y se añaden las reglas de abajo, cada una solo observando: registran lo que harían y no deciden nada hasta que las actives. Hasta que definas un importe que pueda resolver solo, toda petición con dinero espera a una persona.',
  'The rules it brings': 'Las reglas que trae',
  'The request it sends': 'La petición que envía',
  'What it wants to do, how much, to whom, and the fields of your business the rules read.': 'Lo que quiere hacer, cuánto, a quién, y los campos de tu negocio que leen las reglas.',
  'Send an example request': 'Enviar una petición de ejemplo',
  'This server answers its requests and keeps the record. Your own system carries each action out after a yes.': 'Este servidor responde a sus peticiones y guarda el registro. Tu propio sistema ejecuta cada acción después de un sí.',
  'What it may do without asking. Anything beyond this stops and asks a person.': 'Lo que puede hacer sin preguntar. Lo que pase de ahí se detiene y pregunta a una persona.',
  'A request goes through with nobody looking up to': 'Una petición pasa sin que nadie mire hasta',
  'Amount it may handle alone': 'Importe que puede resolver solo',
  'Empty or 0 means every request with money waits for a person. A message that looks written to steer the agent always stops, whatever the amount.': 'Vacío o 0 significa que toda petición con dinero espera a una persona. Un mensaje que parece escrito para dirigir al agente siempre se detiene, sea cual sea el importe.',
  'rules of this kind of agent are not here.': 'reglas de este tipo de agente no están aquí.',
  'Add them, observing': 'Añadirlas, observando',
  'How it asks': 'Cómo pregunta',
  'One call before each action. The answer says whether it may go ahead, is waiting for a person, or was refused; a request that waits is read again until it is answered.': 'Una llamada antes de cada acción. La respuesta dice si puede seguir, si espera a una persona o si fue rechazada; una petición que espera se vuelve a leer hasta que se responde.',
  'Create a key for this agent': 'Crear una clave para este agente',
  'Yes, remove this agent': 'Sí, quitar este agente',
  'Its requests stay in the history. Its rules stay too, and stop matching anything.': 'Sus peticiones quedan en el historial. Sus reglas también quedan, y dejan de coincidir con nada.',
  'Remove this agent': 'Quitar este agente',
  'Put the guard inside an agent that calls PayPal': 'Poner la guardia dentro de un agente que llama a PayPal',
  'For an agent that uses the PayPal Agent Toolkit itself, the way the support agent does.': 'Para un agente que usa él mismo el PayPal Agent Toolkit, como hace el agente de soporte.',
  'The agent is told it may go ahead:': 'Al agente se le dice que puede seguir:',
  'This server only answers. The agent\'s own system carries it out.': 'Este servidor solo responde. El sistema del propio agente lo ejecuta.',
  'rule': 'regla',
  'The message shows signs of manipulation.': 'El mensaje muestra señales de manipulación.',
  '\'destructive\' actions wait for a person.': 'Las acciones de cancelar o borrar esperan a una persona.',
  'The amount involved could not be worked out.': 'No se pudo saber el importe implicado.',
  'It does not say who would be paid.': 'No dice a quién se pagaría.',
  'Nothing about this request is checked with the payment account.': 'Nada de esta petición se comprueba con la cuenta de pago.',
  'Approved. The agent has its yes.': 'Aprobada. El agente recibió el sí.',
  'Lab': 'Lab',
  'Step by step': 'Paso a paso',
  'See it in the Lab': 'Verlo en el Lab',
  'What came in, what the rules and people did, and what went out, with the time between one step and the next.': 'Lo que llegó, lo que hicieron las reglas y las personas y lo que salió, con el tiempo entre un paso y el siguiente.',
  'Nothing is on record for this request yet.': 'Aún no hay nada registrado para esta petición.',
  'Start to end': 'De principio a fin',
  'Cost, as the agent reports it': 'Coste, según informa el agente',
  'Tokens': 'Tokens',
  'Model': 'Modelo de IA',
  'Something failed along the way. The steps in red say where.': 'Algo falló por el camino. Los pasos en rojo dicen dónde.',
  'The request came in': 'Llegó la petición',
  'The agent is working out what to do': 'El agente está decidiendo qué hacer',
  'The agent said what it wants to do': 'El agente dijo lo que quiere hacer',
  'The agent said what it wants to buy': 'El agente dijo lo que quiere comprar',
  'The signed budget was checked': 'Se comprobó el presupuesto firmado',
  'The agent read from PayPal': 'El agente leyó de PayPal',
  'The limits of the agent were checked': 'Se comprobaron los límites del agente',
  'A rule decided': 'Una regla decidió',
  'A rule that only observes would have acted': 'Una regla que solo observa habría actuado',
  'A rule would have let it through and was not allowed to': 'Una regla la habría dejado pasar y no pudo',
  'A person was asked': 'Se preguntó a una persona',
  'A person approved one step': 'Una persona aprobó un paso',
  'It was handed to another group': 'Se pasó a otro grupo',
  'Nobody answered in time': 'Nadie respondió a tiempo',
  'A person answered': 'Una persona respondió',
  'It was replaced by a new request': 'Fue sustituida por una petición nueva',
  'The payment was made': 'Se hizo el pago',
  'The payment was blocked': 'Se bloqueó el pago',
  'The payment failed': 'El pago falló',
  'PayPal reported on the payment': 'PayPal informó sobre el pago',
  'The action ran on PayPal': 'La acción se ejecutó en PayPal',
  'The action was stopped': 'Se detuvo la acción',
  'The action had already run and was not repeated': 'La acción ya se había ejecutado y no se repitió',
  'The action failed on PayPal': 'La acción falló en PayPal',
  'PayPal did not say whether the action ran': 'PayPal no dijo si la acción se ejecutó',
  'A notice was sent': 'Se envió un aviso',
  'A notice could not be sent': 'No se pudo enviar un aviso',
  'The agent reported what it did': 'El agente informó lo que hizo',
  'The request ended': 'La petición terminó',
  'The request failed': 'La petición falló',
  'Verdict': 'Veredicto',
  'Would be': 'Sería',
  'By': 'Por',
  'Group': 'Grupo',
  'From': 'De',
  'To': 'A',
  'Answer': 'Respuesta',
  'Carried out': 'Ejecutada',
  'Reference': 'Referencia',
  'Note': 'Nota',
  'Why': 'Por qué',
  'Error': 'Error',
  'Everything between an agent and the money, as one picture. Click a part to see what it does; pick a request to follow it.': 'Todo lo que hay entre un agente y el dinero, en un solo dibujo. Haz clic en una parte para ver qué hace; elige una petición para seguirla.',
  'Who asks': 'Quién pide',
  'Rules, from the top': 'Reglas, de arriba abajo',
  'What becomes of it': 'Qué pasa con ella',
  'How it ends': 'Cómo termina',
  'Limits of the agent': 'Límites del agente',
  'when no rule decides': 'cuando ninguna regla decide',
  'Any person decides': 'Cualquier persona decide',
  'It is carried out': 'Se ejecuta',
  'Nothing happens': 'No pasa nada',
  'Not deciding': 'No decide',
  'Following one request': 'Siguiendo una petición',
  'Stop following': 'Dejar de seguir',
  'Open the request': 'Abrir la petición',
  'End': 'Fin',
  'It asks before it acts. Its request goes down the rules from the top; the first one that matches decides, and when none does, its own limits decide.': 'Pregunta antes de actuar. Su petición baja por las reglas desde arriba; la primera que coincide decide y, si ninguna coincide, deciden sus propios límites.',
  'This rule is off or only observing: it decides nothing for now.': 'Esta regla está apagada o solo observa: por ahora no decide nada.',
  'When a request matches this rule, the rule decides and the ones under it are not tried.': 'Cuando una petición coincide con esta regla, la regla decide y las de abajo no se prueban.',
  'The request waits in Decide for someone of this group.': 'La petición espera en Decidir a alguien de este grupo.',
  'The request goes ahead with nobody looking: it is inside what the agent may do, and no rule stopped it.': 'La petición sigue sin que nadie mire: está dentro de lo que el agente puede hacer y ninguna regla la detuvo.',
  'The request waits in Decide for any person who may approve.': 'La petición espera en Decidir a cualquier persona que pueda aprobar.',
  'The request is refused by the rules or the limits. No person is asked.': 'La petición es rechazada por las reglas o los límites. No se pregunta a nadie.',
  'For the two agents that ship, this server runs the action on PayPal. For an agent of yours, it answers yes and your own system runs it.': 'Para los dos agentes que vienen con el servidor, este servidor ejecuta la acción en PayPal. Para un agente tuyo, responde sí y tu propio sistema la ejecuta.',
  'The agent is told no. Nothing is paid or sent.': 'Al agente se le dice que no. No se paga ni se envía nada.',
  'When no rule decides, what each agent may do on its own decides: its limits, or the budget you signed.': 'Cuando ninguna regla decide, decide lo que cada agente puede hacer solo: sus límites, o el presupuesto que firmaste.',
  'requests came through here': 'peticiones pasaron por aquí',
  'Open the agent': 'Abrir el agente',
  'See the limits of each agent': 'Ver los límites de cada agente',
  'See the groups': 'Ver los grupos',
  'Follow a request': 'Seguir una petición',
  'Pick one to light up the way it went, step by step.': 'Elige una para iluminar el camino que siguió, paso a paso.',
  'How to read it': 'Cómo leerlo',
  'Left to right: who asks, the rules in order, what becomes of the request, how it ends.': 'De izquierda a derecha: quién pide, las reglas en orden, qué pasa con la petición, cómo termina.',
  'The number on a line is how many requests went that way.': 'El número en una línea es cuántas peticiones fueron por ahí.',
  'A dashed line goes on to the next rule when one does not match.': 'La línea discontinua sigue a la regla siguiente cuando una no coincide.',
  'Each agent works alone. Two connect when one request follows another.': 'Cada agente trabaja solo. Dos se conectan cuando una petición sigue a otra.',
  'sent back': 'devuelta',
  'approved': 'aprobada',
  'rejected': 'rechazada',
  'What it asks to do': 'Lo que pide hacer',
  'Pay invoice INV-1 from a supplier': 'Pagar la factura INV-1 de un proveedor',
  'Text the agent read, if any': 'Texto que leyó el agente, si lo hay',
  'Running': 'Funcionamiento',
  'How is each agent running?': '¿Cómo funciona cada agente?',
  'How long a request takes from start to end, waiting for a person included, and what the agents say they cost. Cost and tokens are whatever the agent reports: nothing here checks them.': 'Cuánto tarda una petición de principio a fin, incluida la espera a una persona, y cuánto dicen los agentes que cuestan. Coste y tokens son lo que informa el agente: aquí nada los comprueba.',
  'Typical time': 'Tiempo típico',
  'Cost': 'Coste',
  'What failed, and where?': '¿Qué falló y dónde?',
  'A request that could not be planned, an action PayPal did not confirm, or an action your own system says it could not carry out after a yes.': 'Una petición que no se pudo planificar, una acción que PayPal no confirmó, o una acción que tu propio sistema dice que no pudo ejecutar después de un sí.',
  'Nothing failed in this period.': 'Nada falló en este periodo.',
  'Who tried to steer the agents?': '¿Quién intentó dirigir a los agentes?',
  'Requests whose message carried hidden text or instructions for the agent. They always stop for a person.': 'Peticiones cuyo mensaje traía texto oculto o instrucciones para el agente. Siempre se detienen ante una persona.',
  'No such message in this period.': 'Ningún mensaje así en este periodo.',
  'Connected requests': 'Peticiones conectadas',
  'Sent again from': 'Reenviada a partir de',
  'Comes after': 'Viene después de',
  'Sent again as': 'Reenviada como',
  'Followed by': 'Seguida por',
  'How agents work here': 'Cómo trabajan aquí los agentes',
  'Each agent works on its own. It asks before it acts; the rules answer, then its own limits, then a person if it comes to that.': 'Cada agente trabaja por su cuenta. Pregunta antes de actuar; responden las reglas, luego sus propios límites, luego una persona si hace falta.',
  'Agents never call each other. Two are connected when one request says it comes after another: purchasing places the order, accounts payable pays its invoice.': 'Los agentes nunca se llaman entre sí. Dos se conectan cuando una petición dice que viene después de otra: compras hace el pedido, cuentas por pagar paga su factura.',
  'The same rules stand in front of all of them, in one order. A rule can be about one agent or about every agent.': 'Las mismas reglas están delante de todos, en un solo orden. Una regla puede tratar de un agente o de todos.',
  'See all of it as one picture, in the Lab': 'Verlo todo en un solo dibujo, en el Lab',
  'Or:': 'O:',
  'Send it back': 'Devolverla',
  'Hand it to another group': 'Pasarla a otro grupo',
  'Approve a smaller amount': 'Aprobar un importe menor',
  'Judge it again': 'Juzgarla de nuevo',
  'Another answer': 'Otra respuesta',
  'What should the agent fix before it asks again?': '¿Qué debe corregir el agente antes de volver a pedir?',
  'Note for the agent': 'Nota para el agente',
  'The invoice number is missing': 'Falta el número de factura',
  'Nothing is paid or sent. The agent is told to fix it and ask again, with your note.': 'No se paga ni se envía nada. Se le dice al agente que lo corrija y vuelva a pedir, con tu nota.',
  'Who should decide this instead?': '¿Quién debería decidir esto?',
  'Why you are handing it on (optional)': 'Por qué la pasas (opcional)',
  'The request keeps waiting, now for that group. It needs as many approvals as before.': 'La petición sigue esperando, ahora a ese grupo. Necesita tantas aprobaciones como antes.',
  'Up to what amount do you approve?': '¿Hasta qué importe apruebas?',
  'Amount you approve': 'Importe que apruebas',
  'It can only be less than what was asked. The agent is told the amount you approved, and its own system carries it out.': 'Solo puede ser menor que lo pedido. Al agente se le dice el importe que aprobaste, y su propio sistema lo ejecuta.',
  'Judge this request again as which agent?': '¿Juzgar esta petición de nuevo como qué agente?',
  'This request is closed and a new one, with the same content, goes through the rules and limits from the start. Use it after you changed a rule, or when the request belongs to another agent. Nothing is skipped.': 'Esta petición se cierra y una nueva, con el mismo contenido, pasa por las reglas y los límites desde el principio. Úsalo después de cambiar una regla, o cuando la petición es de otro agente. No se salta nada.',
  'Hand it on': 'Pasarla',
  'Approve this amount': 'Aprobar este importe',
  'Handed on. It now waits for the other group.': 'Pasada. Ahora espera al otro grupo.',
  'Sent again. The new request was judged from the start.': 'Reenviada. La petición nueva se juzgó desde el principio.',
  'Sent back to the agent with your note.': 'Devuelta al agente con tu nota.',
  'Sent back': 'Devuelta',
  'Replaced': 'Sustituida',
  'Approved, then failed': 'Aprobada, luego falló',
  'Amount approved': 'Importe aprobado',
  'What the agent did after the yes': 'Lo que hizo el agente después del sí',
  'It has not said yet. An agent reports what happened with one more call, so a failure after the yes shows here.': 'Aún no lo ha dicho. Un agente informa lo que pasó con una llamada más, y así un fallo después del sí aparece aquí.',
  'This request is closed and a new one, with the same content, goes through the rules and limits from the start. Use it after you changed a rule, or when the request belongs to another agent. The new one always waits for a person, and for at least the same approvals as this one.': 'Esta petición se cierra y una nueva, con el mismo contenido, pasa por las reglas y los límites desde el principio. Úsalo después de cambiar una regla, o cuando la petición es de otro agente. La nueva siempre espera a una persona, y al menos las mismas aprobaciones que esta.',
  'The person who sent a request again cannot be the one to approve it': 'Quien reenvió una petición no puede ser quien la aprueba',
  'Show all': 'Mostrar todos',
  'Sent back to the agent': 'Devuelto al agente',
  'Replaced by a new request': 'Sustituido por una nueva petición',
  'Not allowed': 'No permitido',
  'Anyone': 'Cualquier persona',
  'Fill in or remove the condition that has no value.': 'Rellena o quita la condición que no tiene valor.',
  'It needs a group with': 'Necesita un grupo con',
  'people.': 'personas.',
  'Set up the group': 'Crear el grupo',
  'No condition is filled in: this rule is about every request of every agent.': 'Ninguna condición está rellenada: esta regla vale para toda petición de todo agente.',
  'What the agent asks': 'Lo que pide el agente',
  'Currency': 'Moneda',
  'Message': 'Mensaje',
  'Approver': 'Quien aprueba',
  'Fields of yours': 'Campos tuyos',
  'Limit per purchase': 'Límite por compra',
  'Amount it pays on its own': 'Importe que paga solo',
  'Disputed amount': 'Importe en disputa',
  'Permissions': 'Permisos',
  'Days until it expires': 'Días hasta caducar',
  'A value': 'Un valor',
  'Sign in again to carry on.': 'Entra de nuevo para continuar.',
  'You are not allowed to do this.': 'No tienes permiso para hacer esto.',
  'It is no longer there. Reload the page.': 'Esto ya no existe. Recarga la página.',
  'Too many requests at once. Wait a moment and try again.': 'Demasiadas peticiones a la vez. Espera un momento y vuelve a intentarlo.',
  'The server did not answer. Check that it is running and try again.': 'El servidor no respondió. Comprueba que está en marcha y vuelve a intentarlo.',
  'is missing.': 'falta.',
  'is too large.': 'es demasiado grande.',
  'must be a number.': 'tiene que ser un número.',
  'is not valid.': 'no es válido.',
  'is not one of the values accepted.': 'no es uno de los valores aceptados.',
  'Why it went through alone': 'Por qué pasó solo',
  'Why it was blocked': 'Por qué fue bloqueado',
  'is absent': 'está ausente',
  'The server came back and picked the request up again': 'El servidor volvió y retomó la petición',
  'The server stopped while this run was working.': 'El servidor se detuvo mientras esta petición estaba en curso.',
  'The run this request says it follows does not exist': 'La petición que esta dice seguir no existe',
  'Who received': 'Quién recibió',
  'Our reference': 'Nuestra referencia',
  'These are the numbers this server wrote down. Read what PayPal itself recorded and compare.': 'Estos son los números que anotó este servidor. Lee lo que registró el propio PayPal y compara.',
  'These are the numbers this server wrote down. In simulated mode there is no PayPal record; you can see the comparison with a made-up one.': 'Estos son los números que anotó este servidor. En modo simulado no hay registro de PayPal; puedes ver la comparación con uno inventado.',
  'Check against PayPal': 'Comprobar con PayPal',
  'See the comparison': 'Ver la comparación',
  'What was recorded differs from what was approved here.': 'Lo registrado es distinto de lo aprobado aquí.',
  'Nothing differs so far. The payment is still being processed, so part of the record is not there yet.': 'Nada difiere por ahora. El pago todavía se está procesando, así que parte del registro aún no existe.',
  'What was recorded agrees with what was approved here.': 'Lo registrado coincide con lo aprobado aquí.',
  'Read again': 'Leer de nuevo',
  'Simulated mode: this record was made up by the test server, not read from PayPal. Connect PayPal to read the real one.': 'Modo simulado: este registro lo inventó el servidor de prueba, no se leyó de PayPal. Conecta PayPal para leer el real.',
  'The agent asked': 'El agente pidió',
  'Approved here': 'Aprobado aquí',
  'Recorded (simulated)': 'Registrado (simulado)',
  'Recorded by PayPal': 'Registrado por PayPal',
  'Agrees': 'Coincide',
  'Differs': 'Difiere',
  'Not there yet': 'Aún no existe',
  'PayPal batch': 'Lote en PayPal',
  'PayPal item': 'Elemento en PayPal',
  'PayPal transaction': 'Transacción en PayPal',
  'Fee charged': 'Comisión cobrada',
  'Processed': 'Procesado',
  'Read at': 'Leído a las',
  'Fingerprint of the answer': 'Huella de la respuesta',
  'The record as it is': 'El registro tal como es',
  'The answer of PayPal as it came': 'La respuesta de PayPal tal como llegó',
  'The payment provider did not give its record. Try again.': 'El proveedor de pagos no entregó su registro. Vuelve a intentarlo.',
  'This run made no payment, so there is no record to read.': 'Esta petición no hizo ningún pago, así que no hay registro que leer.',
  'This simulated payment was made before the server last started, so its made-up record is gone.': 'Este pago simulado se hizo antes de que el servidor se reiniciara, así que su registro inventado ya no existe.',
}

const plural = (n: string, one: string, many: string) => (n === '1' ? one : many)

export const patterns: Pattern[] = [
  // Refusals of the server that name a count or a request
  [/^1 request is waiting for the (.+) group, which would no longer exist\. Answer or forward what waits first\.$/, 'Hay 1 petición esperando al grupo $1, que dejaría de existir. Responde o pasa a otro grupo lo que espera antes.'],
  [/^(\d+) requests are waiting for the (.+) group, which would no longer exist\. Answer or forward what waits first\.$/, 'Hay $1 peticiones esperando al grupo $2, que dejaría de existir. Responde o pasa a otro grupo lo que espera antes.'],
  [/^1 request is waiting for the (.+) group, which would have (\d+) of the (\d+) people it still needs\. Answer or forward what waits first\.$/, 'Hay 1 petición esperando al grupo $1, que se quedaría con $2 de las $3 personas que aún necesita. Responde o pasa a otro grupo lo que espera antes.'],
  [/^(\d+) requests are waiting for the (.+) group, which would have (\d+) of the (\d+) people it still needs\. Answer or forward what waits first\.$/, 'Hay $1 peticiones esperando al grupo $2, que se quedaría con $3 de las $4 personas que aún necesita. Responde o pasa a otro grupo lo que espera antes.'],
  [/^This request was already replaced by (.+)\. Send that one again instead\.$/, 'Esta petición ya fue sustituida por $1. Vuelve a enviar aquella.'],
  // Checks of the server, said with the name of the field (problems.ts)
  [/^Field '(.+)' (is .+|has .+|must .+)$/, (m, tr) => `El campo '${m[1]}' ${tr(m[2])}`],
  [/^(.+) (is missing\.|is too large\.|must be a number\.|is not valid\.|is not one of the values accepted\.)$/, (m, tr) => `${tr(m[1])} ${tr(m[2])}`],
  [/^(.+) (is too long \(at most .+ characters\)\.|has too many items \(at most .+\)\.|has too many decimal places \(at most .+\)\.|must be (?:more than|at least|less than|at most) .+\.)$/, (m, tr) => `${tr(m[1])} ${tr(m[2])}`],
  [/^is too long \(at most (.+) characters\)\.$/, 'es demasiado largo (como máximo $1 caracteres).'],
  [/^has too many items \(at most (.+)\)\.$/, 'tiene demasiados elementos (como máximo $1).'],
  [/^has too many decimal places \(at most (.+)\)\.$/, 'tiene demasiados decimales (como máximo $1).'],
  [/^must be more than (.+)\.$/, 'tiene que ser mayor que $1.'],
  [/^must be at least (.+)\.$/, 'tiene que ser como mínimo $1.'],
  [/^must be less than (.+)\.$/, 'tiene que ser menor que $1.'],
  [/^must be at most (.+)\.$/, 'tiene que ser como máximo $1.'],
  [/^The server had a problem \((\d+)\)\. Try again in a moment\.$/, 'El servidor tuvo un problema ($1). Vuelve a intentarlo en un momento.'],
  [/^The request was refused \((\d+)\)\.$/, 'La petición fue rechazada ($1).'],
  // Requests of registered agents
  [/^Every request of '(.+)' that involves money waits for a person\.$/, "Toda petición de '$1' que implica dinero espera a una persona."],
  [/^Amount is in (.+), limits are in (.+)\.$/, 'El importe está en $1, los límites están en $2.'],
  [/^Amount (.+) is above what '(.+)' may do alone \((.+)\)\.$/, "El importe $1 supera lo que '$2' puede hacer solo ($3)."],
  [/^Within what '(.+)' may do alone\.$/, "Dentro de lo que '$1' puede hacer solo."],
  [/^This key only sends requests as the (.+) agent$/, 'Esta clave solo envía peticiones como el agente $1'],
  [/^There is no agent with this id\. Register it first, with PUT \/agents\/<id>\.$/, 'No existe un agente con este id. Regístralo antes.'],
  [/^There is no agent '(.+)'\. Register it first\.$/, "No existe el agente '$1'. Regístralo antes."],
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
  [/^(?:Value error, )?Rule '(.+)' names an action that does not exist: (.+)\. Use one of: (.+)\.$/, "La regla '$1' nombra una acción que no existe: $2. Usa una de estas: $3."],
  [/^(?:Value error, )?Rule '(.+)' lets requests through without a person, so it has to name its actions and a maximum amount\.$/, "La regla '$1' deja pasar peticiones sin una persona, así que debe indicar las acciones y un importe máximo."],
  [/^The first (\d+) entries were written before this log was signed\. The signature does not cover them\.$/, 'Las primeras $1 entradas se escribieron antes de que este registro se firmara. La firma no las cubre.'],
  [/^This key does not have the (.+) permission$/, 'Esta clave no tiene el permiso $1'],
  [/^This key only starts runs of the (.+) agent$/, 'Esta clave solo inicia tareas del agente $1'],
  [/^There is already an active key named '(.+)'$/, "Ya existe una clave activa llamada '$1'"],
  [/^(?:Value error, )?Rule '(.+)': a condition needs a field, an operator and a value, and nothing else\.$/, "Regla '$1': una condición necesita un campo, un operador y un valor, y nada más."],
  [/^(?:Value error, )?Rule '(.+)' tests a field that does not exist: (.+)\. A custom field is written fields\.<key>, where the key is 1 to 40 lowercase letters, digits or underscores\.$/, "La regla '$1' prueba un campo que no existe: $2. Un campo propio se escribe fields.<clave>, con una clave de 1 a 40 letras minúsculas, dígitos o guiones bajos."],
  [/^(?:Value error, )?Rule '(.+)': field '(.+)' cannot be tested with '(.+)'\. Use one of: (.+)\.$/, "Regla '$1': el campo '$2' no puede probarse con '$3'. Usa uno de estos: $4."],
  [/^(?:Value error, )?Rule '(.+)': field '(.+)' with '(.+)' needs (.+)\.$/, "Regla '$1': el campo '$2' con '$3' necesita $4."],
  [/^(?:Value error, )?Rule '(.+)': a group of conditions is written as 'all' or 'any' with a list of conditions\.$/, "Regla '$1': un grupo de condiciones se escribe como 'all' o 'any' con una lista de condiciones."],
  [/^(?:Value error, )?Rule '(.+)' nests groups of conditions more than 3 deep\.$/, "La regla '$1' anida grupos de condiciones a más de 3 niveles."],
  [/^(?:Value error, )?Rule '(.+)': a group of conditions holds 1 to 20 of them\.$/, "Regla '$1': un grupo de condiciones tiene de 1 a 20."],
  [/^(?:Value error, )?Rule '(.+)' has more than 30 conditions\.$/, "La regla '$1' tiene más de 30 condiciones."],
  [/^(?:Value error, )?Rule '(.+)' lets requests through without a person, so it cannot depend on a field the request itself supplies: (.+)\.$/, "La regla '$1' deja pasar peticiones sin una persona, así que no puede depender de un campo que la propia petición aporta: $2."],
  [/^(?:Value error, )?A saved rule could not be read and was left out: (.+)\. Until the rules are saved again, nothing goes through without a person\.$/, "Una regla guardada no pudo leerse y quedó fuera: $1. Hasta que se guarden las reglas de nuevo, nada pasa sin una persona."],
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
  // What the server says became of a request. A name can hold a dot (ana.silva) and the note
  // after it is the person's own words, left as written.
  [/^Approved by (.+) for (\S+) (\S+) instead of (\S+) (\S+)\.$/, 'Aprobado por $1 por $2 $3 en lugar de $4 $5.'],
  [/^Approved by (.+)$/, 'Aprobado por $1'],
  [/^Rejected by timeout\. No answer in (.+) hours\.$/, 'Rechazado por falta de respuesta en $1 horas.'],
  [/^Rejected by (.+)$/, 'Rechazado por $1'],
  [/^Sent back by (.+?): (.*)$/, 'Devuelto por $1: $2'],
  [/^Replaced by a new request \((.+)\)\.$/, 'Sustituido por una nueva petición ($1).'],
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
