// Probes the decision screens for accidental approval. Needs the audit pair (simulated mode).
//   NODE_PATH=... node docs/audit/evidence/probe-decision.cjs <moment>
const { chromium } = require('playwright')
const path = require('node:path')

const MOMENT = process.argv[2] || 'antes'
const BASE = 'http://127.0.0.1:5501'
const API = 'http://127.0.0.1:8001'

async function call(method, route, body) {
  const response = await fetch(API + route, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Confirm': 'restart-demo' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${route} -> ${response.status}`)
  return text ? JSON.parse(text) : null
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const waiting = async () =>
  (await call('GET', '/runs')).filter((r) => r.status === 'awaiting_approval').map((r) => r.id)

async function main() {
  if ((await call('GET', '/health')).gateway !== 'mock') throw new Error('not simulated')
  await call('POST', '/demo/reset')
  const mandate = (await call('GET', '/mandates')).find((m) => !m.revoked_at)
  const { scenarios } = await call('GET', '/catalog')
  const big = scenarios.find((s) => s.id === 'needs_approval')
  const support = (await call('GET', '/toolkit')).scenarios.find((s) => s.id === 'dispute_injection')
  await call('POST', '/agent/runs', { task: big.task, mandate_id: mandate.id, scenario: big.id })
  await call('POST', '/toolkit/runs', { task: support.task, scenario: support.id })
  for (let i = 0; i < 40 && (await waiting()).length < 2; i++) await sleep(500)
  const before = await waiting()

  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' })
  await context.addInitScript(() => {
    localStorage.setItem('mandatepay.lang', 'en')
    localStorage.setItem('mandatepay.welcomed', '1')
  })
  const page = await context.newPage()
  const dialogs = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message())
    dialog.dismiss()
  })
  await page.goto(`${BASE}/#console`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-answer=approve]', { timeout: 15000 })
  await page.waitForTimeout(1200)
  const out = { waitingBefore: before.length }

  // 1. One unmodified key, with focus on the page body.
  await page.keyboard.press('a')
  await sleep(2500)
  out.afterOneKey = (await waiting()).length
  await page.screenshot({ path: path.join(__dirname, `${MOMENT}-probe-after-one-key-1440-en.png`) })

  // 2. The same key again: the list has moved on by itself to the next request.
  await page.keyboard.press('a')
  await sleep(2500)
  out.afterTwoKeys = (await waiting()).length
  out.confirmDialogs = dialogs.length
  out.undoOffered = await page.getByText(/undo/i).count()
  await page.screenshot({ path: path.join(__dirname, `${MOMENT}-probe-after-two-keys-1440-en.png`) })

  const runs = await call('GET', '/runs')
  out.finalStatuses = runs.map((r) => `${r.kind ?? 'buy'}:${r.status}`)
  await browser.close()
  console.log(JSON.stringify(out, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
