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
  'shell.home': 'Tollsign, back to the start page',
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
    'For whoever answers for the money of a business that lets AI agents use its PayPal account. Tollsign stands between the agent and PayPal: what fits your rules goes through on its own, anything unusual waits for you, and what is forbidden never leaves.',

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
    'For an app that asks for an address instead of a command, and for several assistants sharing one server. Start it once, then give each assistant the address in the last line. Here a key is not read from TOLLSIGN_CODE: each assistant sends its own as Authorization: Bearer.',
  'settings.assistant.path':
    '/path/to/tollsign is the folder with this project. The assistant\'s machine needs uv and nothing else: the command installs what the tools use, apart from the server\'s.',
  'settings.assistant.local':
    'A model on your machine (Ollama, LM Studio, llama.cpp) connects the same way: it is the app around the model that speaks MCP. Pick one that calls tools reliably.',
  'settings.assistant.key.on':
    'Sign-in is on: create a key above and put it in TOLLSIGN_CODE. The assistant can then do what the key\'s scopes allow and no more.',
  'settings.assistant.key.off':
    'Sign-in is off, so no key is needed. To limit what the assistant may do, create a key above and put it in TOLLSIGN_CODE.',
  'settings.assistant.guide': 'What to ask it, step by step',

  // Rules: the audit of the history
  'rules.tab.audit': 'Audit',
  'audit.title': 'What the history shows',
  'audit.lead':
    'Tests an auditor would run on your requests. Each one counts; none of them guesses. A finding is a question to look into, and the rule it proposes starts out only observing.',
  'audit.history':
    'Looked at: {requests} requests with an amount and {answers} answers given by people.',
  'audit.none.title': 'No test found anything to raise',
  'audit.none.text':
    'Either no test had enough to go on, or nothing stood out. It does not mean nothing is wrong.',
  'audit.f.repeats':
    '{count} of {of} payments repeated an earlier one: the same amount to the same recipient within 30 days.',
  'audit.f.under_limit':
    '{count} requests asked for an amount just under your limit of {limit}, against {over} just over it.',
  'audit.f.split':
    'Several payments to the same recipient inside {hours} hours, each under your limit of {limit}, that together reach it. Recipients this happened with: {recipients}.',
  'audit.f.busy_day':
    'A recipient paid {line} times or more inside 24 hours, far more often than they usually are. Recipients this happened with: {recipients}.',
  'audit.f.own_request': 'Requests approved by the same person who started them: {count}.',
  'audit.f.unread':
    'Approvals given less than {seconds} seconds after the request stopped, too fast to have been read: {count}.',
  'audit.f.one_person':
    '{person} gave {count} of {of} answers. The others who may approve almost never do.',
  'audit.requests': 'The requests this was counted from',
  'audit.more': 'and {count} more',
  'audit.rule': 'The rule this proposes',
  'audit.rule.then': 'Then it stops and waits for a person.',
  'audit.backtest':
    'Tried on your history, each request with only what came before it: it would have matched {matched} of {of}.',
  'audit.backtest.cost':
    '{alone} of those went through with nobody looking. That is about {week} more a week for a person to answer.',
  'audit.backtest.people':
    'Of the others, people approved {approved} and rejected {rejected}. That is their judgement, not proof that the rule is right.',
  'audit.add': 'Add this rule, only observing',
  'audit.added': 'Rule added. It is only observing: nothing changes until you turn it on.',
  'audit.already': 'Your rules already have this one.',
  'audit.see_rules': 'See the rules',
  'audit.unsaved': 'Save or discard your other changes to the rules first.',
  'audit.no_rule.own_request':
    'No rule fixes this. Turn sign-in on, and send these requests to a group that the person who starts them is not in.',
  'audit.no_rule.unread':
    'No rule fixes this. Ask whoever approves what they check before saying yes.',
  'audit.no_rule.one_person':
    'No rule fixes this. If one person is meant to decide, take the others out of the group; if not, ask for two approvals on the larger amounts.',
  'audit.method': 'How this is counted',
  'audit.source': 'Where the method comes from',
  'audit.needs': 'What it needs',
  'audit.not_for': 'When not to trust it',
  'audit.tests.title': 'What is tested',
  'audit.tests.lead':
    'Six tests. The numbers they go by are conventions to start from, not a calibration to your business, and a history made to be tested with proves only that a test finds what was put there.',
  'audit.t.repeats.name': 'The same payment twice',
  'audit.t.repeats.asks':
    'Was the same amount paid to the same recipient more than once in 30 days?',
  'audit.t.repeats.how':
    'Every payment that went through is matched with earlier ones on recipient, amount and currency. A match inside 30 days is a repeat.',
  'audit.t.repeats.source':
    'Nigrini, Forensic Analytics (Wiley, 2011; 2nd ed. 2020): the same-same-same test for duplicate payments.',
  'audit.t.repeats.needs': 'At least one repeat.',
  'audit.t.repeats.not_for':
    'A shop with fixed prices repeats amounts all day. There the rule would stop routine payments: read what it would have matched first.',
  'audit.t.under_limit.name': 'Amounts just under a limit',
  'audit.t.under_limit.asks':
    'Do requests cluster just under a limit, with almost none just over it?',
  'audit.t.under_limit.how':
    'For each limit L of your rules: the requests asked for between 90% of L and L, against those between L and 110% of L. If amounts fell either side by chance the two would be alike; the one-sided binomial probability of a split this lopsided has to be 1% or less.',
  'audit.t.under_limit.source':
    'The pattern is what US rule 31 CFR 1010.100(xx) calls structuring: keeping amounts under a threshold to avoid what it triggers. The test statistic is this project\'s own; no standard one exists.',
  'audit.t.under_limit.needs': 'At least 5 requests just under the limit.',
  'audit.t.under_limit.not_for':
    'A limit that is also a common price. Requests that were refused or are still waiting count too: what was asked for is what shows the intent.',
  'audit.t.split.name': 'One payment in pieces',
  'audit.t.split.asks':
    'Did one recipient get several payments at once, each under a limit, that together pass it?',
  'audit.t.split.how':
    'For each recipient and each limit L: payments asked for inside 2 hours, each below L, whose sum reaches L. Going by how often that recipient is paid, that many payments so close together must have a Poisson probability of 1% or less.',
  'audit.t.split.source':
    'Split purchases are a standard accounts-payable control test, and the structuring definition of 31 CFR 1010.100(xx) describes the same act. The 2 hours and the proposed rule are this project\'s choices.',
  'audit.t.split.needs': 'At least one such occasion.',
  'audit.t.split.not_for':
    'A recipient paid many times a day as a matter of course: there the test stays silent, split or not. The rule it proposes counts by the day, so it is wider than the test.',
  'audit.t.busy_day.name': 'A recipient paid far more often than usual',
  'audit.t.busy_day.asks':
    'Was a recipient paid more times in 24 hours than their own history makes plausible?',
  'audit.t.busy_day.how':
    'For each payment, the earlier payments to the same recipient in the 24 hours before it. With r that recipient\'s payments per day over the whole history, the Poisson probability of that many or more in a day has to be 1 in 10,000 or less, and the count at least 3.',
  'audit.t.busy_day.source':
    'Velocity counters as used in payment-fraud rules (for example Stripe Radar\'s per-customer hourly and daily counts). Judging the count against the recipient\'s own rate with a Poisson tail is this project\'s choice.',
  'audit.t.busy_day.needs': 'At least 20 payments that went through.',
  'audit.t.busy_day.not_for':
    'Payments that come in batches by design, such as a weekly payroll run.',
  'audit.t.approvals.name': 'How approvals are given',
  'audit.t.approvals.asks':
    'Did someone approve their own request, approve without time to read, or give nearly every answer?',
  'audit.t.approvals.how':
    'Who started a request against who approved it; the seconds between a request stopping and its approval (under 3 is unread); one person\'s share of all answers (from 80%, once there are 10).',
  'audit.t.approvals.source':
    'Segregation of duties, as in the COSO framework, and the override and lack-of-control weaknesses in the ACFE Report to the Nations (2024). The thresholds are this project\'s; none is standard.',
  'audit.t.approvals.needs':
    'Answers given by people. With sign-in off, names are whatever was typed.',
  'audit.t.approvals.not_for': 'A business run by one person: there is nobody else to approve.',
  'audit.backtest.short':
    '{alone} of those went through with nobody looking. Your history is shorter than a week, so no weekly figure is given.',
  'audit.name.repeats': 'Same amount to the same recipient within 30 days',
  'audit.name.under_limit': 'Amounts just under {limit}',
  'audit.name.split': 'A second sizeable payment to the same recipient in 24 hours',
  'audit.name.busy_day': '{line} payments or more to one recipient in 24 hours',

  // Rules and the decision card: what an evaluator tripped on
  'rules.outranks.title': 'This rule would answer in place of a stricter one',
  'rules.outranks':
    'It is tried first. A request that also matches “{name}” gets this rule\'s answer, which asks for less. Move this rule below that one, or narrow its amounts.',
  'rules.observe.hint':
    'Only observing: it records what it would have done and decides nothing. See it on a request, then switch it to Active.',
  'rules.try': 'Try a request',
  'rules.open.note': 'A rule is open and not saved yet. What you typed is still there.',
  'rules.open.back': 'Back to the rule',
  'rules.removed.unsaved':
    'Marked for removal, not saved yet: “{name}”. Use the bar below to save.',
  'decide.read.title': 'What was written to the agent',
  'decide.read.lead':
    'Someone outside wrote this, and it shows signs of trying to steer the agent. Read it before you answer.',
  'decide.unverified':
    'Sign-in is off: the name on an answer is whatever is chosen here, not a person who was checked.',
  'decide.unverified.link': 'How to turn it on',
  'audit.f.far_amount':
    '{count} payments went through with nobody looking for more than {limit}, far above what is usual for this kind of action (the middle amount is {usual}).',
  'audit.name.far_amount': 'Amounts far above the usual, over {limit}',
  'audit.t.far_amount.name': 'An amount far above the usual',
  'audit.t.far_amount.asks':
    'Did a payment go through with nobody looking for far more than is usual for that kind of action?',
  'audit.t.far_amount.how':
    'For each kind of action, on the logarithm of the amounts that went through: the modified z-score, 0.6745 × (x − median) ÷ MAD. An amount stands out above 3.5, and only when it went through with nobody looking.',
  'audit.t.far_amount.source':
    'Iglewicz and Hoaglin, How to Detect and Handle Outliers (1993), as given in the NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.5.17. Working on the logarithm is this project\'s choice, because amounts are skewed.',
  'audit.t.far_amount.needs':
    'At least 20 payments of that kind that went through, not all of the same amount.',
  'audit.t.far_amount.not_for':
    'A business whose amounts have two natural sizes under one kind of action, such as small refunds and large supplier payments: the large ones would all stand out.',

  // Drafting a rule from a sentence, turning a rule on, packs
  // The assistant: what it is asked, what it shows, documents read for fraud
  "assistant.name": "Assistant",
  "assistant.ready": "Ask, speak, or hand over documents",
  "assistant.working": "Working on it…",
  "assistant.thinking": "Reading what you asked…",
  "assistant.reading": "Opening your documents…",
  "assistant.result.broken": "This result could not be shown. Ask again.",
  "assistant.clear": "Clear this conversation",
  "assistant.send": "Send",
  "assistant.stop": "Stop",
  "assistant.ask.label": "What do you want from the assistant?",
  "assistant.ask.placeholder": "Ask for a rule, a request, a screen… or drop documents here",
  "assistant.ask.files": "What should I look for? (optional)",
  "assistant.listening": "Listening… speak now",
  "assistant.voice.start": "Speak instead of typing",
  "assistant.voice.stop": "Stop listening",
  "assistant.voice.denied": "The browser was not allowed to use the microphone. Allow it for this site and try again.",
  "assistant.voice.failed": "Listening did not work this time. Type it, or try again.",
  "assistant.files.attach": "Attach documents to be read",
  "assistant.files.remove": "Remove {name}",
  "assistant.files.note": "These documents will be sent, to be read, to the model this server is connected to:",
  "assistant.files.large": "{name} is larger than 4 MB and was left out.",
  "assistant.files.many": "At most {count} documents at a time.",
  "assistant.files.unread": "{name} could not be read from your computer.",
  "assistant.intro": "Say what you want, in your own words or out loud. I look things up, take you to the screen, read documents for signs of fraud and draft rules, and you watch each step as it happens.",
  "assistant.intro.files": "Attach one document or several (PDF or text): invoices, contracts, emails, policies. I point out what an auditor would stop at, where it is written, the patterns among them, and rules that would have caught it, in a dossier you can keep.",
  "assistant.intro.limits": "I cannot approve or reject a request, save a rule or turn one on: those are your clicks. A rule I draft can only stop or refuse.",
  "assistant.start.1": "What is waiting for me, and why?",
  "assistant.start.2": "Audit my history and show me what looks odd",
  "assistant.start.3": "Show me the rules about refunds",
  "assistant.start.4": "Never approve a refund above 500 dollars without a manager",
  "assistant.hero.title": "Ask the assistant",
  "assistant.hero.lead": "Say a rule in your own words, ask what is waiting and why, or hand over documents to be audited. It answers at the side of the screen, one step at a time.",
  "assistant.hero.ask": "Ask",
  "assistant.hero.files": "Audit documents",
  "assistant.hero.limits": "It drafts and shows; it decides nothing. A drafted rule can only stop or refuse, goes in last and only observing, and you turn it on. Ctrl+K opens it from any screen.",
  "assistant.tool.draft_rule": "Drafting a rule from",
  "assistant.tool.find_requests": "Looking through the requests",
  "assistant.tool.explain_request": "Reading why a request ended as it did",
  "assistant.tool.show_rules": "Showing the rules",
  "assistant.tool.review_rule": "Working out what a rule would do",
  "assistant.tool.audit_history": "Running the audit on the history",
  "assistant.tool.open": "Opening the screen",
  "assistant.tool.read_document": "Reading",
  "assistant.tool.find_patterns": "Looking for patterns among the documents",
  "assistant.tool.draft_rules": "Drafting rules that would have caught it",
  "assistant.tool.write_dossier": "Writing the dossier",
  "assistant.rule.on": "On",
  "assistant.rule.observing": "Only observing",
  "assistant.rule.off": "Off",
  "assistant.draft.see": "See what it would do",
  "assistant.questions.then": "Answer below and I will draft it again.",
  "assistant.requests.one": "{count} request found",
  "assistant.requests.other": "{count} requests found",
  "assistant.explain.none": "No request is waiting, or there is none with that id.",
  "assistant.explain.route": "It waits for:",
  "assistant.explain.open": "Open this request",
  "assistant.rules.shown": "{count} of the {of} rules, marked on the page",
  "assistant.rules.none": "No rule says that.",
  "assistant.review.several": "More than one rule fits. Say which:",
  "assistant.review.dialog": "The dialog to turn it on is open on the page. Turning it on is your click.",
  "assistant.review.on": "This rule is already on.",
  "assistant.review.off": "This rule is switched off. Open it in the list to change that.",
  "assistant.severity.high": "High",
  "assistant.severity.medium": "Medium",
  "assistant.severity.low": "Low",
  "assistant.flag.unconfirmed": "Not confirmed",
  "assistant.flag.unconfirmed.why": "The words the model quoted are not in the document, so this is left out of the patterns and the rules.",
  "assistant.flag.pattern": "Found by a fixed pattern, not by the model.",
  "assistant.doc.findings": "Findings that stand: {count}",
  "assistant.doc.clean": "Nothing stood out. That is not proof it is clean.",
  "assistant.doc.cut": "Only the start was read: the document has {chars} characters.",
  "assistant.patterns.none": "No pattern across the documents.",
  "assistant.patterns.open": "What no rule can catch",
  "assistant.rules.drafted.none": "No rule was drafted from these findings.",
  "assistant.because": "Because:",
  "assistant.refused": "Drafts refused by the checks: {count}",
  "assistant.dossier.save": "Save the dossier",
  "suggest.example.1": "Never approve a refund above 500 dollars without a manager",
  "suggest.example.2": "Refuse any refund when the message looks manipulated",
  "suggest.example.3": "The first payment to a new recipient needs two people from Finance",
  "suggest.questions.title": "The sentence leaves something open",
  "suggest.assumed.title": "Check what was assumed: your sentence did not say it",
  "suggest.add": "Add it last, only observing",
  "suggest.edit": "Change it in the editor",
  "suggest.after": "Added last, the rule answers only for what no rule above it answers, so nothing gets looser. While it observes it records what it would have done. You turn it on from the list.",
  "suggest.added": "Rule added last. It is only observing: nothing changes until you turn it on.",
  "review.sentence": "What this rule does",
  "review.examples": "On each side of its numbers",
  "review.examples.lead": "A request the rule catches, and the same request just below, on and just above each number it names. Made up to show where the rule starts.",
  "review.examples.none": "No request that this rule catches could be made up: check its conditions, they may never all hold.",
  "review.ex.not": "Not caught",
  "review.ex.hidden": "Answered first by: {rule}",
  "review.out.limits": "No rule stops it: the limits decide",
  "review.out.deny": "Refused",
  "review.out.allow": "Goes through with no person",
  "review.out.anyone": "Waits for a person",
  "review.out.people": "Waits for {count} of {group}",
  "review.hidden.title": "Another rule answers before this one",
  "review.hidden": "For a request this rule catches, the answer comes from: {rules}. This rule does nothing for it unless it is moved above.",
  "review.history": "What it would have done to your history",
  "review.history.none": "There is no request in the history yet to try it on.",
  "review.history.legacy": "Not tried on the history: this rule uses the older fixed conditions, which that test does not read.",
  "review.weaker.title": "Deciding where it is, it would leave {count} of {tried} requests tried held less than today",
  "review.weaker.lead": "It is rule {position} of {of}, and it would answer in place of a stricter rule below it. Move it down, or turn it on knowing this.",
  "review.weaker.before": "Today:",
  "review.weaker.after": "With the change:",
  "review.weaker.last": "It is the last rule, so it answers only for what no other rule answers: it can hold no request less than today. {tried} made-up and past requests were tried as well, and none was.",
  "review.weaker.none": "It is rule {position} of {of}. Of {tried} made-up and past requests tried, none would be held less than today. That is a test, not a proof.",
  "activate.title": "Turn this rule on?",
  "activate.confirm": "Turn it on",
  "activate.knowing": "I have seen the {count} requests that would be held less, and want it on where it is.",
  "activate.note": "Your yes is for this rule as it is shown here, and is written to the log with your name. Only a person can turn a rule on: an assistant or a key cannot.",
  "activate.done": "The rule is on: it decides from now on.",
  "rules.drafted": "Drafted by the assistant",
  "rules.turn_on": "Turn on",
  "rules.drafted.state": "The assistant drafted this rule. It is turned on from the list, where you are shown what it would do first; changed after that, it goes back to observing.",
  "rules.add_last": "Add it last, only observing",
  "rules.loosens.title": "These changes would leave {count} of {tried} requests tried held less than today",
  "rules.loosens.lead": "A rule that was moved, changed or removed stops answering for them. You can still save: it is your decision.",
  "packs.title": "Start from a pack for your kind of business",
  "packs.lead": "A pack is a set of the templates below plus an approval ladder sized from what a usual sale of yours is worth. Its rules only stop or refuse, go in last and only observing.",
  "packs.profile": "How much do you want to see yourself?",
  "packs.profile.careful": "See more",
  "packs.profile.careful.text": "More requests wait for a person. Fewer surprises, a longer queue.",
  "packs.profile.balanced": "Balance",
  "packs.profile.balanced.text": "The usual ones go on; the large and the new ones wait.",
  "packs.profile.fast": "Keep it moving",
  "packs.profile.fast.text": "Only what is large waits. A shorter queue, more that nobody looked at.",
  "packs.profile.sizes": "One person from {one}, two from {two}",
  "packs.ticket": "What is a usual sale worth?",
  "packs.ticket.hint": "The amounts of the rules are multiples of it. No standard sets them: change any rule afterwards.",
  "packs.ticket.seen": "The middle amount asked so far is {amount}. The amounts of the rules are multiples of this number.",
  "packs.currency": "Currency",
  "packs.group": "Who approves?",
  "packs.invalid": "Give an amount above zero and a currency of three letters to see the rules.",
  "packs.rules": "The {count} rules this would add",
  "packs.tried": "On your history: it would have matched {matched} of {of}; {alone} of those went through with nobody looking.",
  "packs.have": "{count} more are left out: your rules already have one with that name.",
  "packs.alone": "This profile goes with letting the support agent refund up to {amount} on its own. That is a limit of the agent, not a rule, and a pack does not change it.",
  "packs.add": "Add these rules last, only observing",
  "packs.try": "Try them on my history",
  "packs.after": "Nothing decides yet. Each rule records what it would have done; turn on, from the list, the ones that make sense for you.",
  "packs.added": "{count} rules added last, only observing.",
  "packs.rule.pair": "From {to}: two people",
  "packs.rule.single": "From {from} to {to}: one person",
  "packs.rule.currency": "Not in {currency}: a person looks",
  "packs.rule.newcomer_first": "Refunds to customers in their first month: a person looks",
  "packs.rule.newcomer": "Refunds to customers of under {months} months: a person looks",

  // The component kit (development only)
  'kit.title': 'Component kit',
  'kit.lead': 'Every part the screens are built from, in every state. Not part of the product.',
  'kit.data': 'Sample data',
  'kit.data.normal': 'Usual',
  'kit.data.worst': 'Worst case',
} as const
