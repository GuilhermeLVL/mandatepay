import { Check, Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { registeredAgents } from '@/core/agents'
import { api, type ApiKey, type Scope } from '@/core/api'
import type { Tone } from '@/core/lib'
import { keys as queryKeys, queryClient, useKeys } from '@/data/queries'
import { tr } from '@/i18n'
import {
  Async,
  Button,
  Checkbox,
  CodeBlock,
  ConfirmDialog,
  Dialog,
  Field,
  Input,
  Section,
  Select,
  Status,
  Time,
  cx,
  toast,
} from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const SCOPES: { id: Scope; label: string; hint: string }[] = [
  { id: 'requests:write', label: 'Send requests', hint: 'Start a task for an agent and preview one.' },
  { id: 'requests:read', label: 'Read requests', hint: 'What was asked, what happened, the proof files and the audit log.' },
  { id: 'decisions:write', label: 'Approve and reject', hint: 'Answer a request that stopped.' },
  { id: 'rules:read', label: 'Read rules', hint: 'Rules, limits, budgets, groups and customers.' },
  { id: 'rules:write', label: 'Change rules', hint: 'Save rules and limits, sign and revoke budgets.' },
]

const PRESETS: { id: string; label: string; hint: string; scopes: Scope[] }[] = [
  { id: 'agent', label: 'An agent', hint: 'sends requests', scopes: ['requests:write'] },
  { id: 'rules', label: 'Rules from your repository', hint: 'applies the file', scopes: ['rules:read', 'rules:write'] },
  { id: 'read', label: 'Read only', hint: 'a dashboard, an audit', scopes: ['requests:read', 'rules:read'] },
]

const STATUS: Record<ApiKey['status'], { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'ok' },
  expired: { label: 'Expired', tone: 'hold' },
  revoked: { label: 'Revoked', tone: 'neutral' },
}

const scopeLabel = (scope: Scope) => SCOPES.find((s) => s.id === scope)?.label ?? scope
const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.keys })

// Who asks does not approve, nor write the rules it is held to: a key that sends requests
// cannot also answer them or change the rules.
const GUARDS: Scope[] = ['decisions:write', 'rules:write']

function Point({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className="flex gap-2">
      {ok ? (
        <Check className="mt-0.5 size-4 shrink-0 text-mint" aria-hidden />
      ) : (
        <X className="mt-0.5 size-4 shrink-0 text-stop" aria-hidden />
      )}
      <span>{tr(children)}</span>
    </li>
  )
}

/** The form of a new key: what it is for, said twice, as boxes and in words. */
function NewKey({ onMade }: { onMade: (key: { name: string; secret: string }) => void }) {
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<Scope[]>(['requests:write'])
  const [agent, setAgent] = useState('')
  const [days, setDays] = useState('90')
  const [busy, setBusy] = useState(false)

  const has = (scope: Scope) => scopes.includes(scope)
  const barred = (scope: Scope) =>
    (GUARDS.includes(scope) && has('requests:write')) || (scope === 'requests:write' && GUARDS.some(has))
  const toggle = (scope: Scope) => setScopes(has(scope) ? scopes.filter((s) => s !== scope) : [...scopes, scope])

  async function create(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const key = await api.createKey({
        name: name.trim(),
        scopes,
        agent: has('requests:write') && agent ? agent : null,
        expires_in_days: Number(days),
      })
      await refresh()
      onMade({ name: key.name, secret: key.secret })
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={create} className="grid gap-6 *:min-w-0 lg:grid-cols-3">
      <div className="flex flex-col gap-5 lg:col-span-2">
        <Field label={tr('Name')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Support agent, production')} />
        </Field>

        <div>
          <p className="text-sm font-semibold">{tr('What it is for')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={preset.scopes.join() === scopes.join()}
                onClick={() => setScopes(preset.scopes)}
                className="target pressable rounded-md border border-line px-3.5 py-2 text-left text-sm font-bold hover:border-muted aria-pressed:border-brand-deep aria-pressed:bg-brand-soft"
              >
                {tr(preset.label)}
                <span className="block text-xs font-normal text-muted">{tr(preset.hint)}</span>
              </button>
            ))}
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">{tr('What this key may do')}</legend>
          <ul className="mt-1 divide-y divide-line">
            {SCOPES.map((scope) => (
              <li key={scope.id} className={cx('py-2.5', barred(scope.id) && 'opacity-50')}>
                <Checkbox checked={has(scope.id)} disabled={barred(scope.id)} onChange={() => toggle(scope.id)}>
                  <span className="font-semibold">{tr(scope.label)}</span>
                  <span className="block text-muted">{tr(scope.hint)}</span>
                </Checkbox>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            {tr('Who asks does not approve: a key that sends requests can never answer them or change the rules.')}
          </p>
        </fieldset>

        <div className="grid gap-3 *:min-w-0 sm:grid-cols-2">
          {has('requests:write') && (
            <Field label={tr('Speaks for')}>
              <Select value={agent} onChange={(e) => setAgent(e.target.value)}>
                <option value="">{tr('Either agent')}</option>
                <option value="support">{tr('Support agent')}</option>
                <option value="buyer">{tr('Buying agent')}</option>
                {registeredAgents().map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label={tr('Valid for')}>
            <Select value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="30">{tr('30 days')}</option>
              <option value="90">{tr('90 days')}</option>
              <option value="180">{tr('180 days')}</option>
              <option value="365">{tr('One year')}</option>
            </Select>
          </Field>
        </div>

        <Button type="submit" variant="primary" loading={busy} disabled={!name.trim() || scopes.length === 0} className="self-start">
          {tr('Create key')}
        </Button>
      </div>

      <aside className="flex flex-col gap-4 text-sm" aria-live="polite">
        <div>
          <h3 className="font-bold text-muted">{tr('In words: this key can')}</h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {scopes.length === 0 ? (
              <Point ok={false}>Nothing yet.</Point>
            ) : (
              SCOPES.filter((s) => has(s.id)).map((s) => (
                <Point key={s.id} ok>
                  {s.label}
                </Point>
              ))
            )}
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-muted">{tr('And cannot')}</h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {SCOPES.filter((s) => !has(s.id)).map((s) => (
              <Point key={s.id} ok={false}>
                {s.label}
              </Point>
            ))}
            <Point ok={false}>Make or revoke keys</Point>
          </ul>
        </div>
      </aside>
    </form>
  )
}

/** Keys for agents and systems: who may call this server without the console, and for what. */
export function Keys() {
  const list = useKeys()
  const [making, setMaking] = useState(false)
  // The secret of the key just made. Shown once; it is gone when this is closed.
  const [made, setMade] = useState<{ name: string; secret: string } | null>(null)
  const [revoking, setRevoking] = useState<ApiKey | null>(null)
  const [busy, setBusy] = useState(false)

  async function revoke() {
    if (!revoking) return
    setBusy(true)
    try {
      await api.revokeKey(revoking.id)
      await refresh()
      toast.done(tr('Key revoked'))
      setRevoking(null)
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title={tr('Keys')}
      lead={tr('For agents and systems that call this server without the console. Each key does only what you allow and expires on its own.')}
      action={
        <Button variant="primary" onClick={() => setMaking(true)}>
          <Plus className="size-4" aria-hidden /> {tr('New key')}
        </Button>
      }
    >
      <Async
        query={list}
        empty={
          <p className="text-sm text-muted">
            {tr('No key yet. Without one, an agent reaches this server the same way anyone else does.')}
          </p>
        }
      >
        {(all) => (
          <ul className="divide-y divide-line">
            {all.map((key) => (
              <li
                key={key.id}
                className={cx('flex flex-wrap items-center gap-x-4 gap-y-2 py-3', key.status !== 'active' && 'opacity-60')}
              >
                <div className="min-w-40 flex-1">
                  <p translate="no" className="font-bold wrap-anywhere">
                    {key.name}
                  </p>
                  <p className="text-xs text-muted">
                    <span translate="no" className="font-mono">
                      {key.prefix}…{key.last4}
                    </span>
                    {' · '}
                    {key.last_used_at ? (
                      <>
                        {tr('last used')} <Time iso={key.last_used_at} />
                      </>
                    ) : (
                      tr('never used')
                    )}
                    {key.status === 'active' && (
                      <>
                        {' · '}
                        {tr('expires')} <Time iso={key.expires_at} />
                      </>
                    )}
                  </p>
                </div>
                <span className="flex flex-wrap gap-1.5">
                  {key.scopes.map((scope) => (
                    <span key={scope} className="rounded-sm bg-paper px-2 py-0.5 text-xs font-semibold">
                      {tr(scopeLabel(scope))}
                    </span>
                  ))}
                </span>
                <Status tone={STATUS[key.status].tone}>{tr(STATUS[key.status].label)}</Status>
                {key.status === 'active' && (
                  <Button variant="danger" size="sm" onClick={() => setRevoking(key)}>
                    {tr('Revoke')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Async>

      <Dialog open={making} onClose={() => setMaking(false)} title={tr('New key')} size="lg">
        <NewKey
          onMade={(key) => {
            setMaking(false)
            setMade(key)
          }}
        />
      </Dialog>

      <Dialog
        open={made !== null}
        onClose={() => setMade(null)}
        title={
          <>
            {tr('Key created:')} <span translate="no">{made?.name}</span>
          </>
        }
        lead={tr('Copy it now. After you close this, only its beginning and end are kept, and it cannot be shown again.')}
        footer={
          <Button variant="primary" onClick={() => setMade(null)}>
            {tr('I copied it')}
          </Button>
        }
      >
        {made && (
          <div className="flex flex-col gap-3">
            <CodeBlock code={made.secret} label={tr('Key')} />
            <p className="text-sm text-muted">{tr('Send it with every request:')}</p>
            <CodeBlock
              code={`curl ${window.location.origin}/api/me \\\n  -H "Authorization: Bearer $MANDATEPAY_KEY"`}
              label="curl"
            />
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        onConfirm={revoke}
        loading={busy}
        title={tr('Revoke this key?')}
        confirmLabel={tr('Yes, revoke')}
      >
        {tr('Whatever uses this key stops being answered at once. A revoked key cannot be brought back.')}
      </ConfirmDialog>
    </Section>
  )
}
