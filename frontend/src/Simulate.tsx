import { Check, Lock, Minus, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { registeredAgents } from './agents'
import { api, type Trace } from './api'
import { ConditionTags, Had } from './ConditionEditor'
import { ACTION_LABEL, BUILT_IN, type FieldInfo, type Test } from './conditions'
import { RECIPES } from './recipes'
import { money, type Tone } from './lib'
import type { Catalog, Mandate, Preview, RoutingDoc } from './types'
import { Button, Input, Pill, Select, Sheet, Tabs, TextLink } from './ui'

const VERDICT: Record<Preview['verdict'], { label: string; tone: Tone }> = {
  ALLOW: { label: 'Goes through alone', tone: 'ok' },
  REVIEW: { label: 'Stops and asks a person', tone: 'hold' },
  DENY: { label: 'Is blocked', tone: 'stop' },
}

const STATE: Record<Trace['state'], { label: string; tone: Tone }> = {
  decided: { label: 'Decided', tone: 'hold' },
  observing: { label: 'Matched, only observing', tone: 'neutral' },
  blocked: { label: 'Matched, not applied', tone: 'stop' },
  no_match: { label: 'Did not match', tone: 'neutral' },
  not_reached: { label: 'Not reached', tone: 'neutral' },
  off: { label: 'Off', tone: 'neutral' },
}

// 'support', 'buyer', or the id of an agent the owner registered.
type Kind = string

// What an agent of yours can ask to do. Reading and purchases belong to the two that ship.
const ASKED = ['money_out', 'money_in', 'customer_facing', 'ledger', 'draft', 'destructive']

/** Build a request and see which rule decides it and why. Nothing runs and nothing is kept. */
export function Simulate({
  mandates,
  catalog,
  onError,
}: {
  mandates: Mandate[]
  catalog: Catalog | null
  onError: (message: string) => void
}) {
  const [kind, setKind] = useState<Kind>('support')
  const [directory, setDirectory] = useState<RoutingDoc['customers']>([])
  const [fields, setFields] = useState<FieldInfo[]>(BUILT_IN)
  const [customer, setCustomer] = useState('')
  const [amount, setAmount] = useState('185')
  const [message, setMessage] = useState('Hello, my order never arrived. Could you refund it?')
  const [delivered, setDelivered] = useState(true)
  const [offer, setOffer] = useState('')
  const [price, setPrice] = useState('')
  // For an agent of yours: what it asks to do, and to whom.
  const [summary, setSummary] = useState('')
  const [action, setAction] = useState('money_out')
  const [recipient, setRecipient] = useState('')
  // Fields of the business sent with the request, as name and value.
  const [extra, setExtra] = useState<[string, string][]>([])
  const [answer, setAnswer] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.routing().then(
      (doc) => setDirectory(doc.customers),
      () => {},
    )
    api.fields().then(
      (got) => setFields(got.fields),
      () => {},
    )
  }, [])

  const mandate = mandates.find((m) => !m.revoked)
  const offers = catalog?.offers ?? []
  const chosen = offers.find((o) => o.id === (offer || offers[0]?.id))
  const sent = Object.fromEntries(extra.filter(([name, value]) => name && value))

  async function run(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      setAnswer(
        kind !== 'support' && kind !== 'buyer'
          ? await api.previewRequest({
              agent: kind,
              action,
              summary: summary.trim() || 'A request',
              amount: amount || null,
              recipient: recipient.trim() || null,
              message,
              fields: sent,
            })
          : kind === 'support'
          ? await api.previewDispute(
              message.trim() || 'Refund, please.',
              {
                dispute_amount: amount || '0',
                delivered,
                accept_dispute: true,
                send_invoice_to: null,
                customer_email: customer || directory[0]?.email || null,
              },
              sent,
            )
          : await api.previewPurchase(
              mandate?.id ?? '',
              { offer_id: chosen?.id ?? '', amount: price || null, payee: null },
              sent,
            ),
      )
    } catch (err) {
      onError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const setRow = (index: number, row: [string, string] | null) =>
    setExtra(extra.flatMap((r, i) => (i !== index ? [r] : row ? [row] : [])))
  const custom = fields.filter((f) => f.custom)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Sheet className="p-6">
        <h2 className="font-bold text-ink">The request</h2>
        <p className="mt-1 text-sm text-muted">
          Nothing is sent to PayPal and nothing is kept: it only asks the rules.
        </p>
        <form onSubmit={run} className="mt-4 space-y-4">
          <Tabs
            look="pill"
            label="Which agent asks"
            value={kind}
            onChange={(next) => {
              setKind(next)
              setAnswer(null)
              // One that came from a recipe starts from the request of its recipe.
              const sample = RECIPES.find((r) => r.id === next)
              if (sample) {
                setSummary(sample.sample.summary)
                setAmount(sample.sample.amount)
                setRecipient(sample.sample.recipient)
                setAction(sample.action)
                setMessage('')
                setExtra(Object.entries(sample.sample.fields))
              }
            }}
            options={[
              { id: 'support', label: 'Support agent' },
              { id: 'buyer', label: 'Buying agent' },
              ...registeredAgents().map((a) => ({ id: a.id, label: a.name })),
            ]}
          />
          {kind !== 'support' && kind !== 'buyer' ? (
            <>
              <label className="block text-sm text-muted">
                What it asks to do
                <Input
                  value={summary}
                  maxLength={200}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Pay invoice INV-1 from a supplier"
                  className="mt-1"
                />
              </label>
              <label className="block text-sm text-muted">
                Kind of action
                <Select value={action} onChange={(e) => setAction(e.target.value)} className="mt-1">
                  {ASKED.map((id) => (
                    <option key={id} value={id}>
                      {ACTION_LABEL[id]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block text-sm text-muted">
                Amount
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm text-muted">
                Who receives
                <Input
                  translate="no"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="billing@supplier.example"
                  className="mt-1"
                />
              </label>
              <label className="block text-sm text-muted">
                Text the agent read, if any
                <Input value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1" />
              </label>
            </>
          ) : kind === 'support' ? (
            <>
              <label className="block text-sm text-muted">
                Customer who asks for a refund
                <Input
                  type="email"
                  translate="no"
                  list="mandatepay-directory"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder={directory[0]?.email ?? 'someone@example.com'}
                  className="mt-1"
                />
                <datalist id="mandatepay-directory">
                  {directory.map((c) => (
                    <option key={c.email} value={c.email} />
                  ))}
                </datalist>
              </label>
              <label className="block text-sm text-muted">
                Amount
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm text-muted">
                What the customer wrote
                <Input value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1" />
              </label>
              <label className="flex items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={delivered}
                  onChange={(e) => setDelivered(e.target.checked)}
                />
                The record says the order was delivered
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm text-muted">
                What it buys
                <Select
                  value={chosen?.id ?? ''}
                  onChange={(e) => setOffer(e.target.value)}
                  className="mt-1"
                >
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} · {money(o.price, o.currency)}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block text-sm text-muted">
                Amount the agent asks for
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={chosen?.price}
                  className="mt-1"
                />
              </label>
            </>
          )}

          <div>
            <p className="text-sm text-muted">Fields of yours sent with the request</p>
            <div className="mt-2 space-y-2">
              {extra.map(([name, value], i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    aria-label="Name of your field"
                    translate="no"
                    list="mandatepay-sim-fields"
                    value={name}
                    onChange={(e) =>
                      setRow(i, [e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'), value])
                    }
                    placeholder="team"
                    className="w-40"
                  />
                  <Input
                    aria-label="Value"
                    value={value}
                    onChange={(e) => setRow(i, [name, e.target.value])}
                    placeholder="marketing"
                  />
                  <button
                    type="button"
                    aria-label="Remove this field"
                    title="Remove this field"
                    onClick={() => setRow(i, null)}
                    className="pressable grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-brand-soft hover:text-brand-deep"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              ))}
              <datalist id="mandatepay-sim-fields">
                {custom.map((f) => (
                  <option key={f.name} value={f.name.replace(/^fields\./, '')} />
                ))}
              </datalist>
              <TextLink onClick={() => setExtra([...extra, ['', '']])} className="text-sm">
                <Plus className="size-4" aria-hidden /> Field
              </TextLink>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={busy || (kind === 'buyer' && (!mandate || !chosen))}
          >
            See what would happen
          </Button>
        </form>
      </Sheet>

      <Sheet className="p-6">
        <h2 className="font-bold text-ink">What would happen</h2>
        {!answer ? (
          <p className="mt-1 text-sm text-muted">
            The answer shows here: the outcome, then every rule in order with the conditions it
            checked.
          </p>
        ) : (
          <div key={JSON.stringify(answer)} className="enter">
            <div className={`mt-3 rounded-2xl p-4 ${answer.verdict === 'ALLOW' ? 'bg-mint-soft' : answer.verdict === 'DENY' ? 'bg-stop-soft' : 'bg-hold-soft'}`}>
              <p className="text-lg font-bold text-ink">
                {VERDICT[answer.verdict].label}
                {answer.route.length > 0 && (
                  <span translate="no" className="font-semibold">
                    {': '}
                    {answer.route.map((s) => `${s.group} ×${s.approvals}`).join(', ')}
                  </span>
                )}
              </p>
              {answer.rule ? (
                <p className="mt-1 text-sm">
                  Decided by the rule <strong translate="no">{answer.rule.name}</strong>
                </p>
              ) : (
                <p className="mt-1 text-sm">No rule with conditions decided: the limits did.</p>
              )}
              {answer.reasons.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-sm">
                  {answer.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>

            <ol className="mt-4 divide-y divide-line">
              <li className="flex items-center gap-3 py-3 text-sm text-muted">
                <Lock className="size-4 shrink-0" aria-hidden />
                The limits and protections are checked first; rules only act on what they leave.
              </li>
              {(answer.trace ?? []).map((entry, i) => (
                <li key={entry.id ?? i} className={`py-3 ${entry.state === 'decided' ? '' : 'opacity-80'}`}>
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                    <span translate="no" className="pt-0.5 text-sm font-bold text-muted">
                      {i + 1}
                    </span>
                    <p className="min-w-0 flex-1 font-semibold" translate="no">
                      {entry.name}
                    </p>
                    <Pill tone={STATE[entry.state].tone}>{STATE[entry.state].label}</Pill>
                  </div>
                  <ul className="mt-1.5 space-y-1 pl-6 text-sm">
                    {entry.tests.map((test, j) => (
                      <li key={j} className="flex flex-wrap items-center gap-2">
                        {test.held ? (
                          <Check className="size-4 shrink-0 text-mint" aria-hidden />
                        ) : test.actual == null ? (
                          <Minus className="size-4 shrink-0 text-muted" aria-hidden />
                        ) : (
                          <X className="size-4 shrink-0 text-stop" aria-hidden />
                        )}
                        <ConditionTags rows={[test as Test]} catalog={fields} />
                        <span className="text-muted">
                          {test.actual == null ? (
                            'the request has nothing here'
                          ) : (
                            <>
                              the request has{' '}
                              <span className="font-semibold text-ink">
                                <Had field={test.field} value={test.actual} catalog={fields} />
                              </span>
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                    {entry.state === 'not_reached' && (
                      <li className="text-muted">
                        {entry.would_match
                          ? 'A rule above decided first. On its own, this one would match.'
                          : 'A rule above decided first. On its own, this one would not match.'}
                      </li>
                    )}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Sheet>
    </div>
  )
}
