const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
async function preview() {
  const browser = await chromium.launch({ channel: 'chrome' })
  const root = path.resolve('.local/preview')
  try {
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [768, 1024],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(8000)
      page.on('pageerror', (e) => console.error(e.message))
      await page.route('http://127.0.0.1:8080/**', async (route) => {
        const p = decodeURIComponent(new URL(route.request().url()).pathname)
        if (p.startsWith('/api/v1/')) return route.continue()
        const f = path.resolve(root, p === '/' ? 'index.html' : p.slice(1))
        if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return route.abort()
        return route.fulfill({ path: f })
      })
      await page.goto('http://127.0.0.1:8080')
      const capture = async (key) => {
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(500)
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          key + width,
        )
        await page.screenshot({ path: 'docs/screenshots/expo-web/' + key + '-' + width + '.png' })
      }
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Começar').waitFor()
      await capture('welcome')
      await page.getByText('Já tenho uma conta', { exact: true }).click()
      await page.getByLabel('E-mail').fill('qa@example.test')
      await page.getByLabel('Senha • 10 a 72 bytes').fill(fs.readFileSync('.local/fixture-pass', 'utf8'))
      await button('Entrar').click()
      await page.getByText('Olá, Rafael!').waitFor()
      await capture('inicio')
      await button('Ver ranking').click()
      await page.getByText('Lucas M.', { exact: true }).first().waitFor()
      await capture('ranking')
      await page.close()
      console.log('Expo Web OK', width, height)
    }
  } finally {
    await browser.close()
  }
}
preview()
