const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core')
const fs = require('node:fs')
async function build() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
    const paths = [
      ...fs
        .readFileSync('apps/mobile/lib/ui.tsx', 'utf8')
        .matchAll(/<Path\s+fill=\{c.orange\}[^>]* d="([^"]+)"/g),
    ]
    if (paths.length !== 2) throw Error('Marca vetorial ausente.')
    const svg =
      '<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg">' +
      paths.map((m) => '<path fill="#FF7900" fill-rule="evenodd" d="' + m[1] + '"/>').join('') +
      '</svg>'
    fs.writeFileSync('packages/design-system/treinoliga.svg', svg + '\n')
    for (const [key, color] of [
      ['light', '#FFFFFF'],
      ['dark', '#0A0A0A'],
    ])
      fs.writeFileSync('packages/design-system/' + key + '.svg', svg.replaceAll('#FF7900', color))
    const word =
      '<text font-family="Arial" font-weight="900" font-style="italic" font-size="58" x="110" y="65" fill="#FF7900">Treino<tspan fill="white">Liga</tspan></text>'
    fs.writeFileSync(
      'packages/design-system/horizontal.svg',
      svg.replace('100 92', '430 92').replace('</svg>', word + '</svg>'),
    )
    await page.setContent(
      '<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0A0A0A}svg{width:70%}</style>' +
        svg,
    )
    await page.screenshot({ path: 'apps/mobile/assets/icon.png' })
    await page.setViewportSize({ width: 1200, height: 630 })
    await page.setContent(
      '<style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:radial-gradient(ellipse at 0% 0%,#572504,#0A0A0A 67%);color:white;font:700 44px Arial}svg{width:820px}small{color:#FF7900;font:600 26px Arial}</style>' +
        fs.readFileSync('packages/design-system/horizontal.svg', 'utf8') +
        '<p>Seu treino. Sua liga. Sua evolução.</p><small>by StartFox</small>',
    )
    await page.screenshot({ path: 'packages/design-system/social.png' })
  } finally {
    await browser.close()
  }
}
build()
