/** Kondisi rubik: 54 karakter, urutan sisi U R F D L B (konvensi Kociemba). '?' = belum diisi. */
export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B'
export type Sticker = Face | '?'
export type State = string

export const FACES: Face[] = ['U', 'R', 'F', 'D', 'L', 'B']
export const SOLVED: State = FACES.map((f) => f.repeat(9)).join('')
export const EMPTY: State = FACES.map((f) => `????${f}????`).join('')

type Vec = [number, number, number]
type Axis = 0 | 1 | 2

/** Posisi cubie dan arah hadap tiap facelet. x kanan, y atas, z depan. */
export const FACELETS: { pos: Vec; normal: Vec }[] = FACES.flatMap((f) =>
  Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3)
    const c = i % 3
    const map: Record<Face, { pos: Vec; normal: Vec }> = {
      U: { pos: [c - 1, 1, r - 1], normal: [0, 1, 0] },
      R: { pos: [1, 1 - r, 1 - c], normal: [1, 0, 0] },
      F: { pos: [c - 1, 1 - r, 1], normal: [0, 0, 1] },
      D: { pos: [c - 1, -1, 1 - r], normal: [0, -1, 0] },
      L: { pos: [-1, 1 - r, c - 1], normal: [-1, 0, 0] },
      B: { pos: [1 - c, 1 - r, -1], normal: [0, 0, -1] },
    }
    return map[f]
  }),
)

const key = (p: Vec, n: Vec) => `${p.join()}|${n.join()}`
const INDEX = new Map(FACELETS.map((f, i) => [key(f.pos, f.normal), i]))

function rotate(v: Vec, axis: Axis, dir: number): Vec {
  const a = (axis + 1) % 3
  const b = (axis + 2) % 3
  const out: Vec = [...v]
  out[a] = -dir * v[b] + 0
  out[b] = dir * v[a] + 0
  return out
}

// [sumbu, layer yang ikut berputar, arah putaran 90° terhadap sumbu positif]
const BASE: Record<string, [Axis, number[], number]> = {
  U: [1, [1], -1], D: [1, [-1], 1],
  R: [0, [1], -1], L: [0, [-1], 1],
  F: [2, [1], -1], B: [2, [-1], 1],
  M: [0, [0], 1], E: [1, [0], 1], S: [2, [0], -1],
  x: [0, [-1, 0, 1], -1], y: [1, [-1, 0, 1], -1], z: [2, [-1, 0, 1], -1],
  u: [1, [0, 1], -1], d: [1, [-1, 0], 1],
  r: [0, [0, 1], -1], l: [0, [-1, 0], 1],
  f: [2, [0, 1], -1], b: [2, [-1, 0], 1],
}

export type Move = { base: string; turns: 1 | 2 | 3 }

export function parseAlg(alg: string): Move[] {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const m = /^([URFDLB]w|[URFDLBMESxyzurfdlb])(2'?|')?$/.exec(token.replace(/’/g, "'"))
      if (!m) throw new Error(`Notasi tidak dikenal: ${token}`)
      const base = m[1].length === 2 ? m[1][0].toLowerCase() : m[1]
      const turns = m[2]?.startsWith('2') ? 2 : m[2] === "'" ? 3 : 1
      return { base, turns }
    })
}

// SOURCE[base][j] = indeks stiker yang pindah ke posisi j. Dihitung sekali dari geometri.
const SOURCE: Record<string, number[]> = Object.fromEntries(
  Object.entries(BASE).map(([base, [axis, layers, dir]]) => {
    const source = FACELETS.map((_, i) => i)
    FACELETS.forEach(({ pos, normal }, i) => {
      if (layers.includes(pos[axis])) source[INDEX.get(key(rotate(pos, axis, dir), rotate(normal, axis, dir)))!] = i
    })
    return [base, source]
  }),
)

/** Sumbu, layer, dan arah sebuah gerakan, untuk animasi. */
export function moveGeometry(base: string) {
  const [axis, layers, dir] = BASE[base]
  return { axis, layers, dir }
}

function quarter(state: State, base: string): State {
  const source = SOURCE[base]
  let out = ''
  for (let j = 0; j < 54; j++) out += state[source[j]]
  return out
}

export function applyAlg(state: State, alg: string | Move[]): State {
  const moves = typeof alg === 'string' ? parseAlg(alg) : alg
  for (const { base, turns } of moves) for (let t = 0; t < turns; t++) state = quarter(state, base)
  return state
}

export function randomScramble(length = 25, random = Math.random): string {
  const out: string[] = []
  let last = ''
  while (out.length < length) {
    const f = FACES[Math.floor(random() * 6)]
    if (f === last) continue
    last = f
    out.push(f + ['', "'", '2'][Math.floor(random() * 3)])
  }
  return out.join(' ')
}

const ORIENTATIONS = ['', 'x', 'x2', "x'", 'z', "z'"].flatMap((a) => ['', 'y', 'y2', "y'"].map((b) => `${a} ${b}`))

/** Putar seluruh rubik ke posisi awal app: center putih di atas, hijau di depan. */
export function normalize(state: State): State {
  for (const o of ORIENTATIONS) {
    const s = applyAlg(state, o)
    if (s[4] === 'U' && s[22] === 'F') return s
  }
  throw new Error('Center rubik tidak valid')
}
