// Runs axe on every screen of the console, in both languages, on a desktop and on a phone,
// against WCAG 2.2 A and AA, and prints the violations by impact.
//
//   BASE=http://127.0.0.1:5502 API=http://127.0.0.1:8002 OUT=axe.json \
//   NODE_PATH="$HOME/.claude/plugins/data/uxaudit-gotalab-uxaudit/node_modules" \
//     node docs/audit/evidence/axe-scan.cjs
const { chromium } = require('playwright')
const fs = require('node:fs')

const BASE = process.env.BASE
const API = process.env.API
if (!BASE || !API) throw new Error('Set BASE (the console) and API (the server).')
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function main() {
  const runs = await (await fetch(`${API}/runs`)).json()
  const waiting = runs.find((r) => r.status === 'awaiting_approval')
  const done = runs.find((r) => ['paid', 'completed'].includes(r.status)) ?? runs[0]
  const pages = [
    ['start', ''],
    ['decide', '#/decide'],
    ['decide one', waiting ? `#/decide/${waiting.id}` : '#/decide'],
    ['history', '#/history'],
    ['request', `#/history/${done.id}`],
    ['insights', '#/history/insights'],
    ['log', '#/history/log'],
    ['rules', '#/rules'],
    ['audit', '#/rules/audit'],
    ['people', '#/rules/people'],
    ['try', '#/rules/try'],
    ['changes', '#/rules/changes'],
    ['map', '#/rules/map'],
    ['templates', '#/rules/templates'],
    ['agents', '#/agents'],
    ['buyer', '#/agents/buyer'],
    ['buyer test', '#/agents/buyer/test'],
    ['support', '#/agents/support'],
    ['support connect', '#/agents/support/connect'],
    ['connections', '#/settings'],
    ['guide', '#/guide/mcp'],
  ]
  const browser = await chromium.launch()
  const found = []
  for (const lang of ['en', 'pt-BR']) {
    for (const [device, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 800 }]]) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
      await context.addInitScript((language) => {
        localStorage.setItem('tollsign.lang', language)
        localStorage.setItem('tollsign.welcomed', '1')
      }, lang)
      const page = await context.newPage()
      for (const [name, hash] of pages) {
        await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded' })
        await page.reload({ waitUntil: 'domcontentloaded' })
        await page.waitForSelector('h1')
        await page.waitForTimeout(900)
        await page.evaluate(axe)
        const result = await page.evaluate((tags) => window.axe.run(document, { runOnly: tags }), TAGS)
        for (const v of result.violations) {
          found.push({
            lang, device, page: name, rule: v.id, impact: v.impact, help: v.help, count: v.nodes.length,
            example: v.nodes[0].target.join(' '), detail: (v.nodes[0].failureSummary || '').slice(0, 200),
          })
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
        if (overflow) found.push({ lang, device, page: name, rule: 'page-scrolls-sideways', impact: 'serious', count: 1 })
      }
      await context.close()
    }
  }
  await browser.close()
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(found, null, 2))
  const by = {}
  for (const f of found) {
    const key = `${f.impact} | ${f.rule}`
    by[key] ??= { times: 0, pages: new Set(), example: f.example, help: f.help }
    by[key].times += f.count
    by[key].pages.add(f.page)
  }
  console.log(`screens checked: ${pages.length} x 2 languages x 2 sizes = ${pages.length * 4}`)
  console.log(`violations: ${found.length} (distinct rules: ${Object.keys(by).length})`)
  for (const [key, v] of Object.entries(by)) {
    console.log(`${key} | ${v.times} elements | ${[...v.pages].join(', ')} | ${v.example} | ${v.help}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
