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
      page.setDefaultTimeout(15000)
      page.on('pageerror', (e) => console.error(e.message))
      await page.route('http://127.0.0.1:18761/**', async (route) => {
        const p = decodeURIComponent(new URL(route.request().url()).pathname)
        if (p.startsWith('/api/v1/')) return route.continue()
        const f = path.resolve(root, p === '/' ? 'index.html' : p.slice(1))
        if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return route.abort()
        return route.fulfill({ path: f })
      })
      await page.goto('http://127.0.0.1:18761')
      const capture = async (key) => {
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(500)
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          key + width,
        )
        await page.screenshot({ path: 'docs/screenshots/treinoliga/' + key + '-' + width + '.png' })
      }
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Começar').waitFor()
      await capture('welcome')
      await page.getByText('Já tenho uma conta', { exact: true }).click()
      const id = crypto.randomUUID()
      const account = {
        name: 'Rafael',
        email: id + '@example.test',
        birth: '1990-04-04',
        password: crypto.randomUUID(),
      }
      let token = ''
      async function call(path, body) {
        const response = await fetch('http://127.0.0.1:18761/api/v1/' + path, {
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          method: body ? 'POST' : 'GET',
          body: JSON.stringify(body),
        })
        assert.equal(response.status, 200, path)
        return (await response.json()).data
      }
      await call('auth/register', account)
      token = (await call('auth/login', account)).access_token
      await page.getByLabel('E-mail').fill(account.email)
      await page.getByLabel('Senha • 10 a 72 bytes').fill(account.password)
      await button('Entrar').click()
      await button('Minhas ligas').waitFor()
      await page.waitForTimeout(650)
      await capture('inicio')
      await button('Ligas').click()
      await button('Criar minha liga').click()
      await page.getByLabel('Nome da liga').fill('Equipe Aurora')
      await capture('identidade')
      for (let i = 0; i < 6; i++) {
        await page.getByText(i + 1 + ' de 7', { exact: false }).waitFor()
        await button('Continuar').click()
      }
      await capture('revisao')
      await button('Confirmar criação').click()
      await button('Temporadas').click()
      await button('Temporada 01').click()
      await button('Iniciar temporada').click()
      await page.getByText('Em andamento', { exact: true }).waitFor()
      await call('checkins', { activity: 'Corrida', minutes: 25, uuid: crypto.randomUUID() })
      await button('Temporada 01').click()
      await capture('temporada')
      await button('Ver classificação').click()
      await page.getByText('100 pts', { exact: true }).waitFor()
      await capture('ranking')
      for (const label of ['Ver classificação', 'Temporada 01', 'Temporadas', 'Criar minha liga']) {
        await button('Voltar').click()
        await button(label).waitFor()
      }
      await button('Equipe Aurora').waitFor()
      await capture('ligas')
      await page.close()
      console.log('TreinoLiga Expo Web OK', width)
    }
  } finally {
    await browser.close()
  }
}
preview()
