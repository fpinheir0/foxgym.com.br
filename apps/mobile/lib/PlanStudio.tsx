import { useState } from 'react'
import { View, TextInput } from 'react-native'
import { s, T, Small, Card, Button, Round, Field, Banner, Seg, Item, Tap, Motion } from './ui'
import { c, photos } from './theme'
import { Demo, hasDemo } from './TrainingDemo'

type Exercise = { ID: number; TX_NOME: string; TX_GRUPO: string }
import { type DayGoal, weekdays } from './guided'
export type Draft = { TX_NOME: string; TX_TREINOS: number[][]; TX_METAS?: DayGoal[] | null }
type Values = { sets: string; reps: string }
function settings(plan?: Draft) {
  return (plan?.TX_TREINOS ?? [[], [], []]).map((ids, i) => {
    const g = plan?.TX_METAS?.[i]
    const fields: Record<number, Values> = {}
    ids.forEach((id, j) => {
      const t = g?.targets[j]
      if (t) fields[id] = { sets: String(t.sets), reps: String(t.reps) }
    })
    return { weekday: g?.weekday ?? 0, fields }
  })
}
import programs from './programs.json'
const norm = (v: string) =>
  v
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const letter = (i: number) => String.fromCharCode(65 + i)
const pages = [
  'Criar ficha',
  'Fichas prontas',
  'Personalizar',
  'Editar ficha',
  'Adicionar exercícios',
  'Importar texto',
]
export function PlanStudio({
  catalog,
  initial,
  close,
  save,
  top,
}: {
  catalog: Exercise[]
  initial?: Draft
  close: () => void
  save: (name: string, days: number[][], goals: DayGoal[]) => Promise<void>
  top: () => void
}) {
  const [page, setPage] = useState(initial ? 3 : 0),
    [origin, from] = useState(0)
  const [name, title] = useState(initial ? initial.TX_NOME.slice(0, 70) + ' • cópia' : 'Minha ficha')
  const [days, setDays] = useState<number[][]>(initial?.TX_TREINOS ?? [[], [], []]),
    [day, select] = useState(0)
  const [prefs, setPrefs] = useState(() => settings(initial))
  const values = (i: number, id: number) => prefs[i].fields[id] ?? { sets: '3', reps: '10' }
  function change(id: number, key: keyof Values, text: string) {
    setPrefs(
      prefs.map((p, i) =>
        i !== day
          ? p
          : {
              ...p,
              fields: {
                ...p.fields,
                [id]: { ...values(i, id), [key]: text.replace(/[^0-9]/g, '').slice(0, 3) },
              },
            },
      ),
    )
  }
  const goalsByDay = days.map((d, i) => ({
    weekday: prefs[i].weekday,
    targets: d.map((id) => ({ sets: Number(values(i, id).sets), reps: Number(values(i, id).reps) })),
  }))
  const validTargets = goalsByDay.every(
    (g) =>
      g.targets.every((t) => t.sets > 0 && t.reps > 0 && t.reps <= 500) &&
      g.targets.reduce((a, t) => a + t.sets, 0) <= 200,
  )
  const [gear, equip] = useState(0),
    [level, experience] = useState(0),
    [goal, focus] = useState(0),
    [count, frequency] = useState(3),
    [short, limit] = useState(0)
  const [query, search] = useState(''),
    [group, filter] = useState('Todos'),
    [note, warn] = useState(''),
    [raw, paste] = useState(''),
    [preview, view] = useState(''),
    [busy, wait] = useState(false)
  const go = (n: number) => {
    warn('')
    view('')
    setPage(n)
    top()
  }
  const back = () => {
    if (!page || (initial && page === 3)) return close()
    go(page === 4 ? 3 : page === 3 ? origin : 0)
  }
  const exercise = (id: number) => catalog.find((e) => e.ID === id)!
  const update = (list: number[]) => setDays(days.map((d, i) => (i === day ? list : d)))
  const current = days[day]
  const equipment = ['Academia', 'Halteres', 'Sem aparelhos'],
    levels = ['Iniciante', 'Intermediário'],
    goals = ['Adaptação', 'Força', 'Condicionamento']
  const matches = programs.filter(
    (p) => p.gear === equipment[gear] && p.level === levels[level] && p.focus === goals[goal],
  )
  function load(label: string, sets: string[][]) {
    const mapped = sets.map((d) =>
      d.map((n) => catalog.find((e) => norm(e.TX_NOME) === norm(n))?.ID ?? 0),
    )
    const missing = sets.flat().filter((_, i) => !mapped.flat()[i])
    if (missing.length) return warn('Confira os nomes no catálogo • ' + missing.join(', '))
    if (
      !mapped.length ||
      mapped.length > 7 ||
      mapped.some((d) => !d.length || d.length > 30 || new Set(d).size !== d.length)
    )
      return warn('Use 1 a 7 dias, com até 30 exercícios diferentes por dia.')
    title(label)
    setPrefs(settings({ TX_NOME: label, TX_TREINOS: mapped }))
    setDays(mapped)
    select(0)
    from(page)
    go(3)
  }
  const valid =
    name.trim().length > 0 &&
    name.trim().length <= 80 &&
    days.every((d) => d.length > 0 && d.length <= 30)
  const results = catalog.filter(
    (e) => (group === 'Todos' || e.TX_GRUPO === group) && norm(e.TX_NOME).includes(norm(query)),
  )
  return (
    <Motion key={page} style={s.stack}>
      <View style={s.between}>
        <Round icon="chevron-back" label="Voltar" on={back} />
        <T b size={20}>
          {pages[page]}
        </T>
        <View style={{ width: 44 }} />
      </View>
      {!!note && <T color={c.error}>{note}</T>}
      {page === 0 && (
        <>
          <Tap label="Fichas prontas" on={() => go(1)}>
            <Banner image={photos.back} accent>
              <T color={c.orange} b>
                {String(programs.length).padStart(2, '0')} PROGRAMAS
              </T>
              <T size={24} b>
                Fichas prontas
              </T>
              <T>Escolha um modelo e adapte os dias.</T>
            </Banner>
          </Tap>
          <Card>
            <Item
              title="Personalizar meu treino"
              detail="Objetivo, experiência, tempo e equipamento"
              icon="options"
              on={() => go(2)}
            />
            <Item
              title="Montar do zero"
              detail="Organize de 1 a 7 dias"
              icon="add-circle"
              on={() => {
                title('Minha ficha')
                setPrefs(settings())
                setDays([[], [], []])
                select(0)
                from(0)
                go(3)
              }}
            />
            <Item
              title="Importar texto"
              icon="document-text"
              detail="Cole os exercícios da sua ficha"
              on={() => go(5)}
            />
          </Card>
        </>
      )}
      {(page === 1 || page === 2) && (
        <>
          <Small>
            Modelos ilustrativos em revisão. Confira os exercícios com um profissional antes de treinar.
          </Small>
          {page === 2 && (
            <Card>
              <Small>Experiência</Small>
              <Seg labels={levels} value={level} on={experience} />
              <Small>Objetivo</Small>
              {goals.map((g, i) => (
                <Item
                  key={g}
                  title={g}
                  icon={goal === i ? 'checkmark-circle' : 'ellipse-outline'}
                  on={() => focus(i)}
                />
              ))}
              <Small>Equipamento disponível</Small>
              {equipment.map((g, i) => (
                <Item
                  key={g}
                  title={g}
                  icon={gear === i ? 'checkmark-circle' : 'ellipse-outline'}
                  on={() => equip(i)}
                />
              ))}
              <Small>Dias de treino</Small>
              <Seg labels={['2', '3', '4']} value={count - 2} on={(i) => frequency(i + 2)} />
              <Small>Tempo disponível</Small>
              <Seg labels={['Sessão curta', 'Sem limite']} value={short} on={limit} />
              <Small>A versão curta mantém os três primeiros exercícios de cada dia.</Small>
            </Card>
          )}
          {page === 2 && !matches.length && (
            <Small>Sem modelo com essa combinação. Ajuste os filtros ou monte sua ficha do zero.</Small>
          )}
          {(page === 1 ? programs : matches).map((p) => {
            const sets =
              page === 1
                ? p.days
                : Array.from({ length: count }, (_, i) =>
                    p.days[i % p.days.length].slice(0, short ? 30 : 3),
                  )
            return (
              <Card key={p.title}>
                <T color={c.orange} b size={12}>
                  {p.gear} • {p.level}
                </T>
                <T b size={22}>
                  {p.title}
                </T>
                <Small>
                  {sets.length} dias • {p.focus}
                </Small>
                {sets.map((d, i) => (
                  <T key={i} size={14}>
                    {letter(i)} · {d.join(' · ')}
                  </T>
                ))}
                <Button title={'Usar ' + p.title} on={() => load(p.title, sets)} />
              </Card>
            )
          })}
        </>
      )}
      {page === 5 && (
        <Card>
          <T b>Um dia por linha</T>
          <Small>Separe os nomes por vírgula. Exemplo</Small>
          <T>Supino reto, Elevação lateral{'\n'}Remada baixa, Rosca martelo</T>
          <TextInput
            multiline
            accessibilityLabel="Texto da ficha"
            value={raw}
            onChangeText={paste}
            maxLength={12000}
            style={[s.field, { minHeight: 130, textAlignVertical: 'top' }]}
          />
          <Button
            title="Conferir exercícios"
            on={() =>
              load(
                'Ficha importada',
                raw
                  .split(/\r?\n/)
                  .filter((d) => d.trim())
                  .map((d) => d.split(/[,;]/).map((v) => v.trim())),
              )
            }
          />
        </Card>
      )}
      {page === 3 && (
        <>
          <Field label="Nome da ficha" value={name} set={title} />
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {days.map((d, i) => (
              <Tap
                key={i}
                label={'Dia ' + letter(i)}
                on={() => {
                  warn('')
                  select(i)
                  view('')
                }}
              >
                <Card
                  style={{
                    padding: 12,
                    borderColor: i === day ? c.orange : c.border,
                    backgroundColor: i === day ? c.tint : c.base,
                  }}
                >
                  <T b>
                    {letter(i)} · {d.length}
                  </T>
                </Card>
              </Tap>
            ))}
            {days.length < 7 && (
              <Round
                label="Adicionar dia"
                icon="add"
                on={() => {
                  warn('')
                  select(days.length)
                  setPrefs([...prefs, { weekday: 0, fields: {} }])
                  setDays([...days, []])
                  view('')
                }}
              />
            )}
          </View>
          <View style={s.between}>
            <T b size={20}>
              Treino {letter(day)}
            </T>
            {days.length > 1 && (
              <Round
                icon="trash-outline"
                label="Remover dia"
                on={() => {
                  if (note !== 'Toque novamente para remover o dia.')
                    return warn('Toque novamente para remover o dia.')
                  setPrefs(prefs.filter((_, i) => i !== day))
                  setDays(days.filter((_, i) => i !== day))
                  select(0)
                  view('')
                  warn('')
                }}
              />
            )}
          </View>
          <Small>Dia da semana • opcional, sem alterar a sequência</Small>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {weekdays.map((label, n) => (
              <Tap
                key={label}
                label={label}
                on={() => setPrefs(prefs.map((p, i) => (i === day ? { ...p, weekday: n } : p)))}
              >
                <View
                  style={[
                    s.pill,
                    { padding: 10, backgroundColor: prefs[day].weekday === n ? c.tint : c.card },
                  ]}
                >
                  <T color={prefs[day].weekday === n ? c.orange : c.white}>{label}</T>
                </View>
              </Tap>
            ))}
          </View>
          <Small>Metas de exemplo. Ajuste as séries e repetições conforme a sua ficha.</Small>
          {current.map((id, i) => {
            const e = exercise(id)
            return (
              <Card key={id}>
                <View style={s.between}>
                  <View style={{ flex: 1 }}>
                    <T b>
                      {i + 1}. {e.TX_NOME}
                    </T>
                    <Small>{e.TX_GRUPO}</Small>
                  </View>
                  {i > 0 && (
                    <Round
                      icon="arrow-up"
                      label={'Subir ' + e.TX_NOME}
                      on={() => {
                        const d = [...current]
                        d.splice(i, 1)
                        d.splice(i - 1, 0, id)
                        update(d)
                      }}
                    />
                  )}
                  <Round
                    icon="close"
                    label={'Remover ' + e.TX_NOME}
                    on={() => update(current.filter((n) => n !== id))}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      numeric
                      label="Séries"
                      value={values(day, id).sets}
                      set={(text) => change(id, 'sets', text)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      numeric
                      label="Repetições"
                      value={values(day, id).reps}
                      set={(text) => change(id, 'reps', text)}
                    />
                  </View>
                </View>
                {hasDemo(e.TX_NOME) && (
                  <Tap
                    label={'Ver movimento ' + e.TX_NOME}
                    on={() => view(preview === e.TX_NOME ? '' : e.TX_NOME)}
                  >
                    <T b color={c.orange}>
                      {preview === e.TX_NOME ? 'Fechar demonstração' : 'Ver movimento 3D'}
                    </T>
                  </Tap>
                )}
                {preview === e.TX_NOME && <Demo name={preview} />}
              </Card>
            )
          })}
          <Button
            title="Adicionar exercícios"
            icon="add"
            sub
            disabled={current.length >= 30}
            on={() => {
              search('')
              filter('Todos')
              go(4)
            }}
          />
          {!validTargets && (
            <Small>
              Confira todos os dias. Use 1 a 500 repetições e até 200 séries no total por dia.
            </Small>
          )}
          {!valid && (
            <Small>
              Preencha o nome com até 80 caracteres e selecione ao menos um exercício em cada dia.
            </Small>
          )}
          <Button
            title="Salvar ficha"
            disabled={!valid || !validTargets || busy}
            on={async () => {
              wait(true)
              try {
                await save(name.trim(), days, goalsByDay)
              } finally {
                wait(false)
              }
            }}
          />
          <Small>A ficha será salva como nova. A sequência avança quando o treino é sincronizado.</Small>
        </>
      )}
      {page === 4 && (
        <>
          <Field label="Buscar exercício" value={query} set={search} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['Todos', ...new Set(catalog.map((e) => e.TX_GRUPO))].map((g) => (
              <Tap key={g} label={g} on={() => filter(g)}>
                <View style={[s.pill, { backgroundColor: g === group ? c.tint : c.card }]}>
                  <T color={g === group ? c.orange : c.white} size={13}>
                    {g}
                  </T>
                </View>
              </Tap>
            ))}
          </View>
          <Button title={'Concluir • ' + current.length + ' de 30'} on={() => go(3)} />
          {!results.length && <Small>Nenhum exercício encontrado.</Small>}
          {results.map((e) => {
            const checked = current.includes(e.ID)
            return (
              <Item
                key={e.ID}
                title={e.TX_NOME}
                detail={e.TX_GRUPO}
                icon={checked ? 'checkmark-circle' : 'add-circle-outline'}
                on={() => {
                  if (checked) update(current.filter((n) => n !== e.ID))
                  else if (current.length < 30) update([...current, e.ID])
                  else warn('Limite de 30 exercícios por dia.')
                }}
              />
            )
          })}
        </>
      )}
    </Motion>
  )
}
