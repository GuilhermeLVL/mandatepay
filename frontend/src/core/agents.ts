// The agents this server knows: the two that ship with it and the ones the owner registered.
// The list is loaded once by the app and read wherever a request has to say who asked.
import { tr } from '../i18n'
import type { AgentInfo } from './types'

let registered: AgentInfo[] = []

export const BUILT_IN_AGENTS = ['support', 'buyer'] as const
const NAMES: Record<string, string> = { support: 'Support agent', buyer: 'Buying agent' }

export function setAgents(next: AgentInfo[]): void {
  registered = next
}

export const registeredAgents = (): AgentInfo[] => registered

/** The name to show for an agent. One that was removed keeps the id its requests carry. */
export function agentName(id: string): string {
  if (NAMES[id]) return tr(NAMES[id])
  return registered.find((a) => a.id === id)?.name ?? id
}

export const isCustom = (id: string): boolean => !(id in NAMES)
