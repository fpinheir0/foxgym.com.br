import React, { useState, useEffect, useRef } from 'react'
import { View, Share, Text } from 'react-native'
import {
  s,
  T,
  Small,
  Card,
  Button,
  Round,
  Field,
  Bar,
  Banner,
  Seg,
  Item,
  Avatar,
  Motion,
  Skeleton,
} from './ui'
import { activities, c, photos } from './theme'
const modes = ['xp', 'frequency', 'consistency', 'teams', 'challenges']
const labels = ['Pontos', 'Frequência', 'Constância', 'Equipes', 'Desafios']
const steps = [
  'Identidade',
  'Privacidade',
  'Atividades',
  'Competição',
  'Temporada',
  'Participantes',
  'Revisão',
]
const visibility = ['Privada', 'Aprovação', 'Pública']
type Data = Record<string, any>
export function LeagueHub({
  api,
  create,
}: {
  api: (path: string, data?: unknown, retry?: boolean, method?: string) => Promise<any>
  create: boolean
}) {
  const [page, setPage] = useState(create ? 'Criar liga' : 'Ligas'),
    [rows, list] = useState<Data[]>([]),
    [l, league] = useState<Data>({}),
    [season, pick] = useState<Data>({})
  const [busy, wait] = useState(false),
    lock = useRef(false),
    [error, warn] = useState(''),
    [code, invite] = useState(''),
    [value, edit] = useState(''),
    [step, next] = useState(0),
    [period, filter] = useState(0)
  const [name, title] = useState(''),
    [description, describe] = useState(''),
    [access, privacy] = useState(0),
    [allowed, allow] = useState<string[]>([]),
    [mode, choose] = useState(0),
    [validation, validate] = useState(0),
    [limit, size] = useState('20'),
    [seasonName, rename] = useState('Temporada 01'),
    [cap, max] = useState('7'),
    [post, selectPost] = useState(0)
  const base = 'leagues/' + l.CD_LIGA,
    path = 'seasons/' + season.CD_TEMPORADA
  const admin = ['owner', 'admin'].includes(l.role),
    mod = admin || l.role === 'moderator'
  const rules = season.TX_REGRA ? JSON.parse(season.TX_REGRA) : {}
  const closed = season.TP_STATUS === 'closed'
  async function run(fn: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    wait(true)
    warn('')
    try {
      await fn()
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Tente novamente.')
    } finally {
      wait(false)
      lock.current = false
    }
  }
  async function show(p: string, url?: string) {
    const items = url ? await api(url) : []
    list(items)
    edit('')
    setPage(p)
  }
  function go(p: string, url?: string) {
    void run(() => show(p, url))
  }
  function send(url: string, data: Data = {}, dest = page, source?: string, method = 'POST') {
    void run(async () => {
      await api(url, data, true, method)
      await show(dest, source)
    })
  }
  function home() {
    invite('')
    next(0)
    go('Ligas', 'leagues')
  }
  useEffect(() => {
    if (!create) home()
  }, [])
  const menu = (p: string, u?: string) => <Item title={p} icon="shield-outline" on={() => go(p, u)} />
  const board = (i: number) => {
    filter(i)
    go('Ranking', path + '/ranking?period=' + ['all', 'week', 'month'][i])
  }
  const seasonData = {
    name: seasonName,
    activities: allowed,
    mode: modes[mode],
    validation: ['self', 'workout', 'review'][validation],
    cap: Number(cap),
  }
  const details = (
    <>
      <Field label="Nome da temporada" value={seasonName} set={rename} />
      <Field numeric label="Dias por semana • 1 a 7" value={cap} set={max} />
      <Small>30 dias a partir de hoje • horário de Brasília</Small>
    </>
  )
  const root = ['Ligas', 'Explorar', 'Convite'].includes(page)
  const wizard = page === 'Criar liga'
  const back = () => {
    if (wizard && step > 0) {
      next(step - 1)
      return
    }
    if (page === 'Temporada') go('Temporadas', base + '/seasons')
    else if (page === 'Comentários') go('Mural', base + '/feed')
    else if (
      [
        'Ranking',
        'Meus pontos',
        'Equipes',
        'Classificação por equipe',
        'Revisões',
        'Encerrar',
        'Novo desafio',
      ].includes(page)
    )
      go('Temporada')
    else if (root || wizard || page === 'Minha liga') home()
    else go('Minha liga')
  }
  return (
    <Motion key={page + step} style={s.stack}>
      <View style={s.between}>
        {page !== 'Ligas' && <Round label="Voltar" icon="arrow-back" on={back} />}
        <T size={23} b>
          {page}
        </T>
        <Round
          active
          icon="add"
          label="Criar liga"
          on={() => {
            next(0)
            go('Criar liga')
          }}
        />
      </View>
      {!!error && <T color={c.error}>{error}</T>}
      {busy && <Skeleton />}
      {root && (
        <Seg
          labels={['Minhas', 'Explorar', 'Convite']}
          value={['Ligas', 'Explorar', 'Convite'].indexOf(page)}
          on={(i) => (i === 0 ? home() : i === 1 ? go('Explorar', 'leagues/discover') : go('Convite'))}
        />
      )}
      {page === 'Convite' && (
        <>
          <Field label="Código de convite" value={value} set={edit} />
          <Button
            title="Entrar na liga"
            on={() =>
              send('invites/' + encodeURIComponent(value.trim()) + '/accept', {}, 'Ligas', 'leagues')
            }
          />
        </>
      )}
      {page === 'Ligas' && (
        <>
          <Banner image={photos.runner} accent>
            <Small>TREINOLIGA • BY STARTFOX</Small>
            <T size={24} b>
              Seu treino. Sua liga.
            </T>
            <T>Reúna a turma por 30 dias.</T>
          </Banner>
          <Button
            title="Criar minha liga"
            on={() => {
              next(0)
              go('Criar liga')
            }}
          />
        </>
      )}
      {wizard && (
        <>
          <Small>
            {step + 1} de 7 • {steps[step]}
          </Small>
          <Bar value={(step + 1) / 7} />
          {step === 0 && (
            <>
              <Field label="Nome da liga" value={name} set={title} />
              <Field label="Descrição" value={description} set={describe} />
            </>
          )}
          {step === 1 && <Seg labels={visibility} value={access} on={privacy} />}
          {step === 2 && (
            <>
              <Small>Sem seleção, todas as atividades contam.</Small>
              {activities.map((a) => (
                <Item
                  key={a}
                  icon={allowed.includes(a) ? 'checkmark-circle' : 'ellipse-outline'}
                  title={a}
                  on={() =>
                    allow(allowed.includes(a) ? allowed.filter((x) => x !== a) : [...allowed, a])
                  }
                />
              ))}
            </>
          )}
          {step === 3 && (
            <>
              {labels.map((a, i) => (
                <Item
                  key={a}
                  icon={i === mode ? 'checkmark-circle' : 'ellipse-outline'}
                  title={a}
                  on={() => choose(i)}
                />
              ))}
              <Small>Validação</Small>
              <Seg labels={['Livre', 'Treino', 'Revisão']} value={validation} on={validate} />
            </>
          )}
          {step === 4 && details}
          {step === 5 && <Field numeric label="Limite de participantes" value={limit} set={size} />}
          {step === 6 && (
            <Card>
              <T b size={21}>
                {name}
              </T>
              <T>{description}</T>
              <T>
                {visibility[access]} • {limit} vagas
              </T>
              <T>
                {seasonName} • {labels[mode]}
              </T>
              <Small>
                {allowed.join(', ') || 'Todas as atividades'} • até {cap} dias por semana
              </Small>
              <Small>
                100 XP por dia + 20 XP por treino concluído uma vez ao dia. Inicie a temporada após
                convidar a turma.
              </Small>
            </Card>
          )}
          <Button
            title={step === 6 ? 'Confirmar criação' : 'Continuar'}
            disabled={busy || (!step && !name.trim())}
            on={() =>
              step < 6
                ? next(step + 1)
                : run(async () => {
                    const r = await api('leagues', {
                      name,
                      description,
                      limit: Number(limit),
                      access: ['private', 'approval', 'public'][access],
                      season: seasonData,
                    })
                    invite(r.invite.code)
                    league({ CD_LIGA: r.id, TX_NOME: name, role: 'owner' })
                    await show('Minha liga')
                  })
            }
          />
        </>
      )}
      {page === 'Minha liga' && (
        <>
          <Banner image={photos.back} accent>
            <T b size={24}>
              {l.TX_NOME}
            </T>
            <Small>{l.TX_DESCRICAO}</Small>
          </Banner>
          {!!code && (
            <Card>
              <Small>Código privado de convite</Small>
              <Text selectable style={{ color: c.white }}>
                {code}
              </Text>
              <Button
                title="Compartilhar convite"
                on={() =>
                  run(async () => {
                    await Share.share({ message: code })
                  })
                }
              />
            </Card>
          )}
          <Button title="Temporadas" on={() => go('Temporadas', base + '/seasons')} />
          {menu('Mural', base + '/feed')}
          {menu('Participantes', base + '/members')}
          {menu('Desafios da liga', base + '/challenges')}
          {menu('Hall da fama', base + '/achievements')}
          {admin && menu('Convites', base + '/invites')}
          {mod && menu('Denúncias', base + '/reports')}
        </>
      )}
      {page === 'Convites' && (
        <Button
          title="Gerar convite"
          on={() =>
            run(async () => {
              invite((await api(base + '/invites', {})).code)
              await show('Minha liga')
            })
          }
        />
      )}
      {page === 'Temporadas' && admin && menu('Nova temporada')}
      {page === 'Nova temporada' && (
        <>
          {details}
          <Small>Nova disputa por XP com validação livre.</Small>
          <Button
            title="Salvar temporada"
            on={() =>
              send(
                base + '/seasons',
                { name: seasonName, cap: Number(cap) },
                'Temporadas',
                base + '/seasons',
              )
            }
          />
        </>
      )}
      {page === 'Temporada' && (
        <>
          <Card>
            <T b size={22}>
              {season.TX_NOME}
            </T>
            <Small>
              {season.DT_INICIO} a {season.DT_FIM}
            </Small>
            <T>
              {labels[modes.indexOf(rules.mode)]} • {rules.cap} dias por semana
            </T>
            <Small>
              {rules.activities?.join(', ') || 'Todas as atividades'} • {rules.daily} XP + {rules.bonus}{' '}
              XP por ficha concluída
            </Small>
          </Card>
          {!closed && !Number(season.joined) && (
            <Button
              title="Participar da temporada"
              on={() => send(path + '/join', {}, 'Temporadas', base + '/seasons')}
            />
          )}
          {admin && season.TP_STATUS === 'draft' && (
            <Button
              title="Iniciar temporada"
              on={() => send(path + '/start', {}, 'Temporadas', base + '/seasons')}
            />
          )}
          <Button title="Ver classificação" on={() => board(0)} />
          {menu('Meus pontos', path + '/points')}
          {menu('Equipes', path + '/teams')}
          {menu('Classificação por equipe', path + '/ranking/teams')}
          {!closed && mod && menu('Revisões', path + '/reviews')}
          {!closed && admin && menu('Novo desafio')}
          {season.TP_STATUS === 'active' && admin && menu('Encerrar')}
        </>
      )}
      {page === 'Encerrar' && (
        <>
          <T>O resultado ficará congelado e nenhum outro treino contará nesta temporada.</T>
          <Button
            title="Confirmar encerramento"
            on={() => send(path + '/finish', {}, 'Temporadas', base + '/seasons')}
          />
        </>
      )}
      {page === 'Ranking' && <Seg labels={['Geral', 'Semana', 'Mês']} value={period} on={board} />}
      {page === 'Novo desafio' && (
        <>
          <Field label="Nome do desafio" value={value} set={edit} />
          <Button
            title="Criar desafio de 7 dias ativos"
            on={() =>
              send(
                base + '/challenges',
                { season: season.CD_TEMPORADA, name: value, goal: 7 },
                'Desafios da liga',
                base + '/challenges',
              )
            }
          />
        </>
      )}
      {page === 'Equipes' && admin && !closed && (
        <>
          <Field label="Equipe" value={value} set={edit} />
          <Button
            title="Criar equipe"
            on={() => send(path + '/teams', { name: value }, page, path + '/teams')}
          />
        </>
      )}
      {['Mural', 'Comentários'].includes(page) && (
        <>
          <Field label="Mensagem" value={value} set={edit} />
          <Button
            title="Publicar"
            on={() =>
              page === 'Mural'
                ? send(base + '/posts', { text: value }, page, base + '/feed')
                : send(
                    base + '/posts/' + post + '/comments',
                    { text: value },
                    page,
                    base + '/posts/' + post + '/comments',
                  )
            }
          />
        </>
      )}
      {page === 'Revisões' && <Field label="Motivo da decisão" value={value} set={edit} />}
      {!busy &&
        !rows.length &&
        [
          'Explorar',
          'Ranking',
          'Hall da fama',
          'Denúncias',
          'Desafios da liga',
          'Revisões',
          'Mural',
          'Equipes',
          'Classificação por equipe',
        ].includes(page) && <Small>Nenhum registro por enquanto.</Small>}
      {page === 'Ranking' && !!rows.length && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 8 }}>
          {[1, 0, 2]
            .filter((i) => rows[i])
            .map((i) => {
              const r = rows[i],
                color = [c.gold, c.silver, c.bronze][r.positionNo - 1]
              return (
                <View key={r.id} style={[s.center, { flex: 1, gap: 4 }]}>
                  <Avatar name={r.name} size={r.positionNo === 1 ? 62 : 46} color={color} />
                  <T b>{r.name}</T>
                  <T color={color}>{Number(r.score)} pts</T>
                  <Card
                    style={[
                      s.center,
                      { width: '100%', height: 110 - 18 * r.positionNo, borderColor: color },
                    ]}
                  >
                    <T b size={20} color={color}>
                      {r.positionNo}º
                    </T>
                  </Card>
                </View>
              )
            })}
        </View>
      )}
      {rows.map((r, i) => {
        if (page === 'Ranking' && i < 3) return null
        const postPath = base + '/posts/' + r.ID
        const review = (action: string) =>
          send(
            path + '/checkins/' + r.ID_CHECKIN + '/review',
            { action, reason: value },
            page,
            path + '/reviews',
          )
        return (
          <Card key={i}>
            {page === 'Ligas' ? (
              <Item
                title={r.TX_NOME}
                detail={r.participants + ' participantes'}
                icon="shield"
                on={() => {
                  league(r)
                  invite('')
                  go('Minha liga')
                }}
              />
            ) : page === 'Temporadas' ? (
              <Item
                title={r.TX_NOME}
                detail={
                  r.TP_STATUS === 'draft'
                    ? 'Preparação'
                    : r.TP_STATUS === 'active'
                      ? 'Em andamento'
                      : 'Encerrada'
                }
                icon="calendar"
                on={() => {
                  pick(r)
                  go('Temporada')
                }}
              />
            ) : page === 'Ranking' || page === 'Classificação por equipe' ? (
              <View style={s.between}>
                <T b color={[c.gold, c.silver, c.bronze][r.positionNo - 1] || c.white}>
                  {r.positionNo}º {r.name}
                </T>
                <T b>{Number(r.score)} pts</T>
              </View>
            ) : (
              <T b>{r.TX_NOME}</T>
            )}
            {page === 'Meus pontos' && (
              <>
                <T>
                  {r.DT_LOCAL} • {r.VL_XP ?? 0} XP
                </T>
                <Small>
                  {r.TP_EVENTO || (r.TP_STATUS === 'pending' ? 'Aguardando revisão' : 'Sem crédito')}
                </Small>
              </>
            )}
            {page === 'Explorar' && (
              <Button
                title={r.TP_ENTRADA === 'approval' ? 'Solicitar acesso' : 'Entrar'}
                on={() => send('leagues/' + r.CD_LIGA + '/join', {}, 'Ligas', 'leagues')}
              />
            )}
            {page === 'Participantes' && r.TP_STATUS === 'pending' && admin && (
              <Button
                title="Aprovar"
                on={() =>
                  send(base + '/members/' + r.ID, { role: 'member' }, page, base + '/members', 'PATCH')
                }
              />
            )}
            {page === 'Hall da fama' && (
              <T color={c.gold}>
                {r.NR_POSICAO}º {r.athlete} • {r.VL_XP} XP
              </T>
            )}
            {page === 'Convites' && (
              <>
                <Small>
                  {r.QT_USOS}/{r.QT_LIMITE} usos • {r.DH_EXPIRA} UTC
                </Small>
                {!Number(r.FL_REVOGADO) && (
                  <Button
                    title="Revogar"
                    sub
                    on={() => send(base + '/invites/' + r.ID, {}, page, base + '/invites', 'DELETE')}
                  />
                )}
              </>
            )}
            {page === 'Equipes' && !closed && (
              <Button
                title="Entrar na equipe"
                sub
                on={() => send(path + '/teams/join', { team: r.ID }, 'Temporada')}
              />
            )}
            {page === 'Revisões' && (
              <>
                <Small>{r.DT_LOCAL}</Small>
                {r.TP_STATUS === 'pending' ? (
                  <>
                    <Button title="Aprovar" on={() => review('approve')} />
                    <Button title="Recusar" sub on={() => review('reject')} />
                  </>
                ) : (
                  <Button title="Estornar" sub on={() => review('reverse')} />
                )}
              </>
            )}
            {page === 'Desafios da liga' && (
              <>
                <Bar value={Math.min(1, r.progress / r.QT_META)} />
                <Small>
                  {r.progress}/{r.QT_META} dias
                </Small>
                {!Number(r.joined) && (
                  <Button
                    title="Participar"
                    on={() =>
                      send(base + '/challenges/' + r.ID + '/join', {}, page, base + '/challenges')
                    }
                  />
                )}
              </>
            )}
            {!!r.TX_TEXTO && <T>{r.TX_TEXTO}</T>}
            {page === 'Mural' && (
              <>
                <Item
                  icon="heart"
                  title={r.likes + ' curtidas'}
                  on={() =>
                    send(
                      postPath + '/likes',
                      {},
                      page,
                      base + '/feed',
                      Number(r.liked) ? 'DELETE' : 'POST',
                    )
                  }
                />
                <Item
                  icon="chatbubble"
                  title="Comentários"
                  on={() => {
                    selectPost(r.ID)
                    go('Comentários', postPath + '/comments')
                  }}
                />
                <Item
                  icon="flag"
                  title="Denunciar conteúdo impróprio"
                  on={() =>
                    send(postPath + '/report', { reason: 'Conteúdo impróprio' }, page, base + '/feed')
                  }
                />
              </>
            )}
            {page === 'Denúncias' && (
              <>
                <Small>{r.TX_MOTIVO}</Small>
                {['hide', 'dismiss'].map((action, j) => (
                  <Button
                    key={action}
                    title={j ? 'Manter' : 'Ocultar'}
                    sub
                    on={() =>
                      send(base + '/moderation', { report: r.ID, action }, page, base + '/reports')
                    }
                  />
                ))}
              </>
            )}
          </Card>
        )
      })}
    </Motion>
  )
}
