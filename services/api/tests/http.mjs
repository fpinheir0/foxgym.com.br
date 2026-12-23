import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
async function call(path, data, token, status = 200, method = data ? 'POST' : 'GET', port = 18761) {
  const res = await fetch('http://127.0.0.1:' + port + '/api/v1/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const json = await res.json()
  assert.equal(res.status, status, path + ' ' + res.status + ' ' + json.message)
  return json.data
}
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const user = {
  email: randomUUID() + '@example.test',
  name: 'Teste',
  password: randomUUID(),
  birth: '1990-04-01',
}
await call('auth/register', { ...user, birth: '2020-01-01' }, null, 422)
await call('auth/register', user)
const login = await call('auth/login', user)
const refresh = { refresh_token: login.refresh_token }
const { access_token: a } = await call('auth/refresh', refresh)
await call('auth/refresh', refresh, null, 401)
await call('me', undefined, login.access_token, 401)
assert.equal((await call('me', undefined, a)).TX_NOME, user.name)
console.log('Cadastro 18+, login, rotação e revogação OK')
const get = (path) => call(path, undefined, a)
const post = (path, data) => call(path, data, a)
assert.ok((await get('exercises')).length >= 100)
const plan = (await post('workout-plans', { name: 'ABC', days: [[1], [2], [3]] })).ID
const guide = {
  name: 'Guiado',
  days: [[1, 2]],
  goals: [
    {
      weekday: 1,
      targets: [
        { sets: 2, reps: 12 },
        { sets: 3, reps: 8 },
      ],
    },
  ],
}
const guided = await post('workout-plans', guide)
assert.deepEqual((await get('workout-plans/' + guided.ID)).TX_METAS, guide.goals)
for (const g of [
  [],
  [{ weekday: 9, targets: guide.goals[0].targets }],
  [{ targets: [] }],
  [
    {
      targets: [
        { sets: 200, reps: 10 },
        { sets: 1, reps: 10 },
      ],
    },
  ],
  [
    {
      targets: [
        { sets: 1, reps: 0 },
        { sets: 1, reps: 10 },
      ],
    },
  ],
])
  await call('workout-plans', { ...guide, goals: g }, a, 422)
const session = (await post('workout-sessions', { uuid: randomUUID(), plan })).id
const set = { uuid: randomUUID(), exercise: 1, reps: 8, kg: 12 }
const path = 'workout-sessions/' + session
await post(path + '/sets', set)
await post(path + '/sets', set)
assert.equal((await get(path)).sets.length, 1)
await post('progress/measurements', { weight: 70, waist: 88 })
assert.equal((await get('progress/measurements'))[0][1], 70)
console.log('Catálogo, ABC, séries idempotentes e medidas OK')
await call('me', { name: 'Teste A', ranking: true }, a, 200, 'PATCH')
assert.equal((await post(path + '/finish', {})).xp, 120)
const offline = { uuid: randomUUID(), plan, day: 1, sets: [{ ...set, exercise: 2 }] }
await post('sync/workouts', offline)
assert.ok((await post('sync/workouts', offline)).replayed)
await call('sync/workouts', { ...offline, sets: [{ ...offline.sets[0], kg: 22 }] }, a, 409)
assert.ok((await get('exercises?q=Supino&group=Peitoral')).length >= 1)
assert.equal((await get('workout-sessions/history')).length, 2)
assert.equal((await get('me/achievements')).xp, 120)
assert.equal((await get('rankings?period=week'))[0].xp, 120)
const second = { ...user, email: randomUUID() + '@example.test' }
await call('auth/register', second)
const b = (await call('auth/login', second)).access_token
await call('workout-plans/' + plan, undefined, b, 404)
assert.deepEqual(await call('exercises/1/history', undefined, b), [])
assert.equal(Number((await get('exercises/1/history'))[0].maxKg), 12)
assert.equal(Number((await get('exercises/1/history'))[0].volume), 96)
await call('exercises/999999/history', undefined, b, 404)
assert.deepEqual(await call('progress/measurements', undefined, b), [])
const results = await Promise.all(
  [18761, 18762].map((port) =>
    call(
      'checkins',
      { uuid: randomUUID(), activity: 'Corrida', minutes: 10, xp: 999 },
      b,
      200,
      'POST',
      port,
    ),
  ),
)
assert.equal(results[0].xp + results[1].xp, 100)
console.log('Finalização, sync repetida, isolamento, ranking e corrida em dois servidores OK')
for (const kind of ['groups', 'challenges']) {
  const { gid, code } = await post(kind, { name: 'Time', days: 7 })
  const base = kind + '/' + gid
  await call(base + '/ranking', undefined, b, 404)
  await call(base + '/join', { code }, b)
  await call(base + '/ranking', undefined, b)
  await call(base + '/invites', {}, b, 404)
}
await call('admin/users', undefined, b, 403)
await call('me/preferences', { goal: 'Hipertrofia', weekly: 5 }, a, 200, 'PATCH')
await post('exercises/1/favorite', {})
const dash = await get('me/dashboard')
assert.equal(dash.streak, 1)
assert.equal(dash.week, 1)
assert.equal(dash.total, 2)
assert.deepEqual(dash.favorites, [1])
assert.deepEqual((await call('me/dashboard', undefined, b)).favorites, [])
const media = 'checkins/' + results[0].checkin + '/media'
const upload = new FormData()
upload.append(
  'photo',
  new Blob(
    [
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    ],
    { type: 'image/png' },
  ),
  'test.png',
)
const res = await fetch('http://127.0.0.1:18761/api/v1/' + media, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + b },
  body: upload,
})
assert.equal(res.status, 200)
assert.ok((await call(media, undefined, b)).jpeg.startsWith('/9j/'))
await call(media, undefined, a, 404)
console.log('Foto com recodificação privada e recusa administrativa OK')
upload.append('text', 'Foto')
const publish = await fetch('http://127.0.0.1:18761/api/v1/posts/photo', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + a },
  body: upload,
})
assert.equal(publish.status, 200)
const photoPost = (await publish.json()).data.id
assert.ok((await call('posts/' + photoPost + '/media', undefined, b)).jpeg.startsWith('/9j/'))
const privatePost = await post('posts', { text: 'Só eu' })
await call('posts/' + privatePost.id, undefined, b, 404)
const pub = await post('posts', { text: 'Treinei', visibility: 'public' })
const url = 'posts/' + pub.id
await call(url + '/likes', {}, b)
await call(url + '/comments', { text: 'Boa!' }, b)
assert.equal((await get(url + '/comments')).length, 1)
assert.equal((await get('feed'))[0].likes, 1)
const peer = (await call('me', undefined, b)).ID
await post('users/' + peer + '/follow', {})
await post('users/' + peer + '/block', {})
await call(url, undefined, b, 404)
await call('posts/' + photoPost + '/media', undefined, b, 404)
await call(url + '/comments', {}, b, 404)
assert.equal((await get('feed'))[0].likes, 0)
assert.equal((await post('me/export', { password: user.password })).sets.length, 2)
const role = (value) =>
  execFileSync(process.env.PHP_CLI, ['services/api/tests/roles.php', second.email, value])
role('moderador')
await call('admin/posts', undefined, b)
await call('admin/users', undefined, b, 403)
role('admin')
assert.equal((await call('admin/users', undefined, b)).length, 2)
assert.equal((await call('admin/plans', undefined, b)).length, 3)
assert.equal((await call('admin/leagues', undefined, b)).seasons, 0)
const code = (kind) =>
  readFileSync(
    process.env.MAIL_TEST_DIR +
      '/' +
      createHash('sha256').update(second.email).digest('hex') +
      '.' +
      kind,
    'utf8',
  )
await call('auth/request-verification', {}, b)
await call('auth/verify-email', { code: code('verificar') })
assert.equal((await call('me', undefined, b)).FL_VERIFICADO, 1)
await call('me', { password: user.password }, a, 200, 'DELETE')
await call('me', undefined, a, 401)
await call('auth/logout', {}, b)
await call('me', undefined, b, 401)
console.log('Convites, desafios, feed, privacidade, bloqueio, exclusão e logout OK')
await call('auth/forgot-password', { email: second.email })
const reset = { code: code('recuperar'), password: randomUUID() }
await call('auth/reset-password', reset)
await call('auth/reset-password', reset, null, 422)
await call('auth/login', { email: second.email, password: reset.password })
console.log('RBAC, verificação e recuperação sandbox OK')
import { testLeagues } from './leagues.mjs'
await testLeagues(call)
