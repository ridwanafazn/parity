import { AXIALS, EDGES, FACES, SOLVED, TIPS, type Face, type State } from './model'

export type Validation =
  | { ok: true }
  | { ok: false; kind: 'incomplete' | 'count' | 'piece' | 'flip' | 'parity'; message: string; highlight: number[] }

/** Nama warna tiap sisi. Susunan warna beda antar merek, jadi UI yang menentukan. */
export type ColorNames = Record<Face, string>
export const DEFAULT_NAMES: ColorNames = { F: 'warna depan', R: 'warna kanan', L: 'warna kiri', D: 'warna bawah' }

const colorsAt = (state: State, slot: number[]) => slot.map((i) => state[i]).join('')

/** Potongan di tiap slot edge: nomor potongan dan apakah terbalik. `null` kalau warnanya bukan edge yang ada. */
export function readEdges(state: State): ({ piece: number; flip: 0 | 1 } | null)[] {
  const home = EDGES.map((e) => colorsAt(SOLVED, e))
  return EDGES.map((slot) => {
    const colors = colorsAt(state, slot)
    const straight = home.indexOf(colors)
    if (straight >= 0) return { piece: straight, flip: 0 }
    const flipped = home.indexOf(colors[1] + colors[0])
    return flipped >= 0 ? { piece: flipped, flip: 1 } : null
  })
}

/** Berapa putaran searah jarum jam dari posisi selesai, untuk ujung atau pusat di slot `slot`. -1 kalau mustahil. */
export function twistOf(state: State, slot: number[]): number {
  const solved = colorsAt(SOLVED, slot)
  const colors = colorsAt(state, slot)
  // Stiker di posisi k setelah t putaran berasal dari posisi k - t.
  return [0, 1, 2].findIndex((t) => [...colors].every((c, k) => c === solved[(k - t + 3) % 3]))
}

export function isOdd(perm: number[]): boolean {
  let odd = false
  for (let i = 0; i < perm.length; i++)
    for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) odd = !odd
  return odd
}

export function validate(state: State, names: ColorNames = DEFAULT_NAMES): Validation {
  const empty = [...state].filter((s) => s === '?').length
  if (empty || state.length !== 36)
    return { ok: false, kind: 'incomplete', message: `Masih ada ${empty || 36 - state.length} stiker yang belum diisi.`, highlight: [] }

  const wrong = FACES.map((f) => [f, [...state].filter((s) => s === f).length] as const).filter(([, n]) => n !== 9)
  if (wrong.length)
    return { ok: false, kind: 'count', highlight: [], message: `Tiap warna harus ada 9. Sekarang ${wrong.map(([f, n]) => `${names[f]} ada ${n}`).join(', ')}.` }

  for (const [slots, what] of [[TIPS, 'Ujung'], [AXIALS, 'Pusat']] as const)
    for (const slot of slots)
      if (twistOf(state, slot) < 0)
        return { ok: false, kind: 'piece', highlight: slot, message: `${what} ini warnanya tidak mungkin. ${what} hanya bisa berputar di tempatnya. Cek stiker yang disorot.` }

  const edges = readEdges(state)
  const seen = new Map<number, number>()
  for (const [slot, edge] of edges.entries()) {
    const label = [...colorsAt(state, EDGES[slot])].map((c) => names[c as Face]).join(' dan ')
    if (!edge) return { ok: false, kind: 'piece', highlight: EDGES[slot], message: `Edge dengan ${label} tidak ada di Pyraminx. Cek stiker yang disorot.` }
    const before = seen.get(edge.piece)
    if (before !== undefined)
      return { ok: false, kind: 'piece', highlight: [...EDGES[before], ...EDGES[slot]], message: `Edge dengan ${label} muncul dua kali. Cek stiker yang disorot.` }
    seen.set(edge.piece, slot)
  }

  if (edges.reduce((sum, e) => sum + e!.flip, 0) % 2)
    return { ok: false, kind: 'flip', highlight: [], message: 'Sepertinya satu edge terbalik. Cek warna edge-edgenya. Kalau sudah sama, Pyraminx mungkin pernah dibongkar.' }
  if (isOdd(edges.map((e) => e!.piece)))
    return { ok: false, kind: 'parity', highlight: [], message: 'Sepertinya dua edge tertukar. Cek lagi warnanya. Kalau sudah sama, Pyraminx mungkin pernah dibongkar dan salah pasang.' }
  return { ok: true }
}
