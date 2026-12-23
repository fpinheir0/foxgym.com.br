const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const moves = require('../lib/moves.json')
async function test() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.goto(pathToFileURL(resolve('docs/treinos-local.html')).href)
    await page.locator('img').evaluate((e) => e.decode())
    await page.click('#videos')
    const names = await page.locator('#picker option').allTextContents()
    assert.deepEqual(new Set(names), new Set(Object.keys(moves)))
    for (const title of names) {
      await page.selectOption('#picker', { label: title })
      const result = await page.locator('video').evaluate(async (v) => {
        v.muted = true
        await v.play()
        await new Promise((ok, bad) => {
          v.onseeked = ok
          v.onerror = bad
          v.currentTime = 3.8
        })
        v.pause()
        return [v.videoWidth, v.videoHeight, v.duration]
      })
      assert.deepEqual(result, [900, 720, 4], title)
    }
    console.log(names.length, 'vídeos reproduzidos e testados até 3,8 s')
  } finally {
    await browser.close()
  }
}
test()
