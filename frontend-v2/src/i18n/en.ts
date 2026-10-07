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
  'shell.home': 'MandatePay, back to the start page',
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
  'world.open': 'See what is connected',

  // A server that asks who you are
  'signIn.title': 'This server asks for a personal code',
  'signIn.lead':
    'Nothing is shown and nothing can be started without one. Whoever runs the server hands the codes out.',
  'signIn.code': 'Approver code',
  'signIn.submit': 'Sign in',
  'signIn.wrong': 'That approver code was not recognised.',

  // The start page
  'landing.title': 'Let your AI agent pay. Keep the final say.',
  'landing.lead':
    'For whoever answers for the money of a business that lets AI agents act on its PayPal account. The agent proposes, fixed rules decide, and what stops waits for you.',
  'landing.enter': 'Open the console',

  // A request in a list
  'request.from': 'from {agent}',
  'request.to': 'to {party}',

  // Decide
  'decide.title': 'Decide',
  'decide.lead': 'What an agent could not do alone, waiting for a person.',
  'decide.empty.title': "You're all caught up",
  'decide.empty.body': 'Nothing is waiting for a decision. A request that stops will show up here on its own.',

  // History
  'history.title': 'History',
  'history.lead': 'Every request an agent made, and what became of it.',
  'history.empty.title': 'No requests yet',
  'history.empty.body': 'Once an agent asks for something, it is listed here with what the rules made of it.',

  // Screens still to be rebuilt
  'soon.title': 'This screen is being rebuilt',
  'soon.body': 'It arrives in a later step of the new console. Until then it lives in the current one.',
  'rules.title': 'Rules',
  'rules.lead': 'What goes through alone, what stops for a person, and what is never allowed.',
  'agents.title': 'Agents',
  'agents.lead': 'The agents this server stands in front of, and what each may do alone.',
  'settings.title': 'Connections',
  'settings.lead': 'What this server is connected to: PayPal, language models, people and keys.',
  'guide.title': 'Guide',
  'guide.lead': 'How to do things, step by step.',

  // The component kit (development only)
  'kit.title': 'Component kit',
  'kit.lead': 'Every part the screens are built from, in every state. Not part of the product.',
  'kit.data': 'Sample data',
  'kit.data.normal': 'Usual',
  'kit.data.worst': 'Worst case',
} as const
