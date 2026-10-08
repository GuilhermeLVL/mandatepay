import { Check, Lock, Minus, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { registeredAgents } from '@/core/agents'
import { api, type Trace } from '@/core/api'
import { ACTION_LABEL, type FieldInfo, type Test } from '@/core/conditions'
import { money, type Tone } from '@/core/lib'
import { RECIPES } from '@/core/recipes'
import type { Preview } from '@/core/types'
import { useCatalog, useMandates, useRouting } from '@/data/queries'
import { tr } from '@/i18n'
import { Button, Card, Checkbox, Field, IconButton, Input, Note, Section, Select, Status, Textarea, toast } from '@/ui'
import { ConditionTags, Had } from './Conditions'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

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

// What an agent of yours can ask to do. Reading and purchases belong to the two that ship.
const ASKED = ['money_out', 'money_in', 'customer_facing', 'ledger', 'draft', 'destructive']

/** Build a request and see which rule decides it and why. Nothing runs and nothing is kept. */
export function TryRequest({ fields }: { fields: FieldInfo[] }) {
  const directory = useRouting().data?.customers ?? []
  const offers = useCatalog().data?.offers ?? []
  const mandate = useMandates().data?.find((m) => !m.revoked)
  // 'support', 'buyer', or the id of an agent the owner registered.
  const [kind, setKind] = useState('support')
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

  const chosen = offers.find((o) => o.id === (offer || offers[0]?.id))
  const sent = Object.fromEntries(extra.filter(([name, value]) => name && value))
  const own = kind !== 'support' && kind !== 'buyer'

  function choose(next: string) {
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
  }

  async function run(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      setAnswer(
        own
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
            : await api.previewPurchase(mandate?.id ?? '', { offer_id: chosen?.id ?? '', amount: price || null, payee: null }, sent),
      )
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  const setRow = (index: number, row: [string, string] | null) =>
    setExtra(extra.flatMap((r, i) => (i !== index ? [r] : row ? [row] : [])))
  const custom = fields.filter((f) => f.custom)
  const amountField = (
    <Field label={tr('Amount')}>
      <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
    </Field>
  )

  return (
    <div className="grid items-start gap-4 *:min-w-0 lg:grid-cols-2">
      <Card className="px-5 py-6 sm:px-6">
        <Section title={tr('The request')} lead={tr('Nothing is sent to PayPal and nothing is kept: it only asks the rules.')}>
          <form onSubmit={run} className="flex flex-col gap-4">
            <Field label={tr('Which agent asks')}>
              <Select value={kind} onChange={(e) => choose(e.target.value)}>
                <option value="support">{tr('Support agent')}</option>
                <option value="buyer">{tr('Buying agent')}</option>
                {registeredAgents().map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            {own ? (
              <>
                <Field label={tr('What it asks to do')}>
                  <Input
                    value={summary}
                    maxLength={200}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder={tr('Pay invoice INV-1 from a supplier')}
                  />
                </Field>
                <Field label={tr('Kind of action')}>
                  <Select value={action} onChange={(e) => setAction(e.target.value)}>
                    {ASKED.map((id) => (
                      <option key={id} value={id}>
                        {tr(ACTION_LABEL[id])}
                      </option>
                    ))}
                  </Select>
                </Field>
                {amountField}
                <Field label={tr('Who receives')}>
                  <Input
                    translate="no"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="billing@supplier.example"
                  />
                </Field>
                <Field label={tr('Text the agent read, if any')}>
                  <Textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
                </Field>
              </>
            ) : kind === 'support' ? (
              <>
                <Field label={tr('Customer who asks for a refund')}>
                  <Input
                    type="email"
                    translate="no"
                    list="mandatepay-directory"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder={directory[0]?.email ?? 'someone@example.com'}
                  />
                </Field>
                <datalist id="mandatepay-directory">
                  {directory.map((c) => (
                    <option key={c.email} value={c.email} />
                  ))}
                </datalist>
                {amountField}
                <Field label={tr('What the customer wrote')}>
                  <Textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
                </Field>
                <Checkbox checked={delivered} onChange={(e) => setDelivered(e.target.checked)}>
                  {tr('The record says the order was delivered')}
                </Checkbox>
              </>
            ) : (
              <>
                <Field label={tr('What it buys')}>
                  <Select value={chosen?.id ?? ''} onChange={(e) => setOffer(e.target.value)} translate="no">
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} · {money(o.price, o.currency)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={tr('Amount the agent asks for')}>
                  <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={chosen?.price} />
                </Field>
              </>
            )}

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold">{tr('Fields of yours sent with the request')}</legend>
              {extra.map(([name, value], i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    aria-label={tr('Name of your field')}
                    translate="no"
                    list="mandatepay-sim-fields"
                    value={name}
                    onChange={(e) => setRow(i, [e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'), value])}
                    placeholder="team"
                    className="max-w-40"
                  />
                  <Input aria-label={tr('Value')} value={value} onChange={(e) => setRow(i, [name, e.target.value])} placeholder="marketing" />
                  <IconButton label={tr('Remove this field')} onClick={() => setRow(i, null)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              ))}
              <datalist id="mandatepay-sim-fields">
                {custom.map((f) => (
                  <option key={f.name} value={f.name.replace(/^fields\./, '')} />
                ))}
              </datalist>
              <Button size="sm" className="self-start" onClick={() => setExtra([...extra, ['', '']])}>
                <Plus className="size-4" aria-hidden /> {tr('Field')}
              </Button>
            </fieldset>

            <Button type="submit" variant="primary" loading={busy} disabled={kind === 'buyer' && (!mandate || !chosen)} className="self-start">
              {tr('See what would happen')}
            </Button>
          </form>
        </Section>
      </Card>

      <Card className="px-5 py-6 sm:px-6" aria-live="polite">
        <Section title={tr('What would happen')}>
          {!answer ? (
            <p className="text-sm text-muted">
              {tr('The answer shows here: the outcome, then every rule in order with the conditions it checked.')}
            </p>
          ) : (
            <>
              <Note
                tone={VERDICT[answer.verdict].tone}
                title={
                  <>
                    {tr(VERDICT[answer.verdict].label)}
                    {answer.route.length > 0 && (
                      <span translate="no">: {answer.route.map((s) => `${s.group} ×${s.approvals}`).join(', ')}</span>
                    )}
                  </>
                }
              >
                <p>
                  {answer.rule ? (
                    <>
                      {tr('Decided by the rule')} <strong>{tr(answer.rule.name)}</strong>
                    </>
                  ) : (
                    tr('No rule with conditions decided: the limits did.')
                  )}
                </p>
                {answer.reasons.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-0.5">
                    {answer.reasons.map((reason) => (
                      <li key={reason}>{tr(reason)}</li>
                    ))}
                  </ul>
                )}
              </Note>

              <ol className="divide-y divide-line">
                <li className="flex items-center gap-3 py-3 text-sm text-muted">
                  <Lock className="size-4 shrink-0" aria-hidden />
                  {tr('The limits and protections are checked first; rules only act on what they leave.')}
                </li>
                {(answer.trace ?? []).map((entry, i) => (
                  <li key={entry.id ?? i} className="py-3">
                    <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                      <span translate="no" className="tabular pt-0.5 text-sm font-bold text-muted">
                        {i + 1}
                      </span>
                      <p className="min-w-32 flex-1 font-semibold">{tr(entry.name)}</p>
                      <Status tone={STATE[entry.state].tone}>{tr(STATE[entry.state].label)}</Status>
                    </div>
                    <ul className="mt-1.5 flex flex-col gap-1 pl-6 text-sm">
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
                              tr('the request has nothing here')
                            ) : (
                              <>
                                {tr('the request has')}{' '}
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
                          {tr(
                            entry.would_match
                              ? 'A rule above decided first. On its own, this one would match.'
                              : 'A rule above decided first. On its own, this one would not match.',
                          )}
                        </li>
                      )}
                    </ul>
                  </li>
                ))}
              </ol>
            </>
          )}
        </Section>
      </Card>
    </div>
  )
}
