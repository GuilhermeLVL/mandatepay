// Captures every screen of the console at fixed sizes, from a known starting state, and
// records console errors and failed requests seen on each screen.
//
//   NODE_PATH="$HOME/.claude/plugins/data/uxaudit-gotalab-uxaudit/node_modules" \
//     node docs/audit/evidence/capture.cjs <moment> [frontend] [backend]
//
// <moment> is "antes" or "depois". It needs the audit pair of servers (simulated mode).
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const MOMENT = process.argv[2] || 'antes'
const BASE = process.argv[3] || 'http://127.0.0.1:5501'
const API = process.argv[4] || 'http://127.0.0.1:8001'
const OUT = __dirname
const SIZES = { 1440: { width: 1440, height: 900 }, 390: { width: 390, height: 844 } }

async function call(method, route, body) {
  const response = await fetch(API + route, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: BASE,
      'X-Confirm': 'restart-demo',
    },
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

// A fixed set of tasks, so every capture starts from the same data.
async function seed() {
  const health = await call('GET', '/health')
  if (health.gateway !== 'mock') throw new Error(`refusing to run: gateway is ${health.gateway}`)
  await call('POST', '/demo/reset')
  const mandate = (await call('GET', '/mandates')).find((m) => !m.revoked_at)
  const { scenarios } = await call('GET', '/catalog')
  const support = (await call('GET', '/toolkit')).scenarios
  const buy = async (id) => {
    const scenario = scenarios.find((s) => s.id === id)
    const run = await call('POST', '/agent/runs', {
      task: scenario.task,
      mandate_id: mandate.id,
      scenario: id,
    })
    return settled(run.id)
  }
  const help = async (id) => {
    const scenario = support.find((s) => s.id === id)
    const run = await call('POST', '/toolkit/runs', { task: scenario.task, scenario: id })
    return settled(run.id)
  }
  const ids = {}
  ids.paid = (await buy('auto_approve')).id
  ids.blocked = (await buy('prompt_injection')).id
  ids.approved = (await buy('needs_approval')).id
  await call('POST', `/approvals/${ids.approved}`, { approved: true, approver: 'operator', note: '' })
  await settled(ids.approved)
  ids.supportDone = (await help('routine')).id
  ids.waiting = (await buy('needs_approval')).id
  ids.supportWaiting = (await help('dispute_injection')).id
  const statuses = {}
  for (const run of await call('GET', '/runs')) statuses[run.id] = run.status
  return { ids, statuses }
}

// Tabs are role="tab"; other controls are buttons. A label that is not found fails fast.
const click = (name) => async (page) => {
  for (const role of ['tab', 'button']) {
    const target = page.getByRole(role, { name, exact: false }).first()
    if (await target.count()) {
      await target.click({ timeout: 5000 })
      await page.waitForTimeout(700)
      return
    }
  }
  throw new Error(`no tab or button named "${name}"`)
}

function screens(ids) {
  return [
    { name: 'landing', hash: '', first: true, full: true },
    { name: 'intro', hash: '#console/intro', first: true },
    { name: 'test', hash: '#console/test' },
    { name: 'test-own', hash: '#console/test', act: click('My own test'), enOnly: true },
    { name: 'run-decide', hash: `#console/run/${ids.waiting}`, wait: 3400 },
    { name: 'run-decide-support', hash: `#console/run/${ids.supportWaiting}`, wait: 3400 },
    { name: 'run-result-paid', hash: `#console/run/${ids.paid}`, wait: 3400 },
    { name: 'run-result-blocked', hash: `#console/run/${ids.blocked}`, wait: 3400 },
    { name: 'inbox', hash: '#console' },
    { name: 'inbox-item-support', hash: `#console/inbox/${ids.supportWaiting}` },
    { name: 'inbox-decided', hash: '#console', act: click('Decided'), enOnly: true },
    { name: 'activity', hash: '#console/activity' },
    { name: 'activity-waiting', hash: `#console/activity/${ids.waiting}` },
    { name: 'activity-waiting-support', hash: `#console/activity/${ids.supportWaiting}` },
    { name: 'activity-paid', hash: `#console/activity/${ids.paid}` },
    { name: 'activity-blocked', hash: `#console/activity/${ids.blocked}` },
    { name: 'audit', hash: '#console/audit' },
    { name: 'rules-support', hash: '#console/rules' },
    { name: 'rules-who-decides', hash: '#console/rules', act: click('Who decides'), enOnly: true },
    {
      name: 'rules-groups',
      hash: '#console/rules',
      act: async (page) => {
        await click('Who decides')(page)
        await click('Groups')(page)
      },
      enOnly: true,
    },
    {
      name: 'rules-customers',
      hash: '#console/rules',
      act: async (page) => {
        await click('Who decides')(page)
        await click('Customers')(page)
      },
      enOnly: true,
    },
    { name: 'rules-buying', hash: '#console/rules', act: click('Buying agent'), enOnly: true },
    { name: 'rules-start-over', hash: '#console/rules', act: click('Start over'), enOnly: true },
    { name: 'setup', hash: '#console/setup' },
    { name: 'guide', hash: '#console/learn' },
    { name: 'guide-topic', hash: '#console/learn/rules' },
  ]
}

async function shoot(browser, list, width, lang, log) {
  for (const screen of list) {
    if (lang !== 'en' && screen.enOnly) continue
    const context = await browser.newContext({
      viewport: SIZES[width],
      locale: lang === 'en' ? 'en-US' : lang,
      reducedMotion: 'no-preference',
    })
    // Each screen starts from clean storage; only the first-visit screens keep it that way.
    await context.addInitScript(
      ([language, welcomed]) => {
        localStorage.setItem('mandatepay.lang', language)
        if (welcomed) localStorage.setItem('mandatepay.welcomed', '1')
      },
      [lang, !screen.first],
    )
    const page = await context.newPage()
    const seen = { screen: screen.name, width, lang, console: [], failed: [] }
    page.on('console', (message) => {
      if (message.type() === 'error') seen.console.push(message.text().slice(0, 300))
    })
    page.on('pageerror', (error) => seen.console.push(`pageerror: ${String(error).slice(0, 300)}`))
    page.on('response', (response) => {
      if (response.status() >= 400) seen.failed.push(`${response.status()} ${response.url()}`)
    })
    const file = `${MOMENT}-${screen.name}-${width}-${lang}.png`
    try {
      // The console keeps an event stream open, so the network never goes idle.
      await page.goto(`${BASE}/${screen.hash}`, { waitUntil: 'domcontentloaded', timeout: 20000 })
      await page.waitForSelector('#root > *', { timeout: 15000 })
      await page.waitForTimeout(screen.wait ?? 1500)
      if (screen.act) await screen.act(page)
      await page.screenshot({ path: path.join(OUT, file) })
      if (screen.full && width === 1440) {
        await page.screenshot({
          path: path.join(OUT, `${MOMENT}-${screen.name}-full-${width}-${lang}.png`),
          fullPage: true,
        })
      }
      seen.file = file
      seen.url = page.url().replace(BASE, '')
    } catch (error) {
      seen.error = String(error).slice(0, 300)
    }
    log.push(seen)
    await context.close()
  }
}

// What a stranger sees: no task has ever run, nothing is waiting.
async function firstVisit(browser, log) {
  const health = await call('GET', '/health')
  if (health.gateway !== 'mock') throw new Error(`refusing to run: gateway is ${health.gateway}`)
  await call('POST', '/demo/reset')
  const list = [
    { name: 'landing', hash: '', first: true, full: true },
    { name: 'console-first', hash: '#console', first: true },
    { name: 'test-first', hash: '#console/test', first: true },
  ]
  for (const lang of ['en', 'pt-BR']) {
    await shoot(browser, list, 1440, lang, log)
    await shoot(browser, list, 390, lang, log)
  }
}

async function main() {
  const log = []
  const browser = await chromium.launch()
  let ids = {}
  let statuses = {}
  try {
    if (MOMENT.startsWith('primeira')) {
      await firstVisit(browser, log)
    } else {
      ;({ ids, statuses } = await seed())
      const list = screens(ids)
      await shoot(browser, list, 1440, 'en', log)
      await shoot(browser, list, 390, 'en', log)
      await shoot(browser, list, 1440, 'pt-BR', log)
    }
  } finally {
    await browser.close()
  }
  fs.writeFileSync(
    path.join(OUT, `${MOMENT}-capturas.json`),
    JSON.stringify({ moment: MOMENT, base: BASE, ids, statuses, shots: log }, null, 2),
  )
  const failed = log.filter((entry) => entry.error)
  const noisy = log.filter((entry) => entry.console.length || entry.failed.length)
  console.log(`shots: ${log.length - failed.length} ok, ${failed.length} failed`)
  for (const entry of failed) console.log(`  FAILED ${entry.screen} ${entry.width} ${entry.lang}: ${entry.error}`)
  console.log(`screens with console errors or failed requests: ${noisy.length}`)
  for (const entry of noisy.slice(0, 20)) {
    console.log(`  ${entry.screen} ${entry.width} ${entry.lang}: ${[...entry.console, ...entry.failed].slice(0, 3).join(' | ')}`)
  }
  console.log('statuses:', JSON.stringify(statuses))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
