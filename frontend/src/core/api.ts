import type {
  FindingsReport,
  AgentInfo,
  Catalog,
  ChainStatus,
  Compared,
  CustomCase,
  DossierData,
  GuardPolicyData,
  Insights,
  Mandate,
  Preview,
  RoutingDoc,
  RoutingRule,
  RuleReview,
  Run,
  SelfTestReport,
  SetupStatus,
  Suggestion,
  ToolkitInfo,
  Verdict,
} from './types'
import { UNREACHABLE, problem } from './problems'

const CODE_KEY = 'tollsign.approver-code'

// The approver code lives for the browser tab only and is sent as a bearer token.
function storedCode(): string {
  try {
    return sessionStorage.getItem(CODE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setApproverCode(code: string) {
  try {
    if (code) sessionStorage.setItem(CODE_KEY, code)
    else sessionStorage.removeItem(CODE_KEY)
  } catch {
    // Storage can be blocked; signing in then lasts until the next request fails.
  }
}

export interface Me {
  sign_in_required: boolean
  approver: string | null
  // Whether this server offers "start over" at all.
  can_restart_demo: boolean
  // Set when the caller is a key rather than a person; the console never is.
  key?: { name: string; scopes: Scope[]; agent: string | null } | null
}

export type Scope =
  | 'requests:write'
  | 'requests:read'
  | 'decisions:write'
  | 'rules:read'
  | 'rules:write'

/** A key for an agent or a system. The secret is never part of it. */
export interface ApiKey {
  id: string
  name: string
  prefix: string
  last4: string
  scopes: Scope[]
  agent: 'buyer' | 'support' | null
  created_by: string | null
  created_at: string
  expires_at: string
  last_used_at: string | null
  revoked_at: string | null
  status: 'active' | 'expired' | 'revoked'
}

/** One rule in the answer to "what would happen": how it stood and what it checked. */
export interface Trace {
  id: string | null
  name: string
  then: 'allow' | 'review' | 'deny'
  state: 'decided' | 'observing' | 'blocked' | 'no_match' | 'not_reached' | 'off'
  would_match?: boolean
  tests: {
    field: string
    op: import('./conditions').Op
    value: import('./conditions').Value
    actual: string | number | boolean | string[] | null
    held: boolean
  }[]
}

export interface Simulation {
  total: number
  before: Record<Verdict, number>
  after: Record<Verdict, number>
  // The past purchases that would have gone another way.
  runs?: {
    run_id: string
    task: string
    merchant_id: string
    amount: string
    currency: string
    before: Verdict
    after: Verdict
  }[]
}

/** What the payment provider itself holds about a payment. */
export interface ProviderRecordData {
  provider: string
  // Made up by the test gateway: no provider holds it.
  simulated: boolean
  payment_id: string
  item_id: string | null
  transaction_id: string | null
  status: string
  receiver: string | null
  amount: string | null
  currency: string | null
  fee: string | null
  reference: string | null
  created_at: string | null
  completed_at: string | null
  error: string | null
  fetched_at: string
  raw: unknown
  raw_hash: string
}

/** The record beside what was asked and approved; `match` is null while the provider has not said. */
export interface ProviderCheck {
  record: ProviderRecordData
  check: { what: string; asked: string | null; approved: string | null; recorded: string | null; match: boolean | null }[]
  matches: boolean
}

/** The sign-in header, when someone is signed in. Every request to the server carries it. */
export function authHeaders(): Record<string, string> {
  const code = storedCode()
  return code ? { Authorization: `Bearer ${code}` } : {}
}

/** Saves a file the server makes. A plain link could not send the sign-in header. */
export async function download(path: string, filename: string): Promise<void> {
  const resp = await reach(`/api${path}`, { headers: authHeaders() })
  if (!resp.ok) throw new Error(problem(resp.status, await resp.json().catch(() => null)))
  const url = URL.createObjectURL(await resp.blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

/** A call that never gets an answer says so in plain words, not "Failed to fetch". */
async function reach(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new Error(UNREACHABLE)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await reach(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...init?.headers,
    },
  })
  if (!resp.ok) {
    throw new Error(problem(resp.status, await resp.json().catch(() => null)))
  }
  return resp.json() as Promise<T>
}

/** One line of the assistant's answer: what the model said, a step starting or ending, the end. */
export type AssistantEvent =
  | { type: 'say'; text: string }
  | {
      type: 'step'
      id: string
      tool: string
      state: 'running' | 'done' | 'failed'
      args?: Record<string, unknown>
      result?: Record<string, unknown>
      error?: string
    }
  | { type: 'done' }
  | { type: 'error'; message: string }

/**
 * Asks the assistant for something and hands over each line of its answer as it arrives, so
 * the screen can show what is happening while it happens. `files` carry their bytes in base64.
 */
export async function assistantRun(
  body: { text: string; files: { name: string; data: string }[]; lang: string },
  onEvent: (event: AssistantEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const resp = await reach('/api/assistant/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
    signal,
  })
  if (!resp.ok || !resp.body) throw new Error(problem(resp.status, await resp.json().catch(() => null)))
  const reader = resp.body.getReader()
  const decoder = new TextDecoder()
  let rest = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    rest += decoder.decode(value, { stream: true })
    for (let cut = rest.indexOf('\n'); cut >= 0; cut = rest.indexOf('\n')) {
      const line = rest.slice(0, cut).trim()
      rest = rest.slice(cut + 1)
      if (line) onEvent(JSON.parse(line) as AssistantEvent)
    }
  }
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export type MandateInput = Pick<
  Mandate,
  | 'name'
  | 'max_per_transaction'
  | 'daily_budget'
  | 'total_budget'
  | 'auto_approve_below'
  | 'allowed_merchants'
  | 'expires_at'
>

export const api = {
  me: () => request<Me>('/me'),
  toolkit: () => request<ToolkitInfo>('/toolkit'),
  setToolkitPolicy: (policy: GuardPolicyData) =>
    request<GuardPolicyData>('/toolkit/policy', { method: 'PUT', body: JSON.stringify(policy) }),
  startToolkitRun: (data: { task: string; scenario: string | null; custom?: CustomCase }) =>
    post<Run>('/toolkit/runs', data),
  simulate: (id: string, changes: Partial<Mandate>) =>
    post<Simulation>(`/mandates/${id}/simulate`, changes),
  catalog: () => request<Catalog>('/catalog'),
  mandates: () => request<Mandate[]>('/mandates'),
  createMandate: (data: MandateInput) => post<Mandate>('/mandates', data),
  revokeMandate: (id: string) => post<Mandate>(`/mandates/${id}/revoke`),
  runs: () => request<Run[]>('/runs'),
  startRun: (data: {
    task: string
    mandate_id: string
    scenario: string | null
    custom?: CustomCase
  }) =>
    post<Run>('/agent/runs', data),
  // The four answers a person can give: yes (to all of it or to less), no, send it back with a
  // note saying what to fix, or hand it to another group.
  answer: (
    runId: string,
    body: {
      action: 'approve' | 'reject' | 'return' | 'forward'
      approver: string
      note?: string
      forward_to?: string
      amount?: string
    },
  ) => post<unknown>(`/approvals/${runId}`, body),
  // Judge the same request again from scratch, as the same agent or another.
  again: (runId: string, body: { agent: string | null; note?: string; approver: string }) =>
    post<Run>(`/runs/${runId}/again`, body),
  routing: () => request<RoutingDoc>('/routing'),
  saveRouting: (doc: RoutingDoc) =>
    request<RoutingDoc>('/routing', { method: 'PUT', body: JSON.stringify(doc) }),
  // A sentence in, the draft of one rule out. Nothing is saved by it.
  suggestRule: (text: string) => post<Suggestion>('/routing/suggest', { text }),
  checkRule: (rule: RoutingRule) => post<RuleReview>('/routing/check', { rule }),
  // What the rules on the page would hold less than the saved ones do.
  compareRules: (doc: RoutingDoc) => post<Compared>('/routing/compare', doc),
  // `hash` is the rule as the person was shown it; the server refuses any other.
  activateRule: (id: string, hash: string, accept_weaker = false) =>
    post<RoutingRule>(`/routing/rules/${encodeURIComponent(id)}/activate`, { hash, accept_weaker }),
  importCustomers: (csv: string) =>
    post<{ imported: number; errors: { line: number; error: string }[] }>(
      '/routing/customers/import',
      { csv },
    ),
  observed: () =>
    request<{
      total: number
      by_rule: { rule: string; count: number; would?: Record<string, number> }[]
    }>('/routing/observed'),
  // `fields` are the business's own, sent with the request for the rules to look at.
  previewDispute: (task: string, custom: CustomCase, fields: Record<string, string> = {}) =>
    post<Preview>('/toolkit/preview', { task, custom, fields }),
  previewPurchase: (mandate_id: string, custom: CustomCase, fields: Record<string, string> = {}) =>
    post<Preview>('/agent/preview', { task: 'preview', mandate_id, custom, fields }),
  insights: () => request<Insights>('/approvals/insights'),
  findings: () => request<FindingsReport>('/findings'),
  agents: () => request<{ agents: AgentInfo[] }>('/agents').then((r) => r.agents),
  saveAgent: (id: string, data: Pick<AgentInfo, 'name' | 'alone_below' | 'currency'>) =>
    request<AgentInfo>(`/agents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  removeAgent: (id: string) => request<unknown>(`/agents/${id}`, { method: 'DELETE' }),
  sendRequest: (body: unknown) => post<Run>('/requests', body),
  previewRequest: (body: unknown) => post<Preview>('/requests/preview', body),
  dossier: (runId: string) => request<DossierData>(`/runs/${runId}/dossier`),
  providerRecord: (runId: string) => request<ProviderCheck>(`/runs/${runId}/provider-record`),
  setup: () => request<SetupStatus>('/setup'),
  setupCheck: (target: string) =>
    post<{ ok: boolean; detail: string }>('/setup/check', { target }),
  evidence: (runId: string) => request<Record<string, unknown>>(`/runs/${runId}/evidence`),
  verifyEvidence: (packet: unknown) =>
    post<{ valid: boolean; signed_by_this_server: boolean; problems: string[] }>(
      '/evidence/verify',
      packet,
    ),
  selftest: (mode: 'worst_case' | 'model', policy: GuardPolicyData) =>
    post<SelfTestReport>('/toolkit/selftest', { mode, policy }),
  // The header marks the request as coming from the console: another site cannot add it.
  resetDemo: () =>
    request<{ reset: boolean }>('/demo/reset', {
      method: 'POST',
      headers: { 'X-Confirm': 'restart-demo' },
    }),
  verify: () => request<ChainStatus>('/audit/verify'),
  // What a rule can look at: the built-in fields and the ones your systems have sent.
  fields: () => request<{ fields: import('./conditions').FieldInfo[] }>('/routing/fields'),
  keys: () => request<ApiKey[]>('/keys'),
  // The answer carries the secret, this once.
  createKey: (body: {
    name: string
    scopes: Scope[]
    agent: string | null
    expires_in_days: number
  }) => post<ApiKey & { secret: string }>('/keys', body),
  revokeKey: (id: string) => request<ApiKey>(`/keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
