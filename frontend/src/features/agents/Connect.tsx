import { useState } from 'react'
import { tr } from '@/i18n'
import { link } from '@/shell/route'
import { CodeBlock, Filter, Section, TextLink } from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

// The guard goes in front of the one place every adapter of the PayPal Agent Toolkit calls.
const PYTHON = `from paypal_agent_toolkit.langchain.toolkit import PayPalToolkit
from mandatepay_guard import Approval, GuardPolicy, protect

toolkit = PayPalToolkit(client_id, secret, configuration)

protect(
    toolkit.get_paypal_api(),
    policy=GuardPolicy(max_amount=500, auto_refund_below=20,
                       allowed_recipient_domains={"client.com"}),
    approver=lambda call: Approval(approved=ask_a_person(call), approver="ana"),
    audit=lambda event, payload: log.info("%s %s", event, payload),
)

tools = toolkit.get_tools()   # unchanged: hand them to your agent as before`

// The address this console reaches the server at, so the command works as pasted.
const http = () => `curl -X POST ${window.location.origin}/api/toolkit/runs \\
  -H "Content-Type: application/json" \\
  -d '{"task": "<what the customer wrote>"}'

curl ${window.location.origin}/api/approvals   # what stopped for a person`

const WAYS = {
  python: {
    label: 'In your Python agent',
    intro:
      'One call puts the guard in front of the PayPal Agent Toolkit. Every adapter of the toolkit goes through it, so the tools you hand to your agent stay the same.',
    code: () => PYTHON,
  },
  http: {
    label: 'Over HTTP',
    intro: 'Any agent, in any language, can hand its request to this server and read the answer.',
    code: http,
  },
} as const
type Way = keyof typeof WAYS

/** How an agent that calls PayPal itself takes the place of the support agent that ships here. */
export function Connect() {
  const [way, setWay] = useState<Way>('python')
  return (
    <Section
      title={tr('Put the guard inside an agent that calls PayPal')}
      lead={tr('For an agent that uses the PayPal Agent Toolkit itself, the way the support agent does.')}
    >
      <Filter
        label={tr('Ways to connect an agent')}
        value={way}
        onChange={setWay}
        options={(Object.keys(WAYS) as Way[]).map((id) => ({ id, label: tr(WAYS[id].label) }))}
      />
      <p className="max-w-prose text-sm text-muted">{tr(WAYS[way].intro)}</p>
      <CodeBlock code={WAYS[way].code()} label={way === 'python' ? 'Python' : 'curl'} />
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <TextLink {...link('guide', 'mcp')}>{tr('Use it from an AI assistant, over MCP')}</TextLink>
        <TextLink {...link('settings')}>{tr('Keys for agents')}</TextLink>
      </div>
    </Section>
  )
}
