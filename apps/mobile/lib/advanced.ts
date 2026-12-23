type P = [number, number, number]
type Solid = { a: P; b: P; r: number; tone: number }
const { sin, cos, PI, sqrt, hypot, min, max, abs } = Math
const add = ([x, y, z]: P, [u, v, w]: P): P => [x + u, y + v, z + w]
const sub = ([x, y, z]: P, [u, v, w]: P): P => [x - u, y - v, z - w]
const mul = ([x, y, z]: P, d: number): P => [x * d, y * d, z * d]
const mix = (a: P, b: P, t: number) => add(a, mul(sub(b, a), t))
const unit = (p: P) => mul(p, 1 / (hypot(...p) || 1))
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
// Two bones meeting a fixed handle or foot, bent towards the pole.
function joint(start: P, end: P, pole: P, a = 31, b = 29): P {
  const v = sub(end, start),
    n = unit(v),
    d = max(0.01, hypot(...v))
  const along = (d * d + a * a - b * b) / (2 * d)
  const across = unit(sub(pole, mul(n, dot(pole, n))))
  return add(add(start, mul(n, along)), mul(across, sqrt(max(0, a * a - along * along))))
}
function extend(o: P, angle: number, length: number, lateral = 0): P {
  const sagittal = length * cos(lateral)
  return add(o, [length * sin(lateral), -cos(angle) * sagittal, sin(angle) * sagittal])
}
const ease = (x: number) => 0.5 - 0.5 * cos(PI * min(1, max(0, x)))
export function articulated(m: string, phase: number) {
  const solids: Solid[] = []
  function part(a: P, b: P, r: number, tone = 0) {
    solids.push({ a, b, r, tone })
  }
  function pipe(a: P, b: P, r = 1.7, tone = 3) {
    const n = Math.ceil(hypot(...sub(a, b)) / max(15, 4 * r))
    for (let i = 0; i < n; i++) part(mix(a, b, i / n), mix(a, b, (i + 1) / n), r, tone)
  }
  function ball(p: P, r: number, tone = 2) {
    part(p, p, r, tone)
  }
  function seat(y: number, z: number, width = 48) {
    pipe([0, y, z - width / 2], [0, y, z + width / 2], 5, 2)
    pipe([0, 0, z], [0, y, z], 3)
  }
  function bar(y: number, z: number, width = 72, weight = 12) {
    pipe([-width, y, z], [width, y, z])
    for (const s of [-1, 1]) {
      const x = s * (width - 7)
      part([x - 1, y, z], [x + 1, y, z], weight, 2)
      ball([x + s * 3, y, z], 3, 3)
    }
  }
  function dumb(p: P, rotation = 0) {
    const edge = (k: number) => add(p, [cos(rotation) * k, 0, sin(rotation) * k])
    pipe(edge(-10), edge(10))
    for (const s of [-1, 1]) part(edge(8 * s), edge(11 * s), 5.5, 2)
  }
  const t = (1 - cos(phase)) / 2,
    w = sin(phase),
    q = cos(phase)
  const is = (...k: string[]) => k.includes(m)
  const pressing = is('incline', 'decline', 'inclinefly', 'fly', 'closebench', 'skull')
  const seated = is(
    'pecdeck',
    'lowrow',
    'pulldown',
    'arnold',
    'concentration',
    'preacher',
    'inclinecurl',
    'wrist',
    'reversewrist',
    'pronation',
    'supination',
    'extension',
    'seatedcurl',
    'seatedcalf',
  )
  const absFloor = is('reversecrunch', 'cyclecrunch', 'crunch', 'legraise', 'deadbug')
  const faceDown = is('pushup', 'diamond', 'plank')
  const bent = is('stiff', 'romanian', 'goodmorning', 'swing', 'deadlift')
  const squat = is('frontsquat', 'goblet', 'sumo', 'thruster')
  const walking = is('run', 'walk', 'farmer')
  const triceps = is(
    'ropepush',
    'pressdown',
    'kickback',
    'skull',
    'french',
    'dip',
    'closebench',
    'diamond',
  )
  const curl = is('concentration', 'preacher', 'inclinecurl', 'cablecurl', 'spider', 'reversecurl')
  const wrist = is('wrist', 'reversewrist', 'pronation', 'supination')
  const upperback = is(
    'row',
    'onerow',
    'tbar',
    'lowrow',
    'pulldown',
    'pullup',
    'straightarm',
    'inverted',
    'retract',
    'hang',
  )
  const shrug = is('barshrug', 'cableshrug')
  const shoulder = is(
    'military',
    'arnold',
    'reversefly',
    'facepull',
    'external',
    'internal',
    'yraise',
    'thruster',
  )
  const calf = is('seatedcalf', 'singlecalf', 'presscalf', 'smithcalf')
  const hamstrings = is(
    'pronecurl',
    'seatedcurl',
    'standingcurl',
    'nordic',
    'ballcurl',
    'stiff',
    'romanian',
  )
  const hipWork = is('hipthrust', 'bridge', 'abduction', 'hipextension', 'bandwalk', 'swing')
  const quads =
    squat ||
    is(
      'split',
      'extension',
      'legpress',
      'hack',
      'lunge',
      'sidestep',
      'stepup',
      'deadlift',
      'bike',
      'elliptical',
      'erg',
      'run',
      'walk',
      'jack',
      'jump',
      'burpee',
    )
  const core = absFloor || is('sideplank', 'plank', 'pallof', 'birddog')
  const lumbar = is('lumbar', 'romanbench', 'goodmorning', 'superman')
  let hip: P = [0, 94, 0],
    lean = 0,
    roll = 0,
    twist = 0
  const legAngle = squat ? 1.29 * t : bent ? (is('deadlift') ? 0.99 : is('swing') ? 0.68 : 0.18) * t : 0
  const shin = squat ? 0.52 * t : is('deadlift') ? 0.44 * t : bent ? 0.1 * t : 0
  const rest = 8 + 43 * cos(shin) + 43 * cos(legAngle)
  const incline = is('incline', 'inclinefly') ? 0.55 : is('decline') ? -0.28 : 0
  if (pressing) {
    hip = [0, is('decline') ? 70 : 52, 0]
    lean = -PI / 2 + incline
    const end: P = [0, hip[1] - 12 + 83 * sin(incline), -83 * cos(incline)]
    pipe([0, hip[1] - 12, 6], end, 6, 2)
    for (const p of [end, [0, hip[1] - 12, 0] as P]) pipe(p, [0, 0, p[2]], 3)
  } else if (seated) {
    hip = [0, 52, 0]
    if (!is('lowrow')) seat(40, 8)
    if (is('inclinecurl')) {
      lean = -0.57
      pipe([0, 40, -12], [0, 105, -49], 5, 2)
    }
    if (is('preacher', 'concentration') || wrist) lean = is('concentration') ? 0.55 : wrist ? 0.66 : 0.22
    if (is('lowrow')) {
      hip = [0, 40, 0]
      lean = 0.18 - 0.28 * t
      seat(28, 0)
    }
    if (is('pulldown')) lean = -0.15 * t
  } else if (squat || bent) {
    hip = [0, rest, 43 * (sin(shin) - sin(legAngle))]
    lean = (bent ? (is('deadlift') ? 1.04 : is('stiff') ? 1.32 : 1.13) : is('sumo') ? 0.28 : 0.38) * t
  } else if (faceDown || is('inverted')) {
    const inverted = is('inverted')
    const angle = inverted ? 0.21 + 0.22 * t : is('plank') ? 0.185 + 0.003 * w : 0.31 - 0.255 * t
    hip = [0, 10 + 86 * sin(angle), -86 + 86 * cos(angle)]
    lean = PI / 2 - angle
    roll = inverted ? PI : 0
  } else if (absFloor) {
    const a = is('crunch') ? 0.45 * t : is('cyclecrunch') ? 0.31 : is('reversecrunch') ? -0.16 * t : 0
    hip = [0, 14 + max(0, -a * 59), 0]
    lean = -PI / 2 + a
    if (is('cyclecrunch')) twist = 0.55 * q
  } else if (is('row', 'onerow', 'tbar', 'reversefly', 'kickback', 'spider', 'straightarm')) {
    lean = is('straightarm') ? 0.36 : is('onerow', 'kickback') ? 1.25 : is('spider') ? 0.89 : 1
    hip = [0, 88, -10]
    if (is('spider')) pipe([0, 78, 2], [0, 115, 47], 6, 2)
    if (is('onerow', 'kickback')) seat(45, 26, 98)
  } else if (is('pullup', 'hang')) {
    hip = [0, 109 + (is('hang') ? 0.6 * w : 43 * t), 0]
    pipe([-65, 220, 9], [65, 220, 9], 2.2)
  } else if (is('dip')) {
    hip = [0, 126 - 29 * t, 0]
    lean = 0.14 + 0.18 * t
  } else if (is('sideplank')) {
    hip = [0, 39 + 0.45 * w, 0]
    lean = 1.27
    roll = PI / 2
  } else if (is('split', 'lunge')) {
    hip = [0, 83 - 31 * t, 0]
    lean = 0.11 * t
    if (is('split')) seat(35, -60, 28)
  } else if (is('legpress', 'presscalf')) {
    hip = [0, 43, 0]
    lean = -0.78
    seat(31, 3)
    pipe([0, 34, -10], [0, 85, -61], 5, 2)
    pipe([0, 39, 28], [0, 110, 99], 3)
  } else if (is('hack')) {
    hip = [0, 84 - 29 * t, -21 + 29 * t]
    lean = -0.76
    pipe([0, 41, 8], [0, 163, -114], 4)
  } else if (is('pronecurl')) {
    hip = [0, 59, 0]
    lean = PI / 2
    seat(43, 16, 127)
  } else if (is('nordic')) {
    lean = 1.07 * t
    hip = [0, 8 + 43 * cos(lean), 43 * sin(lean)]
    pipe([-25, 15, -42], [25, 15, -42], 4, 2)
  } else if (is('ballcurl', 'bridge', 'hipthrust')) {
    const ballMove = is('ballcurl')
    hip = [0, ballMove ? 35 + 18 * t : is('bridge') ? 14 + 25 * t : 23 + 29 * t, 0]
    lean = -PI / 2 + Math.asin(((is('hipthrust') ? 52 : 14) - hip[1]) / 55)
    if (is('hipthrust')) {
      seat(39, -52, 33)
      bar(hip[1] + 11, 4)
    }
  } else if (is('sidestep', 'bandwalk')) {
    hip = is('sidestep') ? [34 * t, 83 - 24 * t, 0] : [15 * sin(phase), 82, -8]
  } else if (is('stepup')) {
    hip = [0, 94 + 30 * t, 32 * t]
    lean = 0.24 * sin(t * PI)
    seat(27, 38, 36)
  } else if (is('singlecalf', 'smithcalf')) {
    hip = [0, 94 + 6 * t, 0]
    if (is('smithcalf')) for (const s of [-1, 1]) pipe([s * 55, 0, -7], [s * 55, 186, -7])
  } else if (is('lumbar', 'superman')) {
    hip = [0, 16, 0]
    lean = 1.56 - 0.3 * t
  } else if (is('romanbench')) {
    hip = [0, 74, 0]
    lean = 0.8 + 1.1 * t
    pipe([0, 0, -70], [0, 65, 0], 6, 2)
  } else if (is('birddog')) {
    hip = [0, 51, 0]
    lean = 1.33
  } else if (is('jack', 'jump')) {
    hip = [0, 94 + (is('jump') ? 10 * t : 9 * sin(t * PI) - 6 * t), 0]
  } else if (is('erg')) {
    hip = [0, 38, 34 - 48 * t]
    lean = 0.49 - 0.74 * t
    pipe([0, 23, -38], [0, 23, 110], 3)
    ball([0, 34, 113], 16)
    pipe([-15, 26, hip[2]], [15, 26, hip[2]], 4)
  } else if (walking) {
    hip = [0, 94 + (is('run') ? 7 : 2) * sin(phase) ** 2, 0]
    lean = is('run') ? 0.18 : 0.045
    if (!is('farmer')) {
      pipe([0, 0, -72], [0, 0, 78], 4, 2)
      pipe([0, 0, 76], [0, 118, 68], 3)
      pipe([-22, 118, 68], [22, 118, 68], 5, 2)
    }
  } else if (is('bike', 'elliptical')) {
    const bike = is('bike')
    hip = [0, bike ? 98 : 104 + 3 * sin(phase) ** 2, 0]
    lean = bike ? 0.52 : 0.1
    if (bike) {
      seat(86, 0, 22)
      ball([0, 37, 15], 19)
      pipe([0, 34, 15], [0, 140, 69], 3)
      pipe([-28, 140, 69], [28, 140, 69])
    } else {
      pipe([0, 0, -65], [0, 0, 74], 3)
      ball([0, 24, -56], 19)
    }
  } else if (is('burpee')) {
    const down = ease(t / 0.44),
      out = ease((t - 0.44) / 0.4)
    hip = [0, 94 + 13 * max(0, 1 - t * 7) - 52 * down + 2 * out, -15 * down + 20 * out]
    lean = 1.21 * down + 0.08 * out
  }
  const axis: P = [0, cos(lean), sin(lean)]
  const lateral: P = [cos(roll + twist), sin(lean) * sin(roll + twist), -cos(lean) * sin(roll + twist)]
  const front: P = [sin(roll + twist), -sin(lean) * cos(roll + twist), cos(lean) * cos(roll + twist)]
  function spine(x: number, y: number, z = 0): P {
    return add(hip, add(mul(axis, y), add(mul(lateral, x), mul(front, z))))
  }
  const chest = (pressing && !triceps) || is('pushup', 'pecdeck', 'cross')
  part(spine(0, -2), spine(0, 15), 13, hipWork ? 1 : 2)
  part(spine(0, 10), spine(0, 39), 13, core ? 1 : 0)
  part(spine(0, 30), spine(0, 49), 15, upperback ? 1 : 0)
  if (lumbar) part(spine(0, 9, -10), spine(0, 33, -10), 6, 1)
  part(spine(0, 49), spine(0, 67), 6)
  part(spine(0, 69), spine(0, 77), 9)
  part(spine(0, 68, 5), spine(0, 72, 6), 6)
  ball(spine(0, 73, 9), 2, 2)
  if (is('jump')) {
    const p = (a: number): P => [35 * cos(a), 90 + hip[1] - 94 + 97 * sin(a) * q, 97 * sin(a) * w]
    for (let j = 0; j < 24; j++) pipe(p((j * PI) / 24), p(((j + 1) * PI) / 24), 0.95, 1)
  }
  for (const side of [-1, 1]) {
    const x = side * 11,
      leg = spine(x, 0)
    let knee: P, foot: P, toe: P | undefined
    const u = (1 + side * q) / 2
    if (pressing || seated) {
      knee = [x, hip[1], 43]
      foot = [x, 8, 45]
      if (is('decline')) {
        knee = [x, 88, 39]
        foot = [x, 48, 55]
        pipe([-23, 52, 55], [23, 52, 55], 4, 2)
      }
      if (is('lowrow')) {
        foot = [x, 34, 82]
        knee = joint(leg, foot, [0, 1, 0], 43, 43)
        pipe([x, 22, 90], [x, 45, 90], 3)
      }
      if (is('extension', 'seatedcurl')) {
        foot = extend(knee, 0.05 + 1.46 * (is('extension') ? t : 1 - t), 43)
        pipe(knee, foot, 2, 2)
        ball(foot, 7, 2)
      }
      if (is('seatedcalf')) {
        foot = [x, 8 + 6 * t, 43]
        knee = [x, 51 + 6 * t, 43]
        if (side === 1) bar(knee[1] + 10, 40, 42, 8)
      }
      if (is('concentration')) {
        knee = [side * 32, 51, 37]
        foot = [side * 33, 8, 40]
      }
    } else if (faceDown || is('inverted', 'sideplank')) {
      foot = [leg[0], is('sideplank') ? 14 + side * 9 : 10, is('sideplank') ? -77 : -86]
      knee = mix(leg, foot, 0.5)
      toe = add(foot, [0, is('inverted') ? 14 : -6, -7])
    } else if (absFloor) {
      if (is('legraise')) {
        knee = extend(leg, 1.64 + 1.4 * t, 43)
        foot = extend(knee, 1.64 + 1.4 * t, 43)
      } else if (is('deadbug', 'cyclecrunch')) {
        const k = is('cyclecrunch') ? u : side > 0 ? t : 0
        knee = extend(leg, 3.16 - 1.32 * k, 43)
        foot = extend(knee, 1.56 + 0.16 * k, 43)
      } else if (is('reversecrunch')) {
        knee = extend(leg, 2.8 + 1.05 * t, 43)
        foot = extend(knee, 1.52 + 1.05 * t, 43)
      } else {
        foot = [x, 7, 64]
        knee = joint(leg, foot, [0, 1, 0], 43, 43)
      }
      toe = add(foot, [0, 12, 5])
    } else if (is('pullup', 'hang', 'dip')) {
      knee = extend(leg, -0.13, 43)
      foot = extend(knee, is('hang') ? -0.14 : -1.09, 43)
    } else if (is('split', 'lunge')) {
      foot = side === 1 ? [x, 8, 39] : [x, is('split') ? 43 : 16, -54]
      knee = joint(leg, foot, [0, -0.1, 1], 43, 43)
      if (side < 0) toe = add(foot, [0, -10, 7])
    } else if (is('legpress', 'presscalf')) {
      const d = is('legpress') ? 55 + 30 * t : 83
      foot = [x, 43 + d * 0.707, d * 0.707]
      knee = joint(leg, foot, [0, 1, -1], 43, 43)
      toe = add(foot, [0, 12, -8 + (is('presscalf') ? 9 * t : 0)])
      const plate = mix(foot, toe, 0.6)
      pipe(add(plate, [0, -12, 18]), add(plate, [0, 19, -13]), 4, 2)
    } else if (is('pronecurl')) {
      knee = extend(leg, -1.57, 43)
      foot = extend(knee, -1.57 - 1.92 * t, 43)
      ball(foot, 6, 2)
    } else if (is('standingcurl') && side === 1) {
      knee = extend(leg, -0.04, 43)
      foot = extend(knee, -0.05 - 1.82 * t, 43)
      ball(foot, 6, 2)
    } else if (is('nordic', 'birddog')) {
      const a = is('birddog') && side === 1 ? t : 0
      knee = is('nordic') ? [x, 8, 0] : extend(leg, -1.57 * a, 43)
      foot = extend(knee, -PI / 2, 43)
      toe = add(foot, [0, -4, -12])
    } else if (is('ballcurl')) {
      foot = [x, 52, 83 - 38 * t]
      knee = joint(leg, foot, [0, 1, 0], 43, 43)
      if (side === 1) ball([0, 23, foot[2]], 24, 3)
      toe = add(foot, [0, 14, 3])
    } else if (is('bridge', 'hipthrust')) {
      foot = [x, 8, is('bridge') ? 62 : 49]
      knee = joint(leg, foot, [0, 1, 0], 43, 43)
      if (is('bridge') && side < 0) {
        knee = extend(leg, 2.42 + 0.35 * t, 43)
        foot = extend(knee, 2.42 + 0.35 * t, 43)
      }
    } else if (is('abduction', 'hipextension') && side === 1) {
      const a = is('abduction') ? 0 : -0.52 * t,
        b = is('abduction') ? 0.66 * t : 0
      knee = extend(leg, a, 43, b)
      foot = extend(knee, a, 43, b)
    } else if (is('sidestep', 'bandwalk')) {
      const d = is('sidestep') ? 51 : 22 + 13 * abs(w)
      foot = [side * d + (is('bandwalk') ? 15 * w : 0), 8, 0]
      knee = joint(leg, foot, [0.28 * side, 0, 1], 43, 43)
      if (is('bandwalk') && side === 1) pipe([-d + 15 * w, 18, 0], [d + 15 * w, 18, 0], 2, 1)
    } else if (is('stepup')) {
      foot = side === 1 ? [x, 39, 38] : [x, 8 + 31 * t, -5 + 31 * t]
      knee = joint(leg, foot, [0, 0, 1], 43, 43)
    } else if (is('singlecalf') && side < 0) {
      knee = extend(leg, 0.23, 43)
      foot = extend(knee, -1.25, 43)
    } else if (is('lumbar', 'superman', 'romanbench')) {
      const a = is('romanbench') ? -0.8 : -1.56 - (is('superman') ? 0.23 * t : 0)
      knee = extend(leg, a, 43)
      foot = extend(knee, a, 43)
      toe = add(foot, [0, -6, -11])
    } else if (is('jack')) {
      knee = extend(leg, 0, 43, side * 0.38 * t)
      foot = extend(knee, 0, 43, side * 0.38 * t)
    } else if (walking) {
      const run = is('run'),
        s = side * w
      knee = extend(leg, (run ? 0.72 : 0.41) * s + (run ? 0.32 : 0.1), 43)
      foot = extend(
        knee,
        (run ? 0.6 : 0.32) * s - (run ? 0.58 : 0.14) - (run ? 0.62 : 0.21) * max(0, -side * q),
        43,
      )
    } else if (is('erg')) {
      foot = [x, 22, 69]
      knee = joint(leg, foot, [0, 1, 0], 43, 43)
    } else if (is('bike', 'elliptical')) {
      foot = is('bike')
        ? [x, 37 + side * 18 * w, 15 + side * 18 * q]
        : [x, 26 + side * 8 * w, side * 34 * q]
      knee = joint(leg, foot, [0, 0, 1], 43, 43)
      if (is('bike')) pipe([x, 37, 15], foot, 2)
      else pipe(add(foot, [0, -6, -17]), add(foot, [0, -6, 20]), 3, 2)
    } else if (is('burpee')) {
      foot = [x, 8 + 13 * max(0, 1 - t * 7), -74 * ease((t - 0.44) / 0.4)]
      knee = joint(leg, foot, [0, 0, 1], 43, 43)
    } else if (squat || bent) {
      const spread = is('sumo') ? 18 : is('goblet') ? 7 : 2
      knee = [x + side * spread * 0.69, 8 + 43 * cos(shin), 43 * sin(shin)]
      foot = [x + side * spread, 8, 0]
    } else {
      foot = [x, 8 + (calf ? 6 * t : 0) + (is('jump') ? 10 * t : 0), is('hack') ? 18 : 0]
      if (is('onerow', 'kickback') && side < 0) {
        knee = [x, 51, -1]
        foot = [x, 49, -43]
      } else knee = joint(leg, foot, [0, 0, 1], 43, 43)
    }
    if (!toe) toe = add(foot, [2 * side, calf ? -4 - 6 * t : -4, 15])
    part(leg, knee, 8.5, quads || hamstrings ? 1 : 0)
    part(leg, mix(leg, knee, 0.4), 9.2, hipWork ? 1 : 2)
    part(knee, foot, 5)
    part(knee, mix(knee, foot, 0.54), 6.2, calf ? 1 : 0)
    part(foot, toe, 4.3, 2)
    const origin = spine(20 * side, 54 + (shrug ? 5 * t : 0), is('retract') ? 3 - 7 * t : 0)
    part(spine(side * 5, 42, 9), spine(side * 13, 46, 7), 7, chest ? 1 : 0)
    part(spine(side * 8, 50), origin, 7, shrug ? 1 : 0)
    ball(origin, 7.7, shoulder ? 1 : 0)
    let elbow = extend(origin, 0.04, 31, 0.045 * side),
      hand = extend(elbow, 0.11, 29, 0.045 * side)
    const reach = (p: P, pole: P = [side * 0.25, -1, -0.3]) => {
      hand = p
      elbow = joint(origin, hand, pole)
    }
    const arms = (a: number, b: number, l = 0, k = l) => {
      elbow = extend(origin, a, 31, side * l)
      hand = extend(elbow, b, 29, side * k)
    }
    const bothBar = (width = 72, r = 12) => {
      if (side === 1) bar(hand[1], hand[2], width, r)
    }
    if (pressing) {
      if (is('fly', 'inclinefly')) {
        arms(PI, PI, 1.43 - 1.63 * t, 1.06 - 1.5 * t)
        dumb(hand, PI / 2)
      } else if (is('skull')) {
        arms(PI + 0.11, PI + 1.52 - 1.42 * t)
        bothBar(43, 7)
      } else {
        const close = is('closebench')
        reach(
          [side * (close ? 19 : 39), origin[1] + 20 + 35 * t, origin[2] + 15 - 14 * t],
          [side * (close ? 0.22 : 1), -0.24, 0.72],
        )
        bothBar()
      }
    } else if (is('pushup', 'diamond')) {
      reach([side * (is('diamond') ? 5 : 31), 5, 51], [side * (is('diamond') ? 0.45 : 1), 0.5, -0.9])
    } else if (is('cross', 'pecdeck', 'reversefly', 'yraise')) {
      const reverse = is('reversefly', 'yraise')
      if (reverse) {
        if (is('yraise')) {
          arms(1.42 + 1.46 * t, 1.46 + 1.48 * t, 0.14 + 0.52 * t)
          dumb(hand, 1)
        } else {
          arms(0.05, 0.18, 0.12 + 1.38 * t, -0.32 + 1.62 * t)
          dumb(hand, PI / 2)
        }
      } else {
        const a = 1.56 - (is('cross') ? 0.43 : 0)
        arms(a, a, 1.52 - 1.72 * t, 1.12 - 1.62 * t)
        if (is('cross')) pipe(hand, [side * 112, 193, -25], 0.9)
        else {
          pipe(hand, add(hand, [0, 55, 0]), 2, 2)
          pipe(add(hand, [0, 55, 0]), [side * 18, 162, -2], 1.8)
        }
      }
    } else if (is('row', 'onerow', 'tbar', 'lowrow', 'retract')) {
      if (is('lowrow', 'retract')) {
        const h = is('lowrow') ? t : 0.24 * t
        reach([side * 13, origin[1] - 5 - 13 * h, origin[2] + 58 - 39 * h], [side * 0.2, -0.7, -1])
        pipe(hand, [0, is('lowrow') ? 38 : 142, 116], 0.9)
      } else if (is('onerow') && side < 0) reach([-12, 53, 55], [side, 0, 0])
      else {
        const a = origin[1] - 58 + 33 * t,
          z = origin[2] - 4 - 17 * t
        reach([side * (is('tbar') ? 9 : 26), a, z], [side * 0.25, 0.2, -1])
        if (is('row')) bothBar()
        else if (is('tbar')) {
          if (side > 0) {
            pipe([0, 3, -98], [0, a, z + 16], 2.1)
            ball([0, a, z + 12], 13, 2)
            pipe([-13, a, z], [13, a, z])
          }
        } else dumb(hand, PI / 2)
      }
    } else if (is('pulldown', 'pullup', 'hang')) {
      if (is('pulldown')) {
        reach([side * 42, origin[1] + 54 - 57 * t, origin[2] + 8 + 11 * t], [side, -0.5, -0.6])
        if (side === 1) {
          pipe([-55, hand[1], hand[2]], [55, hand[1], hand[2]], 2)
          pipe([0, hand[1], hand[2]], [0, 200, 10], 1)
          pipe([-20, 69, 30], [20, 69, 30], 4, 2)
        }
      } else reach([side * 36, 220, 9], [side, -0.3, -0.51])
    } else if (is('straightarm')) {
      arms(2.24 - 2.65 * t, 2.45 - 2.65 * t)
      if (side > 0) {
        pipe([-30, hand[1], hand[2]], [30, hand[1], hand[2]], 1.6)
        pipe([0, hand[1], hand[2]], [0, 202, 88], 1)
      }
    } else if (is('inverted')) {
      reach([side * 27, 80, 48], [side, -0.5, -1])
      if (side > 0) pipe([-57, 80, 48], [57, 80, 48], 2)
    } else if (is('military', 'arnold', 'thruster')) {
      const v = is('thruster') ? 1 - ease(t / 0.5) : t
      const a = is('arnold')
      reach(
        [
          side * (a ? 12 + 13 * v : 34 - 5 * v),
          origin[1] + 7 + 50 * v,
          origin[2] + (a ? 26 : 19) * (1 - v) + 3,
        ],
        [side * (a ? 0.05 + v : 1), -1, a ? 1 - v : 0.12],
      )
      if (is('military')) bothBar()
      else dumb(hand, a ? PI * (1 - v) : 0.05)
    } else if (is('facepull')) {
      reach([side * (11 + 19 * t), 155 + 11 * t, 56 - 52 * t], [side, -0.25, -0.2])
      pipe(hand, [0, 170, 115], 1)
    } else if (is('external', 'internal')) {
      if (side === 1) {
        const a = is('external') ? -1.06 + 2.09 * t : 1.06 - 2.09 * t
        elbow = add(origin, [3, -30, 0])
        hand = add(elbow, [29 * sin(a), 0, 29 * cos(a)])
        pipe(hand, [is('external') ? -88 : 97, 117, 26], 1)
      }
    } else if (curl) {
      if (is('concentration') && side < 0) reach([-32, 57, 37])
      else {
        const a = is('preacher') ? 0.76 : is('inclinecurl') ? -0.21 : is('concentration') ? 0.06 : 0
        arms(
          a,
          a + 0.18 + (is('preacher') ? 1.78 : 2.12) * t,
          is('concentration') ? -0.38 : 0,
          is('concentration') ? -0.28 : 0,
        )
        if (is('preacher')) {
          pipe([side * 19, 85, 37], [side * 19, 57, 62], 7, 2)
          bothBar(44, 8)
        } else if (is('cablecurl')) {
          pipe(hand, [0, 5, 53], 1)
          bothBar(34, 2)
        } else if (is('reversecurl')) {
          bothBar(46, 8)
          part(hand, add(hand, [0, -4, 4]), 3, 2)
        } else dumb(hand)
      }
    } else if (is('ropepush', 'pressdown')) {
      arms(0.08, 1.67 - 1.55 * t, 0, is('ropepush') ? -0.36 + 0.57 * t : 0)
      if (is('ropepush')) pipe(hand, [0, hand[1] + 27, hand[2]], 1.7, 2)
      if (side > 0) {
        if (is('pressdown')) pipe([-30, hand[1], hand[2]], [30, hand[1], hand[2]])
        pipe([0, hand[1] + (is('ropepush') ? 27 : 0), hand[2]], [0, 207, 50], 1)
      }
    } else if (is('french')) {
      arms(3.09, 4.95 - 1.76 * t, -0.24, -0.33)
      if (side > 0) {
        ball([0, hand[1] + 4, hand[2]], 8, 2)
        ball([0, hand[1] - 13, hand[2]], 8, 2)
        pipe([0, hand[1] + 4, hand[2]], [0, hand[1] - 13, hand[2]])
      }
    } else if (is('kickback')) {
      if (side < 0) reach([-12, 53, 55], [side, 0, 0])
      else {
        arms(-1.34, 0.12 - 1.43 * t)
        dumb(hand)
      }
    } else if (is('dip')) {
      reach([side * 25, 122, 0], [side * 0.25, 0, -1])
      pipe([side * 25, 122, -30], [side * 25, 122, 32], 2.7)
      pipe([side * 25, 0, -25], [side * 25, 122, -25], 3)
    } else if (wrist) {
      if (side === 1) {
        elbow = [19, 64, 40]
        const pivot: P = [19, 64, 63]
        const rotate = is('pronation', 'supination')
        const a = (is('reversewrist') ? -1 : 1) * (-0.74 + 1.47 * t)
        hand = add(pivot, [0, rotate ? 0 : 6 * sin(a), rotate ? 6 : 6 * cos(a)])
        const b = rotate ? (is('pronation') ? 1 : -1) * PI * t : 0
        const edge = (d: number) => add(hand, [cos(b) * d, sin(b) * d, 0])
        pipe(edge(-12), edge(12))
        ball(edge(-10), 4)
        ball(edge(10), 6)
        ball(edge(10), 2, 1)
      } else reach([-21, 58, 40])
    } else if (is('farmer')) {
      arms(0.11 * side * q, 0.13 * side * q, 0.12)
      dumb(hand, PI / 2)
    } else if (is('plank', 'sideplank')) {
      if (is('sideplank') && side > 0) arms(PI, PI)
      else {
        elbow = [origin[0], 5, origin[2]]
        hand = add(elbow, [0, 0, 29])
      }
    } else if (absFloor) {
      if (is('deadbug')) {
        arms(PI + (side < 0 ? 1.46 * t : 0), PI + (side < 0 ? 1.46 * t : 0))
      } else if (is('cyclecrunch', 'crunch')) reach(spine(side * 8, 70, -3), [side, 0.28, 0.2])
      else reach([side * 23, 6, 5], [side, -1, 0])
    } else if (is('pallof')) {
      reach([side * 3, 144, 18 + 38 * t], [side, -1, -0.2])
      if (side === 1) pipe(hand, [114, 144, 0], 1.2, 1)
    } else if (is('frontsquat', 'goblet', 'sumo', 'goodmorning', 'smithcalf', 'hack')) {
      if (is('goblet')) {
        reach(spine(side * 6, 41, 21))
        if (side === 1) ball(spine(0, 40, 24), 9, 2)
      } else if (is('sumo')) {
        arms(0.04, 0.15, -0.16)
        if (side > 0) ball([0, hand[1] - 6, hand[2]], 10, 2)
      } else {
        reach(spine(side * 34, 55, is('frontsquat') ? 12 : -7), [
          side,
          -0.4,
          is('frontsquat') ? 1 : -0.3,
        ])
        if (is('hack')) part(origin, spine(side * 20, 60, 2), 8, 2)
        else bothBar()
      }
    } else if (is('legpress', 'presscalf', 'hipthrust', 'bridge', 'ballcurl')) {
      reach(
        is('hipthrust')
          ? [side * 25, hip[1] + 11, 4]
          : [side * 23, is('bridge', 'ballcurl') ? 6 : 34, is('legpress', 'presscalf') ? -12 : 0],
        [side, -1, 0],
      )
    } else if (is('pronecurl')) {
      arms(0.39, 1.87)
    } else if (is('lumbar')) {
      arms(-1.45, -1.55, 0.1)
    } else if (is('nordic', 'romanbench', 'crunch')) reach(spine(-side * 8, 44, 15), [side, -1, 0])
    else if (is('birddog', 'superman')) {
      const a = is('superman') ? 1.6 + 0.31 * t : side < 0 ? 1.59 * t : 0
      arms(a, a)
    } else if (is('swing')) {
      const a = 1.65 - 2.26 * t
      arms(a, a, -0.22)
      if (side > 0) {
        const p: P = [0, hand[1] - 12 * cos(a), hand[2] + 12 * sin(a)]
        ball(p, 10, 2)
        pipe(hand, p, 2)
      }
    } else if (is('deadlift', 'stiff', 'romanian', 'barshrug', 'cableshrug')) {
      const a = is('deadlift') ? 0.24 - 0.39 * t : is('barshrug', 'cableshrug') ? 0.19 : 0.25 - 0.52 * t
      arms(a, a + 0.05, 0.067)
      if (is('cableshrug')) pipe(hand, [side * 39, 4, 24], 1)
      else bothBar(74, is('deadlift') ? 18 : 12)
    } else if (is('jack')) {
      const a = 0.1 + 2.81 * t
      elbow = add(origin, [side * 31 * sin(a), -31 * cos(a), 0])
      hand = add(elbow, [side * 29 * sin(a + 0.27), -29 * cos(a + 0.27), 0])
    } else if (is('burpee')) {
      const a = (1 - ease(t / 0.44)) * PI
      arms(a, a)
      if (t > 0.3) reach(mix(hand, [side * 26, 5, 56], ease((t - 0.3) / 0.14)), [side, -0.1, -1])
    } else if (is('erg')) {
      reach([side * 21, 79, origin[2] + 58 - 41 * t], [side * 0.1, -0.4, -1])
      if (side > 0) {
        pipe([-25, 79, hand[2]], [25, 79, hand[2]])
        pipe([0, 79, hand[2]], [0, 40, 109], 1)
      }
    } else if (is('run', 'walk')) {
      const a = -(is('run') ? 0.78 : 0.49) * side * w
      arms(a - 0.31, a + (is('run') ? 1.22 : 0.55))
    } else if (is('bike')) reach([side * 24, 140, 69])
    else if (is('elliptical')) {
      reach([side * 28, 145, 38 - side * 22 * q])
      pipe([side * 28, 19, 21], add(hand, [0, 19, 0]), 2.5, 2)
    } else if (is('jump')) reach([side * 35, 90 + hip[1] - 94, 0], [side, 0, -1])
    else if (is('sidestep', 'bandwalk')) reach(spine(side * 4, 36, 25))
    else if (is('stepup', 'lunge', 'split')) arms(-side * 0.49 * t, 0.36 - side * 0.49 * t)
    else if (is('abduction', 'hipextension', 'standingcurl', 'singlecalf')) {
      if (side < 0) {
        reach([-21, 123, 48])
        pipe([-21, 0, 48], [-21, 140, 48], 2)
      }
    }
    part(origin, elbow, 6, curl || triceps ? 1 : 0)
    if (wrist && side === 1) {
      part(elbow, [19, 64, 63], 4.7, 1)
      part([19, 64, 63], hand, 3, 1)
    } else part(elbow, hand, 4.7, is('farmer', 'hang') ? 1 : 0)
    ball(hand, 4.6, 0)
  }
  return solids
}
