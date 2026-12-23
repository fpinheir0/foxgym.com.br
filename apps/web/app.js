const $ = (s) => document.querySelector(s),
  view = $('#view'),
  notice = $('aside')
const escape = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (action, label, primary = false) =>
  '<button type="button" data-do="' +
  action +
  '" class="' +
  (primary ? 'primary' : '') +
  '">' +
  label +
  '</button>'
const input = (key, label, type = 'text', attrs = '') =>
  '<label>' + label + '<input required name="' + key + '" type="' + type + '" ' + attrs + '></label>'
const form = (id, body, title) =>
  '<form id="' + id + '">' + body + '<button class="primary">' + title + '</button></form>'
const list = (items, render) => items.map(render).join('') || '<p>Nenhum registro ainda.</p>'
const card = (body) => '<article>' + body + '</article>'
const title = (t) => '<h1>' + t + '</h1>'
const uuid = () => crypto.randomUUID()
let auth,
  me,
  exercises = [],
  plan,
  active,
  deadline = 0,
  page = '',
  busy = false
const tabs = ['Início', 'Treinos', 'Comunidade', 'Ranking', 'Perfil', 'Ligas']
const say = (t) => (notice.textContent = t)
async function api(path, body, method = body ? 'POST' : 'GET', retry = true) {
  const res = await fetch('/api/v1/' + path, {
    method,
    headers: {
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      Authorization: 'Bearer ' + auth?.access_token,
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
  })
  const result = await res.json()
  if (res.status === 401 && retry && auth) {
    auth = await api('auth/refresh', { refresh_token: auth.refresh_token }, 'POST', false)
    return api(path, body, method, false)
  }
  if (!res.ok) throw Error(result.message)
  return result.data
}
function login(register) {
  $('nav').innerHTML = ''
  view.innerHTML =
    '<div class="auth"><small>TREINOLIGA / DESENVOLVIMENTO • 18+</small>' +
    title(register ? 'Criar conta' : 'Entrar') +
    form(
      register ? 'register' : 'login',
      (register
        ? input('name', 'Nome visível na busca') + input('birth', 'Data de nascimento', 'date')
        : '') +
        input('email', 'E-mail', 'email') +
        input('password', 'Senha (10 a 72 bytes)', 'password', 'minlength="10"'),
      register ? 'Cadastrar' : 'Entrar',
    ) +
    btn(register ? 'login' : 'register', register ? 'Já tenho conta' : 'Criar conta') +
    (register ? '' : btn('forgot', 'Esqueci minha senha')) +
    '</div>'
}
let programs = [],
  movements = {}
async function catalogAssets() {
  if (!programs.length) {
    const responses = await Promise.all(['/programs.json', '/moves.json'].map((path) => fetch(path)))
    if (!responses.every((r) => r.ok)) throw Error('Catálogo temporariamente indisponível.')
    ;[programs, movements] = await Promise.all(responses.map((r) => r.json()))
  }
}
function player(id) {
  const name = exercises.find((e) => e.ID === Number(id))?.TX_NOME
  const file = movements[name]
  return file
    ? '<video aria-label="' +
        escape(name) +
        '" controls loop playsinline preload="metadata" src="/movements/' +
        file +
        '.mp4"></video><small>Movimento ilustrativo em revisão profissional.</small>'
    : ''
}
const exercise = (id) => escape(exercises.find((e) => e.ID === id)?.TX_NOME)
const letter = (i) => String.fromCharCode(65 + i)
const names = (days) =>
  days.map((d, i) => '<p>' + letter(i) + ' · ' + d.map(exercise).join(', ') + '</p>').join('')
const plans = async () =>
  list(await api('workout-plans'), (p) =>
    card(
      '<h3>' +
        escape(p.TX_NOME) +
        ' · ' +
        letter(p.NR_PROXIMO) +
        '</h3>' +
        btn('plan:' + p.ID, 'Abrir ficha', true),
    ),
  )
const captions = window.createCaptions()
let lastDraft = ''
function suggestCaption() {
  const field = $('#post [name=text]')
  lastDraft = field.value
  field.value = captions.next($('#tone').value)
  $('#post [data-do="undoCaption"]').hidden = !lastDraft
}
async function show(i, share = false) {
  page = i
  $('nav').innerHTML = tabs
    .map(
      (t, k) =>
        '<a href="#' +
        k +
        '" data-do="tab:' +
        k +
        '" class="' +
        (i === k ? 'on' : '') +
        '">' +
        t +
        '</a>',
    )
    .join('')
  let html = ''
  if (i === 5) {
    const leagues = await api('leagues')
    html =
      title('Minhas ligas') +
      list(leagues, (l) =>
        card(btn('league:' + l.CD_LIGA, escape(l.TX_NOME)) + ' • ' + l.participants + ' participantes'),
      ) +
      form(
        'leagueNew',
        input('name', 'Nome da liga') + input('season', 'Temporada de 30 dias'),
        'Criar liga privada',
      ) +
      form('leagueInvite', input('code', 'Código de convite'), 'Entrar na liga')
  }
  if (i === 0) {
    const a = await api('me/achievements')
    html =
      title('Olá, ' + escape(me.TX_NOME)) +
      '<div class="grid">' +
      card('<small>' + escape(a.level) + '</small><h2>' + a.xp + ' XP</h2>' + a.badges.join(' · ')) +
      card('<h3>Atividade de hoje</h3>' + btn('manual', 'Fazer check-in', true)) +
      '</div><h2>Suas fichas</h2>' +
      (await plans()) +
      btn('tab:1', 'Organizar treinos')
  }
  if (i === 1) {
    await catalogAssets()
    exercises = await api('exercises')
    const history = await api('workout-sessions/history')
    html =
      title('Treinos') +
      (active ? btn('resume', 'Retomar treino', true) : '') +
      (await plans()) +
      '<h2>Nova ficha</h2><p>Modelos em revisão profissional. Adapte a seleção com seu instrutor.</p>' +
      '<label>Fichas prontas<select id="preset"><option value="">Montar do zero</option>' +
      programs
        .map(
          (p, i) =>
            '<option value="' +
            i +
            '">' +
            escape(p.title + ' • ' + p.gear + ' • ' + p.level) +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      form(
        'plan',
        input('name', 'Nome da ficha') +
          '<label>Divisão<select name="division"><option>ABC</option><option>A</option><option>AB</option><option>ABCD</option><option>ABCDE</option><option>ABCDEF</option><option>ABCDEFG</option></select></label><div id="days"></div>',
        'Salvar ficha',
      ) +
      '<h2>TreinoLiga Coach</h2>' +
      form(
        'coach',
        '<label>Exercício<select name="target">' +
          exercises
            .map(
              (e) =>
                '<option value="' +
                e.ID +
                '">' +
                escape(e.TX_NOME) +
                (movements[e.TX_NOME] ? ' • 3D' : '') +
                '</option>',
            )
            .join('') +
          '</select></label>',
        'Consultar exercício',
      ) +
      '<div id="guide"></div>' +
      '<h2>Histórico</h2>' +
      list(history, (h) =>
        card(
          escape(h.TX_NOME) +
            ' · ' +
            letter(h.NR_TREINO) +
            ' · ' +
            h.DH_FIM +
            ' UTC<br>' +
            h.series +
            ' séries · ' +
            h.volume +
            ' kg de volume',
        ),
      )
  }
  if (i === 2) {
    html =
      title('Comunidade') +
      form(
        'post',
        '<label>Tom da legenda<select id="tone">' +
          captions.styles.map((t) => '<option>' + t + '</option>').join('') +
          '</select></label><label>Compartilhe uma atualização<textarea rows="4" name="text" required maxlength="800"></textarea></label>' +
          btn('caption', 'Outra frase') +
          '<button type="button" hidden data-do="undoCaption">Restaurar texto anterior</button>' +
          '<select name="visibility"><option value="private">Somente eu</option><option value="following">Seguidores mútuos</option><option value="public">Público</option></select>',
        'Publicar',
      ) +
      form('search', input('q', 'Buscar atleta pelo nome'), 'Buscar') +
      '<div id="people"></div>'
    for (const kind of ['groups', 'challenges']) {
      const label = kind === 'groups' ? 'Grupos' : 'Desafios'
      html +=
        '<details><summary>' +
        label +
        ' privados</summary>' +
        form(
          kind,
          input('name', 'Nome') +
            (kind === 'challenges'
              ? input('days', 'Duração em dias', 'number', 'min="1" max="365"')
              : ''),
          'Criar',
        ) +
        form('join-' + kind, input('gid', 'Número', 'number') + input('code', 'Convite'), 'Participar') +
        list(await api(kind), (g) =>
          card(
            escape(g.TX_NOME) +
              ' #' +
              g.ID +
              ' ' +
              btn('board:' + kind + '/' + g.ID, 'Placar') +
              (g.ID_USUARIO === me.ID ? btn('invite:' + kind + '/' + g.ID, 'Renovar convite') : ''),
          ),
        ) +
        '</details>'
    }
    html += '<h2>Publicações</h2><div id="feed">' + posts(await api('feed')) + '</div>'
  }
  if (i === 3)
    html =
      title('Ranking') +
      '<p>Participação opcional em Perfil. Até 100 atletas.</p><select id="period"><option value="all">Geral</option><option value="day">Hoje</option><option value="week">Semana</option><option value="month">Mês</option><option value="year">Ano</option></select><div id="board">' +
      board(await api('rankings')) +
      '</div>'
  if (i === 4) {
    html =
      title('Perfil') +
      (me.TP_PAPEL === 'atleta' ? '' : btn('admin', 'Administração')) +
      btn('photos', 'Fotos de check-ins') +
      (me.FL_VERIFICADO ? '' : btn('verify', 'Verificar e-mail')) +
      form(
        'profile',
        input('name', 'Nome visível na busca', 'text', 'value="' + escape(me.TX_NOME) + '"') +
          '<label><input type="checkbox" name="ranking" ' +
          (me.FL_RANKING ? 'checked' : '') +
          '> Mostrar meu nome e XP nos rankings</label>',
        'Salvar perfil',
      ) +
      '<h2>Medidas privadas</h2>' +
      form(
        'measure',
        input('weight', 'Peso (kg)', 'number', 'step=".1"') +
          input('waist', 'Cintura (cm)', 'number', 'step=".1"'),
        'Registrar medidas',
      ) +
      list(await api('progress/measurements'), (m) =>
        card(m[0] + ' UTC · ' + m[1] + ' kg · ' + m[2] + ' cm'),
      ) +
      form(
        'export',
        input('password', 'Senha para baixar dados (sem fotos)', 'password'),
        'Baixar JSON privado',
      ) +
      btn('logout', 'Sair') +
      '<details><summary>Excluir conta permanentemente</summary>' +
      form('remove', input('password', 'Confirme a senha', 'password'), 'Excluir meus dados') +
      '</details>'
  }
  view.innerHTML = html
  if (i === 2 && share) suggestCaption()
  if (i === 1) days()
}
function days(preset = []) {
  $('#days').innerHTML = [...$('[name=division]').value]
    .map(
      (d, i) =>
        '<label>Treino ' +
        d +
        '<select multiple required size="5" name="' +
        d +
        '">' +
        [...exercises]
          .sort(
            (a, b) =>
              (preset[i]?.indexOf(b.TX_NOME) >= 0 ? 1 : 0) -
                (preset[i]?.indexOf(a.TX_NOME) >= 0 ? 1 : 0) ||
              (preset[i]?.indexOf(a.TX_NOME) ?? 0) - (preset[i]?.indexOf(b.TX_NOME) ?? 0),
          )
          .map(
            (e) =>
              '<option ' +
              (preset[i]?.includes(e.TX_NOME) ? 'selected ' : '') +
              'value="' +
              e.ID +
              '">' +
              escape(e.TX_GRUPO + ' · ' + e.TX_NOME) +
              '</option>',
          )
          .join('') +
        '</select></label>',
    )
    .join('')
}
function posts(rows) {
  return (
    list(rows, (p) =>
      card(
        '<small>' +
          escape(p.TX_NOME) +
          ' · ' +
          p.DH_CRIACAO +
          ' UTC</small><h3>' +
          escape(p.TX_TEXTO) +
          '</h3>' +
          btn('like:' + p.ID, 'Curtir · ' + p.likes) +
          btn('unlike:' + p.ID, 'Descurtir') +
          btn('comments:' + p.ID, 'Comentários') +
          (p.ID_USUARIO === me.ID ? btn('delete:' + p.ID, 'Excluir') : '') +
          '<div id="c' +
          p.ID +
          '"></div>',
      ),
    ) + (rows.length === 20 ? btn('more:' + rows.at(-1).ID, 'Carregar mais') : '')
  )
}
const board = (rows) =>
  list(rows, (r) =>
    card(
      '<strong>' +
        r.posicao +
        'º &nbsp; ' +
        escape(r.TX_NOME) +
        '</strong> · ' +
        r.dias +
        ' dias · <span>' +
        r.xp +
        ' XP</span>',
    ),
  )
async function comments(id) {
  $('#c' + id).innerHTML =
    list(
      await api('posts/' + id + '/comments'),
      (c) => '<p>' + escape(c.TX_NOME) + ' · ' + escape(c.TX_TEXTO) + '</p>',
    ) + form('comment-' + id, input('text', 'Comentário'), 'Comentar')
}
async function resume() {
  await catalogAssets()
  const s = await api('workout-sessions/' + active)
  plan = await api('workout-plans/' + s.ID_FICHA)
  const ids = plan.TX_TREINOS[s.NR_TREINO]
  view.innerHTML =
    title(escape(plan.TX_NOME) + ' / ' + letter(s.NR_TREINO)) +
    '<div id="demo">' +
    player(ids[0]) +
    '</div>' +
    '<small>DESCANSO</small><br><time>0 s</time>' +
    form(
      'set',
      '<label>Exercício<select name="exercise">' +
        ids.map((id) => '<option value="' + id + '">' + exercise(id) + '</option>').join('') +
        '</select></label><div class="row">' +
        input('kg', 'Carga (kg)', 'number', 'min="0" step=".01" value="0"') +
        input('reps', 'Repetições', 'number', 'min="1"') +
        input('rest', 'Pausa (s)', 'number', 'min="0" value="60"') +
        '</div>',
      'Registrar série',
    ) +
    list(s.sets, (t) =>
      card(exercise(t.ID_EXERCICIO) + ' · ' + t.QT_REPETICOES + ' × ' + t.VL_CARGA + ' kg'),
    ) +
    btn('finish', 'Finalizar treino', true) +
    btn('cancel', 'Cancelar treino')
  tick()
}
function tick() {
  if ($('time')) $('time').textContent = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + ' s'
}
setInterval(tick, 500)
async function action(cmd, data, fd) {
  const [op, id] = cmd.split(':')
  const session = 'workout-sessions/' + active
  if (op.startsWith('upload-')) {
    await api('checkins/' + op.split('-')[1] + '/media', fd)
    return photos()
  }
  switch (op) {
    case 'leagueNew': {
      const r = await api('leagues', { name: data.name, season: { name: data.season } })
      view.innerHTML =
        title('Liga criada') +
        card('Código privado de convite <code>' + escape(r.invite.code) + '</code>') +
        btn('league:' + r.id, 'Ver temporadas', true)
      return
    }
    case 'leagueInvite': {
      const r = await api('invites/' + encodeURIComponent(data.code.trim()) + '/accept', {})
      return action('league:' + r.id)
    }
    case 'league': {
      const path = 'leagues/' + id
      const l = await api(path)
      const seasons = await api(path + '/seasons')
      const admin = ['owner', 'admin'].includes(l.role)
      view.innerHTML =
        title(escape(l.TX_NOME)) +
        list(seasons, (r) =>
          card(
            '<h2>' +
              escape(r.TX_NOME) +
              '</h2>' +
              r.DT_INICIO +
              ' – ' +
              r.DT_FIM +
              (r.TP_STATUS !== 'closed' && !Number(r.joined)
                ? btn('leagueJoin:' + r.CD_TEMPORADA, 'Participar da temporada', true)
                : '') +
              (r.TP_STATUS === 'draft' && admin
                ? btn('leagueStart:' + r.CD_TEMPORADA, 'Iniciar temporada', true)
                : '') +
              btn('leagueRank:' + r.CD_TEMPORADA, 'Classificação'),
          ),
        ) +
        btn('tab:5', 'Minhas ligas')
      return
    }
    case 'leagueJoin':
    case 'leagueStart':
      await api('seasons/' + id + (op === 'leagueJoin' ? '/join' : '/start'), {})
      return action('leagueRank:' + id)
    case 'leagueRank': {
      const scores = await api('seasons/' + id + '/ranking')
      view.innerHTML =
        title('Classificação') +
        list(scores, (r) => card(r.positionNo + 'º ' + escape(r.name) + ' • ' + r.score + ' pontos')) +
        btn('tab:5', 'Minhas ligas')
      return
    }
    case 'forgot':
      view.innerHTML =
        title('Recuperar senha') +
        form('send', input('email', 'E-mail', 'email'), 'Solicitar código') +
        form(
          'reset',
          input('code', 'Código recebido') + input('password', 'Nova senha', 'password'),
          'Redefinir senha',
        ) +
        btn('login', 'Voltar')
      return
    case 'send':
      await api('auth/forgot-password', data)
      say('Se a conta existir, consulte o código no canal configurado.')
      return
    case 'reset':
      await api('auth/reset-password', data)
      say('Senha atualizada.')
      return login(false)
    case 'verify':
      await api('auth/request-verification', {})
      view.innerHTML = form('confirm', input('code', 'Código recebido'), 'Confirmar e-mail')
      return
    case 'confirm':
      await api('auth/verify-email', data)
      me = await api('me')
      say('E-mail verificado.')
      return show(4)
    case 'photos':
      return photos()
    case 'photo': {
      const img = new Image()
      img.width = 240
      img.alt = 'Foto privada'
      img.src = 'data:image/jpeg;base64,' + (await api('checkins/' + id + '/media')).jpeg
      $('#img' + id).replaceChildren(img)
      return
    }
    case 'erase':
      if (confirm('Excluir foto?')) await api('checkins/' + id + '/media', {}, 'DELETE')
      return photos()
    case 'admin':
      return panel()
    case 'moderate':
    case 'suspend':
    case 'restore':
      if (confirm('Confirmar alteração administrativa?')) {
        if (op === 'moderate') await api('admin/posts/' + id, {}, 'DELETE')
        else await api('admin/users/' + id + '/' + op, {})
      }
      return panel()
    case 'tab':
      return show(+id)
    case 'register':
      if (!data) return login(true)
      await api('auth/register', data)
      say('Conta criada. Entre com seu e-mail e senha.')
      return login(false)
    case 'login':
      if (!data) return login(false)
      auth = await api('auth/login', data)
      me = await api('me')
      return show(0)
    case 'profile':
      me = await api('me', { name: data.name, ranking: !!data.ranking }, 'PATCH')
      say('Perfil salvo.')
      return show(4)
    case 'measure':
      await api('progress/measurements', data)
      return show(4)
    case 'export': {
      const payload = await api('me/export', data)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      )
      link.download = 'treinoliga-privado.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 3000)
      $('#export').reset()
      return
    }
    case 'logout':
    case 'remove':
      if (op === 'remove') {
        if (!confirm('Excluir a conta e todos os registros?')) return
        await api('me', data, 'DELETE')
      } else await api('auth/logout', {})
      location.replace('/app')
      location.reload()
      return
    case 'coach': {
      const e = exercises.find((v) => v.ID === Number(data.target))
      const history = await api('exercises/' + e.ID + '/history')
      $('#guide').innerHTML = card(
        '<h3>' +
          escape(e.TX_NOME) +
          '</h3>' +
          player(e.ID) +
          '<p>' +
          (history.length
            ? 'Carga máxima da última sessão • ' + Number(history[0].maxKg) + ' kg'
            : 'Ainda sem sessões sincronizadas.') +
          '</p><small>Mesmo grupo muscular • ' +
          exercises
            .filter((v) => v.TX_GRUPO === e.TX_GRUPO && v.ID !== e.ID)
            .map((v) => escape(v.TX_NOME))
            .join(', ') +
          '</small>',
      )
      return
    }
    case 'plan':
      if (data) {
        await api('workout-plans', {
          name: data.name,
          days: [...data.division].map((d) => fd.getAll(d).map(Number)),
        })
        return show(1)
      }
      exercises = await api('exercises')
      plan = await api('workout-plans/' + id)
      view.innerHTML =
        title(escape(plan.TX_NOME)) +
        names(plan.TX_TREINOS) +
        (active
          ? btn('resume', 'Retomar sessão ativa')
          : btn('start', 'Iniciar treino ' + letter(plan.NR_PROXIMO), true))
      return
    case 'start':
      active = (await api('workout-sessions', { uuid: uuid(), plan: plan.ID })).id
      deadline = 0
      return resume()
    case 'resume':
      return resume()
    case 'set':
      await api(session + '/sets', {
        uuid: uuid(),
        exercise: +data.exercise,
        reps: +data.reps,
        kg: +data.kg,
      })
      deadline = Date.now() + 1000 * data.rest
      return resume()
    case 'cancel':
      if (!confirm('Descartar sessão?')) return
      await api(session + '/cancel', {})
      active = null
      return show(1)
    case 'finish': {
      const r = await api(session + '/finish', {})
      active = null
      say('Treino concluído e check-in registrado. +' + (r.xp || 0) + ' XP')
      await show(0)
      view.insertAdjacentHTML('afterbegin', btn('shareWorkout', 'Compartilhar no feed', true))
      return
    }
    case 'manual':
      view.innerHTML =
        title('Check-in') +
        form(
          'checkin',
          '<select name="activity">' +
            [
              'Musculação',
              'Corrida',
              'Caminhada',
              'Ciclismo',
              'Funcional',
              'Cross training',
              'Natação',
              'Esportes',
              'Outra',
            ]
              .map((v) => '<option>' + v + '</option>')
              .join('') +
            '</select>' +
            input('minutes', 'Minutos', 'number', 'min="1"'),
          'Confirmar',
        )
      return
    case 'checkin':
      say(
        'Check-in registrado. +' +
          (await api('checkins', { ...data, minutes: +data.minutes, uuid: uuid() })).xp +
          ' XP',
      )
      return show(0)
    case 'shareWorkout':
      return show(2, true)
    case 'caption':
      suggestCaption()
      return
    case 'undoCaption':
      $('#post [name=text]').value = lastDraft
      $('#post [data-do="undoCaption"]').hidden = true
      return
    case 'post':
      await api('posts', data)
      return show(2)
    case 'search':
      $('#people').innerHTML = list(await api('users/search?q=' + encodeURIComponent(data.q)), (u) =>
        card(escape(u.TX_NOME) + btn('follow:' + u.ID, 'Seguir') + btn('block:' + u.ID, 'Bloquear')),
      )
      return
    case 'follow':
    case 'block':
      await api('users/' + id + '/' + op, {})
      say(op === 'block' ? 'Atleta bloqueado.' : 'Agora você segue esse atleta.')
      return show(2)
    case 'like':
    case 'unlike':
      await api('posts/' + id + '/likes', {}, op === 'like' ? 'POST' : 'DELETE')
      return show(2)
    case 'delete':
      if (confirm('Excluir publicação?')) await api('posts/' + id, {}, 'DELETE')
      return show(2)
    case 'comments':
      return comments(id)
    case 'more':
      $('[data-do="more:' + id + '"]').outerHTML = posts(await api('feed?before=' + id))
      return
    case 'groups':
    case 'challenges':
    case 'invite': {
      const r = await api(id ? id + '/invites' : op, id ? {} : { ...data, days: +data.days })
      say('Convite por 48 horas · #' + r.gid + ' · ' + r.code)
      return show(2)
    }
    case 'board':
      view.innerHTML = title('Placar') + board(await api(id + '/ranking'))
      return
    case 'period':
      $('#board').innerHTML = board(await api('rankings?period=' + $('#period').value))
      return
  }
  if (op.startsWith('comment-')) {
    const pid = op.split('-')[1]
    await api('posts/' + pid + '/comments', data)
    return comments(pid)
  }
  if (op.startsWith('join-')) {
    await api(op.slice(5) + '/' + Number(data.gid) + '/join', { code: data.code })
    return show(2)
  }
}
async function run(...args) {
  if (busy) return
  busy = true
  document.body.inert = true
  say('')
  try {
    await action(...args)
  } catch (e) {
    say(e.message)
  } finally {
    busy = false
    document.body.inert = false
  }
}
document.onclick = (e) => {
  const cmd = e.target.closest('[data-do]')?.dataset.do
  if (cmd) {
    e.preventDefault()
    run(cmd)
  }
}
document.onsubmit = (e) => {
  e.preventDefault()
  const fd = new FormData(e.target)
  run(e.target.id, Object.fromEntries(fd), fd)
}
document.onchange = (e) => {
  if (e.target.id === 'tone') suggestCaption()
  if (e.target.id === 'preset') {
    const p = programs[e.target.value]
    $('#plan [name=name]').value = p?.title ?? ''
    $('#plan [name=division]').value = 'ABCDEFG'.slice(0, p?.days.length ?? 3)
    days(p?.days)
  }
  if (e.target.name === 'exercise' && $('#demo')) $('#demo').innerHTML = player(e.target.value)
  if (e.target.name === 'division') {
    $('#preset').value = ''
    days()
  }
  if (e.target.id === 'period') run('period')
}
login(location.hash === '#cadastro')
