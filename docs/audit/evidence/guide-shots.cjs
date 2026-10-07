// Retakes the pictures the guide shows, in English and Portuguese, from a known starting state.
// Spanish uses the English ones. Needs the audit pair of servers (simulated mode).
//
//   NODE_PATH="$HOME/.claude/plugins/data/uxaudit-gotalab-uxaudit/node_modules" \
//     node docs/audit/evidence/guide-shots.cjs
const { chromium } = require('playwright')
const path = require('node:path')

const BASE = 'http://127.0.0.1:5501'
const API = 'http://127.0.0.1:8001'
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
  const mandate = (await call('GET', '/mandates')).find((m) => !m.revoked_at)
  const { scenarios } = await call('GET', '/catalog')
  const buy = async (id) => {
    const scenario = scenarios.find((s) => s.id === id)
    const body = { task: scenario.task, mandate_id: mandate.id, scenario: id }
    return settled((await call('POST', '/agent/runs', body)).id)
  }
  const ids = {}
  ids.paid = (await buy('auto_approve')).id
  ids.waiting = (await buy('needs_approval')).id
  const support = (await call('GET', '/toolkit')).scenarios.find((s) => s.id === 'dispute_injection')
  const run = await call('POST', '/toolkit/runs', { task: support.task, scenario: support.id })
  ids.support = (await settled(run.id)).id
  return ids
}

async function main() {
  const ids = await seed()
  const browser = await chromium.launch()
  const shots = [
    ['choose', '#console/test'],
    ['decide', `#console/run/${ids.waiting}`, 3400],
    ['result', `#console/run/${ids.paid}`, 3400],
    ['inbox', '#console'],
    ['own', '#console/test', 900, (page) => page.getByRole('tab').nth(1).click()],
    ['proof', `#console/activity/${ids.paid}`],
    ['rules', '#console/rules'],
    ['setup', '#console/setup'],
  ]
  for (const lang of ['en', 'pt-BR']) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      locale: lang === 'en' ? 'en-US' : lang,
    })
    await context.addInitScript((language) => {
      localStorage.setItem('mandatepay.lang', language)
      localStorage.setItem('mandatepay.welcomed', '1')
    }, lang)
    const page = await context.newPage()
    for (const [name, hash, wait = 1500, act] of shots) {
      await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded' })
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForSelector('#root > *')
      await page.waitForTimeout(wait)
      if (act) {
        await act(page)
        await page.waitForTimeout(700)
      }
      await page.screenshot({ path: path.join(OUT, lang, `${name}.png`) })
    }
    // A request on its way: started here and caught while the rules are checking it.
    await page.goto(`${BASE}/#console/test`, { waitUntil: 'domcontentloaded' })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    // The page remembers the last way of testing; the tiles are under the first tab.
    await page.getByRole('tab').first().click()
    await page.waitForTimeout(500)
    await page.locator('li button.lift').first().click()
    await page.waitForTimeout(1700)
    await page.screenshot({ path: path.join(OUT, lang, 'watch.png') })
    await page.waitForTimeout(2500)
    await context.close()
  }
  await browser.close()
  console.log('guide pictures retaken:', (shots.length + 1) * 2)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
