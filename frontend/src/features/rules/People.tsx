import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/core/api'
import type { RoutingDoc } from '@/core/types'
import { keys, queryClient } from '@/data/queries'
import { tr } from '@/i18n'
import { Button, Card, CodeBlock, Field, IconButton, Input, Money, Note, Section, Select, Textarea, toast } from '@/ui'
import { TIERS } from './model'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

/**
 * The people who decide, by group, and the customers on the other side. Edits change the page
 * and wait for Save, with the rules.
 */
export function People({
  doc,
  dirty,
  onChange,
  onImported,
}: {
  doc: RoutingDoc
  dirty: boolean
  onChange: (next: Partial<RoutingDoc>) => void
  // The server took new customers: what it has now replaces what is on the page.
  onImported: (fresh: RoutingDoc) => void
}) {
  const [sheet, setSheet] = useState('')
  const [busy, setBusy] = useState(false)
  const [imported, setImported] = useState<string | null>(null)

  async function importSheet() {
    setBusy(true)
    try {
      const result = await api.importCustomers(sheet)
      const fresh = await api.routing()
      queryClient.setQueryData(keys.routing, fresh)
      onImported(fresh)
      setSheet('')
      setImported(`${result.imported} / ${result.errors.length}`)
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="px-5 py-6 sm:px-8">
        <Section
          title={tr('Groups')}
          lead={tr('People who decide on a subject. Members are approver names, separated by commas.')}
        >
          <ul className="flex flex-col gap-3">
            {doc.groups.map((group, i) => (
              <li key={i} className="flex flex-wrap items-end gap-2">
                <Field label={tr('Group name')} className="w-full sm:w-48">
                  <Input
                    value={group.name}
                    onChange={(e) =>
                      onChange({ groups: doc.groups.map((g, j) => (j === i ? { ...g, name: e.target.value } : g)) })
                    }
                  />
                </Field>
                <Field label={tr('Members')} className="min-w-48 flex-1">
                  <Input
                    translate="no"
                    value={group.members.join(', ')}
                    onChange={(e) =>
                      onChange({
                        groups: doc.groups.map((g, j) =>
                          j === i ? { ...g, members: e.target.value.split(',').map((m) => m.trim()).filter(Boolean) } : g,
                        ),
                      })
                    }
                  />
                </Field>
                <IconButton label={tr('Delete group')} onClick={() => onChange({ groups: doc.groups.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button
            className="self-start"
            onClick={() =>
              onChange({ groups: [...doc.groups, { name: `${tr('Group')} ${doc.groups.length + 1}`, members: [] }] })
            }
          >
            <Plus className="size-4" aria-hidden /> {tr('Add a group')}
          </Button>
        </Section>
      </Card>

      <Card className="px-5 py-6 sm:px-8">
        <Section
          title={tr('Customers')}
          lead={tr('Who is on the other side. Matched by the email PayPal reports, never by what a message claims.')}
        >
          <ul className="divide-y divide-line">
            {doc.customers.map((c, i) => {
              const set = (patch: Partial<typeof c>) =>
                onChange({ customers: doc.customers.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
              return (
                <li key={i} className="grid gap-3 py-4 *:min-w-0 first:pt-0 sm:grid-cols-2 lg:grid-cols-6">
                  <Field label={tr('Email')} className="lg:col-span-2">
                    <Input type="email" translate="no" value={c.email} onChange={(e) => set({ email: e.target.value })} />
                  </Field>
                  <Field label={tr('Name')} className="lg:col-span-2">
                    <Input translate="no" value={c.name} onChange={(e) => set({ name: e.target.value })} />
                  </Field>
                  <Field label={tr('Customer category')} className="lg:col-span-2">
                    <Select value={c.tier} onChange={(e) => set({ tier: e.target.value })} translate="no">
                      {TIERS.map((tier) => (
                        <option key={tier}>{tier}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={tr('Customer since')} className="lg:col-span-2">
                    <Input type="date" value={c.since ?? ''} onChange={(e) => set({ since: e.target.value || null })} />
                  </Field>
                  <Field
                    label={
                      <>
                        {tr('Paid so far')} (<Money amount={c.lifetime_value || 0} />)
                      </>
                    }
                    className="lg:col-span-2"
                  >
                    <Input
                      type="number"
                      min="0"
                      value={c.lifetime_value}
                      onChange={(e) => set({ lifetime_value: e.target.value || '0' })}
                    />
                  </Field>
                  <div className="flex items-end justify-end lg:col-span-2">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onChange({ customers: doc.customers.filter((_, j) => j !== i) })}
                    >
                      <Trash2 className="size-4" aria-hidden /> {tr('Remove this customer')}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
          <Button
            className="self-start"
            onClick={() =>
              onChange({
                customers: [
                  ...doc.customers,
                  { email: 'new@customer.example', name: '', tier: 'standard', since: null, lifetime_value: '0' },
                ],
              })
            }
          >
            <Plus className="size-4" aria-hidden /> {tr('Add a customer')}
          </Button>

          <details className="border-t border-line pt-4 text-sm">
            <summary className="target cursor-pointer font-semibold text-brand-deep">{tr('Import many from a spreadsheet')}</summary>
            <div className="mt-3 flex flex-col gap-3">
              <p className="text-muted">
                {tr('Paste CSV with this header. A customer whose email is already here is replaced.')}
              </p>
              <CodeBlock code="email,name,tier,since,lifetime_value" label="CSV" />
              {dirty && <Note tone="hold">{tr("Save any other change first: importing reloads this page's list.")}</Note>}
              <Field label={tr('CSV with customers')}>
                <Textarea rows={4} translate="no" value={sheet} onChange={(e) => setSheet(e.target.value)} />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <Button loading={busy} disabled={!sheet.trim() || dirty} onClick={importSheet}>
                  {tr('Import')}
                </Button>
                {imported && (
                  <span role="status" className="text-muted">
                    {tr('Imported / lines skipped:')} <span translate="no">{imported}</span>
                  </span>
                )}
              </div>
            </div>
          </details>
        </Section>
      </Card>
    </div>
  )
}
