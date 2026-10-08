// What the agent screens know about the agents, apart from how they are drawn.
import { Bot, Headset, ShoppingCart, type LucideIcon } from 'lucide-react'
import { BUILT_IN_AGENTS } from '@/core/agents'
import { agentId, byPerson, type Tone } from '@/core/lib'
import { RECIPES, body } from '@/core/recipes'
import type { RoutingRule, Run } from '@/core/types'

// The names and sentences here are looked up with `tr` where they are shown.

export type Shipped = (typeof BUILT_IN_AGENTS)[number]

export const WHO: Record<Shipped, { icon: LucideIcon; name: string; about: string }> = {
  support: {
    icon: Headset,
    name: 'Support agent',
    about: "Answers a shop's customers and acts on its PayPal account.",
  },
  buyer: {
    icon: ShoppingCart,
    name: 'Buying agent',
    about: 'Shops for your company and pays suppliers through PayPal.',
  },
}

export const OWN_ICON = Bot
export const OWN_ABOUT = 'An agent of yours. It asks here before it acts.'

export const isShipped = (id: string): id is Shipped => (BUILT_IN_AGENTS as readonly string[]).includes(id)

export const THEN: Record<RoutingRule['then'], { label: string; tone: Tone }> = {
  allow: { label: 'Goes through alone', tone: 'ok' },
  review: { label: 'Needs approval', tone: 'hold' },
  deny: { label: 'Never allowed', tone: 'stop' },
}

export const runsOf = (runs: Run[], agent: string) => runs.filter((r) => agentId(r) === agent)

/** How many requests an agent made and what became of them. */
export function tally(runs: Run[]) {
  return {
    total: runs.length,
    alone: runs.filter((r) => (r.status === 'paid' || r.status === 'completed') && !byPerson(r)).length,
    waiting: runs.filter((r) => r.status === 'awaiting_approval').length,
    person: runs.filter(byPerson).length,
    blocked: runs.filter((r) => r.status === 'denied' && !byPerson(r)).length,
  }
}

/** A request for an agent with no recipe: the least a request has to say. */
const plain = (id: string) =>
  JSON.stringify(
    {
      agent: id,
      action: 'money_out',
      summary: 'Pay invoice INV-1 from a supplier',
      amount: '120.00',
      currency: 'USD',
      recipient: 'billing@supplier.example',
      fields: { invoice_number: 'INV-1' },
    },
    null,
    2,
  )

export const recipeOf = (id: string) => RECIPES.find((r) => r.id === id)
export const sampleOf = (id: string) => {
  const recipe = recipeOf(id)
  return recipe ? body(recipe) : plain(id)
}

export const curl = (json: string) =>
  `curl -X POST ${window.location.origin}/api/requests \\\n  -H "Authorization: Bearer $MANDATEPAY_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${json}'`
