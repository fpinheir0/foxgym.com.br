const assert = require('node:assert/strict')
const deck = require('../lib/captions.js').createCaptions()
const all = new Set()
for (const tone of deck.styles) {
  const phrases = Array.from({ length: 12 }, () => deck.next(tone))
  assert.equal(new Set(phrases).size, 12)
  for (const text of phrases) {
    assert.ok(text.length <= 800)
    all.add(text)
  }
  assert.notEqual(phrases.at(-1), deck.next(tone))
}
assert.equal(all.size, 36)
console.log('36 sugestões distintas OK')
