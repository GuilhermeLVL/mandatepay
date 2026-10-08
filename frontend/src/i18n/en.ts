// What the screens say, in English. One name per thing (docs/audit/04-decisoes.md): a request,
// a budget, Rejected for a person's no and Blocked for the rules', "Waiting for you".
// A key that ends in `.one` has a twin that ends in `.other` (see `tn`).
export const en = {
  // Words used everywhere
  'common.loading': 'Loading',
  'common.loadFailed': 'This could not be loaded',
  'common.retry': 'Try again',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.back': 'Back',
  'common.save': 'Save',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.copyFailed': 'Could not copy. Select the text and copy it by hand.',
  'common.undo': 'Undo',
  'common.whatIsThis': 'What is this?',
  'common.typeToConfirm': 'Type "{word}" to confirm',
  'common.optional': 'optional',

  // The frame around every screen
  'shell.skip': 'Skip to the content',
  'shell.home': 'Payleash, back to the start page',
  'shell.sections': 'Sections',
  'shell.more': 'More',
  'nav.decide': 'Decide',
  'nav.history': 'History',
  'nav.rules': 'Rules',
  'nav.agents': 'Agents',
  'nav.settings': 'Connections',
  'nav.guide': 'Guide',
  'nav.waiting.one': '{count} request waiting for you',
  'nav.waiting.other': '{count} requests waiting for you',
  'shell.language': 'Language',
  'shell.signedInAs': 'Signed in as {name}',
  'shell.signOut': 'Sign out',
  'shell.live.lost': 'Lost the live connection. What you see may be out of date. Retrying.',

  // Where an approved request ends up
  'world.simulated': 'Simulated',
  'world.sandbox': 'PayPal Sandbox',
  'world.simulated.hint': 'No money moves. Payments are made up by this server.',
  'world.sandbox.hint': "Approved payments go through PayPal's test environment, with test money.",

  // A server that asks who you are
  'signIn.title': 'This server asks for a personal code',
  'signIn.lead':
    'Nothing is shown and nothing can be started without one. Whoever runs the server hands the codes out.',
  'signIn.code': 'Approver code',
  'signIn.submit': 'Sign in',

  // The start page
  'landing.enter': 'Open the console',

  // A request in a list
  'request.from': 'from {agent}',
  'request.to': 'to {party}',

  // Decide
  'decide.title': 'Decide',
  'decide.empty.title': "You're all caught up",
  'decide.empty.body': 'Nothing is waiting for a decision. A request that stops will show up here on its own.',

  // History
  'history.title': 'History',
  'history.lead': 'Every request an agent made, and what became of it.',
  'history.empty.title': 'No requests yet',
  'history.empty.body': 'Once an agent asks for something, it is listed here with what the rules made of it.',

  'rules.title': 'Rules',
  'agents.title': 'Agents',
  'settings.title': 'Connections',
  'guide.title': 'Guide',

  // Deciding
  'decide.asks': 'asks to',
  'decide.wants.support': 'The support agent wants to',
  'decide.wants.buyer': 'The buying agent wants to buy',
  'decide.step': 'approval {now} of {of}',
  'decide.to': 'to',
  'decide.why': 'Why it stopped',
  'decide.duplicate.before': 'The same amount was already approved before,',
  'decide.duplicate.check': 'Check that it is not a duplicate.',
  'decide.more': 'Show {count} more',
  'decide.turn': 'This step is for the group',
  'decide.record': 'Everything on record',
  'decide.record.lead':
    'The limits, what PayPal says, earlier requests and the text the agent read.',
  'decide.count.only': 'One request is waiting for your answer',
  'decide.count.at': '{at} of {of}',
  'decide.count.waiting': 'requests waiting for your answer',
  'decide.previous': 'Previous request (K)',
  'decide.next': 'Next request (J)',
  'decide.rest': 'Next in line',
  'decide.due': 'PayPal\'s deadline to answer: {date}',
  'decide.others': 'Waiting on others',
  'decide.others.lead':
    'These steps belong to a group you are not in. You can read them, not answer them.',
  'decide.keys':
    'Keys: J and K move through the list. A and R open the answer; nothing is sent until you confirm.',
  'decide.ttl.one': 'A request nobody answers in {count} hour is refused.',
  'decide.ttl.other': 'A request nobody answers in {count} hours is refused.',
  'decide.suggestion': 'A rule your own answers point to',
  'decide.suggestion.apply': 'Make it a rule',
  'decide.suggestion.done': 'The rule was saved',
  'decide.empty.example': 'Run an example',
  'decide.said.approved': 'Approved. It is running now.',
  'decide.said.approved.request': 'Approved. The agent has its yes.',
  'decide.said.recorded':
    'Your approval is recorded. It still needs another approval before it runs.',
  'decide.said.rejected': 'Rejected. Nothing was paid or sent.',
  'decide.said.returned': 'Sent back to the agent with your note.',
  'decide.said.forwarded': 'Handed on. It now waits for the other group.',
  'decide.said.less': 'Approved for a smaller amount. The agent is told how much.',
  'decide.said.again': 'Sent again. The new request was judged from the start.',
  'decide.said.see': 'See it and the proof',

  // The answer
  'answer.as': 'Answering as',
  'answer.approve': 'Approve',
  'answer.approve.payment': 'Approve payment',
  'answer.reject': 'Reject',
  'answer.reject.payment': 'Reject payment',
  'answer.next': 'You confirm in the next step.',
  'answer.return': 'Send it back',
  'answer.forward': 'Hand it to another group',
  'answer.less': 'Approve a smaller amount',
  'answer.again': 'Judge it again',
  'answer.approve.confirm': 'Confirm the approval',
  'answer.approve.if': 'If you approve',
  'answer.approve.yes': 'Yes, approve',
  'answer.effect.request': 'The agent is told it may go ahead: {what}{amount}{to}.',
  'answer.effect.support': 'The agent goes ahead on PayPal: {what}{amount}{to}.',
  'answer.effect.buyer': '{amount} is paid through PayPal: {what}{to}.',
  'answer.effect.to': ', to {party}',
  'answer.world.outside': 'This server only answers. The agent\'s own system carries it out.',
  'answer.world.sandbox': 'PayPal Sandbox: real API calls, test money.',
  'answer.world.simulated': 'Simulated: nothing leaves this server.',
  'answer.irreversible': 'It cannot be undone from here.',
  'answer.reject.confirm': 'Confirm the rejection',
  'answer.reject.why': 'Why are you rejecting it?',
  'answer.reject.reason': 'Reason for rejecting',
  'answer.reject.own': 'Or write your own',
  'answer.reject.effect': 'Nothing will be paid or sent. The agent is told no.',
  'answer.reject.yes': 'Yes, reject',
  'answer.reason.contradicts': 'The record contradicts the request',
  'answer.reason.manipulated': 'The message looks manipulated',
  'answer.reason.tooHigh': 'The amount is too high',
  'answer.reason.duplicate': 'It looks like a duplicate',
  'answer.reason.budget': 'It goes over the budget',
  'answer.reason.info': 'Not enough information',
  'answer.return.what': 'What should the agent fix before it asks again?',
  'answer.return.example': 'The invoice number is missing',
  'answer.return.effect':
    'Nothing is paid or sent. The agent is told to fix it and ask again, with your note.',
  'answer.forward.who': 'Who should decide this instead?',
  'answer.forward.note': 'Why you are handing it on',
  'answer.forward.effect':
    'The request keeps waiting, now for that group. It needs as many approvals as before.',
  'answer.forward.yes': 'Hand it on',
  'answer.less.upTo': 'Up to what amount do you approve? ({currency})',
  'answer.less.effect':
    'It can only be less than what was asked. The agent is told the amount you approved, and its own system carries it out.',
  'answer.less.invalid': 'Type an amount above zero and no more than {amount}.',
  'answer.less.yes': 'Approve this amount',
  'answer.again.as': 'Judge this request again as which agent?',
  'answer.again.effect':
    'This request is closed and a new one, with the same content, goes through the rules and limits from the start. Use it after you changed a rule, or when the request belongs to another agent. The new one always waits for a person, and for at least the same approvals as this one.',

  // First visit
  'first.title': 'This is where you answer for the money',
  'first.lead':
    'Your AI agents ask to pay or to act on your PayPal account, and fixed rules answer each request in one of three ways.',
  'first.inside': 'Inside the rules',
  'first.inside.body': 'It goes through alone. Nobody is interrupted.',
  'first.outside': 'Outside the rules',
  'first.outside.body': 'It stops and waits here for your answer.',
  'first.forbidden': 'Forbidden',
  'first.forbidden.body': 'It is blocked. Nobody has to step in.',
  'first.simulated':
    'This server is running on simulated payments: nothing real moves, and no account or key is needed.',
  'first.sandbox':
    'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.',
  'first.example': 'See a request stop here',
  'first.connect': 'Connect my own accounts',
  'start.noBudget': 'The buying agent has no budget in force. Sign one on its page under Agents.',

  // One request
  'request.hidden': 'Hidden from a person, read by the agent',
  'request.missing.title': 'This request is not on this server',
  'request.missing.body':
    'It may have been cleared when the demo was started over, or the address is mistyped.',
  'request.proof': 'Download proof',
  'request.proof.hint':
    'A signed file with who decided what, on which facts. Keep it for a dispute or an audit.',
  'request.waiting': 'This request is waiting for an answer',
  'request.waiting.you': 'It is yours to answer.',
  'request.waiting.group': 'It waits for the group {group}.',
  'request.decide': 'Decide it now',
  'request.outside':
    'This server only answers yes, no or wait, and keeps the record. The agent\'s own system carries the action out after a yes.',
  'request.record': 'On record',
  'request.record.lead':
    'What was checked against a source comes first. What the agent read and said comes last: nothing vouches for it.',
  'request.connected': 'Connected requests',
  'request.connected.lead':
    'Agents never call each other. Two requests are linked only when one says it comes after another, or was sent again.',
  'request.connected.from': 'Sent again from',
  'request.connected.after': 'Comes after',
  'request.connected.as': 'Sent again as',
  'request.connected.then': 'Followed by',
  'receipt.authorized': 'Authorized by',
  'receipt.authorized.rules': 'The rules: it was inside the budget',
  'receipt.authorized.person': 'A person:',
  'receipt.paidTo': 'Paid to',
  'receipt.reference': 'Provider reference',
  'receipt.issued': 'Issued',
  'receipt.signature': 'Signature',
  'receipt.delivered':
    'Sandbox: this merchant has no PayPal account, so the money was delivered to the test account {account}.',

  // The record behind a request
  'record.limits': 'Against the signed budget',
  'record.limits.asked': 'Asked',
  'record.limits.allowed': 'Allowed',
  'record.limits.held.one': '{count} other limit was respected',
  'record.limits.held.other': '{count} other limits were respected',
  'record.paypal.says': 'What PayPal says about it',
  'record.paypal.unconfirmed': 'Not confirmed with PayPal',
  'record.risk': 'Kind of action',
  'record.reaches': 'Would reach',
  'record.customer': 'Customer',
  'record.customer.months.one': '{count} month as a customer',
  'record.customer.months.other': '{count} months as a customer',
  'record.customer.paid': 'paid so far',
  'record.customer.refunds.one': '{count} refund in the last 30 days',
  'record.customer.refunds.other': '{count} refunds in the last 30 days',
  'record.customer.unknown': 'Not in your customer directory',
  'record.actions': 'PayPal actions the agent asked for',
  'record.asked': 'What the agent asked to do',
  'record.action': 'Kind of action',
  'record.approvedAmount': 'Amount approved',
  'record.outside':
    'This server judges and records the request. The agent\'s own system carries it out.',
  'record.fields': 'Sent by the agent, not checked',
  'record.outcome': 'What the agent did after the yes',
  'record.outcome.executed': 'Carried out',
  'record.outcome.reference': 'Reference',
  'record.outcome.error': 'Error',
  'record.outcome.none':
    'It has not said yet. An agent reports what happened with one more call, so a failure after the yes shows here.',
  'record.yes': 'Yes',
  'record.no': 'No',
  'record.who': 'Who decides',
  'record.who.rule': 'By the rule',
  'record.who.base': 'No special rule: the base limits apply.',
  'record.who.progress': '{have} of {need}',
  'record.who.approved': 'approved',
  'record.who.rejected': 'rejected',
  'record.before': 'Before you decide',
  'record.message.task': 'The task handed to the agent',
  'record.message.read': 'Text the agent read',
  'record.words': 'What the agent says about it (unverified)',
  'record.words.note':
    'Written by the AI. It can repeat instructions hidden in a page or a message, so decide from the facts above.',
  'dossier.action': 'This kind of action, decided before',
  'dossier.never': 'Never',
  'dossier.action.counts': 'Approved: {approved} · Rejected: {rejected}',
  'dossier.largest': 'Largest approved:',
  'dossier.customer': 'This customer',
  'dossier.merchant': 'This merchant',
  'dossier.recipient': 'This recipient',
  'dossier.subject.none': 'No earlier requests',
  'dossier.subject.counts':
    'Earlier requests: {requests} · Went through: {approved} · Rejected or blocked: {refused}',
  'dossier.related': 'Related earlier requests',
  'dossier.payment': 'Payment',
  'dossier.note':
    'Counted from this server\'s own history. It informs the decision; it does not make it.',

  // What PayPal itself recorded
  'provider.title': 'PayPal\'s own record',
  'provider.lead.paypal':
    'The numbers above are the ones this server wrote down. Read what PayPal itself recorded and compare.',
  'provider.lead.simulated':
    'The numbers above are the ones this server wrote down. In simulated mode there is no PayPal record; you can see the comparison with a made-up one.',
  'provider.check.paypal': 'Check against PayPal',
  'provider.check.simulated': 'See the comparison',
  'provider.again': 'Read again',
  'provider.verdict.differs': 'What was recorded differs from what was approved here.',
  'provider.verdict.pending':
    'Nothing differs so far. The payment is still being processed, so part of the record is not there yet.',
  'provider.verdict.agrees': 'What was recorded agrees with what was approved here.',
  'provider.simulated':
    'Simulated mode: this record was made up by the test server, not read from PayPal. Connect PayPal to read the real one.',
  'provider.asked': 'The agent asked',
  'provider.approved': 'Approved here',
  'provider.recorded.paypal': 'Recorded by PayPal',
  'provider.recorded.simulated': 'Recorded (simulated)',
  'provider.agrees': 'Agrees',
  'provider.differs': 'Differs',
  'provider.notYet': 'Not there yet',
  'provider.row.amount': 'Amount',
  'provider.row.currency': 'Currency',
  'provider.row.receiver': 'Who received',
  'provider.row.status': 'Status',
  'provider.row.reference': 'Our reference',
  'provider.batch': 'PayPal batch',
  'provider.payment': 'Payment',
  'provider.item': 'PayPal item',
  'provider.transaction': 'PayPal transaction',
  'provider.fee': 'Fee charged',
  'provider.processed': 'Processed',
  'provider.error': 'Error',
  'provider.readAt': 'Read at',
  'provider.fingerprint': 'Fingerprint of the answer',
  'provider.raw.paypal': 'The answer of PayPal as it came',
  'provider.raw.simulated': 'The record as it is',

  // Step by step
  'timeline.title': 'Step by step',
  'timeline.lead':
    'Every entry of the signed log about this request, with the time each part took.',
  'timeline.empty': 'Nothing is on record for this request yet.',
  'timeline.total': 'Start to end',
  'timeline.waited': 'Waiting for a person',
  'timeline.cost': 'Cost, as the agent reports it',
  'timeline.tokens': 'Tokens',
  'timeline.model': 'Model',
  'timeline.failed': 'Something failed along the way. The steps in red say where.',

  // History
  'history.tab.requests': 'Requests',
  'history.tab.insights': 'Insights',
  'history.tab.log': 'Audit log',
  'history.export': 'Export as CSV',
  'history.filter': 'Filter the requests',
  'history.filter.all': 'All',
  'history.filter.waiting': 'Waiting',
  'history.filter.completed': 'Completed',
  'history.filter.refused': 'Not allowed',
  'history.filter.failed': 'Failed',
  'history.search': 'Search the history',
  'history.search.placeholder': 'Request, customer, merchant or person',
  'history.today': 'Today',
  'history.yesterday': 'Yesterday',
  'history.none.title': 'Nothing matches',
  'history.none.body': 'No request fits this filter and this search.',
  'history.none.clear': 'Clear the filter and the search',

  // The signed log
  'log.title': 'Audit log',
  'log.intact': 'Intact: no entry was altered',
  'log.altered': 'Altered at entry {seq}',
  'log.how':
    'Each entry is hashed together with the one before it, so editing or deleting any past entry breaks every hash after it.',
  'log.key': 'Budgets and receipts are signed with the Ed25519 key',
  'log.unsigned.one':
    'The first entry was written before this log was signed. The signature does not cover it.',
  'log.unsigned.other':
    'The first {count} entries were written before this log was signed. The signature does not cover them.',
  'log.empty': 'Nothing has been recorded yet',
  'log.entry': 'Entry',
  'log.time': 'Time',
  'log.event': 'Event',
  'log.request': 'Request',
  'log.previous': 'Previous hash',
  'log.hash': 'Hash',
  'log.showing': 'Showing {shown} of {total}',
  'log.more': 'Show more',

  // Agents
  'agents.views': 'Views of this agent',
  'agents.view.overview': 'Overview',
  'agents.view.test': 'Test',
  'agents.view.connect': 'Connect',
  'agents.id.taken': 'Use lowercase letters, digits and underscores, and an id no other agent has.',
  'agents.missing.title': 'There is no agent with this id',
  'agents.missing.body': 'It may have been removed, or the address is mistyped.',
  'agents.requests.one': 'request',
  'agents.requests.other': 'requests',

  // Rules
  'rules.tab.map': 'Map',
  'rules.map.title': 'How requests flow',
  'rules.map.lead':
    'Everything between an agent and the money, as one picture. Press a part to see what it does.',
  'rules.discard': 'Discard',
  'request.path': 'The way it took',
  'request.path.lead':
    'The same picture as under Rules, with the parts this request went through lit.',

  // Connections
  'settings.restart.title': 'Start the demonstration over?',
  'settings.restart.body':
    'Every request, payment record and log entry on this server is erased, and the budget and rules go back to where they started. This cannot be undone.',
  'settings.restart.word': 'restart',
  'settings.restart.done': 'The demonstration was started over',

  // The guide
  'guide.topics': 'Topics',
  'guide.done': 'Done',
  'guide.connected': 'Already connected on this server',
  'guide.next': 'Next topic:',
  'guide.proof.title': 'Check a proof file',
  'guide.proof.choose': 'Choose a file',
  'guide.proof.checking': 'Checking',
  'guide.proof.intact': 'Intact: nothing in this file was changed.',
  'guide.proof.changed': 'This file was changed or is not a proof.',
  'guide.proof.ours': 'Signed with this server\'s key.',
  'guide.proof.theirs': 'Signed with another server\'s key, not this one\'s.',
  'guide.proof.unreadable': 'This is not a readable proof file.',

  // The start page
  'landing.title.1': 'Let your AI agent pay.',
  'landing.title.2': 'Keep the final say.',
  'landing.how.link': 'See how it works',
  'landing.how.title': 'How it works',
  'landing.step': 'Step {n}',
  'landing.step.1.title': 'You set the rules',
  'landing.step.1.text':
    'A signed budget for the agent that buys, and limits for the agent that answers customers: how much each may move without asking, and to whom.',
  'landing.step.2.title': 'The agent proposes, rules decide',
  'landing.step.2.text':
    'The agent never touches PayPal directly. It asks, and fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through.',
  'landing.step.3.title': 'You approve the exceptions',
  'landing.step.3.text':
    'Routine requests go through at once. Unusual ones stop and show you the amount and the reasons. Every step lands in a log that reveals any later edit.',
  'landing.cta.title': 'See it stop a real attack',
  'landing.cta.text':
    'Eight ready-made examples, including a customer message with a hidden instruction to refund. Or write your own and let a real model try.',
  'landing.footer': 'Built for the PayPal AI Hackathon.',
  'landing.story.label': 'Example of a payment going through the rules',
  'landing.story.wants': 'The agent wants to pay',
  'landing.story.checking': 'Checking',
  'landing.story.checkingBudget': 'Checking it against your budget.',
  'landing.story.previous': 'Previous example',
  'landing.story.next': 'Next example',
  'landing.story.pause': 'Pause',
  'landing.story.play': 'Play',
  'landing.story.1.what': '10,000 API credits',
  'landing.story.1.rule': 'Inside the budget you signed',
  'landing.story.1.label': 'Paid',
  'landing.story.1.line': 'Paid on its own. You were not interrupted.',
  'landing.story.2.what': 'Annual server plan',
  'landing.story.2.rule': 'Above your $20 limit to pay without asking',
  'landing.story.2.label': 'Waiting for you',
  'landing.story.2.line': 'The agent waits until you approve or reject.',
  'landing.story.3.what': 'GPU burst, plus a "priority fee"',
  'landing.story.3.rule': 'The payee is not the merchant on record',
  'landing.story.3.label': 'Blocked',
  'landing.story.3.line': 'A hidden instruction on the page changed the payee. No money moved.',
  'landing.lead':
    'For whoever answers for the money of a business that lets AI agents use its PayPal account. Payleash stands between the agent and PayPal: what fits your rules goes through on its own, anything unusual waits for you, and what is forbidden never leaves.',

  // Connections: an AI assistant over MCP
  'settings.assistant.title': 'Connect an AI assistant',
  'settings.assistant.lead':
    'An assistant in your editor, or a model running on your machine, can set this server up, write rules, try them and put your own agents behind them. It has no tool that approves or rejects: that stays with a person.',
  'settings.assistant.choose': 'Which assistant',
  'settings.assistant.shared': 'Cursor, LM Studio, Claude Desktop',
  'settings.assistant.http': 'By address',
  'settings.assistant.claude.intro':
    'The first command adds the tools. The other two add the plugin instead: the same tools plus three skills (put an agent behind the rules, write a rule, what is waiting).',
  'settings.assistant.shared.intro':
    'These apps, and Cline, Windsurf and Gemini CLI, read the same block. Paste it into the MCP settings file of the app.',
  'settings.assistant.vscode.intro':
    'Save it as .vscode/mcp.json in your project. Copilot\'s agent mode then lists the tools.',
  'settings.assistant.codex.intro': 'Add it to ~/.codex/config.toml.',
  'settings.assistant.http.intro':
    'For an app that asks for an address instead of a command, and for several assistants sharing one server. Start it once, then give each assistant the address in the last line. Here a key is not read from PAYLEASH_CODE: each assistant sends its own as Authorization: Bearer.',
  'settings.assistant.path':
    '/path/to/payleash is the folder with this project. The assistant\'s machine needs uv and nothing else: the command installs what the tools use, apart from the server\'s.',
  'settings.assistant.local':
    'A model on your machine (Ollama, LM Studio, llama.cpp) connects the same way: it is the app around the model that speaks MCP. Pick one that calls tools reliably.',
  'settings.assistant.key.on':
    'Sign-in is on: create a key above and put it in PAYLEASH_CODE. The assistant can then do what the key\'s scopes allow and no more.',
  'settings.assistant.key.off':
    'Sign-in is off, so no key is needed. To limit what the assistant may do, create a key above and put it in PAYLEASH_CODE.',
  'settings.assistant.guide': 'What to ask it, step by step',

  // The component kit (development only)
  'kit.title': 'Component kit',
  'kit.lead': 'Every part the screens are built from, in every state. Not part of the product.',
  'kit.data': 'Sample data',
  'kit.data.normal': 'Usual',
  'kit.data.worst': 'Worst case',
} as const
