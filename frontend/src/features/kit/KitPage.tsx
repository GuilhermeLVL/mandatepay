import { Inbox, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Tone } from '@/core/lib'
import type { Run } from '@/core/types'
import { t } from '@/i18n'
import {
  Async,
  Button,
  Card,
  Checkbox,
  CodeBlock,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Fact,
  Facts,
  Field,
  Filter,
  Hint,
  IconButton,
  Input,
  Menu,
  MenuItem,
  MenuSeparator,
  Meter,
  Money,
  Mono,
  Note,
  Page,
  PageHeader,
  Section,
  Select,
  SkeletonRows,
  Status,
  Table,
  Tabs,
  Td,
  TextLink,
  Textarea,
  Th,
  Time,
  toast,
} from '@/ui'
import { RequestRow } from '../request/RequestRow'

// This page is for whoever builds the console, so its own headings stay in English.

type Sample = 'normal' | 'worst'

// The same content twice: as it usually is, and as badly as it can come from real data.
const TEXT = {
  normal: {
    name: 'Accounts payable',
    email: 'billing@acme.example',
    title: 'Pay invoice INV-2041',
    amount: '1840.00',
    currency: 'USD',
    note: 'The same amount was approved for this merchant a moment ago.',
    button: 'Approve',
    code: 'curl -X POST http://127.0.0.1:8000/requests -H "Authorization: Bearer $MANDATEPAY_KEY"',
  },
  worst: {
    name: 'Agente-de-contas-a-pagar-da-filial-de-São-José-dos-Campos-e-região-metropolitana-número-2',
    email: 'um.endereco.de.email.realmente.muito.comprido.sem.nenhum.espaco@subdominio.de.uma.empresa.example',
    title:
      'Pagar a nota fiscal de serviços INV-2041-REV-B-2026-10-07 referente à manutenção trimestral extraordinária dos servidores',
    amount: '999999999.9999',
    currency: 'BRL',
    note: 'تمت الموافقة على نفس المبلغ لهذا التاجر منذ لحظة — 同一商户刚刚批准过相同金额。 The same amount was approved for this merchant a moment ago, and before that, and before that as well.',
    button: 'Aprovar um valor menor do que o que foi pedido',
    code: 'curl -X POST http://127.0.0.1:8000/requests -H "Authorization: Bearer $MANDATEPAY_KEY" -H "Content-Type: application/json" -d \'{"agent":"payables","action":"money_out","summary":"Pay invoice INV-2041","amount":"1840.00"}\'',
  },
}

const run = (sample: Sample, status: Run['status'], at: string): Run => ({
  id: `kit_${status}`,
  status,
  created_at: at,
  task: TEXT[sample].title,
  mandate_id: '',
  scenario: null,
  kind: 'request',
  agent: TEXT[sample].name,
  summary: TEXT[sample].title,
  amount: TEXT[sample].amount,
  currency: TEXT[sample].currency,
  counterparty: TEXT[sample].email,
})

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="px-5 py-5 sm:px-6">
      <Section title={title}>{children}</Section>
    </Card>
  )
}

const idle = { error: null, isFetching: false, refetch: () => {} }

export function KitPage() {
  const [sample, setSample] = useState<Sample>('normal')
  const [tab, setTab] = useState<'one' | 'two' | 'three'>('one')
  const [filter, setFilter] = useState<'all' | 'waiting' | 'done'>('all')
  const [dialog, setDialog] = useState(false)
  const [confirm, setConfirm] = useState<false | 'plain' | 'typed'>(false)
  const [busy, setBusy] = useState(false)
  const text = TEXT[sample]
  // Read once, so the sample rows do not change under whoever is looking at them.
  const [now] = useState(() => new Date())
  const today = now.toISOString()
  const lastYear = new Date(now.getFullYear() - 1, 2, 9, 8, 5).toISOString()

  return (
    <Page>
      <PageHeader title={t('kit.title')} lead={t('kit.lead')}>
        <Filter
          label={t('kit.data')}
          value={sample}
          options={[
            { id: 'normal', label: t('kit.data.normal') },
            { id: 'worst', label: t('kit.data.worst') },
          ]}
          onChange={setSample}
        />
      </PageHeader>

      <Block title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">{text.button}</Button>
          <Button>Secondary</Button>
          <Button variant="danger">Reject</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={() => {
              setBusy(true)
              window.setTimeout(() => setBusy(false), 1500)
            }}
          >
            Press to load
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg" variant="primary">
            Large
          </Button>
          <IconButton label="Edit">
            <Pencil className="size-4" aria-hidden />
          </IconButton>
          <IconButton label="Add" variant="secondary">
            <Plus className="size-4" aria-hidden />
          </IconButton>
          <IconButton label="Delete" variant="danger">
            <Trash2 className="size-4" aria-hidden />
          </IconButton>
          <TextLink href="#/_kit">A text link</TextLink>
        </div>
      </Block>

      <Block title="Status and notes">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['neutral', 'Agent working'],
              ['hold', 'Waiting for you'],
              ['ok', 'Paid'],
              ['stop', 'Rejected'],
              ['stop', 'Blocked'],
            ] as [Tone, string][]
          ).map(([tone, label]) => (
            <Status key={label} tone={tone}>
              {label}
            </Status>
          ))}
          <Status tone="hold">{text.name}</Status>
        </div>
        <Note tone="hold" title="Looks like a duplicate">
          {text.note}
        </Note>
        <Note tone="ok" title="Approved. The payment was sent." action={<TextLink href="#/_kit">See the proof</TextLink>} />
        <Note tone="stop" title="Rejected. Nothing was paid or sent.">
          {text.title}
        </Note>
        <Note>A plain note, for something to know before going on.</Note>
      </Block>

      <Block title="Fields">
        <div className="grid gap-4 *:min-w-0 sm:grid-cols-2">
          <Field label="Name" hint="As it will appear in the history.">
            <Input defaultValue={text.name} />
          </Field>
          <Field label="Amount it may handle alone" optional={t('common.optional')}>
            <Input inputMode="decimal" placeholder="0.00" />
          </Field>
          <Field label="Who receives" error="Who receives is missing.">
            <Input defaultValue="" />
          </Field>
          <Field label="Group">
            <Select defaultValue="finance">
              <option value="support">Support</option>
              <option value="finance">Finance</option>
              <option value="long">{text.name}</option>
            </Select>
          </Field>
          <Field label="Note" hint="Says what to fix." className="sm:col-span-2">
            <Textarea defaultValue={text.note} />
          </Field>
          <Field label="Disabled">
            <Input disabled defaultValue="Cannot be changed" />
          </Field>
          <Checkbox defaultChecked>Only observe: work out what it would do, without deciding.</Checkbox>
        </div>
      </Block>

      <Block title="Tabs and filters">
        <Tabs
          label="Views of the kit"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'one', label: 'Requests', count: 12 },
            { id: 'two', label: 'Waiting', count: 3, alert: true },
            { id: 'three', label: text.name },
          ]}
        >
          <p className="text-sm text-muted">The view for "{tab}". Arrow keys move between the tabs.</p>
        </Tabs>
        <Filter
          label="Filter the list"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All', count: 112 },
            { id: 'waiting', label: 'Waiting', count: 3 },
            { id: 'done', label: 'Completed' },
          ]}
        />
      </Block>

      <Block title="Overlays">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setDialog(true)}>Open a dialog</Button>
          <Button onClick={() => setConfirm('plain')}>Ask before removing</Button>
          <Button onClick={() => setConfirm('typed')}>Ask with a typed word</Button>
          <Menu trigger={<Button>Open a menu</Button>} align="start">
            <MenuItem icon={<Pencil className="size-4" />} onSelect={() => toast.done('Edit chosen')}>
              Edit
            </MenuItem>
            <MenuItem href="#/_kit">{text.name}</MenuItem>
            <MenuSeparator />
            <MenuItem danger icon={<Trash2 className="size-4" />} onSelect={() => toast.done('Delete chosen')}>
              Delete
            </MenuItem>
          </Menu>
          <span className="inline-flex items-center gap-1 text-sm">
            What "alone" means <Hint>{text.note}</Hint>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => toast.done('Saved', text.title)}>Toast: done</Button>
          <Button onClick={() => toast.error(new Error('The server did not answer. Check that it is running and try again.'))}>
            Toast: error
          </Button>
          <Button onClick={() => toast.undo('Rule removed', () => toast.done('Rule put back'))}>Toast: undo</Button>
        </div>
        <Dialog
          open={dialog}
          onClose={() => setDialog(false)}
          title={text.title}
          lead="Focus moves in when it opens and back to the button when it closes."
          footer={
            <>
              <Button onClick={() => setDialog(false)}>{t('common.cancel')}</Button>
              <Button variant="primary" onClick={() => setDialog(false)}>
                {t('common.save')}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Field label="Name">
              <Input defaultValue={text.name} />
            </Field>
            <p className="text-sm text-muted">{text.note}</p>
          </div>
        </Dialog>
        <ConfirmDialog
          open={confirm !== false}
          onClose={() => setConfirm(false)}
          onConfirm={() => setConfirm(false)}
          title={confirm === 'typed' ? 'Start the demo over?' : 'Revoke this budget?'}
          confirmLabel={confirm === 'typed' ? 'Start over' : 'Revoke'}
          typed={confirm === 'typed' ? 'restart' : undefined}
        >
          {confirm === 'typed'
            ? 'Every request, rule and key on this server is erased. This cannot be undone.'
            : `The buying agent stops paying at once. "${text.name}" cannot be brought back; you sign a new one.`}
        </ConfirmDialog>
      </Block>

      <Block title="The four states of anything loaded">
        <div className="grid gap-6 *:min-w-0 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-muted">On its way</p>
            <Async query={{ ...idle, data: undefined as Run[] | undefined, isPending: true }}>{() => null}</Async>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">Failed</p>
            <ErrorState
              error={new Error('The server did not answer. Check that it is running and try again.')}
              onRetry={() => {}}
            />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">Nothing there</p>
            <EmptyState
              icon={<Inbox className="size-5" aria-hidden />}
              title="You're all caught up"
              action={<Button>See an example stop here</Button>}
            >
              Nothing is waiting for a decision.
            </EmptyState>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">There</p>
            <ul className="divide-y divide-line">
              <li>
                <RequestRow run={run(sample, 'awaiting_approval', today)} section="kit" />
              </li>
              <li>
                <RequestRow run={run(sample, 'completed', lastYear)} section="kit" />
              </li>
              <li>
                <RequestRow run={run(sample, 'denied', lastYear)} section="kit" />
              </li>
            </ul>
          </div>
        </div>
        <SkeletonRows rows={2} />
      </Block>

      <Block title="Facts, money and time">
        <p className="figure text-display" translate="no">
          <Money wrap amount={text.amount} currency={text.currency} />
        </p>
        <Facts>
          <Fact label="Who receives">{text.email}</Fact>
          <Fact label="Agent">{text.name}</Fact>
          <Fact label="Asked">
            <Time iso={today} />
          </Fact>
          <Fact label="An older one">
            <Time iso={lastYear} />
          </Fact>
          <Fact label="Small amounts keep their digits">
            <Money amount="0.0004" /> · <Money amount="999.9999" /> · <Money amount="12" currency="JPY" />
          </Fact>
          <Fact label="Request">
            <Mono>run_8f3a1c9e2b7d4a6f9c0e1d2b3a4f5e6d7c8b9a0f</Mono>
          </Fact>
        </Facts>
        <Meter label="Spent today" value={sample === 'worst' ? 420 : 132} max={400}>
          <Money amount={sample === 'worst' ? 420 : 132} /> / <Money amount={400} />
        </Meter>
      </Block>

      <Block title="Code and tables">
        <CodeBlock label="Ask before each action" code={text.code} />
        <Table label="Limits and what was asked">
          <thead>
            <tr>
              <Th>Limit</Th>
              <Th>Asked</Th>
              <Th>Allowed</Th>
              <Th>Result</Th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <Td>Per-purchase cap</Td>
              <Td>
                <Money amount={text.amount} currency={text.currency} />
              </Td>
              <Td>
                up to <Money amount="300" />
              </Td>
              <Td>
                <Status tone="hold">Needs a person</Status>
              </Td>
            </tr>
            <tr>
              <Td>Paid to</Td>
              <Td>{text.email}</Td>
              <Td>billing@acme.example</Td>
              <Td>
                <Status tone="ok">Within the rules</Status>
              </Td>
            </tr>
          </tbody>
        </Table>
      </Block>
    </Page>
  )
}
