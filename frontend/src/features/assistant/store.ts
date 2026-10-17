// What the assistant was asked and what came of it, kept outside any one screen so that it
// survives going from one to another: the assistant can take you to a screen and still be there.
import { useSyncExternalStore } from 'react'
import { api, assistantRun, type AssistantEvent } from '@/core/api'
import type { RoutingRule } from '@/core/types'
import { keys, queryClient } from '@/data/queries'
import { getLang } from '@/i18n'
import { navigate, type Section } from '@/shell/route'

export interface Step {
  id: string
  tool: string
  state: 'running' | 'done' | 'failed'
  args?: Record<string, unknown>
  // What the server found, in the shape of the tool (see `Cards.tsx`).
  result?: Record<string, unknown>
  error?: string
}

/** One thing asked, and everything that happened about it. */
export interface Turn {
  id: number
  text: string
  files: string[]
  // What the model said. Its words, shown as written.
  say?: string
  steps: Step[]
  error?: string
  working: boolean
}

interface State {
  open: boolean
  turns: Turn[]
  // The rules page holds changes that were not saved: adding a rule now would lose them.
  rulesDirty: boolean
  // A draft to open in the rule editor, a rule to show the turn-on dialog for, rules to point at.
  edit: RoutingRule | null
  turnOn: string | null
  highlight: string[]
}

let state: State = { open: false, turns: [], rulesDirty: false, edit: null, turnOn: null, highlight: [] }
const listeners = new Set<() => void>()
let stop: AbortController | null = null
// The rules page, while it is on screen: where a draft is edited and a rule is turned on.
interface RulesPage {
  edit: (rule: RoutingRule) => void
  turnOn: (id: string) => void
}
let page: RulesPage | null = null

/** Hand over what was kept for the rules page, if it is there to take it. */
function deliver() {
  if (!page) return
  const { edit, turnOn } = state
  if (edit || turnOn) set({ edit: null, turnOn: null })
  if (edit) page.edit(edit)
  if (turnOn) page.turnOn(turnOn)
}
let next = 1

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((notify) => notify())
}

const turn = (id: number, change: (turn: Turn) => Turn) =>
  set({ turns: state.turns.map((one) => (one.id === id ? change(one) : one)) })

export function useAssistant(): State {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => state,
  )
}

export const busy = () => state.turns.some((one) => one.working)

/** What a finished step asks of the screen: go somewhere, point at rules, open a dialog. */
function effect(step: Step) {
  const asked = step.result?.effect as
    | { navigate?: string[]; highlight?: string[]; turn_on?: string }
    | undefined
  if (!asked) return
  if (asked.navigate) {
    const [section, ...parts] = asked.navigate
    navigate(section as Section, ...parts)
  }
  if (asked.highlight) set({ highlight: asked.highlight })
  if (asked.turn_on) set({ turnOn: asked.turn_on })
  deliver()
}

function take(id: number, event: AssistantEvent) {
  if (event.type === 'say') return turn(id, (one) => ({ ...one, say: event.text }))
  if (event.type === 'error') return turn(id, (one) => ({ ...one, error: event.message, working: false }))
  if (event.type === 'done') return turn(id, (one) => ({ ...one, working: false }))
  const step: Step = { id: event.id, tool: event.tool, state: event.state, args: event.args, result: event.result, error: event.error }
  turn(id, (one) => {
    const known = one.steps.some((s) => s.id === step.id)
    // The line that says a step ended carries no arguments: those it started with are kept.
    const steps = known
      ? one.steps.map((s) => (s.id === step.id ? { ...s, ...step, args: step.args ?? s.args } : s))
      : [...one.steps, step]
    return { ...one, steps }
  })
  if (step.state === 'done') effect(step)
}

export const assistant = {
  open: () => set({ open: true }),
  close: () => set({ open: false }),
  toggle: () => set({ open: !state.open }),
  clear: () => {
    stop?.abort()
    set({ turns: [], highlight: [] })
  },
  stop: () => stop?.abort(),

  /** Ask for something, in words or with files to read. The answer arrives a step at a time. */
  async ask(text: string, files: { name: string; data: string }[] = []) {
    if (busy() || (!text.trim() && !files.length)) return
    const id = next++
    const asked: Turn = { id, text: text.trim(), files: files.map((f) => f.name), steps: [], working: true }
    set({ open: true, turns: [...state.turns, asked], highlight: [] })
    stop = new AbortController()
    try {
      await assistantRun({ text: text.trim(), files, lang: getLang() }, (event) => take(id, event), stop.signal)
      // A stream that ends without saying so was cut off on the way.
      turn(id, (one) => (one.working ? { ...one, working: false } : one))
    } catch (problem) {
      const aborted = problem instanceof DOMException && problem.name === 'AbortError'
      const message = problem instanceof Error ? problem.message : String(problem)
      turn(id, (one) => ({
        ...one,
        working: false,
        error: aborted ? undefined : message,
        steps: one.steps.map((s) => (s.state === 'running' ? { ...s, state: 'failed' as const } : s)),
      }))
    }
  },

  /**
   * A drafted rule, saved last and only observing. It is the rules as the server has them that
   * get the new one, so it is refused while the rules page holds changes of its own.
   */
  async addRule(rule: RoutingRule): Promise<boolean> {
    if (state.rulesDirty) return false
    const doc = await api.routing()
    if (doc.rules.some((r) => r.id === rule.id)) return true
    const saved = await api.saveRouting({ ...doc, rules: [...doc.rules, { ...rule, observe: true }] })
    queryClient.setQueryData(keys.routing, saved)
    await queryClient.invalidateQueries({ queryKey: keys.observed })
    navigate('rules')
    set({ highlight: rule.id ? [rule.id] : [] })
    return true
  },

  /** Hand a draft to the rule editor, which opens on the rules page. */
  editRule(rule: RoutingRule) {
    set({ edit: rule })
    navigate('rules')
    deliver()
  },

  // What the rules page says back.
  setRulesDirty: (dirty: boolean) => state.rulesDirty !== dirty && set({ rulesDirty: dirty }),
  /** The rules page says it is on screen. What was waiting for it is handed over. */
  attach(handlers: RulesPage) {
    page = handlers
    queueMicrotask(deliver)
    return () => {
      if (page === handlers) page = null
    }
  },
  seen: () => state.highlight.length > 0 && set({ highlight: [] }),
}
