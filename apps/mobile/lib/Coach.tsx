import { useState, useEffect } from 'react'
import { Small, T, Card, Item, Field, Button, Chart } from './ui'
import { hasDemo } from './TrainingDemo'
import { c } from './theme'
type Exercise = { ID: number; TX_NOME: string; TX_GRUPO: string }
type Result = { ID: number; DH_FIM: string; maxKg: string; reps: number; series: number; volume: string }
export function Coach({
  catalog,
  api,
  open,
  initial,
}: {
  catalog: Exercise[]
  api: (path: string) => Promise<Result[]>
  open: (id: number) => void
  initial?: number
}) {
  const [target, pick] = useState(initial),
    [query, set] = useState(''),
    [rows, list] = useState<Result[]>(),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0)
  const selected = catalog.find((e) => e.ID === target)
  useEffect(() => {
    if (!target) return
    let active = true
    list(undefined)
    fail(false)
    api('exercises/' + target + '/history')
      .then((r) => {
        if (active) list(r)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [target, attempt])
  if (!selected)
    return (
      <>
        <Card>
          <T b size={19}>
            Qual exercício você quer consultar?
          </T>
          <Small>
            Guia por exercício com seu histórico sincronizado e opções do mesmo grupo muscular.
          </Small>
        </Card>
        <Field label="Buscar exercício" value={query} set={set} />
        {catalog
          .filter((e) => e.TX_NOME.toLowerCase().includes(query.toLowerCase()))
          .sort((a, b) => Number(hasDemo(b.TX_NOME)) - Number(hasDemo(a.TX_NOME)))
          .map((e) => (
            <Item
              key={e.ID}
              title={e.TX_NOME}
              detail={hasDemo(e.TX_NOME) ? 'Movimento 3D' : e.TX_GRUPO}
              icon="barbell"
              on={() => pick(e.ID)}
            />
          ))}
      </>
    )
  return (
    <>
      {!initial && (
        <>
          <Button
            sub
            title="Trocar exercício"
            on={() => {
              pick(undefined)
              list(undefined)
            }}
          />
          <T b size={24}>
            {selected.TX_NOME}
          </T>
          <Button
            icon="play-circle"
            title={hasDemo(selected.TX_NOME) ? 'Ver movimento 3D' : 'Ver exercício'}
            on={() => open(selected.ID)}
          />
        </>
      )}
      <Card>
        <T b>Qual foi minha última carga?</T>
        {error ? (
          <Button title="Tentar novamente" sub on={() => retry(attempt + 1)} />
        ) : !rows ? (
          <Small>Consultando treinos…</Small>
        ) : !rows.length ? (
          <Small>Você ainda não sincronizou um treino com este exercício.</Small>
        ) : (
          <>
            <T b size={26} color={c.orange}>
              {Number(rows[0].maxKg)} kg
            </T>
            <Small>
              Maior carga da última sessão • {rows[0].series} séries • {rows[0].reps} repetições no total
            </Small>
            {rows.length > 1 && (
              <>
                <T b>Carga máxima por sessão (kg)</T>
                <Chart
                  data={rows
                    .slice(0, 10)
                    .reverse()
                    .map((r) => Number(r.maxKg))}
                />
              </>
            )}
            {rows.map((r) => (
              <Small key={r.ID}>
                {r.DH_FIM} UTC • {Number(r.maxKg)} kg
              </Small>
            ))}
          </>
        )}
      </Card>
      {!initial && (
        <Card>
          <T b>O aparelho está ocupado?</T>
          <Small>Explore o grupo {selected.TX_GRUPO}. Confirme substituições com seu instrutor.</Small>
          {catalog
            .filter((e) => e.ID !== target && e.TX_GRUPO === selected.TX_GRUPO)
            .map((e) => (
              <Item key={e.ID} title={e.TX_NOME} icon="swap-horizontal" on={() => open(e.ID)} />
            ))}
        </Card>
      )}
    </>
  )
}
