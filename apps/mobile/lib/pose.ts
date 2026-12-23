import { articulated } from './advanced.ts'
const originals = new Set([
  'bench',
  'lateral',
  'front',
  'curl',
  'alternate',
  'squat',
  'calf',
  'shrug',
  'bar',
])
const cameras = new Map<string, { x: number; y: number; scale: number }>()
export function preferredAngle(move: string) {
  if (
    [
      'squat',
      'plank',
      'pushup',
      'lumbar',
      'superman',
      'birddog',
      'romanbench',
      'nordic',
      'ballcurl',
      'hipthrust',
      'inverted',
      'deadbug',
      'bridge',
      'crunch',
      'legraise',
      'reversecrunch',
      'bike',
      'run',
      'walk',
      'burpee',
      'swing',
      'goodmorning',
      'pronecurl',
      'erg',
      'stepup',
      'standingcurl',
      'split',
      'lunge',
      'front',
      'legpress',
      'presscalf',
      'hack',
      'extension',
      'seatedcurl',
      'kickback',
      'skull',
      'inclinecurl',
      'spider',
      'french',
      'wrist',
      'reversewrist',
      'curl',
      'preacher',
      'straightarm',
    ].includes(move)
  )
    return 2
  if (
    [
      'lateral',
      'jack',
      'bandwalk',
      'sidestep',
      'abduction',
      'pecdeck',
      'cross',
      'arnold',
      'pulldown',
      'pullup',
      'hang',
      'yraise',
      'external',
      'internal',
    ].includes(move)
  )
    return 0
  return 1
}
type P = [number, number, number]
type Solid = { a: P; b: P; r: number; tone: number }
const { sin, cos, PI } = Math
// Right-handed joint model. Units are centimetres. The camera rotates about the vertical axis.
function body(move: string, phase: number) {
  const parts: Solid[] = []
  function rod(a: P, b: P, r: number, tone = 0) {
    parts.push({ a, b, r, tone })
  }
  const t = (1 - cos(phase)) / 2,
    bench = move === 'bench',
    squat = move === 'squat'
  const lift = move === 'calf' ? 6 * t : 0
  const knee = 0.06 + (squat ? 0.47 * t : 0),
    thigh = 0.08 + (squat ? 1.29 * t : 0)
  const ky = 8 + lift + 43 * cos(knee),
    kz = 43 * sin(knee)
  const hip = bench ? 52 : ky + 43 * cos(thigh),
    z = bench ? 0 : kz - 43 * sin(thigh)
  const lean = bench ? -PI / 2 : squat ? 0.52 * t : 0
  const spine = (x: number, h: number, front = 0): P => [
    x,
    hip + h * cos(lean) - front * sin(lean),
    z + h * sin(lean) + front * cos(lean),
  ]
  const shoulder = 54 + (move === 'shrug' ? 5 * t : 0)
  if (bench) {
    for (let z = -84; z < 6; z += 6) rod([0, 40, z], [0, 40, z + 6], 6, 3)
    for (const j of [-74, 0]) rod([0, 3, j], [0, 36, j], 4, 3)
  }
  rod(spine(0, -2), spine(0, 17), 13, 2)
  rod(spine(0, 11), spine(0, 41), 13)
  rod(spine(0, 32), spine(0, 50), 15)
  rod(spine(0, 49), spine(0, 66), 6)
  rod(spine(0, 69), spine(0, 77), 9)
  rod(spine(0, 68, 5), spine(0, 72, 6), 6)
  rod(spine(0, 73, 8), spine(0, 73, 9), 2, 2)
  for (const side of [-1, 1]) {
    const x = side * 11
    const kneePoint: P = bench ? [x, 51, 41] : [x, ky, kz]
    const ankle: P = bench ? [x, 8, 45] : [x, 8 + lift, 0]
    rod(spine(x, 1), kneePoint, 8.3, squat ? 1 : 0)
    rod(spine(x, 1), spine(x, 1).map((n, i) => n * 0.6 + kneePoint[i] * 0.4) as P, 9.3, 2)
    rod(kneePoint, ankle, 5.2)
    rod(
      kneePoint,
      [x, (kneePoint[1] + ankle[1]) / 2, (kneePoint[2] + ankle[2]) / 2 - 2],
      6.4,
      move === 'calf' ? 1 : 0,
    )
    rod(ankle, [x + side * 2, 4, ankle[2] + 15], 4.5, 2)
    rod(spine(side * 5, 42, 9), spine(side * 13, 46, 7), 7, bench ? 1 : 0)
    const origin = spine(side * 20, shoulder)
    rod(spine(side * 9, 50), origin, 7, move === 'shrug' ? 1 : 0)
    rod(origin, origin, 8, ['lateral', 'front'].includes(move) ? 1 : 0)
    let elbow: P, hand: P
    const curl = ['curl', 'alternate', 'bar'].includes(move)
    if (bench) {
      const a = -0.31 + 1.45 * t
      elbow = [side * (20 + 31 * cos(a) * 0.8), origin[1] + 31 * sin(a), origin[2] + 31 * cos(a) * 0.6]
      const dx = 43 - Math.abs(elbow[0]),
        dz = -43 - 9 * t - elbow[2]
      hand = [side * 43, elbow[1] + Math.sqrt(29 ** 2 - dx ** 2 - dz ** 2), -43 - 9 * t]
    } else {
      const lateral = move === 'lateral',
        angle = squat ? 1.48 : move === 'front' || lateral ? 0.1 + 1.43 * t : 0.06
      const a = curl ? 0.14 + 2.13 * (move === 'alternate' ? (side < 0 ? 1 - t : t) : t) : angle + 0.08
      const extend = (p: P, len: number, ang: number): P => [
        p[0] + side * len * (lateral ? sin(ang) : 0.045),
        p[1] - len * cos(ang),
        p[2] + len * (lateral ? 0 : sin(ang)),
      ]
      elbow = extend(origin, 31, angle)
      hand = extend(elbow, 29, a)
    }
    rod(origin, elbow, 6, curl ? 1 : 0)
    rod(elbow, hand, 4.6)
    rod(hand, hand, 4.8)
    if (bench || move === 'bar') {
      const width = bench ? 81 : 49
      if (side === 1)
        for (let x = -width; x < width; x += 6)
          rod([x, hand[1], hand[2]], [Math.min(x + 6, width), hand[1], hand[2]], 1.6, 3)
      for (const delta of [0, 5])
        rod(
          [side * (width - 10 + delta), hand[1], hand[2]],
          [side * (width - 8 + delta), hand[1], hand[2]],
          bench ? 11 : 7,
          2,
        )
    } else if (!squat && move !== 'calf') {
      const offset = (d: number): P => [
        hand[0] + (move === 'front' || move === 'alternate' ? d : 0),
        hand[1],
        hand[2] + (move === 'front' || move === 'alternate' ? 0 : d),
      ]
      rod(offset(-11), offset(11), 1.6, 3)
      for (const j of [-1, 1]) rod(offset(j * 8), offset(j * 11), 5.4, 2)
    }
  }
  return parts
}
function scene(move: string, phase: number, angle: number) {
  const yaw = [0, ['incline', 'decline', 'inverted', 'diamond'].includes(move) ? 1.18 : 1, PI / 2][
      angle
    ],
    pitch = angle === 2 ? 0.045 : 0.13
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch)
  function project([x, y, z]: P) {
    const d = x * sy + z * cy
    return { x: x * cy - z * sy, y: d * sp - y * cp, depth: d * cp + y * sp }
  }
  const key = move + ':' + angle
  let camera = cameras.get(key)
  if (!camera) {
    // One fixed frame for the entire cycle avoids zoom and camera drift during the repetition.
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity
    for (let i = 0; i < 32; i++)
      for (const { a, b, r } of articulated(move, (i * PI) / 16))
        for (const v of [a, b]) {
          const p = project(v)
          left = Math.min(left, p.x - r)
          right = Math.max(right, p.x + r)
          top = Math.min(top, p.y - r)
          bottom = Math.max(bottom, p.y + r)
        }
    const scale = Math.min(330 / (right - left), 220 / (bottom - top), 2.28)
    camera = { scale, x: 180 - (scale * (left + right)) / 2, y: 235 - scale * bottom }
    cameras.set(key, camera)
  }
  const { x, y, scale } = camera
  function place(v: P) {
    const p = project(v)
    return { x: x + p.x * scale, y: y + p.y * scale, depth: p.depth }
  }
  return articulated(move, phase)
    .map(({ a, b, r, tone }) => {
      const u = place(a),
        v = place(b)
      return { u, v, r: r * scale, tone, depth: (u.depth + v.depth) / 2 }
    })
    .sort((a, b) => a.depth - b.depth)
}
export function pose(move: string, phase: number, angle: number) {
  if (!originals.has(move)) return scene(move, phase, angle)
  const bench = move === 'bench',
    scale = bench ? 1.46 : 1.2
  const yaw = [0, bench ? 1.15 : 0.8, PI / 2][angle],
    pitch = bench ? 0.24 : 0.09
  function project([x, y, z]: P) {
    const depth = sin(yaw) * x + cos(yaw) * z
    return {
      x: 180 + scale * (cos(yaw) * x - sin(yaw) * z),
      y: (bench ? 214 : 230) - scale * (y * cos(pitch) - depth * sin(pitch)),
      depth: depth * cos(pitch) + y * sin(pitch),
    }
  }
  const solids = body(move, phase)
    .map(({ a, b, r, tone }) => {
      const u = project(a),
        v = project(b)
      return { u, v, r: r * scale, tone, depth: (u.depth + v.depth) / 2 }
    })
    .sort((a, b) => a.depth - b.depth)
  return solids
}
