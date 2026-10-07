import { Check, Copy, KeyRound, Plus, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { registeredAgents } from './agents'
import { api, type ApiKey, type Scope } from './api'
import { when, type Tone } from './lib'
import { Button, Input, Pill, Select, Sheet, TextLink } from './ui'

const SCOPES: { id: Scope; label: string; hint: string }[] = [
  { id: 'requests:write', label: 'Send requests', hint: 'Start a task for an agent and preview one.' },
  {
    id: 'requests:read',
    label: 'Read requests',
    hint: 'What was asked, what happened, the proof files and the audit log.',
  },
  { id: 'decisions:write', label: 'Approve and reject', hint: 'Answer a request that stopped.' },
  { id: 'rules:read', label: 'Read rules', hint: 'Rules, limits, budgets, groups and customers.' },
  { id: 'rules:write', label: 'Change rules', hint: 'Save rules and limits, sign and revoke budgets.' },
]

const PRESETS: { id: string; label: string; hint: string; scopes: Scope[] }[] = [
  { id: 'agent', label: 'An agent', hint: 'sends requests', scopes: ['requests:write'] },
  {
    id: 'rules',
    label: 'Rules from your repository',
    hint: 'applies the file',
    scopes: ['rules:read', 'rules:write'],
  },
  {
    id: 'read',
    label: 'Read only',
    hint: 'a dashboard, an audit',
    scopes: ['requests:read', 'rules:read'],
  },
]

const STATUS: Record<ApiKey['status'], { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'ok' },
  expired: { label: 'Expired', tone: 'hold' },
  revoked: { label: 'Revoked', tone: 'neutral' },
}

const label = (scope: Scope) => SCOPES.find((s) => s.id === scope)?.label ?? scope

/** Keys for agents and systems: who may call this server without the console, and for what. */
export function Keys({ onError }: { onError: (message: string) => void }) {
  const [keys, setKeys] = useState<ApiKey[] | null>(null)
  const [making, setMaking] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<Scope[]>(['requests:write'])
  const [agent, setAgent] = useState('')
  const [days, setDays] = useState('90')
  // The secret of the key just made. Shown once; it is gone when this is closed.
  const [made, setMade] = useState<{ name: string; secret: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [revoking, setRevoking] = useState<string | null>(null)

  useEffect(() => {
    api.keys().then(setKeys, (e: Error) => onError(e.message))
  }, [onError])

  const has = (scope: Scope) => scopes.includes(scope)
  // Who asks does not approve, nor write the rules it is held to: a key that sends requests
  // cannot also answer them or change the rules.
  const guards: Scope[] = ['decisions:write', 'rules:write']
  const barred = (scope: Scope) =>
    (guards.includes(scope) && has('requests:write')) ||
    (scope === 'requests:write' && guards.some(has))
  const toggle = (scope: Scope) =>
    setScopes(has(scope) ? scopes.filter((s) => s !== scope) : [...scopes, scope])

  async function create() {
    try {
      const key = await api.createKey({
        name: name.trim(),
        scopes,
        agent: has('requests:write') && agent ? agent : null,
        expires_in_days: Number(days),
      })
      setMade({ name: key.name, secret: key.secret })
      setKeys(await api.keys())
      setMaking(false)
      setName('')
      setCopied(false)
    } catch (e) {
      onError((e as Error).message)
    }
  }

  async function revoke(id: string) {
    try {
      await api.revokeKey(id)
      setKeys(await api.keys())
      setRevoking(null)
    } catch (e) {
      onError((e as Error).message)
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // No clipboard here (an insecure page, a denied permission): the text can still be selected.
    }
  }

  const can = SCOPES.filter((s) => has(s.id))
  const cannot = SCOPES.filter((s) => !has(s.id))
  const point = (ok: boolean, body: ReactNode, key: string) => (
    <li key={key} className="flex gap-2">
      {ok ? (
        <Check className="mt-0.5 size-4 shrink-0 text-mint" aria-hidden />
      ) : (
        <X className="mt-0.5 size-4 shrink-0 text-stop" aria-hidden />
      )}
      <span>{body}</span>
    </li>
  )

  return (
    <Sheet className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 p-6">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-bold text-ink">
            <KeyRound className="size-4" aria-hidden /> Keys
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            For agents and systems that call this server without the console. Each key does only
            what you allow and expires on its own.
          </p>
        </div>
        {!making && !made && (
          <Button variant="primary" onClick={() => setMaking(true)}>
            <Plus className="size-4" aria-hidden /> New key
          </Button>
        )}
      </div>

      {made && (
        <div className="enter border-t border-line bg-wash p-6">
          <h3 className="font-bold text-ink">
            Key created: <span translate="no">{made.name}</span>
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Copy it now. After you close this, only its beginning and end are kept, and it cannot
            be shown again.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-3 pl-4">
            <code translate="no" className="min-w-0 flex-1 font-mono text-sm break-all text-white">
              {made.secret}
            </code>
            <Button onClick={() => copy(made.secret)}>
              {copied ? (
                <Check className="size-4 text-mint" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted">Send it with every request:</p>
          <pre
            translate="no"
            className="scroll-thin mt-2 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-white"
          >
            {'curl http://127.0.0.1:8000/me \\\n  -H "Authorization: Bearer $MANDATEPAY_KEY"'}
          </pre>
          <Button variant="primary" className="mt-4" onClick={() => setMade(null)}>
            I copied it
          </Button>
        </div>
      )}

      {making && (
        <div className="enter grid gap-6 border-t border-line p-6 lg:grid-cols-[1fr_17rem]">
          <div className="space-y-5">
            <label className="block text-sm text-muted">
              Name
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Support agent, production"
                className="mt-1"
              />
            </label>

            <div>
              <p className="text-sm text-muted">What it is for</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={preset.scopes.join() === scopes.join()}
                    onClick={() => setScopes(preset.scopes)}
                    className="pressable rounded-xl border border-line px-3.5 py-2 text-left text-sm font-bold hover:border-muted aria-pressed:border-brand-deep aria-pressed:bg-brand-soft"
                  >
                    {preset.label}
                    <span className="block text-xs font-normal text-muted">{preset.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <fieldset>
              <legend className="text-sm text-muted">What this key may do</legend>
              <ul className="mt-2 divide-y divide-line">
                {SCOPES.map((scope) => (
                  <li key={scope.id}>
                    <label
                      className={`flex items-start gap-3 py-2.5 ${barred(scope.id) ? 'opacity-50' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={has(scope.id)}
                        disabled={barred(scope.id)}
                        onChange={() => toggle(scope.id)}
                      />
                      <span>
                        <span className="font-semibold text-ink">{scope.label}</span>
                        <span className="block text-sm text-muted">{scope.hint}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                Who asks does not approve: a key that sends requests can never answer them or change the rules.
              </p>
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              {has('requests:write') && (
                <label className="text-sm text-muted">
                  Speaks for
                  <Select value={agent} onChange={(e) => setAgent(e.target.value)} className="mt-1">
                    <option value="">Either agent</option>
                    <option value="support">Support agent</option>
                    <option value="buyer">Buying agent</option>
                    {registeredAgents().map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </label>
              )}
              <label className="text-sm text-muted">
                Valid for
                <Select value={days} onChange={(e) => setDays(e.target.value)} className="mt-1">
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="180">180 days</option>
                  <option value="365">One year</option>
                </Select>
              </label>
            </div>

            <div className="flex gap-2">
              <Button
                variant="primary"
                disabled={!name.trim() || scopes.length === 0}
                onClick={create}
              >
                Create key
              </Button>
              <Button onClick={() => setMaking(false)}>Cancel</Button>
            </div>
          </div>

          <aside className="space-y-4 text-sm">
            <div>
              <h3 className="font-bold text-muted">In words: this key can</h3>
              <ul className="mt-2 space-y-1.5">
                {can.length === 0
                  ? point(false, 'Nothing yet.', 'none')
                  : can.map((s) => point(true, s.label, s.id))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-muted">And cannot</h3>
              <ul className="mt-2 space-y-1.5">
                {cannot.map((s) => point(false, s.label, s.id))}
                {point(false, 'Make or revoke keys', 'keys')}
              </ul>
            </div>
          </aside>
        </div>
      )}

      <div className="border-t border-line">
        {keys === null ? (
          <p className="p-6 text-sm text-muted">Loading.</p>
        ) : keys.length === 0 ? (
          <p className="p-6 text-sm text-muted">
            No key yet. Without one, an agent reaches this server the same way anyone else does.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {keys.map((key) => (
              <li
                key={key.id}
                className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4 ${key.status === 'active' ? '' : 'opacity-60'}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink" translate="no">
                    {key.name}
                  </p>
                  <p className="text-xs text-muted">
                    <span translate="no" className="font-mono">
                      {key.prefix}…{key.last4}
                    </span>
                    {key.last_used_at ? (
                      <>
                        {' · '}last used <span translate="no">{when(key.last_used_at)}</span>
                      </>
                    ) : (
                      <>{' · '}never used</>
                    )}
                    {key.status === 'active' && (
                      <>
                        {' · '}expires <span translate="no">{when(key.expires_at)}</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="flex flex-wrap gap-1.5">
                  {key.scopes.map((scope) => (
                    <span
                      key={scope}
                      className="rounded-lg bg-paper px-2 py-0.5 text-xs font-semibold text-ink"
                    >
                      {label(scope)}
                    </span>
                  ))}
                </span>
                <Pill tone={STATUS[key.status].tone}>{STATUS[key.status].label}</Pill>
                {key.status === 'active' &&
                  (revoking === key.id ? (
                    <span className="flex gap-2">
                      <Button variant="danger" onClick={() => revoke(key.id)}>
                        Yes, revoke
                      </Button>
                      <Button onClick={() => setRevoking(null)}>Keep it</Button>
                    </span>
                  ) : (
                    <TextLink onClick={() => setRevoking(key.id)} className="text-sm text-stop">
                      Revoke
                    </TextLink>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  )
}
