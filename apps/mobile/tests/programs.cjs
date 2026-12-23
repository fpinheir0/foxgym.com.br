const assert = require('node:assert/strict')
const fs = require('node:fs')
const programs = require('../lib/programs.json')
const moves = require('../lib/moves.json')
const { pose } = require('../lib/pose.ts')
const names = new Set(
  [...fs.readFileSync('database/migrations/002_training.sql', 'utf8').matchAll(/^\('([^']+)'/gm)].map(
    (m) => m[1],
  ),
)
for (const p of programs) {
  assert.ok(p.days.length > 0 && p.days.length <= 7)
  for (const d of p.days) {
    assert.ok(d.length > 0 && d.length <= 30)
    assert.equal(new Set(d).size, d.length)
    for (const n of d) assert.ok(names.has(n), n)
  }
}
assert.deepEqual(new Set(Object.keys(moves)), names)
assert.equal(new Set(Object.values(moves)).size, names.size)
for (const [name, move] of Object.entries(moves)) {
  assert.ok(names.has(name))
  if (!process.argv.includes('--geometry'))
    assert.ok(fs.statSync('apps/web/movements/' + move + '.mp4').size > 10000)
  for (let angle = 0; angle < 3; angle++) {
    const frame = (t) => pose(move, t, angle)
    assert.ok(
      [Math.PI / 2, Math.PI].some((t) => !require('node:util').isDeepStrictEqual(frame(0), frame(t))),
      name,
    )
    for (let i = 0; i < 96; i++) {
      for (const { u, v, r } of frame((i * Math.PI) / 48))
        for (const p of [u, v]) {
          assert.ok(
            Number.isFinite(p.depth) && p.x - r >= 0 && p.x + r <= 360 && p.y - r >= 0 && p.y + r <= 252,
            name + ' ' + angle + ' ' + i,
          )
        }
    }
  }
}
console.log('Catálogo, modelos e limites dos movimentos OK')
