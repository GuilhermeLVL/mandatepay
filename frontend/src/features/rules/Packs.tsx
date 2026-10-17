import { Package } from 'lucide-react'
import { useMemo, useState } from 'react'
import { api } from '@/core/api'
import { toRows, type FieldInfo } from '@/core/conditions'
import { money } from '@/core/lib'
import {
  PACKS,
  PEOPLE_NEEDED,
  PROFILES,
  PROFILE_IDS,
  aloneBelow,
  packRules,
  times,
  usual,
  type LadderName,
  type Pack,
  type Profile,
} from '@/core/packs'
import type { RoutingDoc, RoutingRule, RuleReview, Run } from '@/core/types'
import { t, tr, type Key } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Card, Field, Input, Note, Select, Status, TextLink, cx, toast } from '@/ui'
import { THEN } from '../agents/model'
import { ConditionTags } from './Conditions'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

/** What a run asked for, as a number, whatever kind of run it is. */
const amountOf = (run: Run) =>
  run.kind === 'request' ? run.amount : run.kind === 'toolkit' ? (run.current?.facts.amount ?? run.amount) : run.intent?.amount

/**
 * A set of rules for a kind of business: a few questions, then the rules it would add, each
 * shown before anything is saved. They go in last and only observing, so nothing gets looser
 * and nothing decides until the person turns a rule on.
 */
export function Packs({
  doc,
  runs,
  catalog,
  blocked,
  saving,
  onAdd,
}: {
  doc: RoutingDoc
  runs: Run[]
  catalog: FieldInfo[]
  // The page holds other changes that were not saved: adding rules would save those too.
  blocked: boolean
  saving: boolean
  onAdd: (rules: RoutingRule[]) => void
}) {
  const seen = useMemo(() => usual(runs.map(amountOf)), [runs])
  const [pack, setPack] = useState<Pack | null>(null)
  const [profile, setProfile] = useState<Profile>('balanced')
  const [ticket, setTicket] = useState(String(seen ? Math.round(seen) : 100))
  const [currency, setCurrency] = useState('USD')
  const [group, setGroup] = useState(doc.groups[0]?.name ?? '')
  // What each rule would have done to the history, by its name. Asked for, not kept current.
  const [tried, setTried] = useState<Record<string, RuleReview> | null>(null)
  const [trying, setTrying] = useState(false)

  const worth = Number(ticket)
  const valid = Number.isFinite(worth) && worth > 0 && /^[A-Za-z]{3}$/.test(currency.trim())
  const ladder: LadderName = (key, values) =>
    // "Under 1 months" is not a sentence: the first month has words of its own.
    t(`packs.rule.${key === 'newcomer' && values.months === 1 ? 'newcomer_first' : key}` as Key, { ...values, from: money(values.from, values.currency), to: money(values.to, values.currency) })
  const rules = pack && valid ? packRules(pack, profile, { ticket: worth, currency, group }, doc.groups, tr, ladder) : []
  const taken = new Set(doc.rules.map((r) => r.name))
  const fresh = rules.filter((r) => !taken.has(r.name))
  // A rule for two people needs a group that has two; the server refuses it otherwise.
  const short = pack?.money != null && !doc.groups.some((g) => g.members.length >= PEOPLE_NEEDED)
  const alone = pack?.money === 'refunds' && valid ? aloneBelow(profile, worth) : null
  const changed = () => setTried(null)

  async function tryThem() {
    setTrying(true)
    try {
      const all = await Promise.all(fresh.map((rule) => api.checkRule(rule)))
      setTried(Object.fromEntries(fresh.map((rule, i) => [rule.name, all[i]])))
    } catch (problem) {
      toast.error(problem)
    } finally {
      setTrying(false)
    }
  }

  return (
    <Card className="flex flex-col gap-4 px-5 py-5 sm:px-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Package className="size-4 text-brand-deep" aria-hidden /> {t('packs.title')}
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted">{t('packs.lead')}</p>
      </div>

      <ul className="grid gap-2 *:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
        {PACKS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={pack?.id === item.id}
              onClick={() => {
                setPack(pack?.id === item.id ? null : item)
                changed()
              }}
              className={cx(
                'target pressable h-full w-full rounded-md border px-3.5 py-2.5 text-left text-sm',
                pack?.id === item.id ? 'border-brand-deep bg-brand-soft' : 'border-line hover:border-muted',
              )}
            >
              <span className="block font-bold">{tr(item.title)}</span>
              <span className="mt-0.5 block text-xs text-muted">{tr(item.text)}</span>
            </button>
          </li>
        ))}
      </ul>

      {pack && (
        <div className="arrive flex flex-col gap-4 border-t border-line pt-4">
          {pack.money && (
            <>
              <fieldset className="grid gap-2 *:min-w-0 sm:grid-cols-3">
                <legend className="mb-1.5 text-sm font-semibold">{t('packs.profile')}</legend>
                {PROFILE_IDS.map((id) => (
                  <label
                    key={id}
                    className={cx(
                      'target pressable flex cursor-pointer items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm',
                      profile === id ? 'border-brand-deep bg-brand-soft' : 'border-line hover:border-muted',
                    )}
                  >
                    <input
                      type="radio"
                      name="profile"
                      className="mt-1"
                      checked={profile === id}
                      onChange={() => {
                        setProfile(id)
                        changed()
                      }}
                    />
                    <span>
                      <span className="block font-bold">{t(`packs.profile.${id}` as Key)}</span>
                      <span className="block text-xs text-muted">{t(`packs.profile.${id}.text` as Key)}</span>
                      {valid && (
                        <span className="mt-1 block text-xs" translate="no">
                          {t('packs.profile.sizes', {
                            one: money(times(worth, PROFILES[id].one), currency.toUpperCase()),
                            two: money(times(worth, PROFILES[id].two), currency.toUpperCase()),
                          })}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="flex flex-wrap items-start gap-3">
                <Field
                  label={t('packs.ticket')}
                  hint={seen ? t('packs.ticket.seen', { amount: money(String(Math.round(seen)), currency) }) : t('packs.ticket.hint')}
                  className="w-full sm:w-64"
                >
                  <Input
                    type="number"
                    min="1"
                    inputMode="decimal"
                    value={ticket}
                    onChange={(e) => {
                      setTicket(e.target.value)
                      changed()
                    }}
                  />
                </Field>
                <Field label={t('packs.currency')} className="w-28">
                  <Input
                    value={currency}
                    maxLength={3}
                    autoCapitalize="characters"
                    onChange={(e) => {
                      setCurrency(e.target.value)
                      changed()
                    }}
                  />
                </Field>
              </div>
            </>
          )}
          <Field label={t('packs.group')} className="w-full sm:w-64">
            <Select
              value={group}
              translate="no"
              onChange={(e) => {
                setGroup(e.target.value)
                changed()
              }}
            >
              {doc.groups.length === 0 && <option value="">{tr('Anyone')}</option>}
              {doc.groups.map((g) => (
                <option key={g.name}>{g.name}</option>
              ))}
            </Select>
          </Field>

          {!valid ? (
            <Note tone="hold">{t('packs.invalid')}</Note>
          ) : (
            <div className="text-sm">
              <p className="font-semibold">{t('packs.rules', { count: fresh.length })}</p>
              <ol className="mt-2 flex flex-col divide-y divide-line rounded-sm border border-line">
                {fresh.map((rule) => {
                  const result = tried?.[rule.name]?.backtest
                  return (
                    <li key={rule.name} className="flex flex-col gap-1.5 px-3 py-2.5">
                      <span className="font-bold wrap-anywhere">{rule.name}</span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted">{tr('When')}</span>
                        <ConditionTags rows={toRows(rule).rows} catalog={catalog} />
                        <span className="text-muted">{tr('then')}</span>
                        <Status tone={THEN[rule.then].tone}>{tr(THEN[rule.then].label)}</Status>
                        {rule.route.map((step) => (
                          <span key={step.group} className="font-semibold" translate="no">
                            {step.group} ×{step.approvals}
                          </span>
                        ))}
                      </span>
                      {result && result.of > 0 && (
                        <span className="text-xs text-muted">
                          {t('packs.tried', { matched: result.matched, of: result.of, alone: result.alone })}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ol>
              {rules.length > fresh.length && (
                <p className="mt-2 text-xs text-muted">{t('packs.have', { count: rules.length - fresh.length })}</p>
              )}
              {tried && Object.values(tried)[0]?.backtest?.of === 0 && (
                <p className="mt-2 text-xs text-muted">{t('review.history.none')}</p>
              )}
            </div>
          )}

          {alone && (
            <Note>
              {t('packs.alone', { amount: money(alone, currency.toUpperCase()) })}{' '}
              <TextLink {...link('agents', 'support')}>{tr('See and change the limits')}</TextLink>
            </Note>
          )}
          {short && (
            <Note tone="hold">
              {tr('It needs a group with')} <span translate="no">{PEOPLE_NEEDED}</span> {tr('people.')}{' '}
              <TextLink {...link('rules', 'people')}>{tr('Set up the group')}</TextLink>
            </Note>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              disabled={!valid || short || blocked || fresh.length === 0}
              loading={saving}
              onClick={() => onAdd(fresh)}
            >
              {t('packs.add')}
            </Button>
            <Button disabled={!valid || fresh.length === 0} loading={trying} onClick={tryThem}>
              {t('packs.try')}
            </Button>
            {blocked && <span className="text-xs text-hold">{t('audit.unsaved')}</span>}
          </div>
          <p className="max-w-prose text-xs text-muted">{t('packs.after')}</p>
        </div>
      )}
    </Card>
  )
}
