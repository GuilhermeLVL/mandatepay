// Lines of visible text that read the same in English and in another language: text that
// was left untranslated. What a customer or a model wrote is expected to stay as written.
//   NODE_PATH=... node docs/audit/evidence/probe-languages.cjs
const { chromium } = require('playwright')

const BASE = 'http://127.0.0.1:5501'
const HASHES = ['', '#console', '#console/test', '#console/activity', '#console/audit', '#console/rules', '#console/setup', '#console/learn']

async function texts(browser, lang, first) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await context.addInitScript(
    ([l, f]) => {
      localStorage.setItem('mandatepay.lang', l)
      if (!f) localStorage.setItem('mandatepay.welcomed', '1')
    },
    [lang, first],
  )
  const page = await context.newPage()
  const seen = new Set()
  for (const hash of HASHES) {
    await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    // Open the second step of an answer where there is one.
    const approve = page.locator('[data-answer=approve]').first()
    if (await approve.count()) {
      await approve.click()
      await page.waitForTimeout(400)
    }
    for (const line of (await page.locator('body').innerText()).split('\n')) {
      if (line.trim().length > 14) seen.add(line.trim())
    }
  }
  await context.close()
  return seen
}

async function main() {
  const browser = await chromium.launch()
  const english = await texts(browser, 'en', false)
  for (const lang of ['pt-BR', 'es']) {
    const other = await texts(browser, lang, false)
    const same = [...other].filter((line) => english.has(line) && /[a-z]{4} [a-z]{3}/i.test(line))
    console.log(`${lang}: ${same.length} lines identical to English`)
    for (const line of same.slice(0, 20)) console.log('   ', line.slice(0, 110))
  }
  await browser.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
