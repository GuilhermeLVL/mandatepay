import type { AuditEvent, Catalog, ChainStatus, Mandate, Run } from './types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => null)
    throw new Error(
      typeof body?.detail === 'string' ? body.detail : `Request failed (${resp.status})`,
    )
  }
  return resp.json() as Promise<T>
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
  health: () => request<{ status: string; gateway: string }>('/health'),
  catalog: () => request<Catalog>('/catalog'),
  mandates: () => request<Mandate[]>('/mandates'),
  createMandate: (data: MandateInput) => post<Mandate>('/mandates', data),
  revokeMandate: (id: string) => post<Mandate>(`/mandates/${id}/revoke`),
  runs: () => request<Run[]>('/runs'),
  startRun: (data: { task: string; mandate_id: string; scenario: string | null }) =>
    post<Run>('/agent/runs', data),
  resolve: (runId: string, approved: boolean) =>
    post<unknown>(`/approvals/${runId}`, { approved, approver: 'operator' }),
  audit: () => request<AuditEvent[]>('/audit'),
  verify: () => request<ChainStatus>('/audit/verify'),
}
