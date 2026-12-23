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
        await page.screenshot({ path: 'docs/screenshots/treinos/' + key + '-' + width + '.png' })
      }
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Começar').waitFor()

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
      const click = async (name) => button(name).first().click()
      const league = await call('leagues', { name: 'Grupo de teste', season: { name: 'Dezembro' } })
      const season = 'seasons/' + league.season.id
      const challenge = await call('leagues/' + league.id + '/challenges', {
        season: league.season.id,
        goal: 1,
        name: 'Frequência',
      })
      await call('leagues/' + league.id + '/challenges/' + challenge.id + '/join', {})
      await call(season + '/start', {})
      await click('Treinos')
      await click('Nova ficha')
      await capture('criar')
      await click('Personalizar meu treino')
      await capture('personalizar')
      await click('Sessão curta')
      await click('Usar Primeiros passos')
      await capture('editar')
      await click('Ver movimento Agachamento livre')
      await button('Reproduzir movimento').waitFor()
      await click('Reproduzir movimento')
      await page.waitForTimeout(1750)
      await click('Pausar movimento')
      await capture('agachamento')
      await click('Frente')
      await click('0,5×')
      await click('Tela cheia')
      await click('Fechar tela cheia')
      await click('Ver movimento Agachamento livre')
      await click('Remover Elevação lateral')
      await click('Adicionar exercícios')
      await page.getByLabel('Buscar exercício').fill('Supino reto')
      await click('Supino reto')
      await click('Concluir • 3 de 30')
      await click('Subir Supino reto')
      await click('Seg')
      await page.getByLabel('Séries', { exact: true }).first().fill('2')
      await page.getByLabel('Repetições', { exact: true }).first().fill('12')
      await click('Salvar ficha')
      await click('Treino A')
      await page.getByText('Treino A • Seg', { exact: true }).waitFor()
      assert.equal(await page.getByLabel('Reps', { exact: true }).inputValue(), '12')
      await capture('guiado')
      for (let i = 0; i < 3; i++) {
        await page.getByLabel('Reps', { exact: true }).fill('10')
        await page.getByLabel('Carga (kg)', { exact: true }).fill('4')
        await click('Concluir série')
        await page.getByText('Série 1', { exact: true }).waitFor()
        if (i === 1) {
          await click('Concluir série')
          await page.getByText('Série 2', { exact: true }).waitFor()
        }
        if (i === 2) await click('Encerrar com 1 série registrada')
        else {
          await click('Concluir exercício')
          await page.getByText('Exercício ' + (i + 2) + ' de 3', { exact: true }).waitFor()
          assert.equal(await page.getByLabel('Carga (kg)', { exact: true }).inputValue(), '0')
          if (!i) await capture('automatico')
        }
      }
      await page.getByText('120 XP acumulados', { exact: true }).waitFor()
      assert.equal((await call(season + '/ranking/me')).xp, 120)
      assert.equal(Number((await call('leagues/' + league.id + '/challenges'))[0].progress), 1)
      const sessions = await call('workout-sessions/history')
      assert.equal(Number(sessions[0].series), 6)
      assert.equal((await call('workout-plans'))[0].NR_PROXIMO, 1)
      await capture('conclusao')
      await click('Compartilhar no feed')
      const caption = page.getByLabel('Mensagem pública')
      const original = await caption.inputValue()
      assert.ok(original && !original.includes('Treino A concluído'))
      await click('Outra frase')
      assert.notEqual(await caption.inputValue(), original)
      await caption.fill('Meu texto de teste')
      await click('Humor')
      await click('Restaurar texto anterior')
      assert.equal(await caption.inputValue(), 'Meu texto de teste')
      await click('Turma')
      await capture('legenda')
      await click('Voltar')
      await page.waitForTimeout(700)
      await click('Treinos')
      await click('TreinoLiga Coach')
      await click('Supino reto')
      await page.getByText('4 kg', { exact: true }).waitFor()
      await capture('coach')
      await click('Ver movimento 3D')
      await click('Reproduzir movimento')
      await page.waitForTimeout(1200)
      await click('Pausar movimento')
      await capture('supino')
      await click('Voltar')
      await click('Voltar')
      await click('Nova ficha')
      await click('Fichas prontas')
      await capture('modelos')
      await click('Voltar')
      await click('Importar texto')
      await page.getByLabel('Texto da ficha').fill('Remada baixa, Rosca martelo\nSupino reto')
      await click('Conferir exercícios')
      await click('Salvar ficha')
      await page.getByText('Ficha importada', { exact: true }).waitFor()
      await click('Biblioteca')
      await click('Puxada frontal')
      await click('Reproduzir movimento')
      await page.waitForTimeout(900)
      await click('Pausar movimento')
      await capture('puxada')
      await page.close()
      console.log('Editor, importação, 3D, Coach, sincronização, XP, desafio e ranking OK', width)
    }
  } finally {
    await browser.close()
  }
}
preview()
