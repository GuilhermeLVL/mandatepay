import { Plus } from 'lucide-react'
import { useState } from 'react'
import { AREAS, TEMPLATES, find, lacks, needs, type Area, type Template } from '@/core/templates'
import type { FieldInfo } from '@/core/conditions'
import type { RoutingDoc, RoutingRule, Run } from '@/core/types'
import { tr } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Field, Filter, Input, Status, TextLink } from '@/ui'
import { THEN } from '../agents/model'
import { Packs } from './Packs'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

/** Rules for problems seen before, to start a rule from. One only fills in the editor. */
export function Templates({
  doc,
  runs,
  catalog,
  blocked,
  saving,
  initialArea,
  onUse,
  onPack,
  onNew,
}: {
  doc: RoutingDoc
  runs: Run[]
  catalog: FieldInfo[]
  blocked: boolean
  saving: boolean
  onPack: (rules: RoutingRule[]) => void
  initialArea: Area | 'all'
  onUse: (template: Template) => void
  onNew: () => void
}) {
  const [area, setArea] = useState<Area | 'all'>(initialArea)
  const [wanted, setWanted] = useState('')
  const shown = find(area, wanted, tr)

  return (
    <div className="flex flex-col gap-4">
      <Packs doc={doc} runs={runs} catalog={catalog} blocked={blocked} saving={saving} onAdd={onPack} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-prose text-sm text-muted">
          {tr('Rules for problems seen before, in the words of who has them. A template only fills in the editor, and its rule starts by observing: nothing decides until you say so.')}
        </p>
        <Field label={tr('Search the templates')} className="w-full sm:w-56">
          <Input
            type="search"
            value={wanted}
            // A word is looked for everywhere, not only in the area that was open.
            onChange={(e) => {
              setWanted(e.target.value)
              if (e.target.value) setArea('all')
            }}
          />
        </Field>
      </div>
      <Filter
        label={tr('Area')}
        value={area}
        onChange={setArea}
        options={[
          { id: 'all' as const, label: tr('All'), count: TEMPLATES.length },
          ...AREAS.map((a) => ({ id: a.id, label: tr(a.label), count: TEMPLATES.filter((x) => x.area === a.id).length })),
        ]}
      />
      <ul className="grid gap-3 *:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((template) => {
          const short = lacks(template, doc.groups)
          return (
            <li key={template.id} className="flex flex-col gap-3 rounded-md border border-line bg-sheet p-4">
              <div className="flex-1">
                <h3 className="font-bold">{tr(template.title)}</h3>
                <p className="mt-1 text-sm text-muted">{tr(template.text)}</p>
              </div>
              <p className="flex flex-wrap items-center gap-1.5 text-xs">
                {[...new Set(template.rules.map((r) => r.then))].map((then) => (
                  <Status key={then} tone={THEN[then].tone}>
                    {tr(THEN[then].label)}
                  </Status>
                ))}
                {template.rules.some((r) => r.approvals > 1) && (
                  <span className="font-semibold text-muted">{tr('Two people')}</span>
                )}
              </p>
              {needs(template).length > 0 && (
                <p className="text-xs text-muted">
                  {tr('The agent sends:')}{' '}
                  <span translate="no" className="font-mono text-ink">
                    {needs(template).join(', ')}
                  </span>
                </p>
              )}
              {short != null && (
                <p className="text-xs font-semibold text-hold">
                  {tr('It needs a group with')} <span translate="no">{short}</span> {tr('people.')}{' '}
                  <TextLink {...link('rules', 'people')}>{tr('Set up the group')}</TextLink>
                </p>
              )}
              <Button className="self-start" disabled={short != null} onClick={() => onUse(template)}>
                {tr(template.rules.length > 1 ? 'Add these rules, observing' : 'Use this template')}
              </Button>
            </li>
          )
        })}
        <li className="flex flex-col gap-3 rounded-md border border-dashed border-muted/40 p-4">
          <div className="flex-1">
            <h3 className="font-bold">{tr('Start from nothing')}</h3>
            <p className="mt-1 text-sm text-muted">{tr('Write the rule with your own conditions.')}</p>
          </div>
          <Button className="self-start" onClick={onNew}>
            <Plus className="size-4" aria-hidden /> {tr('New rule')}
          </Button>
        </li>
      </ul>
      {shown.length === 0 && <p className="text-sm text-muted">{tr('No template says that. Try another word.')}</p>}
    </div>
  )
}
