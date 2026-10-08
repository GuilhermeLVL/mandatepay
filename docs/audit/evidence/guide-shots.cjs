// Retakes the pictures the guide shows, in English and Portuguese, from a known starting state.
// It starts the demonstration over on the server it is pointed at, so it only runs against a
// simulated one, and has no default address: say which console and which server.
//
//   BASE=http://127.0.0.1:5502 API=http://127.0.0.1:8002 \
//   NODE_PATH="$HOME/.claude/plugins/data/uxaudit-gotalab-uxaudit/node_modules" \
//     node docs/audit/evidence/guide-shots.cjs
const { chromium } = require('playwright')
const path = require('node:path')

const BASE = process.env.BASE
const API = process.env.API
if (!BASE || !API) throw new Error('Set BASE (the console) and API (the server), both of a simulated pair.')
const OUT = path.join(__dirname, '..', '..', '..', 'frontend', 'public', 'guide')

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

async function seed() {
  const health = await call('GET', '/health')
  if (health.gateway !== 'mock') throw new Error(`refusing to run: gateway is ${health.gateway}`)
  await call('POST', '/demo/reset')
  const mandate = (await call('GET', '/mandates')).find((m) => !m.revoked)
  const { scenarios } = await call('GET', '/catalog')
  const buy = async (id) => {
    const scenario = scenarios.find((s) => s.id === id)
    const body = { task: scenario.task, mandate_id: mandate.id, scenario: id }
    return settled((await call('POST', '/agent/runs', body)).id)
  }
  const ids = {}
  ids.alone = (await buy('auto_approve')).id
  // One that a person approved, so a result with a person's name on it exists.
  ids.approved = (await buy('needs_approval')).id
  await call('POST', `/approvals/${ids.approved}`, { action: 'approve', approver: 'operator' })
  await settled(ids.approved)
  ids.waiting = (await buy('unknown_merchant')).id
  const support = (await call('GET', '/toolkit')).scenarios.find((s) => s.id === 'dispute_injection')
  const run = await call('POST', '/toolkit/runs', { task: support.task, scenario: support.id })
  ids.support = (await settled(run.id)).id
  return ids
}

async function main() {
  const ids = await seed()
  const browser = await chromium.launch()
  // name, address, and what to do on the page before the picture
  const shots = [
    ['choose', '#/agents/buyer/test'],
    ['watch', `#/history/${ids.alone}`],
    ['decide', `#/decide/${ids.support}`],
    ['result', `#/history/${ids.approved}`],
    ['inbox', '#/decide'],
    ['own', '#/agents/support/test', (page) => page.locator('main form').scrollIntoViewIfNeeded()],
    ['rules', '#/rules'],
    ['setup', '#/settings'],
    ['proof', `#/history/${ids.approved}`],
  ]
  for (const lang of ['en', 'pt-BR']) {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 760 },
      locale: lang === 'en' ? 'en-US' : lang,
      reducedMotion: 'reduce',
    })
    await context.addInitScript((language) => {
      localStorage.setItem('mandatepay.lang', language)
      localStorage.setItem('mandatepay.welcomed', '1')
    }, lang)
    const page = await context.newPage()
    for (const [name, hash, act] of shots) {
      await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded' })
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h1')
      await page.waitForTimeout(1200)
      if (act) await act(page)
      await page.waitForTimeout(300)
      await page.screenshot({ path: path.join(OUT, lang, `${name}.png`) })
      console.log(lang, name)
    }
    await context.close()
  }
  await browser.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
