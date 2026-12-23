const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const fs = require('node:fs')
const { pose, preferredAngle } = require('../apps/mobile/lib/pose.ts')
const moves = require('../apps/mobile/lib/moves.json')
async function render() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    await page.setContent('<canvas width="900" height="720"></canvas>')
    fs.mkdirSync('apps/web/movements', { recursive: true })
    const selected = process.argv.slice(2)
    const sheet = selected.includes('--sheet')
    const snapshots = []
    for (const [name, move] of Object.entries(moves)) {
      if (!sheet && selected.length && !selected.includes(move)) continue
      if (process.env.BATCH && Object.values(moves).indexOf(move) % 2 !== Number(process.env.BATCH) - 1)
        continue
      const ff = sheet
        ? null
        : spawn(
            'ffmpeg',
            [
              '-loglevel',
              'error',
              '-y',
              '-f',
              'image2pipe',
              '-framerate',
              '24',
              '-vcodec',
              'mjpeg',
              '-i',
              'pipe:0',
              '-pix_fmt',
              'yuv420p',
              '-vcodec',
              'libx264',
              '-threads',
              '3',
              '-preset',
              'veryfast',
              '-crf',
              '18',
              '-movflags',
              '+faststart',
              'apps/web/movements/' + move + '.mp4',
            ],
            { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
          )
      const done = ff && once(ff, 'close')
      for (let i = 0; i < 96; i++) {
        if (sheet && ![0, 24, 48].includes(i)) continue
        const frame = pose(move, (i * 2 * Math.PI) / 96, preferredAngle(move))
        const jpg = await page.evaluate(
          ({ frame, name, move }) => {
            const canvas = document.querySelector('canvas')
            const ctx = canvas.getContext('2d')
            ctx.setTransform(2.5, 0, 0, 2.5, 0, 0)
            const bg = ctx.createRadialGradient(180, 140, 10, 180, 140, 215)
            bg.addColorStop(0, '#28282f')
            bg.addColorStop(1, '#090909')
            ctx.fillStyle = bg
            ctx.fillRect(0, 0, 360, 288)
            ctx.fillStyle = '#ff7900'
            ctx.font = 'italic 900 12px Arial'
            ctx.fillText('TreinoLiga', 16, 20)
            ctx.fillStyle = '#fff'
            ctx.font = 'bold 11px Arial'
            ctx.textAlign = 'right'
            ctx.fillText(name, 344, 20)
            ctx.textAlign = 'left'
            ctx.translate(0, 21)
            ctx.fillStyle = '#0b0b0c'
            ctx.beginPath()
            ctx.ellipse(
              180,
              move === 'bench' ? 216 : 231,
              move === 'bench' ? 110 : 70,
              8,
              0,
              0,
              Math.PI * 2,
            )
            ctx.fill()
            const palette = [
              ['#fafafa', '#979da6', '#434958'],
              ['#ffcf83', '#ff7900', '#9f3300'],
              ['#647184', '#323947', '#12151b'],
              ['#ffffff', '#969ca7', '#31363c'],
            ]
            for (const { u, v, r, tone } of frame) {
              const dx = v.x - u.x,
                dy = v.y - u.y
              ctx.save()
              ctx.translate((u.x + v.x) / 2, (u.y + v.y) / 2)
              ctx.rotate(Math.atan2(dy, dx))
              if (r < 4.6) {
                ctx.fillStyle = palette[tone][1]
                const l = Math.hypot(dx, dy)
                ctx.fillRect(-l / 2, -r, l, r * 2)
              }
              ctx.scale(Math.hypot(dx, dy) / 2 + r, r)
              const gradient = ctx.createRadialGradient(-0.24, -0.36, 0, -0.24, -0.36, 1.4)
              palette[tone].forEach((color, j) => gradient.addColorStop(j / 2, color))
              ctx.fillStyle = gradient
              ctx.beginPath()
              ctx.arc(0, 0, 1, 0, 2 * Math.PI)
              ctx.fill()
              ctx.restore()
            }
            ctx.fillStyle = '#c3c3ca'
            ctx.font = '10px Arial'
            ctx.fillText('Ilustração em revisão profissional', 16, 253)
            return canvas.toDataURL('image/jpeg', 0.94).split(',')[1]
          },
          { frame, name, move },
        )
        if (sheet) {
          snapshots.push({ jpg, move })
          continue
        }
        if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
      }
      if (sheet) continue
      ff.stdin.end()
      if ((await done)[0]) throw Error(move)
      console.log(move, 'OK')
    }
    if (sheet) {
      for (let i = 0; i < snapshots.length; i += 60) {
        const image = await page.evaluate(
          async (shots) => {
            const dst = document.createElement('canvas')
            dst.width = 1200
            dst.height = 1100
            const g = dst.getContext('2d')
            g.font = '14px Arial'
            g.fillStyle = 'white'
            for (let [i, s] of shots.entries()) {
              const img = new Image()
              img.src = 'data:image/jpeg;base64,' + s.jpg
              await img.decode()
              const x = (i % 3) * 130 + Math.floor((i % 9) / 3) * 400,
                y = Math.floor(i / 9) * 155
              g.drawImage(img, 0, 54, 900, 600, x, y, 130, 116)
              if (i % 3 === 0) g.fillText(s.move, x + 5, y + 132)
            }
            return dst.toDataURL('image/jpeg', 0.9).split(',')[1]
          },
          snapshots.slice(i, i + 60),
        )
        fs.writeFileSync('.local/poses-' + i / 60 + '.jpg', Buffer.from(image, 'base64'))
      }
    }
  } finally {
    await browser.close()
  }
}
render()
