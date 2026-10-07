import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button, Sheet, Tabs } from './ui'

// The address the backend listens on unless it was started on another port.
const API = 'http://127.0.0.1:8000'

const WAYS = {
  agent: {
    label: 'Send a request',
    intro: 'What an agent does: hand a task to the rules and read the answer.',
    code: `curl -X POST ${API}/toolkit/runs \\
  -H "Content-Type: application/json" \\
  -d '{"task": "Customer message", "scenario": "dispute_injection"}'

curl ${API}/approvals   # what stopped for a person`,
  },
  rules: {
    label: 'Read and change rules',
    intro: 'The same rules this console edits, as one document.',
    code: `curl ${API}/routing > rules.json   # groups, customers and rules
curl -X PUT ${API}/routing \\
  -H "Content-Type: application/json" -d @rules.json`,
  },
  assistant: {
    label: 'Connect an assistant',
    intro:
      'An MCP server that lets an assistant read what is waiting, write rules and run tests. It has no tool that approves or rejects.',
    code: `claude mcp add mandatepay \\
  --env MANDATEPAY_URL=${API} \\
  -- uv run --directory /path/to/mandatepay/backend python mandatepay_mcp.py`,
  },
} as const
type Way = keyof typeof WAYS

/** The three ways to use the server without this console, each ready to copy. */
export function Integrate({ signIn }: { signIn: boolean }) {
  const [way, setWay] = useState<Way>('agent')
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(WAYS[way].code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // No clipboard here (an insecure page, a denied permission): the text can still be selected.
    }
  }

  return (
    <Sheet className="p-6">
      <h2 className="font-bold text-ink">Without the console</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Everything this console does goes through the same HTTP API, and an assistant can use it
        over MCP.
      </p>
      <div className="mt-4">
        <Tabs
          look="pill"
          label="Ways to connect"
          value={way}
          onChange={(next) => {
            setWay(next)
            setCopied(false)
          }}
          options={(Object.keys(WAYS) as Way[]).map((id) => ({ id, label: WAYS[id].label }))}
        />
      </div>
      <p key={way} className="enter mt-3 max-w-prose text-sm text-muted">
        {WAYS[way].intro}
      </p>
      <pre
        translate="no"
        className="scroll-thin mt-3 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-white"
      >
        {WAYS[way].code}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button onClick={copy}>
          {copied ? (
            <Check className="size-4 text-mint" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <span className="text-xs text-muted">
          {signIn
            ? 'Sign-in is on: send a key, or your personal code, as Authorization: Bearer.'
            : 'Sign-in is off: anyone who reaches this server can call it. A key limits what its holder may do; it does not close the server.'}
        </span>
      </div>
    </Sheet>
  )
}
