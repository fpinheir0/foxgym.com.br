import { useEffect, useId, useState } from 'react'
import { Modal, View, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useReducedMotion } from 'react-native-reanimated'
import Svg, { Ellipse, Defs, RadialGradient, Stop, Line, G } from 'react-native-svg'
import { Round, T, Small, s, Seg } from './ui'
import { c } from './theme'

import moveList from './moves.json'
import { pose, preferredAngle } from './pose'
const { PI } = Math
const moves: Record<string, string> = moveList
export const hasDemo = (name: string) => Object.prototype.hasOwnProperty.call(moves, name)
function Frame({ move, phase, angle }: { move: string; phase: number; angle: number }) {
  const key = useId().replace(/[^a-zA-Z0-9]/g, '')
  const bench = move === 'bench',
    solids = pose(move, phase, angle)
  return (
    <Svg
      width="100%"
      viewBox="0 0 360 252"
      style={{ aspectRatio: 360 / 252, alignSelf: 'center' }}
      accessibilityLabel="Modelo articulado"
    >
      <Defs>
        {[
          ['#fafafa', '#979da6', '#434958'],
          ['#ffcf83', c.orange, '#9f3300'],
          ['#647184', '#323947', '#12151b'],
          ['#ffffff', '#969ca7', '#31363c'],
        ].map((colors, i) => (
          <RadialGradient key={i} id={key + 'g' + i} cx="38%" cy="32%" r="70%">
            {colors.map((color, j) => (
              <Stop key={j} offset={j / 2} stopColor={color} />
            ))}
          </RadialGradient>
        ))}
      </Defs>
      {[-2, -1, 0, 1, 2].map((i) => (
        <Line key={i} x1={180 + 40 * i} x2={180 + 78 * i} y1="216" y2="252" stroke="#28282a" />
      ))}
      <Ellipse cx={180} cy={bench ? 217 : 232} rx={bench ? 110 : 74} ry={8} fill="#090909" />
      {solids.map(({ u, v, r, tone }, i) => {
        const dx = v.x - u.x,
          dy = v.y - u.y
        return (
          <G
            key={i}
            transform={
              'translate(' +
              (u.x + v.x) / 2 +
              ' ' +
              (u.y + v.y) / 2 +
              ') rotate(' +
              (Math.atan2(dy, dx) * 180) / PI +
              ')'
            }
          >
            {r < 4.6 && (
              <Line
                x1={-Math.hypot(dx, dy) / 2}
                x2={Math.hypot(dx, dy) / 2}
                y1={0}
                y2={0}
                stroke={['#979da6', c.orange, '#323947', '#969ca7'][tone]}
                strokeWidth={2 * r}
              />
            )}
            <Ellipse rx={Math.hypot(dx, dy) / 2 + r} ry={r} fill={'url(#' + key + 'g' + tone + ')'} />
          </G>
        )
      })}
    </Svg>
  )
}
export function Demo({ name }: { name: string }) {
  const move = moves[name]
  const reduced = useReducedMotion()
  const [playing, play] = useState(!reduced),
    [phase, tick] = useState(0),
    [speed, rate] = useState(1),
    [angle, turn] = useState(preferredAngle(move)),
    [full, expand] = useState(false)
  useEffect(() => {
    if (!playing || !move) return
    let last = Date.now()
    const timer = setInterval(() => {
      const now = Date.now(),
        dt = Math.min(now - last, 120)
      last = now
      tick((p) => (p + ((dt * PI) / 2000) * (speed ? 1 : 0.5)) % (2 * PI))
    }, 50)
    return () => clearInterval(timer)
  }, [playing, speed, move])
  if (!move) return null
  const player = (
    <View
      style={[
        s.stack,
        {
          backgroundColor: c.base,
          padding: 12,
          borderRadius: 16,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        },
      ]}
    >
      <View style={s.between}>
        <T color={c.orange} b size={12}>
          3D • {name}
        </T>
        <Round
          icon={full ? 'contract' : 'expand'}
          label={full ? 'Fechar tela cheia' : 'Tela cheia'}
          on={() => expand(!full)}
        />
      </View>
      <Frame move={move} angle={angle} phase={phase} />
      <View style={s.between}>
        <Round
          active
          icon={playing ? 'pause' : 'play'}
          label={playing ? 'Pausar movimento' : 'Reproduzir movimento'}
          on={() => play(!playing)}
        />
        <Round icon="refresh" label="Reiniciar movimento" on={() => tick(0)} />
        <View style={{ flex: 1, maxWidth: 160 }}>
          <Seg labels={['0,5×', '1×']} value={speed} on={rate} />
        </View>
      </View>
      <Seg labels={['Frente', 'Diagonal', 'Lado']} value={angle} on={turn} />
      <Small>Ilustração em revisão • confirme a execução com um profissional.</Small>
    </View>
  )
  return full ? (
    <Modal visible onRequestClose={() => expand(false)}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          {player}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  ) : (
    player
  )
}
