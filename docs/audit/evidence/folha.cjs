// One sheet with every screen at the same width, numbered and without names, for the
// "does this look like one product" test.
//   NODE_PATH=... node docs/audit/evidence/folha.cjs <moment>
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const MOMENT = process.argv[2] || 'antes'

async function main() {
  const files = fs
    .readdirSync(__dirname)
    .filter((f) => f.startsWith(`${MOMENT}-`) && f.endsWith('-1440-en.png'))
    .filter((f) => !f.includes('-full-') && !f.includes('-probe-'))
    .sort()
  const cells = files
    .map(
      (f, i) =>
        `<figure><figcaption>${i + 1}</figcaption><img src="${pathToFileURL(path.join(__dirname, f)).href}"></figure>`,
    )
    .join('')
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:16px;background:#888;font:700 22px system-ui}
    main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
    figure{margin:0;position:relative} img{width:100%;display:block}
    figcaption{position:absolute;left:6px;top:6px;background:#000;color:#fff;padding:2px 9px;border-radius:4px}
  </style><main>${cells}</main>`
  const sheet = path.join(__dirname, `${MOMENT}-folha.html`)
  fs.writeFileSync(sheet, html)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 2000, height: 1200 } })
  await page.goto(pathToFileURL(sheet).href)
  await page.waitForTimeout(800)
  await page.screenshot({ path: path.join(__dirname, `${MOMENT}-folha.png`), fullPage: true })
  await browser.close()
  fs.writeFileSync(
    path.join(__dirname, `${MOMENT}-folha-legenda.json`),
    JSON.stringify(Object.fromEntries(files.map((f, i) => [i + 1, f])), null, 2),
  )
  console.log(`${files.length} screens on the sheet`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
