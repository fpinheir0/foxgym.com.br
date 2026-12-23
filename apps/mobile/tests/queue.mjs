import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deliver, ready, remaining } from '../lib/queue.ts'
test('relógio após suspensão', () => {
  assert.equal(remaining(60001, 1000), 60)
  assert.equal(remaining(60001, 70000), 0)
})
test('fila mantém UUID e ordem entre falhas e confirmações', async () => {
  const original = [{ uuid: 'a', sets: [1, 2] }, { uuid: 'b' }]
  const offline = async () => {
    throw Error('sem rede')
  }
  const a = await deliver(original, offline, () => 100)
  assert.equal(ready(a.queue[0], 5099), false)
  assert.equal(ready(a.queue[0], 5100), true)
  const b = await deliver(a.queue, offline, () => 5100)
  assert.equal(b.queue[0].retryAt, 15100)
  const c = await deliver(b.queue, async (item) => assert.deepEqual(item.sets, [1, 2]), Date.now)
  assert.deepEqual(c.queue, [original[1]])
})
test('409 preserva conteúdo para revisão', async () => {
  const r = await deliver(
    [{ uuid: 'x', sets: [5] }],
    async () => {
      throw { status: 409 }
    },
    Date.now,
  )
  assert.equal(ready(r.queue[0], Infinity), false)
  assert.deepEqual(r.queue[0].sets, [5])
})
