/**
 * Kondisi Pyraminx: 36 karakter, urutan sisi F R L D, 9 stiker per sisi. '?' = belum diisi.
 * Huruf = sisi tempat warna itu berada saat selesai, bukan nama warnanya.
 *
 * Pegangan WCA 12e1: sisi bawah (D) mendatar, sisi depan (F) menghadap pemegang.
 * Sudut: U atas, L depan kiri, R depan kanan, B belakang.
 *
 * Stiker tiap sisi dibaca per baris dari sudut "atas" sisi itu (1, 3, lalu 5 segitiga), kiri ke kanan.
 */
export type Face = 'F' | 'R' | 'L' | 'D'
export type Vertex = 'U' | 'L' | 'R' | 'B'
export type State = string

export const FACES: Face[] = ['F', 'R', 'L', 'D']
export const VERTICES: Vertex[] = ['U', 'L', 'R', 'B']
export const SOLVED: State = FACES.map((f) => f.repeat(9)).join('')

/** Sudut tiap sisi dilihat dari luar: [atas, kiri, kanan]. */
export const FACE_VERTICES: Record<Face, [Vertex, Vertex, Vertex]> = {
  F: ['U', 'L', 'R'],
  R: ['U', 'R', 'B'],
  L: ['U', 'B', 'L'],
  D: ['B', 'R', 'L'],
}

/** Koordinat sudut, sisi bawah mendatar. x kanan, y atas, z depan. */
export const VERTEX_POS: Record<Vertex, [number, number, number]> = {
  U: [0, 1, 0],
  L: [-Math.sqrt(6) / 3, -1 / 3, Math.SQRT2 / 3],
  R: [Math.sqrt(6) / 3, -1 / 3, Math.SQRT2 / 3],
  B: [0, -1 / 3, (-2 * Math.SQRT2) / 3],
}

/** Koordinat barisentrik titik tengah stiker dalam per-sembilan, urutan U L R B. */
export type Bary = [number, number, number, number]

export const STICKERS: Bary[] = FACES.flatMap((face) => {
  const [top, left, right] = FACE_VERTICES[face]
  const at = (t: number, l: number, r: number): Bary => {
    const b: Bary = [0, 0, 0, 0]
    b[VERTICES.indexOf(top)] = t
    b[VERTICES.indexOf(left)] = l
    b[VERTICES.indexOf(right)] = r
    return b
  }
  return [0, 1, 2].flatMap((row) =>
    Array.from({ length: 2 * row + 1 }, (_, p) => {
      const q = p >> 1
      // Segitiga tegak (p genap) dan terbalik (p ganjil).
      return p % 2 === 0
        ? at(3 * (2 - row) + 1, 3 * (row - q) + 1, 3 * q + 1)
        : at(3 * (2 - row) + 2, 3 * (row - 1 - q) + 2, 3 * q + 2)
    }),
  )
})

const INDEX = new Map(STICKERS.map((b, i) => [b.join(), i]))

const clockwise = (axis: Vertex, from: Vertex, to: Vertex) => {
  const [a, b, c] = [VERTEX_POS[axis], VERTEX_POS[from], VERTEX_POS[to]]
  return a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]) < 0
}

/** `tip` = hanya ujung (huruf kecil). turns 1 = searah jarum jam dilihat dari sudut itu, 2 = berlawanan. */
export type Move = { vertex: Vertex; tip: boolean; turns: 1 | 2 }

export function parseAlg(alg: string): Move[] {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const m = /^([ULRBulrb])('?)$/.exec(token.replace(/’/g, "'"))
      if (!m) throw new Error(`Notasi tidak dikenal: ${token}`)
      return { vertex: m[1].toUpperCase() as Vertex, tip: m[1] !== m[1].toUpperCase(), turns: m[2] ? 2 : 1 }
    })
}

export const formatMove = ({ vertex, tip, turns }: Move) => (tip ? vertex.toLowerCase() : vertex) + (turns === 2 ? "'" : '')

/** `source[j]` = indeks stiker yang pindah ke posisi j saat stiker yang lolos `moves` diputar 120° searah jarum jam. */
function permutation(v: Vertex, moves: (i: number) => boolean): number[] {
  const others = VERTICES.filter((w) => w !== v)
  const to = Object.fromEntries(others.map((w) => [w, others.find((u) => u !== w && clockwise(v, w, u))!])) as Record<Vertex, Vertex>
  const source = STICKERS.map((_, i) => i)
  STICKERS.forEach((b, i) => {
    if (!moves(i)) return
    const moved: Bary = [0, 0, 0, 0]
    VERTICES.forEach((w, k) => (moved[VERTICES.indexOf(w === v ? v : to[w])] = b[k]))
    source[INDEX.get(moved.join())!] = i
  })
  return source
}

const WHOLE = new Map(VERTICES.map((v) => [v, permutation(v, () => true)]))
const SOURCE = new Map<string, number[]>(
  VERTICES.flatMap((v) =>
    [false, true].map((tip): [string, number[]] => [tip ? v.toLowerCase() : v, permutation(v, (i) => inLayer(i, { vertex: v, tip }))]),
  ),
)

export function applyAlg(state: State, alg: string | Move[]): State {
  for (const { vertex, tip, turns } of typeof alg === 'string' ? parseAlg(alg) : alg) {
    const source = SOURCE.get(tip ? vertex.toLowerCase() : vertex)!
    for (let t = 0; t < turns; t++) {
      let out = ''
      for (let j = 0; j < 36; j++) out += state[source[j]]
      state = out
    }
  }
  return state
}

/** Apakah stiker `i` ikut berputar pada gerakan ini. */
export function inLayer(i: number, { vertex, tip }: Pick<Move, 'vertex' | 'tip'>): boolean {
  const depth = STICKERS[i][VERTICES.indexOf(vertex)]
  // Ujung: hanya stiker paling dekat sudut. Dua lapis: semua yang lebih dekat dari sepertiga.
  return tip ? depth === 7 : depth > 3
}

/** Memutar seluruh Pyraminx 120° searah jarum jam dilihat dari `vertex`. Isinya bisa huruf apa pun. */
export function turnWhole(state: string, vertex: Vertex): string {
  const source = WHOLE.get(vertex)!
  return source.map((from) => state[from]).join('')
}

/** Ke-12 arah memegang Pyraminx yang berisi `state`. */
export function orientations(state: string): string[] {
  const identity = Array.from({ length: 36 }, (_, i) => String.fromCharCode(256 + i)).join('')
  const seen = [identity]
  for (const s of seen) for (const v of ['U', 'L'] as const) if (!seen.includes(turnWhole(s, v))) seen.push(turnWhole(s, v))
  return seen.map((o) => [...o].map((c) => state[c.charCodeAt(0) - 256]).join(''))
}

/** Urutan acak: `length` putaran dua lapis (sudut yang sama tidak berurutan), lalu ujung. */
export function randomScramble(length = 12, random = Math.random): string {
  const out: string[] = []
  let last = ''
  while (out.length < length) {
    const v = VERTICES[Math.floor(random() * 4)]
    if (v === last) continue
    last = v
    out.push(v + (random() < 0.5 ? '' : "'"))
  }
  for (const v of VERTICES) {
    const turns = Math.floor(random() * 3)
    if (turns) out.push(v.toLowerCase() + (turns === 2 ? "'" : ''))
  }
  return out.join(' ')
}

/** Gabungkan putaran berurutan pada lapis yang sama: U U jadi U', U U' hilang. */
export function simplify(moves: Move[]): Move[] {
  const out: Move[] = []
  for (const move of moves) {
    const last = out[out.length - 1]
    if (!last || last.vertex !== move.vertex || last.tip !== move.tip) {
      out.push(move)
      continue
    }
    out.pop()
    const turns = (last.turns + move.turns) % 3
    if (turns) out.push({ ...move, turns: turns as 1 | 2 })
  }
  return out
}

// ---------- Potongan ----------

const stickers = (test: (b: Bary) => boolean) => STICKERS.flatMap((b, i) => (test(b) ? [i] : []))
/** Tiga stiker ujung dan tiga stiker pusat tiap sudut, urutan searah putaran sehingga orientasinya bisa dibaca. */
const cornerStickers = (value: 7 | 5) =>
  VERTICES.map((v, axis) => {
    const [first, ...rest] = stickers((b) => b[axis] === value)
    const turn = SOURCE.get(v)!
    // Urutkan: stiker setelah 0, 1, dan 2 putaran.
    const second = turn.indexOf(first)
    return rest.length === 2 ? [first, second, turn.indexOf(second)] : []
  })
export const TIPS = cornerStickers(7)
export const AXIALS = cornerStickers(5)

/** Enam edge: UL UR UB LR RB BL. Tiga terakhir adalah lapis bawah. */
export const EDGE_NAMES = ['UL', 'UR', 'UB', 'LR', 'RB', 'BL'] as const
export const EDGES: number[][] = EDGE_NAMES.map((name) => {
  const [a, b] = [...name].map((v) => VERTICES.indexOf(v as Vertex))
  return stickers((s) => s[a] === 4 && s[b] === 4)
})
