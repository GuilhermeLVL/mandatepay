import { useState } from 'react'
import { t } from '@/i18n'
import { link } from '@/shell/route'
import { CodeBlock, Filter, Section, TextLink } from '@/ui'

// The address this console reaches the server at, so each block works as pasted.
const server = () => `${window.location.origin}/api`
const SCRIPT = '/path/to/tollsign/backend/tollsign_mcp.py'
const ARGS = `["run", "--script", "${SCRIPT}"]`

const CLIENTS = {
  claude: {
    label: () => 'Claude Code',
    intro: 'settings.assistant.claude.intro',
    where: 'terminal',
    code: () => `claude mcp add tollsign --env TOLLSIGN_URL=${server()} \\
  -- uv run --script ${SCRIPT}

claude plugin marketplace add /path/to/tollsign
claude plugin install tollsign@tollsign`,
  },
  shared: {
    label: () => t('settings.assistant.shared'),
    intro: 'settings.assistant.shared.intro',
    where: 'mcp.json',
    code: () => `{
  "mcpServers": {
    "tollsign": {
      "command": "uv",
      "args": ${ARGS},
      "env": { "TOLLSIGN_URL": "${server()}" }
    }
  }
}`,
  },
  vscode: {
    label: () => 'VS Code',
    intro: 'settings.assistant.vscode.intro',
    where: '.vscode/mcp.json',
    code: () => `{
  "servers": {
    "tollsign": {
      "type": "stdio",
      "command": "uv",
      "args": ${ARGS},
      "env": { "TOLLSIGN_URL": "${server()}" }
    }
  }
}`,
  },
  codex: {
    label: () => 'Codex',
    intro: 'settings.assistant.codex.intro',
    where: '~/.codex/config.toml',
    code: () => `[mcp_servers.tollsign]
command = "uv"
args = ${ARGS}
env = { TOLLSIGN_URL = "${server()}" }`,
  },
  http: {
    label: () => t('settings.assistant.http'),
    intro: 'settings.assistant.http.intro',
    where: 'terminal',
    code: () => `TOLLSIGN_URL=${server()} uv run --script ${SCRIPT} --http

http://127.0.0.1:8765/mcp`,
  },
} as const
type Client = keyof typeof CLIENTS

/** What to paste into an assistant so it can use this server, one block per kind of assistant. */
export function Assistants({ signIn }: { signIn: boolean }) {
  const [client, setClient] = useState<Client>('claude')
  const chosen = CLIENTS[client]
  return (
    <Section title={t('settings.assistant.title')} lead={t('settings.assistant.lead')}>
      <Filter
        label={t('settings.assistant.choose')}
        value={client}
        onChange={setClient}
        options={(Object.keys(CLIENTS) as Client[]).map((id) => ({ id, label: CLIENTS[id].label() }))}
      />
      <p className="max-w-prose text-sm text-muted">{t(chosen.intro)}</p>
      <CodeBlock code={chosen.code()} label={chosen.where} />
      <div className="flex max-w-prose flex-col gap-2 text-xs text-muted">
        <p>{t('settings.assistant.path')}</p>
        <p>{t(signIn ? 'settings.assistant.key.on' : 'settings.assistant.key.off')}</p>
        <p>{t('settings.assistant.local')}</p>
      </div>
      <TextLink {...link('guide', 'mcp')} className="self-start text-sm">
        {t('settings.assistant.guide')}
      </TextLink>
    </Section>
  )
}
