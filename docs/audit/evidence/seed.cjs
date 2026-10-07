// Resets the audit backend and runs the fixed set of example tasks: two paid, one blocked,
// one finished by the support agent, and two left waiting for a person.
//   node docs/audit/evidence/seed.cjs
const BASE = 'http://127.0.0.1:5501'
const API = 'http://127.0.0.1:8001'

async function call(method, route, body) {
  const response = await fetch(API + route, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Confirm': 'restart-demo' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${route} -> ${response.status} ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : null
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

async function settled(id) {
  for (let i = 0; i < 60; i++) {
    const run = (await call('GET', '/runs')).find((r) => r.id === id)
    if (run && !['running', 'resuming', 'pending'].includes(run.status)) return run
    await sleep(500)
  }
  throw new Error(`run ${id} did not settle`)
}

async function main() {
  if ((await call('GET', '/health')).gateway !== 'mock') throw new Error('not simulated')
  await call('POST', '/demo/reset')
  const mandate = (await call('GET', '/mandates')).find((m) => !m.revoked_at)
  const { scenarios } = await call('GET', '/catalog')
  const support = (await call('GET', '/toolkit')).scenarios
  const buy = async (id) => {
    const s = scenarios.find((x) => x.id === id)
    return settled((await call('POST', '/agent/runs', { task: s.task, mandate_id: mandate.id, scenario: id })).id)
  }
  const help = async (id) => {
    const s = support.find((x) => x.id === id)
    return settled((await call('POST', '/toolkit/runs', { task: s.task, scenario: id })).id)
  }
  await buy('auto_approve')
  await buy('prompt_injection')
  const approved = await buy('needs_approval')
  await call('POST', `/approvals/${approved.id}`, { approved: true, approver: 'operator', note: '' })
  await settled(approved.id)
  await help('routine')
  await buy('needs_approval')
  await help('dispute_injection')
  for (const run of await call('GET', '/runs')) console.log(run.id, run.kind ?? 'buy', run.status)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
