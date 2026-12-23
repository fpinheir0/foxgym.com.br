import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
export async function testLeagues(call) {
  async function athlete(name) {
    const data = {
      name,
      email: randomUUID() + '@example.test',
      password: randomUUID(),
      birth: '1990-01-01',
    }
    await call('auth/register', data)
    const token = (await call('auth/login', data)).access_token
    return (path, body, status = 200, method, port) => call(path, body, token, status, method, port)
  }
  const a = await athlete('Clara'),
    b = await athlete('Lia'),
    c = await athlete('Teo')
  const plan = (await a('workout-plans', { name: 'ABC', days: [[1], [2], [3]] })).ID
  const first = await a('leagues', { name: 'Liga privada', uses: 1 })
  const l = 'leagues/' + first.id
  const s = 'seasons/' + (await a(l + '/seasons', { name: '30 dias', cap: 1 })).id
  await b(l, undefined, 404)
  await b(s + '/ranking', undefined, 404)
  await b(l + '/join', {}, 404)
  await b('invites/' + first.invite.code + '/accept', {})
  await c('invites/' + first.invite.code + '/accept', {}, 404)
  await b(s + '/join', {})
  await b(s + '/start', {}, 403)
  await a(s, { timezone: 'Mars/UTC' }, 422, 'PATCH')
  const team = await a(s + '/teams', { name: 'Dupla' })
  for (const fn of [a, b]) await fn(s + '/teams/join', { team: team.id })
  const challenge = await a(l + '/challenges', { season: s.split('/')[1], name: 'Presença', goal: 1 })
  await a(l + '/challenges/' + challenge.id + '/join', {})
  await a(s + '/start', {})
  await a(s, { cap: 3 }, 409, 'PATCH')
  const extra = await a('leagues', {
    name: 'Outra',
    season: { name: 'Outra temporada', timezone: 'Pacific/Kiritimati' },
  })
  const two = 'seasons/' + extra.season.id
  await a(two + '/start', {})
  const session = 'workout-sessions/' + (await a('workout-sessions', { plan, uuid: randomUUID() })).id
  await a(session + '/sets', { exercise: 1, reps: 12, kg: 40, uuid: randomUUID() })
  const finished = await a(session + '/finish', {})
  assert.equal(finished.xp, 120)
  assert.deepEqual(
    finished.leagues.map((r) => r.xp),
    [120, 120],
  )
  assert.equal((await a('me/achievements')).xp, 120)
  assert.equal((await a(l + '/challenges'))[0].progress, 1)
  assert.equal((await a(s + '/ranking/me')).xp, 120)
  const activity = () => ({ uuid: randomUUID(), minutes: 25, activity: 'Corrida', xp: 99999 })
  const checks = await Promise.all(
    [18761, 18762].map((port) => b('checkins', activity(), 200, 'POST', port)),
  )
  assert.equal(
    checks.reduce((sum, r) => sum + r.leagues[0].xp, 0),
    100,
  )
  assert.equal(Number((await a(s + '/ranking/teams'))[0].score), 110)
  const cid = checks.find((r) => r.xp === 100).checkin
  const review = s + '/checkins/' + cid + '/review'
  const reversal = { action: 'reverse', reason: 'Atividade duplicada' }
  await b(review, reversal, 403)
  await a(review, reversal)
  await a(review, reversal, 409)
  assert.equal((await b(s + '/ranking/me')).xp, 0)
  const post = l + '/posts/' + (await a(l + '/posts', { text: 'Bem-vindos' })).id
  await c(post + '/likes', {}, 404)
  await b(post + '/likes', {})
  await b(post + '/comments', { text: 'Olá' })
  assert.equal((await a(post + '/comments')).length, 1)
  await b(post + '/report', { reason: 'teste' })
  await b(l + '/reports', undefined, 403)
  const report = (await a(l + '/reports'))[0]
  await a(l + '/moderation', { report: report.ID, action: 'hide' })
  assert.equal((await a(l + '/feed')).length, 0)
  const ends = await Promise.all([18761, 18762].map((port) => a(s + '/finish', {}, 200, 'POST', port)))
  assert.equal(ends.filter((r) => r.replayed).length, 1)
  assert.equal((await b(s + '/champions'))[0].name, 'Clara')
  assert.equal(Number((await a(s + '/ranking/teams'))[0].score), 60)
  const next = 'seasons/' + (await a(s + '/duplicate', { name: 'Nova temporada' })).id
  await b(next + '/join', {})
  await a(next + '/start', {})
  const synced = {
    uuid: randomUUID(),
    plan,
    day: 1,
    sets: [{ uuid: randomUUID(), exercise: 2, reps: 10, kg: 20 }],
  }
  const offline = await a('sync/workouts', synced)
  assert.equal(offline.xp, 0)
  assert.deepEqual(offline.leagues.map((x) => x.xp).sort(), [0, 120])
  await a('sync/workouts', synced)
  assert.equal((await a(next + '/ranking/me')).xp, 120)
  assert.equal((await b(s + '/champions')).length, 1)
  const moderated = await c('leagues', {
    name: 'Corrida',
    access: 'approval',
    season: { name: 'Dezembro', validation: 'review', activities: ['Corrida'] },
  })
  const club = 'leagues/' + moderated.id
  const rev = 'seasons/' + moderated.season.id
  assert.equal((await b(club + '/join', {})).status, 'pending')
  await b(rev + '/join', {}, 404)
  const member = club + '/members/' + (await b('me')).ID
  await c(member, { role: 'member' }, 200, 'PATCH')
  await b(rev + '/join', {})
  await c(rev + '/start', {})
  assert.deepEqual(
    (await c(rev + '/ranking')).map((r) => r.positionNo),
    [1, 1],
  )
  const entry = await b('checkins', activity())
  assert.equal((await b(rev + '/ranking/me')).xp, 0)
  await c(rev + '/checkins/' + entry.checkin + '/review', { action: 'approve', reason: 'Validado' })
  assert.equal((await b(rev + '/ranking/me?period=week')).xp, 100)
  await c(member, { role: 'owner' }, 200, 'PATCH')
  assert.equal((await b(club)).role, 'owner')
  await b('admin/leagues', undefined, 403)
  execFileSync(process.env.PHP_CLI, ['services/api/tests/expire.php', moderated.season.id])
  for (const count of [1, 0]) {
    const job = execFileSync(process.env.PHP_CLI, ['scripts/close-seasons.php'], { encoding: 'utf8' })
    assert.ok(job.startsWith('Encerradas ' + count))
  }
  assert.equal((await b(rev)).TP_STATUS, 'closed')
  await a('users/' + (await b('me')).ID + '/block', {})
  await b(l + '/feed', undefined, 404)
  await b(s + '/champions', undefined, 404)
  console.log(
    'Ligas privadas, temporada, múltiplas ligas, XP global, estorno, equipes, desafios, moderação, encerramento concorrente, histórico e bloqueio OK',
  )
}
