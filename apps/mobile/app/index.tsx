import { useState, useEffect, useRef } from 'react'
import {
  View,
  ScrollView,
  Image,
  ImageBackground,
  Modal,
  Platform,
  KeyboardAvoidingView,
  useWindowDimensions,
  StatusBar,
  Share,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSQLiteContext, Secure } from '../lib/persistence'
import { randomUUID } from 'expo-crypto'

import { LinearGradient } from 'expo-linear-gradient'
import * as Picker from 'expo-image-picker'
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'
import {
  s,
  T,
  Small,
  Icon,
  Row,
  Card,
  Button,
  Round,
  Field,
  Bar,
  Brand,
  Banner,
  Seg,
  Item,
  Avatar,
  Chart,
  Tap,
  Motion,
  Skeleton,
  type IconName,
} from '../lib/ui'
import { c, photos, art, goals, activities } from '../lib/theme'
import { deliver, remaining, ready, type Entry } from '../lib/queue'
import { PlanStudio, type Draft } from '../lib/PlanStudio'
import { Demo, hasDemo } from '../lib/TrainingDemo'
import { createCaptions } from '../lib/captions'
const captions = createCaptions()
import { Coach } from '../lib/Coach'
type Auth = { access_token: string; refresh_token: string; id: number }
import { fallback, weekdays, nextPending } from '../lib/guided'
type Plan = Draft & { ID: number; NR_PROXIMO: number }
type Exercise = { ID: number; TX_NOME: string; TX_GRUPO: string }
type SetRow = { uuid: string; exercise: number; kg: number; reps: number }
type Workout = Entry & {
  cursor?: number
  completed?: number[]
  occurredAt?: number
  uuid: string
  plan: number
  day: number
  sets: SetRow[]
  until: number
  paused?: number
}
type Cache = { plans: Plan[]; exercises: Exercise[]; active?: Workout; queue: Workout[] }
const blank = (): Cache => ({ plans: [], exercises: [], queue: [] })
const url = process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'web' ? '/api/v1' : undefined)
import { LeagueHub } from '../lib/LeagueHub'
const tabs = ['Início', 'Treinos', 'Comunidade', 'Ranking', 'Perfil', 'Ligas']
const storage = 'foxgym.session'
export default function Home() {
  const db = useSQLiteContext()
  const [auth, setAuth] = useState<Auth>()
  const token = useRef<Auth | undefined>(undefined)
  const [cache, update] = useState<Cache>(blank)
  const [startLeague, setStartLeague] = useState(false)
  const [rewards, setRewards] = useState<any[]>([])
  const [tab, go] = useState(0)
  const [msg, say] = useState('')
  const [rows, display] = useState<any[]>([])
  const [email, E] = useState(''),
    [password, P] = useState(''),
    [name, N] = useState(''),
    [birth, B] = useState('')
  const [kg, K] = useState('0'),
    [reps, R] = useState<string>(),
    [rest, D] = useState('60')
  const [post, Tpost] = useState(''),
    [abc, A] = useState(''),
    [search, Q] = useState('')
  const [screen, setScreen] = useState('splash')
  const busy = useRef(false)
  const [now, time] = useState(Date.now())
  async function run(fn: () => Promise<void>) {
    if (busy.current) return
    busy.current = true
    try {
      say('')
      await fn()
    } catch (e) {
      say(
        e instanceof TypeError || (e instanceof Error && e.name === 'AbortError')
          ? 'Sem conexão com o servidor. Tente novamente.'
          : e instanceof Error
            ? e.message
            : 'Tente novamente.',
      )
    } finally {
      busy.current = false
    }
  }
  async function session(v: Auth) {
    await Secure.setItemAsync(storage, JSON.stringify(v))
    token.current = v
    setAuth(v)
  }
  async function api(
    path: string,
    data?: unknown,
    retry = true,
    method = data ? 'POST' : 'GET',
  ): Promise<any> {
    if (
      !url ||
      (!url.startsWith('https://') && !__DEV__ && !(Platform.OS === 'web' && url === '/api/v1'))
    )
      throw Error('Configure EXPO_PUBLIC_API_URL com HTTPS.')
    const a = token.current
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    const res = await fetch(url + '/' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + a?.access_token,
        ...(data instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      },
      body: data instanceof FormData ? data : JSON.stringify(data),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout))
    if (res.status === 401 && a && retry) {
      let fresh
      try {
        fresh = await api('auth/refresh', { refresh_token: a.refresh_token }, false)
      } catch (e) {
        if (e instanceof Error && e.message === 'Sessão expirada.') {
          await Secure.deleteItemAsync(storage)
          setAuth(undefined)
          setCaption('')
          remember('')
          setTone(0)
          publicPhoto('')
          Tpost('')
          setScreen('login')
          token.current = undefined
          update(blank())
          display([])
          go(0)
        }
        throw e
      }
      await session({ ...fresh, id: a.id })
      return api(path, data, false, method)
    }
    if (res.status === 401 && path === 'auth/refresh') throw Error('Sessão expirada.')
    const result = await res.json()
    if (!res.ok) throw Object.assign(Error(result.message), { status: res.status })
    return result.data
  }
  async function save(c: Cache) {
    await db.runAsync(
      'INSERT OR REPLACE INTO local_state VALUES (?,?)',
      token.current!.id,
      JSON.stringify(c),
    )
    update(c)
  }
  async function load(a: Auth) {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM local_state WHERE owner=?',
      a.id,
    )
    const c: Cache = row ? JSON.parse(row.value) : blank()
    update(c)
    if (c.active) go(1)
    await session(a)
    return c
  }
  useEffect(() => {
    void run(async () => {
      const v = await Secure.getItemAsync(storage)
      if (v) {
        const local = await load(JSON.parse(v))
        setScreen(local.active ? 'work' : 'main')
        await refresh(local)
      } else setScreen('welcome')
    })
    const timer = setInterval(() => time(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  async function deliverOne(c: Cache) {
    const result = await deliver(
      c.queue,
      async (item) => {
        const r = await api('sync/workouts', {
          uuid: item.uuid,
          plan: item.plan,
          day: item.day,
          occurredAt: item.occurredAt,
          sets: item.sets,
        })
        setRewards(r.leagues || [])
        return r
      },
      Date.now,
    )
    if (!token.current) throw Error('Entre novamente para sincronizar.')
    const next = { ...c, queue: result.queue }
    await save(next)
    if (result.error) throw result.error
    return next
  }
  useEffect(() => {
    if (!auth || cache.active || !ready(cache.queue[0], now) || busy.current) return
    void run(async () => {
      const next = await deliverOne(cache)
      if (!next.queue.length) {
        say('Treinos sincronizados.')
        await dashboard()
      }
    })
  }, [now, cache, auth])
  async function sync(c = cache) {
    if (c.active) throw Error('Finalize o treino antes de atualizar as fichas.')
    while (c.queue.length) {
      c = await deliverOne(c)
    }
    const exercises = await api('exercises')
    const plans: Plan[] = []
    for (const p of await api('workout-plans')) plans.push(await api('workout-plans/' + p.ID))
    await save({ ...c, plans, exercises })
    const info = await api('me/dashboard')
    setInfo(info)
  }

  const [user, U] = useState<any>(),
    [info, setInfo] = useState<any>()
  const [rank, ranked] = useState<any[]>([]),
    [teams, G] = useState<any[]>([]),
    [history, H] = useState<any[]>([])
  const [measures, M] = useState<any[]>([]),
    [ledger, L] = useState<any[]>([])
  const [title, setTitle] = useState(''),
    [invite, I] = useState(''),
    [days, Y] = useState('30')
  const [choice, C] = useState(0),
    [weekly, W] = useState('4'),
    [period, Z] = useState(1)
  const [section, S] = useState(0),
    [selected, X] = useState(0)
  const [sheet, modal] = useState(false),
    [wait, loading] = useState(false)
  const [weight, F] = useState(''),
    [waist, J] = useState(''),
    [mins, V] = useState(''),
    [activity, Ath] = useState(0)
  const [caption, setCaption] = useState(''),
    [tone, setTone] = useState(0),
    [undo, remember] = useState('')
  function suggest(i: number) {
    remember(caption)
    setTone(i)
    setCaption(captions.next(captions.styles[i]))
  }
  const [publicImage, publicPhoto] = useState('')
  const [image, photo] = useState(''),
    [checkId, check] = useState<number>(),
    [summary, finish] = useState<Workout>()
  const [teamBoard, teamRank] = useState<any[]>([]),
    [comments, comment] = useState<any[]>([])
  const scroll = useRef<ScrollView>(null)
  const [draft, setDraft] = useState<Draft>()
  function createPlan(p?: Draft) {
    setDraft(p)
    navigate('create')
  }
  const [previous, prev] = useState('main')
  const { width, height } = useWindowDimensions()
  const pad = width < 360 ? 12 : 20
  const w = cache.active
  const plan = cache.plans.find((p) => p.ID === w?.plan) ?? cache.plans[0]
  const ids = plan?.TX_TREINOS[w?.day ?? plan.NR_PROXIMO] ?? []
  const exercise = (id: number) => cache.exercises.find((e) => e.ID === id)
  const idx = w?.cursor ?? 0
  const ex = exercise(ids[idx])
  const dayGoal = plan?.TX_METAS?.[w?.day ?? plan.NR_PROXIMO]
  const target = dayGoal?.targets[idx] ?? fallback
  const completed = w?.completed ?? []
  const remainingIndex = nextPending(ids, [...completed, ids[idx]], idx)
  const currentCount = w?.sets.filter((v) => v.exercise === ids[idx]).length ?? 0
  const lastSeries = currentCount + 1 >= target.sets
  const progress = ids.length
    ? (completed.length + Math.min(currentCount / target.sets, 0.99)) / ids.length
    : 0
  function resetEntry() {
    R(undefined)
    K('0')
    scroll.current?.scrollTo({ y: 0, animated: false })
  }
  const nameOf = (n: number) => exercise(n)?.TX_NOME ?? 'Exercício'
  const imageOf = (n: number) => art(exercise(n)?.TX_NOME)
  const clock = w?.paused ?? remaining(w?.until ?? 0, now)
  const clockText = [Math.floor(clock / 60), clock % 60].map((v) => String(v).padStart(2, '0')).join(':')
  const label = (day: number) => 'Treino ' + String.fromCharCode(65 + day)
  const roleIcons: IconName[] = ['home', 'barbell', 'people', 'trophy', 'person']
  const objectiveIcons: IconName[] = [
    'flame',
    'barbell-outline',
    'body-outline',
    'fitness-outline',
    'heart-outline',
    'repeat-outline',
  ]
  const objectiveDetails = [
    '',
    'Ganho de massa muscular',
    'Perder gordura e ganhar massa',
    'Mais resistência e disposição',
    'Qualidade de vida',
    'Preservar minha rotina',
  ]
  const activeTeam = teams.find((x) => x.DT_FIM >= info?.today)
  async function dashboard() {
    const profile = await api('me')
    U(profile)
    C(Math.max(0, goals.indexOf(profile.TX_OBJETIVO)))
    W(String(profile.QT_META))
    setInfo(await api('me/dashboard'))
    G(await api('challenges'))
    ranked(await api('rankings?period=' + ['week', 'month', 'year'][period]))
  }
  async function refresh(local: Cache) {
    await dashboard()
    if (!local.active && !local.queue.length) await sync(local)
  }
  function navigate(dest: string) {
    say('')
    modal(false)
    S(0)
    setScreen(dest)
  }
  function fetchScreen(dest: string, fn: () => Promise<void>) {
    void run(async () => {
      navigate(dest)
      loading(true)
      try {
        await fn()
      } finally {
        loading(false)
      }
    })
  }
  function open(i: number, create = false) {
    if (busy.current) return
    go(i)
    if (i === 5) {
      setStartLeague(create)
      return navigate('main')
    }
    if (i === 0) return fetchScreen('main', dashboard)
    if (i === 1) return navigate(w ? 'work' : 'main')
    if (i === 2)
      return fetchScreen('main', async () => {
        display([])
        await feed()
      })
    if (i === 3)
      return fetchScreen('main', async () =>
        ranked(await api('rankings?period=' + ['week', 'month', 'year'][period])),
      )
    fetchScreen('main', dashboard)
  }
  function groups(challenge: boolean) {
    I('')
    A('')
    setTitle('')
    fetchScreen(challenge ? 'challenges' : 'groups', async () => {
      if (!challenge) display([])
      const data = await api(challenge ? 'challenges' : 'groups')
      if (challenge) G(data)
      else display(data)
    })
  }
  function start(p: Plan) {
    void run(async () => {
      if (!w)
        await save({
          ...cache,
          active: { uuid: randomUUID(), plan: p.ID, day: p.NR_PROXIMO, sets: [], until: 0 },
        })
      resetEntry()
      navigate('work')
    })
  }
  function details(id: number) {
    X(id)
    prev(screen)
    navigate('detail')
  }
  function quick() {
    modal(true)
  }
  function back() {
    if (screen === 'detail') navigate(previous)
    else if (screen === 'rest') navigate('work')
    else if (screen === 'comments') open(2)
    else navigate('main')
  }
  function login(register: boolean) {
    void run(async () => {
      if (register) await api('auth/register', { name, birth, email, password })
      setRewards([])
      const a = await api('auth/login', { email, password })
      P('')
      token.current = a
      const profile = await api('me')
      const local = await load({ ...a, id: profile.ID })
      U(profile)
      go(local.active ? 1 : 0)
      navigate(register ? 'goal' : local.active ? 'work' : 'main')
      await refresh(local)
    })
  }
  async function addSet(stay = false) {
    if (!w || !ex) return
    const weight = Number(kg.replace(',', '.')),
      n = Number(reps ?? target.reps),
      seconds = Number(rest)
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 500 ||
      !(weight >= 0 && weight <= 1500) ||
      !Number.isInteger(seconds) ||
      seconds < 0 ||
      seconds > 3600 ||
      w.sets.length >= 200
    )
      throw Error('Confira os valores e o limite de 200 séries.')
    const updated = {
      ...w,
      paused: undefined,
      until: Date.now() + seconds * 1000,
      sets: [...w.sets, { exercise: ex.ID, uuid: randomUUID(), kg: weight, reps: n }],
    }
    if (lastSeries && !stay) return advance(updated)
    await save({ ...cache, active: updated })
    R(undefined)
    scroll.current?.scrollTo({ y: 0, animated: false })
  }
  async function advance(record: Workout) {
    if (!ex || !record.sets.some((v) => v.exercise === ex.ID))
      throw Error('Registre uma série antes de concluir.')
    const updated = { ...record, completed: [...completed, ex.ID] }
    if (remainingIndex >= 0) {
      await save({ ...cache, active: { ...updated, cursor: remainingIndex } })
      resetEntry()
      return
    }
    if (!ids.length || !ids.every((id) => updated.sets.some((v) => v.exercise === id)))
      throw Error('Registre uma série de cada exercício.')
    await save({
      ...cache,
      active: undefined,
      queue: [...cache.queue, { ...updated, occurredAt: Date.now() }],
      plans: cache.plans.map((p) =>
        p === plan ? { ...p, NR_PROXIMO: (updated.day + 1) % p.TX_TREINOS.length } : p,
      ),
    })
    finish(updated)
    navigate('done')
  }
  async function pickPhoto(camera: boolean, mode = 'check') {
    if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
      throw Error('Câmera sem permissão.')
    const result = camera
      ? await Picker.launchCameraAsync({ mediaTypes: ['images'] })
      : await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] })
    if (!result.canceled) {
      const a = result.assets[0]
      const dims =
        a.width > a.height ? { width: Math.min(1200, a.width) } : { height: Math.min(1200, a.height) }
      const uri = (
        await manipulateAsync(a.uri, [{ resize: dims }], { format: SaveFormat.JPEG, compress: 0.8 })
      ).uri
      if (mode === 'post') publicPhoto(uri)
      else if (mode === 'avatar') U(await api('me/avatar', await attachment(uri)))
      else photo(uri)
    }
  }
  async function attachment(uri: string) {
    const body = new FormData()
    if (Platform.OS === 'web') body.append('photo', await (await fetch(uri)).blob(), 'foto.jpg')
    else body.append('photo', { uri, type: 'image/jpeg', name: 'foto.jpg' } as any)
    return body
  }
  async function feed() {
    const items = await api('feed')
    for (const p of items) if (p.photo) p.jpeg = (await api('posts/' + p.ID + '/media')).jpeg
    display(items)
  }
  async function checkin() {
    let id = checkId
    if (!id) {
      const result = await api('checkins', {
        uuid: randomUUID(),
        minutes: Number(mins),
        activity: activities[activity],
      })
      setRewards(result.leagues || [])
      id = result.checkin
      check(id)
    }
    if (image) {
      const body = new FormData()
      if (Platform.OS === 'web') body.append('photo', await (await fetch(image)).blob(), 'foto.jpg')
      else body.append('photo', { uri: image, type: 'image/jpeg', name: 'foto.jpg' } as any)
      await api('checkins/' + id + '/media', body)
    }
    photo('')
    check(undefined)
    V('')
    go(0)
    navigate('main')
    await dashboard()
    say('Check-in registrado.')
  }
  async function logout() {
    if (w || cache.queue.length) throw Error('Finalize e sincronize antes de sair.')
    await api('auth/logout', {})
    await db.runAsync('DELETE FROM local_state WHERE owner=?', auth!.id)
    await Secure.deleteItemAsync(storage)
    token.current = undefined
    setAuth(undefined)
    update(blank())
    go(0)
    display([])
    Tpost('')
    setCaption('')
    remember('')
    setTone(0)
    K('0')
    R(undefined)
    E('')
    N('')
    B('')
    U(undefined)
    setInfo(undefined)
    finish(undefined)
    publicPhoto('')
    A('')
    setTitle('')
    Q('')
    V('')
    photo('')
    check(undefined)
    F('')
    J('')
    G([])
    ranked([])
    M([])
    H([])
    L([])
    setDraft(undefined)
    I('')
    comment([])
    teamRank([])
    navigate('welcome')
  }
  const selfRank = rank.find((r) => r.ID === auth?.id)
  const ratio = (info?.week ?? 0) / (user?.QT_META || 4)
  const heading = (title: string, right?: React.ReactNode, on = back) => (
    <View style={s.between}>
      <Round label="Voltar" icon="chevron-back" on={on} />
      <T b size={22} style={{ flex: 1, textAlign: 'center' }}>
        {title}
      </T>
      {right ?? <View style={{ width: 44 }} />}
    </View>
  )
  const empty = (v: string) => (
    <Card style={s.center}>
      <Icon name="layers-outline" color={c.orange} size={32} />
      <Small>{v}</Small>
    </Card>
  )
  const stat = (title: string, value: string, icon?: IconName) => (
    <Card style={{ flex: 1, padding: 8, gap: 4, alignItems: 'center' }}>
      {icon && <Icon name={icon} color={c.orange} />}
      <T size={12}>{title}</T>
      <T b size={17}>
        {value}
      </T>
    </Card>
  )
  const measure = () =>
    fetchScreen('progress', async () => {
      M(await api('progress/measurements'))
      H(await api('workout-sessions/history'))
    })
  const awards = () => fetchScreen('notifications', async () => L(await api('points/history')))
  const library = () => {
    Q('')
    navigate('library')
  }
  const teamCard = (g: any, challenge: boolean) => {
    const duration = challenge
      ? Math.round((Date.parse(g.DT_FIM) - Date.parse(g.DT_INICIO)) / 86400000) + 1
      : 0
    const elapsed = Math.max(
      0,
      Math.floor((Date.parse(info?.today) - Date.parse(g.DT_INICIO)) / 86400000) + 1,
    )
    return (
      <Tap
        key={g.ID}
        on={() =>
          fetchScreen('board', async () => {
            setTitle(g.TX_NOME)
            teamRank(await api((challenge ? 'challenges' : 'groups') + '/' + g.ID + '/ranking'))
          })
        }
      >
        <Banner
          image={
            challenge && !g.TX_NOME.toLowerCase().includes('academia') ? photos.runner : photos.back
          }
        >
          <T size={20} b>
            {g.TX_NOME}
          </T>
          <Row>
            <Icon name="people-outline" size={18} />
            <T size={13}>
              {g.participants} {g.participants === 1 ? 'participante' : 'participantes'}
            </T>
            {challenge && <T size={13}>{duration} dias</T>}
          </Row>
          {challenge && (
            <>
              <Bar value={elapsed / duration} />
              <Motion key={elapsed > duration ? 'done' : 'running'} zoom={elapsed > duration}>
                <T size={12}>
                  {elapsed > duration ? 'Encerrado' : elapsed + ' de ' + duration + ' dias decorridos'}
                </T>
              </Motion>
            </>
          )}
        </Banner>
      </Tap>
    )
  }
  const board = (list: any[]) => {
    const podium = [list[1], list[0], list[2]]
    return list.length ? (
      <>
        <Row style={{ alignItems: 'flex-end', paddingVertical: 16, gap: 4 }}>
          {podium.map((r, i) => {
            const color = [c.gold, c.silver, c.bronze][(r?.posicao ?? 1) - 1] ?? c.orange
            return (
              <Motion key={i + ':' + r?.ID} style={{ flex: 1, alignItems: 'center', gap: 4 }} zoom>
                {r && (
                  <>
                    <Avatar
                      photo={r.TX_AVATAR}
                      name={r.TX_NOME}
                      size={i === 1 ? 80 : 60}
                      color={color}
                    />
                    <View
                      style={[
                        s.center,
                        {
                          marginTop: -16,
                          borderRadius: 16,
                          backgroundColor: color,
                          width: 28,
                          height: 28,
                        },
                      ]}
                    >
                      <T b color={c.bg}>
                        {r.posicao}
                      </T>
                    </View>
                    <T b size={width < 365 ? 14 : 16} style={{ textAlign: 'center' }}>
                      {r.TX_NOME.replace(/^(\S+)\s+(\S).*$/u, '$1 $2.')}
                    </T>
                    <Small>{r.dias} dias</Small>
                    <T b color={color}>
                      {r.xp} XP
                    </T>
                  </>
                )}
              </Motion>
            )
          })}
        </Row>
        {list.slice(3).map((r) => (
          <Card
            key={r.ID}
            style={r.ID === auth?.id ? { borderColor: c.orange, backgroundColor: c.tint } : {}}
          >
            <Row>
              <T b size={18}>
                {r.posicao}
              </T>
              <Avatar photo={r.TX_AVATAR} size={40} name={r.TX_NOME} />
              <T b style={{ flex: 1 }}>
                {r.ID === auth?.id ? 'Você' : r.TX_NOME}
              </T>
              <View>
                <Small>{r.dias} dias</Small>
                <T b>{r.xp} XP</T>
              </View>
            </Row>
          </Card>
        ))}
      </>
    ) : (
      empty('Ainda não há atletas com XP neste período.')
    )
  }
  const cover = (id: number) =>
    imageOf(id) ? (
      <Image
        resizeMode="cover"
        style={{
          width: '100%',
          height: Math.round((Math.min(width, 600) - 2 * pad) / 1.85),
          borderRadius: 16,
        }}
        source={imageOf(id)}
      />
    ) : (
      empty('Mídia indisponível para este exercício.')
    )
  const basicField = (key: string, value: string, set: (v: string) => void) => (
    <Field label={key} value={value} set={set} />
  )
  const inTeam = screen === 'groups' || screen === 'challenges'
  const isChallenge = screen === 'challenges'
  const teamPath = isChallenge ? 'challenges' : 'groups'
  const data = section === 2 ? history.map((h) => Number(h.volume)) : measures.map((m) => m[section + 1])
  const unit = section === 1 ? 'cm' : 'kg'
  const isMain = screen === 'main'
  const showNav =
    !!auth &&
    [
      'main',
      'groups',
      'challenges',
      'progress',
      'medals',
      'notifications',
      'settings',
      'library',
      'board',
    ].includes(screen)
  const signup = screen === 'signup'
  const detail = exercise(selected)
  const isFav = info?.favorites?.includes(selected)
  const nav = (
    <View
      style={{
        borderTopWidth: 1,
        borderColor: c.border,
        backgroundColor: c.bg,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
      }}
    >
      {[0, 1, 5, 2, 4].map((i) => {
        const v = tabs[i]
        const color = i === tab ? c.orange : c.white
        return (
          <Tap key={v} label={v} style={{ flex: i === 5 ? 1.45 : 1 }} on={() => open(i)}>
            <View style={[s.center, { gap: 4, minHeight: 48 }]}>
              {i === 5 ? (
                <LinearGradient
                  colors={[c.orange, c.hot]}
                  style={[s.center, { width: 44, height: 44, marginTop: -12, borderRadius: 24 }]}
                >
                  <Icon name="shield" color={c.white} />
                </LinearGradient>
              ) : (
                <Icon name={roleIcons[i]} color={color} />
              )}
              <T size={width < 365 ? 10 : 11} b={i === tab} color={color}>
                {v}
              </T>
            </View>
          </Tap>
        )
      })}
    </View>
  )
  const welcome = screen === 'welcome'
  const intro = (
    <ImageBackground
      source={photos.hero}
      style={{ flex: 1, overflow: 'hidden' }}
      imageStyle={{ width: '100%', height: '100%' }}
      resizeMode="cover"
    >
      <LinearGradient
        colors={['#00000050', 'transparent', '#000000f5']}
        locations={[0, 0.63, 1]}
        style={{ flex: 1 }}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'space-between',
              paddingHorizontal: 24,
              paddingTop: height * 0.075,
              paddingBottom: 16,
            }}
          >
            <View style={{ alignItems: 'center', gap: 20 }}>
              <Brand big />
              <T b size={21}>
                Seu treino. Sua liga. Sua evolução.
              </T>
            </View>
            <View style={{ gap: 12, paddingTop: 48 }}>
              <Row style={{ justifyContent: 'center', gap: 8 }}>
                {[0, 1, 2].map((i) => (
                  <View
                    key={i}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 8,
                      backgroundColor: i === 0 ? c.orange : '#ffffff77',
                    }}
                  />
                ))}
              </Row>
              <Button title="Começar" on={() => navigate('signup')} />
              <Tap on={() => navigate('login')}>
                <View style={[s.center, { minHeight: 44 }]}>
                  <T b>Já tenho uma conta</T>
                </View>
              </Tap>
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </ImageBackground>
  )
  const content = () => {
    if (signup || screen === 'login')
      return (
        <>
          {heading(signup ? 'Criar conta' : 'Entrar', undefined, () => navigate('welcome'))}
          <View style={{ paddingVertical: 16 }}>
            <Brand />
          </View>
          <T b size={26}>
            {signup ? 'Seu treino começa aqui' : 'Boas-vindas de volta'}
          </T>
          {signup && (
            <>
              {basicField('Nome visível na busca', name, N)}
              {basicField('Nascimento • AAAA-MM-DD', birth, B)}
              <Small>Exclusivo para maiores de 18 anos.</Small>
            </>
          )}
          {basicField('E-mail', email, E)}
          <Field label="Senha • 10 a 72 bytes" value={password} set={P} secret />
          <Button title={signup ? 'Cadastrar' : 'Entrar'} on={() => login(signup)} />
          <Button
            sub
            title={signup ? 'Já tenho uma conta' : 'Criar conta'}
            on={() => navigate(signup ? 'login' : 'signup')}
          />
        </>
      )
    if (screen === 'goal')
      return (
        <>
          <Row>
            <Round icon="chevron-back" label="Voltar" on={back} />
            <Row style={{ flex: 1, justifyContent: 'center', paddingRight: 44 }}>
              {[c.white, c.orange, c.border].map((color) => (
                <View
                  key={color}
                  style={{ backgroundColor: color, width: 44, height: 6, borderRadius: 12 }}
                />
              ))}
            </Row>
          </Row>
          <T size={26} b>
            Qual é o seu objetivo?
          </T>
          <T size={14}>Vamos personalizar sua experiência no TreinoLiga.</T>
          {goals.map((g, i) => (
            <Tap key={g} on={() => C(i)} label={g}>
              <Card
                style={[
                  s.row,
                  {
                    minHeight: 68,
                    borderColor: i === choice ? c.orange : c.border,
                    backgroundColor: i === choice ? c.tint : c.base,
                    padding: 12,
                  },
                ]}
              >
                <Icon name={objectiveIcons[i]} color={i === choice ? c.orange : c.white} size={28} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T b size={16}>
                    {g}
                  </T>
                  {!!objectiveDetails[i] && <Small>{objectiveDetails[i]}</Small>}
                </View>
                {i === choice && <Icon name="checkmark-circle" color={c.orange} size={28} />}
              </Card>
            </Tap>
          ))}
          <Button title="Continuar" on={() => navigate('weekly')} />
        </>
      )
    if (screen === 'weekly')
      return (
        <>
          {heading('Meta semanal', undefined, () => navigate('goal'))}
          <T b size={24}>
            Quantos dias por semana?
          </T>
          <Row style={{ flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <Tap key={n} on={() => W(String(n))}>
                <Card style={{ borderColor: +weekly === n ? c.orange : c.border }}>
                  <T b>{n}</T>
                </Card>
              </Tap>
            ))}
          </Row>
          <Button
            title="Salvar objetivo"
            on={() =>
              run(async () => {
                U(
                  await api(
                    'me/preferences',
                    { goal: goals[choice], weekly: Number(weekly) },
                    true,
                    'PATCH',
                  ),
                )
                go(0)
                navigate('main')
              })
            }
          />
        </>
      )
    if (isMain && tab === 5) return <LeagueHub api={api} create={startLeague} />
    if (isMain && tab === 0)
      return (
        <>
          <View style={s.between}>
            <Round icon="add" label="Ação rápida" active on={quick} />
            <Brand />
            <Round icon="notifications-outline" label="Notificações" on={awards} />
          </View>
          <View>
            <T b size={26}>
              Olá, {user?.TX_NOME?.split(' ')[0] ?? 'atleta'}!
            </T>
            <T>Pronto para mais um treino?</T>
          </View>
          <Tap label="Próximo treino" on={() => (plan ? start(plan) : createPlan())}>
            <Banner accent image={imageOf(ids[0])}>
              <View style={s.between}>
                <View style={{ flex: 1, gap: 4 }}>
                  <T b>{w ? 'Em andamento' : 'Próximo treino'}</T>
                  <T b size={26}>
                    {plan ? label(w?.day ?? plan.NR_PROXIMO) : 'Criar ficha'}
                  </T>
                  <T size={14}>
                    {plan
                      ? [...new Set(ids.map((id) => exercise(id)?.TX_GRUPO))].join(', ')
                      : 'Escolha um modelo ou monte sua rotina'}
                  </T>
                </View>
                <View
                  style={[
                    s.center,
                    { backgroundColor: c.orange, borderRadius: 16, width: 28, height: 28 },
                  ]}
                >
                  <Icon name="chevron-forward" size={18} />
                </View>
              </View>
            </Banner>
          </Tap>
          <Row style={{ gap: 8 }}>
            {stat('Treinos', (info?.week ?? '–') + '/' + (user?.QT_META ?? '–'), 'calendar-outline')}
            {stat('Meta semanal', info ? Math.round(100 * ratio) + '%' : '–', 'locate')}
            {stat('Sequência', (info?.streak ?? '–') + ' dias', 'flame-outline')}
          </Row>
          <Card>
            <Item
              icon="shield"
              title="Minhas ligas"
              detail="Temporadas e classificação"
              on={() => open(5)}
            />
            {rewards.map((r) => (
              <T key={r.season} color={c.orange}>
                {r.name} • +{r.xp} XP
              </T>
            ))}
          </Card>
          <Tap label="Ver ranking" on={() => open(3)}>
            <Card style={s.row}>
              <Icon name="trophy" size={42} color={c.orange} />
              <View style={{ flex: 1 }}>
                <Small>Ranking geral</Small>
                <T b size={19} color={c.gold}>
                  {selfRank
                    ? selfRank.posicao + 'º lugar'
                    : user?.FL_RANKING
                      ? 'Sem posição'
                      : 'Participação opcional'}
                </T>
                <T size={13}>{info?.xp ?? '–'} XP</T>
              </View>
              {rank.slice(0, 3).map((r) => (
                <View key={r.ID} style={{ marginLeft: -16 }}>
                  <Avatar photo={r.TX_AVATAR} name={r.TX_NOME} size={32} color={c.white} />
                </View>
              ))}
              <Icon name="chevron-forward" />
            </Card>
          </Tap>
          <View style={s.between}>
            <T b size={19}>
              Desafio ativo
            </T>
            <Tap on={() => groups(true)}>
              <T color={c.orange}>Ver desafios</T>
            </Tap>
          </View>
          {activeTeam ? (
            teamCard(activeTeam, true)
          ) : (
            <Tap on={() => groups(true)}>
              <Banner image={photos.runner}>
                <T b size={20}>
                  Criar um desafio
                </T>
                <T>Convide seus amigos</T>
              </Banner>
            </Tap>
          )}
          {cache.queue.length > 0 && (
            <Small>{cache.queue.length} treino(s) aguardando sincronização</Small>
          )}
        </>
      )
    if (isMain && tab === 1)
      return (
        <>
          {heading(
            'Meus treinos',
            <Round icon="add" label="Criar ficha" on={() => createPlan()} active />,
            () => open(0),
          )}
          <Seg
            labels={['Fichas', 'Biblioteca', 'Histórico']}
            value={0}
            on={(i) => {
              if (i === 1) library()
              if (i === 2) fetchScreen('history', async () => H(await api('workout-sessions/history')))
            }}
          />
          <Button title="Nova ficha" icon="add" on={() => createPlan()} />
          <Card>
            <Item
              icon="sparkles"
              title="TreinoLiga Coach"
              detail="Movimentos, alternativas e últimas cargas"
              on={() => navigate('coach')}
            />
          </Card>
          {cache.plans.map((p) => (
            <View key={p.ID} style={s.stack}>
              <T b size={19}>
                {p.TX_NOME}
              </T>
              <Item icon="copy-outline" title="Editar uma cópia" on={() => createPlan(p)} />
              {p.TX_TREINOS.map((d, i) => (
                <Tap key={i} label={label(i)} on={() => (i === p.NR_PROXIMO ? start(p) : details(d[0]))}>
                  <Banner image={imageOf(d[0])} accent={i === p.NR_PROXIMO}>
                    <Row>
                      <View style={{ flex: 1, gap: 4 }}>
                        <T b size={22}>
                          {label(i)}
                          {p.TX_METAS?.[i]?.weekday ? ' • ' + weekdays[p.TX_METAS[i].weekday] : ''}
                        </T>
                        <T>
                          {d
                            .map((id, j) => {
                              const t = p.TX_METAS?.[i]?.targets[j]
                              return nameOf(id) + (t ? ' • ' + t.sets + ' × ' + t.reps : '')
                            })
                            .join('\n')}
                        </T>
                        <Small>{i === p.NR_PROXIMO ? 'Iniciar treino' : 'Ver primeiro exercício'}</Small>
                      </View>
                      <Icon name={i === p.NR_PROXIMO ? 'play-circle' : 'chevron-forward'} size={32} />
                    </Row>
                  </Banner>
                </Tap>
              ))}
            </View>
          ))}
          <Button sub title="Sincronizar fichas" icon="sync" on={() => run(() => sync())} />
        </>
      )
    if (screen === 'history')
      return (
        <>
          {heading('Histórico')}
          {!history.length && empty('Seus treinos concluídos aparecerão aqui.')}
          {history.map((h) => (
            <Card key={h.ID}>
              <T b>
                {h.TX_NOME} · {label(h.NR_TREINO)}
              </T>
              <Small>{h.DH_FIM} UTC</Small>
              <T>
                {h.series} séries · {Number(h.volume)} kg de volume
              </T>
            </Card>
          ))}
        </>
      )
    if (screen === 'coach')
      return (
        <>
          {heading('TreinoLiga Coach')}
          <Coach catalog={cache.exercises} api={api} open={details} />
        </>
      )
    if (screen === 'create')
      return (
        <PlanStudio
          catalog={cache.exercises}
          initial={draft}
          close={() => {
            go(1)
            navigate('main')
          }}
          top={() => scroll.current?.scrollTo({ y: 0, animated: false })}
          save={(name, days, goals) =>
            run(async () => {
              if (w) throw Error('Finalize o treino atual antes de criar outra ficha.')
              const created: Plan = await api('workout-plans', { name, days, goals })
              await save({ ...cache, plans: [created, ...cache.plans] })
              setDraft(undefined)
              go(1)
              navigate('main')
            })
          }
        />
      )
    if (screen === 'library')
      return (
        <>
          {heading('Biblioteca')}
          {basicField('Buscar exercício', search, Q)}
          <Seg labels={['Todos', 'Favoritos']} value={section} on={S} />
          <Small>Catálogo pessoal em revisão profissional.</Small>
          {cache.exercises
            .filter(
              (e) =>
                (!section || info?.favorites?.includes(e.ID)) &&
                e.TX_NOME.toLowerCase().includes(search.toLowerCase()),
            )
            .map((e) => (
              <Tap
                key={e.ID}
                label={e.TX_NOME}
                on={() => {
                  details(e.ID)
                }}
              >
                <Card style={[s.row, { padding: 12 }]}>
                  {imageOf(e.ID) ? (
                    <Image source={imageOf(e.ID)} style={{ width: 68, height: 52, borderRadius: 12 }} />
                  ) : (
                    <Icon name="barbell-outline" color={c.orange} />
                  )}
                  <View style={{ flex: 1 }}>
                    <T b>{e.TX_NOME}</T>
                    <Small>{e.TX_GRUPO}</Small>
                  </View>
                  {hasDemo(e.TX_NOME) ? (
                    <Row>
                      <Icon name="play-circle" color={c.orange} />
                      <T color={c.orange} size={13} b>
                        3D
                      </T>
                    </Row>
                  ) : (
                    <Icon name="chevron-forward" />
                  )}
                </Card>
              </Tap>
            ))}
          {!cache.exercises.length && (
            <Button title="Carregar biblioteca" on={() => run(() => sync())} />
          )}
        </>
      )
    if (screen === 'detail' && detail)
      return (
        <>
          {heading(
            'Exercício',
            <Round
              icon={isFav ? 'heart' : 'heart-outline'}
              label="Favorito"
              on={() =>
                run(async () => {
                  await api('exercises/' + selected + '/favorite', {}, true, isFav ? 'DELETE' : 'POST')
                  setInfo(await api('me/dashboard'))
                })
              }
            />,
          )}
          {hasDemo(detail.TX_NOME) ? (
            <Demo key={'demo-' + selected} name={detail.TX_NOME} />
          ) : (
            cover(selected)
          )}
          <T b size={28}>
            {detail.TX_NOME}
          </T>
          <Row>
            <View style={s.pill}>
              <T size={13}>{detail.TX_GRUPO}</T>
            </View>
          </Row>
          <Seg labels={['Exercício', 'Histórico', 'Alternativas']} value={section} on={S} />
          {section === 0 && (
            <Card>
              <T b>Execução</T>
              <Small>
                {hasDemo(detail.TX_NOME)
                  ? 'Escolha o ângulo e reduza a velocidade para observar o movimento. A região em laranja indica o foco do exercício.'
                  : 'Demonstração ainda indisponível. Confira o movimento com o responsável pela sua ficha.'}
              </Small>
            </Card>
          )}
          {section === 1 && (
            <Coach
              key={'coach-' + selected}
              initial={selected}
              catalog={cache.exercises}
              api={api}
              open={(id) => {
                X(id)
                S(0)
              }}
            />
          )}
          {section === 2 &&
            cache.exercises
              .filter((e) => e.ID !== selected && e.TX_GRUPO === detail.TX_GRUPO)
              .map((e) => (
                <Item
                  key={e.ID}
                  icon="barbell-outline"
                  title={e.TX_NOME}
                  on={() => {
                    X(e.ID)
                    S(0)
                  }}
                />
              ))}
        </>
      )
    if (screen === 'work' && w && ex) {
      const sets = w.sets.filter((v) => v.exercise === ex.ID)
      return (
        <>
          {heading(
            label(w.day) + (dayGoal?.weekday ? ' • ' + weekdays[dayGoal.weekday] : ''),
            <Round icon="list" label="Exercícios do treino" on={() => navigate('moves')} />,
            () => open(0),
          )}
          <View style={s.between}>
            <T>
              Exercício {idx + 1} de {ids.length}
            </T>
            <T b>{Math.round(100 * progress)}%</T>
          </View>
          <Bar value={progress} />
          <Tap on={() => details(ex.ID)}>
            <T b size={23}>
              {ex.TX_NOME}
            </T>
            <Small>
              {ex.TX_GRUPO} • {completed.length} de {ids.length} concluídos
            </Small>
          </Tap>
          <View>
            {hasDemo(ex.TX_NOME) ? (
              <Card>
                <Item title="Ver movimento 3D" icon="play-circle" on={() => details(ex.ID)} />
              </Card>
            ) : (
              <Tap label="Detalhes do exercício" on={() => details(ex.ID)}>
                {cover(ex.ID)}
              </Tap>
            )}
          </View>
          <Card style={{ borderColor: c.orange, backgroundColor: c.tint }}>
            <View style={s.between}>
              <T b>
                Série {currentCount + 1} de {Math.max(currentCount + 1, target.sets)}
              </T>
              <T color={c.orange} b>
                {target.reps} repetições
              </T>
            </View>
            <Small>
              {remainingIndex < 0
                ? 'Último exercício do dia'
                : 'A seguir • ' + nameOf(ids[remainingIndex])}
            </Small>
          </Card>
          <Row style={{ gap: 8 }}>
            {[
              ['Reps', reps ?? String(target.reps), R as (s: string) => void],
              ['Carga (kg)', kg, K],
              ['Pausa (s)', rest, D],
            ].map(([k, v, set]) => (
              <View key={String(k)} style={{ flex: 1 }}>
                <Field
                  label={String(k)}
                  value={String(v)}
                  set={(n) => (set as (s: string) => void)(n.replace(/^0+(?=\d)/, ''))}
                  numeric
                />
              </View>
            ))}
          </Row>
          <Button
            title={
              lastSeries
                ? remainingIndex < 0
                  ? 'Concluir treino'
                  : 'Concluir exercício'
                : 'Concluir série'
            }
            icon="checkmark-circle-outline"
            on={() => run(addSet)}
          />
          {lastSeries && (
            <Small>
              Este toque registra a série acima e{' '}
              {remainingIndex < 0 ? 'finaliza o treino.' : 'abre o próximo exercício.'}
            </Small>
          )}
          {lastSeries && (
            <Button sub title="Registrar série e continuar aqui" on={() => run(() => addSet(true))} />
          )}
          {!!sets.length && (
            <Button
              sub
              title={
                'Encerrar com ' +
                sets.length +
                (sets.length === 1 ? ' série registrada' : ' séries registradas')
              }
              on={() => run(() => advance(w))}
            />
          )}
          <Card style={[s.between, { padding: 12 }]}>
            <Tap label="Descanso" on={() => navigate('rest')}>
              <Small>Descanso</Small>
              <T size={26} b color={c.ok}>
                {clockText}
              </T>
            </Tap>
            <Round
              icon={w.paused ? 'play' : 'pause'}
              label="Pausar ou retomar descanso"
              on={() =>
                run(() =>
                  save({
                    ...cache,
                    active: {
                      ...w,
                      paused: w.paused ? undefined : clock,
                      until: w.paused ? Date.now() + clock * 1000 : w.until,
                    },
                  }),
                )
              }
            />
            <Round icon="list" label="Ver sequência" on={() => navigate('moves')} />
          </Card>
          {sets.map((v, i) => (
            <Motion key={v.uuid}>
              <Card
                style={[
                  s.between,
                  { padding: 12 },
                  i === sets.length - 1 && { backgroundColor: c.tint, borderColor: c.orange },
                ]}
              >
                <Icon name="checkmark-circle" color={c.orange} />
                <T>Série {i + 1}</T>
                <T>{v.reps} rep</T>
                <T b>{v.kg} kg</T>
              </Card>
            </Motion>
          ))}
        </>
      )
    }
    if (screen === 'moves')
      return (
        <>
          {heading('Exercícios', undefined, () => navigate('work'))}
          {ids.map((id, i) => (
            <Item
              key={i}
              icon={completed.includes(id) ? 'checkmark-circle' : 'barbell'}
              title={nameOf(id)}
              detail={
                completed.includes(id)
                  ? 'Concluído'
                  : (dayGoal?.targets[i] ?? fallback).sets +
                    ' × ' +
                    (dayGoal?.targets[i] ?? fallback).reps +
                    (i === idx ? ' • atual' : '')
              }
              on={() =>
                run(async () => {
                  if (!w) return
                  if (completed.includes(id)) {
                    details(id)
                    return
                  }
                  await save({ ...cache, active: { ...w, cursor: i } })
                  resetEntry()
                  navigate('work')
                })
              }
            />
          ))}
        </>
      )
    if (screen === 'rest' && w)
      return (
        <>
          {heading('Descanso')}
          <View style={[s.center, { minHeight: height * 0.48 }]}>
            <Icon name="timer-outline" color={c.orange} size={56} />
            <T b size={64} color={c.ok}>
              {clockText}
            </T>
            <T>{ex?.TX_NOME}</T>
          </View>
          <Button
            title={w.paused ? 'Retomar' : 'Pausar'}
            on={() =>
              run(() =>
                save({
                  ...cache,
                  active: {
                    ...w,
                    paused: w.paused ? undefined : clock,
                    until: w.paused ? Date.now() + clock * 1000 : w.until,
                  },
                }),
              )
            }
          />
          <Button title="Voltar ao treino" sub on={back} />
        </>
      )
    if (screen === 'done' && summary)
      return (
        <>
          {heading('Treino concluído', undefined, () => open(0))}
          <Motion zoom style={[s.center, { paddingVertical: 32, gap: 12 }]}>
            <Icon name="trophy" size={84} color={c.orange} />
            <T size={28} b>
              {label(summary.day)}
            </T>
            <Motion key={info?.xp}>
              <T b size={22} color={c.gold}>
                {cache.queue.length ? 'Sincronizando…' : (info?.xp ?? '–') + ' XP acumulados'}
              </T>
            </Motion>
          </Motion>
          <Row>
            {stat('Séries', String(summary.sets.length))}
            {stat('Volume', summary.sets.reduce((a, v) => a + v.kg * v.reps, 0).toFixed(1) + ' kg')}
          </Row>
          <Button
            title="Compartilhar no feed"
            on={() => {
              publicPhoto('')
              setCaption(captions.next(captions.styles[tone]))
              remember('')
              go(2)
              navigate('compose')
            }}
          />
          <Button title="Voltar ao início" sub on={() => open(0)} />
        </>
      )
    if (isMain && tab === 2)
      return (
        <>
          {heading(
            'Comunidade',
            <Round icon="create-outline" label="Publicar" on={() => navigate('compose')} />,
            () => open(0),
          )}
          <Seg
            labels={['Feed', 'Seguindo', 'Grupos']}
            value={section}
            on={(i) => (i === 2 ? groups(false) : S(i))}
          />
          {!rows.filter((p) => !section || p.following).length && empty('Nenhuma publicação por aqui.')}
          {rows
            .filter((p) => !section || p.following)
            .map((p) => (
              <Card key={p.ID}>
                <Row>
                  <Avatar photo={p.TX_AVATAR} name={p.TX_NOME} />
                  <View style={{ flex: 1 }}>
                    <T b>{p.TX_NOME}</T>
                    <Small>{p.DH_CRIACAO} UTC</Small>
                  </View>
                  {p.ID_USUARIO !== auth?.id && (
                    <Tap
                      on={() =>
                        run(async () => {
                          await api(
                            'users/' + p.ID_USUARIO + '/follow',
                            {},
                            true,
                            p.following ? 'DELETE' : 'POST',
                          )
                          await feed()
                        })
                      }
                    >
                      <T color={c.orange}>{p.following ? 'Seguindo' : 'Seguir'}</T>
                    </Tap>
                  )}
                </Row>
                <T size={16}>{p.TX_TEXTO}</T>
                {p.jpeg && (
                  <Image
                    source={{ uri: 'data:image/jpeg;base64,' + p.jpeg }}
                    style={{ width: '100%', height: Math.min(264, width * 0.48), borderRadius: 12 }}
                  />
                )}
                <Row>
                  <Round
                    icon={p.liked ? 'heart' : 'heart-outline'}
                    label="Curtir"
                    on={() =>
                      run(async () => {
                        await api('posts/' + p.ID + '/likes', {}, true, p.liked ? 'DELETE' : 'POST')
                        await feed()
                      })
                    }
                  />
                  <T>{p.likes}</T>
                  <Round
                    icon="chatbubble-outline"
                    label="Comentários"
                    on={() =>
                      fetchScreen('comments', async () => {
                        X(p.ID)
                        comment(await api('posts/' + p.ID + '/comments'))
                      })
                    }
                  />
                </Row>
              </Card>
            ))}
        </>
      )
    if (screen === 'compose')
      return (
        <>
          {heading('Publicação')}
          <Card>
            <Small>Escolha o tom da sua legenda</Small>
            <Seg labels={captions.styles} value={tone} on={suggest} />
            <Field label="Mensagem pública" multiline value={caption} set={setCaption} />
            <Button
              title={caption ? 'Outra frase' : 'Sugerir frase'}
              on={() => suggest(tone)}
              sub
              icon="shuffle"
            />
            {!!undo && (
              <Item
                title="Restaurar texto anterior"
                icon="arrow-undo-outline"
                on={() => {
                  setCaption(undo)
                  remember('')
                }}
              />
            )}
          </Card>
          {publicImage ? (
            <>
              <Image source={{ uri: publicImage }} style={{ height: 188, borderRadius: 16 }} />
              <Button sub title="Remover foto" on={() => publicPhoto('')} />
            </>
          ) : (
            <Button
              sub
              title="Adicionar foto pública"
              icon="images"
              on={() => run(() => pickPhoto(false, 'post'))}
            />
          )}
          <Button
            title="Publicar para todos"
            disabled={!caption.trim()}
            on={() =>
              run(async () => {
                if (publicImage) {
                  const form = await attachment(publicImage)
                  form.append('text', caption.trim())
                  await api('posts/photo', form)
                  publicPhoto('')
                } else await api('posts', { text: caption.trim(), visibility: 'public' })
                setCaption('')
                remember('')
                await feed()
                go(2)
                navigate('main')
              })
            }
          />
        </>
      )
    if (screen === 'comments')
      return (
        <>
          {heading('Comentários')}
          {comments.map((v) => (
            <Card key={v.ID}>
              <T b>{v.TX_NOME}</T>
              <T>{v.TX_TEXTO}</T>
            </Card>
          ))}
          {basicField('Comentário', post, Tpost)}
          <Button
            title="Comentar"
            on={() =>
              run(async () => {
                await api('posts/' + selected + '/comments', { text: post })
                Tpost('')
                comment(await api('posts/' + selected + '/comments'))
              })
            }
          />
        </>
      )
    if (isMain && tab === 3)
      return (
        <>
          {heading('Ranking', <Round icon="add" label="Ação rápida" on={quick} active />, () => open(0))}
          <Seg labels={['Geral', 'Grupos', 'Desafios']} value={0} on={(i) => i > 0 && groups(i === 2)} />
          <Seg
            labels={['Semana', 'Mês', 'Ano']}
            value={period}
            on={(i) =>
              run(async () => {
                const list = await api('rankings?period=' + ['week', 'month', 'year'][i])
                ranked(list)
                Z(i)
              })
            }
          />
          {board(rank)}
          {!user?.FL_RANKING && (
            <Button title="Configurar participação" on={() => navigate('settings')} />
          )}
        </>
      )
    if (inTeam)
      return (
        <>
          {heading(
            isChallenge ? 'Desafios' : 'Grupos privados',
            <Round label="Criar" icon="add" active on={() => S(1)} />,
          )}
          <Seg labels={['Meus', 'Criar', 'Entrar']} value={section} on={S} />
          {!!invite && (
            <Card>
              <T>{invite}</T>
              <Button
                title="Compartilhar convite"
                icon="share-outline"
                on={() => void Share.share({ message: invite })}
              />
            </Card>
          )}
          {section === 0 &&
            !(isChallenge ? teams : rows).length &&
            empty('Crie ou participe com um convite.')}
          {section === 0 &&
            (isChallenge ? teams : rows).map((g) => (
              <View key={g.ID} style={{ gap: 8 }}>
                {teamCard(g, isChallenge)}
                {g.ID_USUARIO === auth?.id && (
                  <Tap
                    on={() =>
                      run(async () => {
                        const v = await api(teamPath + '/' + g.ID + '/invites', {})
                        I('Convite #' + g.ID + ' · ' + v.code)
                      })
                    }
                  >
                    <Small>Renovar convite de 48 horas</Small>
                  </Tap>
                )}
              </View>
            ))}
          {section === 1 && (
            <>
              {basicField('Nome', title, setTitle)}
              {isChallenge && <Field label="Duração em dias" value={days} set={Y} numeric />}
              <Button
                title={isChallenge ? 'Criar desafio' : 'Criar grupo'}
                on={() =>
                  run(async () => {
                    const v = await api(teamPath, { name: title, days: Number(days) })
                    I('Convite #' + v.gid + ' · ' + v.code)
                    const list = await api(teamPath)
                    if (isChallenge) G(list)
                    else display(list)
                    S(0)
                  })
                }
              />
            </>
          )}
          {section === 2 && (
            <>
              {basicField('Número', title, setTitle)}
              {basicField('Código de acesso', abc, A)}
              <Button
                title="Participar"
                on={() =>
                  run(async () => {
                    await api(teamPath + '/' + Number(title) + '/join', { code: abc })
                    A('')
                    const list = await api(teamPath)
                    if (isChallenge) G(list)
                    else display(list)
                    S(0)
                  })
                }
              />
            </>
          )}
        </>
      )
    if (screen === 'board')
      return (
        <>
          {heading(title)}
          {board(teamBoard)}
        </>
      )
    if (isMain && tab === 4)
      return (
        <>
          {heading(
            'Perfil',
            <Round label="Configurações" icon="settings-outline" on={() => navigate('settings')} />,
            () => open(0),
          )}
          <View style={[s.center, { gap: 8 }]}>
            <Avatar photo={user?.TX_AVATAR} name={user?.TX_NOME ?? 'TreinoLiga'} size={104} />
            <T b size={24}>
              {user?.TX_NOME}
            </T>
            <Small>{user?.TX_OBJETIVO ?? 'Defina seu objetivo'}</Small>
            <Row style={s.pill}>
              <Icon name="medal" color={c.gold} size={18} />
              <T b>{info?.level ?? '–'}</T>
            </Row>
          </View>
          <Row style={{ gap: 8 }}>
            {stat('Treinos', String(info?.total ?? '–'))}
            {stat('Sequência', String(info?.streak ?? '–'))}
            {stat('LigaPoints', String(info?.xp ?? '–'))}
          </Row>
          <Card style={{ gap: 0, paddingVertical: 8 }}>
            <Item title="Meu objetivo" icon="person-outline" on={() => navigate('goal')} />
            <Item title="Minhas fichas" icon="briefcase-outline" on={() => open(1)} />
            <Item title="Conquistas" icon="trophy-outline" on={() => navigate('medals')} />
            <Item title="Evolução" icon="trending-up" on={measure} />
            <Item title="Desafios" icon="flag-outline" on={() => groups(true)} />
            <Item title="Grupos privados" icon="people-outline" on={() => groups(false)} />
            <Item title="Configurações" icon="settings-outline" on={() => navigate('settings')} />
          </Card>
        </>
      )
    if (screen === 'settings')
      return (
        <>
          {heading('Configurações')}
          <Card>
            <T b>Privacidade</T>
            <Small>
              Seu nome aparece na busca. Participar do ranking mostra seu nome, dias e XP aos atletas
              elegíveis.
            </Small>
            <Button
              title={user?.FL_RANKING ? 'Sair dos rankings' : 'Participar dos rankings'}
              on={() =>
                run(async () => {
                  U(await api('me', { name: user.TX_NOME, ranking: !user.FL_RANKING }, true, 'PATCH'))
                  say('Preferência salva.')
                })
              }
            />
          </Card>
          <Item
            icon="camera-outline"
            title="Escolher foto pública de perfil"
            on={() => run(() => pickPhoto(false, 'avatar'))}
          />
          {user?.TX_AVATAR && (
            <Item
              icon="trash-outline"
              title="Remover foto de perfil"
              on={() => run(async () => U(await api('me/avatar', {}, true, 'DELETE')))}
            />
          )}
          <Item icon="notifications-outline" title="Notificações" on={awards} />
          <Button
            sub
            title="Sincronizar agora"
            icon="sync"
            on={() =>
              run(async () => {
                await sync()
                say('Sincronização concluída.')
              })
            }
          />
          <Button sub title="Sair e apagar cache" on={() => run(logout)} />
        </>
      )
    if (screen === 'notifications')
      return (
        <>
          {heading('Notificações')}
          <Small>Extrato de LigaPoints</Small>
          {!ledger.length && empty('Ainda não há pontos registrados.')}
          {ledger.map((v) => (
            <Motion key={v.ID}>
              <Card style={s.row}>
                <Icon name="flame" color={c.orange} size={32} />
                <View style={{ flex: 1 }}>
                  <T b>{v.TP_EVENTO === 'ficha' ? 'Ficha concluída' : 'Check-in diário'}</T>
                  <Small>{v.DT_LOCAL}</Small>
                </View>
                <T color={c.gold} b>
                  +{v.VL_XP} XP
                </T>
              </Card>
            </Motion>
          ))}
        </>
      )
    if (screen === 'medals')
      return (
        <>
          {heading('Conquistas')}
          <Motion zoom style={[s.center, { gap: 12, paddingVertical: 32 }]}>
            <Icon name="trophy" color={c.gold} size={80} />
            <T b size={24}>
              {info?.level} · {info?.xp} XP
            </T>
          </Motion>
          {!info?.badges?.length && empty('Seu primeiro check-in desbloqueia uma medalha.')}
          {info?.badges?.map((v: string) => (
            <Motion zoom key={v}>
              <Card style={s.row}>
                <Icon name="medal" color={c.orange} size={36} />
                <T b>{v}</T>
              </Card>
            </Motion>
          ))}
        </>
      )
    if (screen === 'progress')
      return (
        <>
          {heading('Evolução')}
          <Seg labels={['Peso', 'Cintura', 'Desempenho']} value={section} on={S} />
          {data.length ? (
            <>
              <Card>
                <Small>{['Peso atual', 'Cintura atual', 'Volume do último treino'][section]}</Small>
                <View style={s.between}>
                  <T size={30} b>
                    {data[0].toLocaleString('pt-BR')} {unit}
                  </T>
                  <T color={c.orange}>
                    {(data[0] - data.at(-1)).toFixed(1).replace('.', ',')} {unit}
                  </T>
                </View>
                <Chart data={data.slice(0, 12).reverse()} />
                <View style={s.between}>
                  {(section === 2 ? history : measures)
                    .slice(0, 12)
                    .reverse()
                    .map((m, i, arr) =>
                      i % Math.ceil(arr.length / 5) === 0 ? (
                        <Small key={i}>
                          {String(section === 2 ? m.DH_FIM : m[0])
                            .slice(5, 10)
                            .split('-')
                            .reverse()
                            .join('/')}
                        </Small>
                      ) : null,
                    )}
                </View>
                <Small>Últimos {Math.min(12, data.length)} registros · mais recente à direita</Small>
              </Card>
              <Row>
                {stat('Inicial', data.at(-1) + ' ' + unit)}
                {stat('Registros', String(data.length))}
              </Row>
            </>
          ) : (
            empty('Seus registros vão aparecer aqui.')
          )}
          <Button title="Registrar medidas" icon="add" on={() => navigate('measure')} />
        </>
      )
    if (screen === 'measure')
      return (
        <>
          {heading('Medidas privadas', undefined, measure)}
          <Field label="Peso (kg)" value={weight} set={F} numeric />
          <Field label="Cintura (cm)" value={waist} set={J} numeric />
          <Button
            title="Salvar medidas"
            on={() =>
              run(async () => {
                M(
                  await api('progress/measurements', {
                    weight: weight.replace(',', '.'),
                    waist: waist.replace(',', '.'),
                  }),
                )
                F('')
                J('')
                navigate('progress')
              })
            }
          />
        </>
      )
    if (screen === 'check')
      return (
        <>
          {heading('Check-in')}
          <Small>{checkId ? 'Atividade salva. Conclua o envio da foto.' : 'Atividade'}</Small>
          {!checkId && (
            <>
              <Row style={{ flexWrap: 'wrap', gap: 8 }}>
                {activities.map((v, i) => (
                  <Tap key={v} on={() => Ath(i)}>
                    <View
                      style={[
                        s.pill,
                        { paddingVertical: 12, borderColor: activity === i ? c.orange : c.border },
                      ]}
                    >
                      <T size={13}>{v}</T>
                    </View>
                  </Tap>
                ))}
              </Row>
              <Field label="Duração em minutos" value={mins} set={V} numeric />
            </>
          )}
          {image ? (
            <Image source={{ uri: image }} style={{ width: '100%', height: 188, borderRadius: 16 }} />
          ) : (
            <Card style={[s.center, { minHeight: 152 }]}>
              <Icon name="camera-outline" size={44} color={c.orange} />
              <Small>Foto privada opcional • desenvolvimento local</Small>
            </Card>
          )}
          <Row>
            <View style={{ flex: 1 }}>
              <Button sub title="Câmera" icon="camera" on={() => run(() => pickPhoto(true))} />
            </View>
            <View style={{ flex: 1 }}>
              <Button sub title="Galeria" icon="images" on={() => run(() => pickPhoto(false))} />
            </View>
          </Row>
          {image && <Button sub title="Retirar foto" on={() => photo('')} />}
          <Button title={checkId ? 'Concluir' : 'Registrar check-in'} on={() => run(checkin)} />
        </>
      )
    return <Skeleton />
  }
  return (
    <View style={s.page}>
      <StatusBar barStyle="light-content" backgroundColor={c.bg} />
      {welcome ? (
        intro
      ) : screen === 'splash' ? (
        <View style={[s.center, { flex: 1 }]}>
          <Brand big />
        </View>
      ) : (
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {!!msg && (
              <View accessibilityLiveRegion="polite" style={{ padding: 12, backgroundColor: c.tint }}>
                <T size={14}>{msg}</T>
              </View>
            )}
            {cache.queue[0]?.conflict && <Small>Conflito na fila. As séries foram preservadas.</Small>}
            <ScrollView
              ref={scroll}
              key={screen + tab}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: pad, paddingTop: 12, paddingBottom: 24 }}
            >
              <Motion style={{ gap: 16 }}>{wait ? <Skeleton /> : content()}</Motion>
            </ScrollView>
            {showNav && nav}
          </KeyboardAvoidingView>
        </SafeAreaView>
      )}
      <Modal visible={sheet} transparent onRequestClose={() => modal(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0009' }}>
          <Motion style={[s.box, { paddingBottom: 36 }]}>
            <View style={s.between}>
              <T b size={22}>
                Ação rápida
              </T>
              <Round label="Fechar" icon="close" on={() => modal(false)} />
            </View>
            <Button
              title={w ? 'Retomar treino' : plan ? 'Iniciar treino' : 'Criar ficha'}
              icon="barbell"
              on={() => (plan ? start(plan) : createPlan())}
            />
            <Button title="Criar liga" icon="shield" sub on={() => open(5, true)} />
            <Button title="Fazer check-in" icon="camera-outline" sub on={() => navigate('check')} />
          </Motion>
        </View>
      </Modal>
    </View>
  )
}
