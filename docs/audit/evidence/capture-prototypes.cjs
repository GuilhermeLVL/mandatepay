// Captures the two static prototypes in design/ at 1440x900, for the Phase 1 gallery.
const { chromium } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const DESIGN = path.resolve(__dirname, '..', '..', '..', 'design')

async function main() {
  const browser = await chromium.launch()
  for (const name of ['versao-a-foco', 'versao-b-guiado']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(pathToFileURL(path.join(DESIGN, `${name}.html`)).href)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(__dirname, `prototipo-${name}-1440.png`) })
    await page.close()
  }
  await browser.close()
  console.log('prototypes captured')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
