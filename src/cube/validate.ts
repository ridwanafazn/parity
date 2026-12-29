import { FACES, type Face, type State } from './model'

export const COLOR_NAME: Record<Face, string> = {
  U: 'Putih', R: 'Merah', F: 'Hijau', D: 'Kuning', L: 'Oranye', B: 'Biru',
}

export const FACE_NAME: Record<Face, string> = { U: 'atas', R: 'kanan', F: 'depan', D: 'bawah', L: 'kiri', B: 'belakang' }

const CORNERS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]
const EDGES = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
]
const home = (i: number) => FACES[Math.floor(i / 9)]
const CORNER_COLORS = CORNERS.map((c) => c.map(home).join(''))
const EDGE_COLORS = EDGES.map((e) => e.map(home).join(''))

/** Sudut yang dipilihkan untuk diputar. `slot` berisi 3 stikernya, searah jarum jam dilihat dari ujung sudut, mulai dari sisi atas/bawah. */
export type TwistFix = { state: State; slot: number[] }

export type Validation =
  | { ok: true }
  | { ok: false; kind: 'incomplete' | 'count' | 'piece' | 'twist' | 'flip' | 'parity'; message: string; highlight: number[]; fix?: TwistFix }

const names = (s: string) => [...s].map((f) => COLOR_NAME[f as Face].toLowerCase()).join('-')

function isOdd(perm: number[]): boolean {
  let odd = false
  for (let i = 0; i < perm.length; i++)
    for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) odd = !odd
  return odd
}

/**
 * Sudut mana yang dulu terpelintir tidak bisa diketahui, dan tidak perlu: memutar sudut mana pun
 * ke arah yang tepat membuat rubik bisa diselesaikan. Dipilih yang paling menguntungkan, lalu yang paling terlihat.
 */
function fixTwist(state: State, turns: number): TwistFix {
  const visibleFirst = [4, 0, 1, 5, 3, 7, 2, 6].map((n) => CORNERS[n])
  const matches = (s: State, slot: number[]) => slot.filter((i) => s[i] === home(i)).length
  const options = visibleFirst.map((slot) => {
    const next = [...state]
    slot.forEach((from, k) => (next[slot[(k + turns) % 3]] = state[from]))
    const fixed = next.join('')
    return { state: fixed, slot, gain: matches(fixed, slot) - matches(state, slot) }
  })
  const { gain: _, ...best } = options.reduce((a, b) => (b.gain > a.gain ? b : a))
  return best
}

/** "sudut depan-kanan-bawah" */
export const cornerName = (slot: number[]) => {
  const on = slot.map(home)
  return `sudut ${[...'FBRLUD'].filter((f) => on.includes(f as Face)).map((f) => FACE_NAME[f as Face]).join('-')}`
}

/** "kuning menghadap depan, ..." untuk ketiga stiker sebuah sudut. */
export const cornerFacing = ({ state, slot }: TwistFix, label: (f: Face) => string) =>
  slot.map((i) => `${label(state[i] as Face)} menghadap ${FACE_NAME[home(i)]}`).join(', ')

export function validate(state: State): Validation {
  const empty = [...state].flatMap((s, i) => (s === '?' ? [i] : []))
  if (empty.length)
    return { ok: false, kind: 'incomplete', message: `Masih ada ${empty.length} stiker yang belum diisi.`, highlight: [] }

  const counts = FACES.map((f) => [f, [...state].filter((s) => s === f).length] as const)
  const wrong = counts.filter(([, n]) => n !== 9)
  if (wrong.length)
    return {
      ok: false, kind: 'count', highlight: [],
      message: `Tiap warna harus ada 9. Sekarang ${wrong.map(([f, n]) => `${COLOR_NAME[f].toLowerCase()} ada ${n}`).join(', ')}.`,
    }

  const read = (slots: number[][], known: string[]) => {
    const perm: number[] = []
    const ori: number[] = []
    const seen = new Map<number, number[]>()
    for (const slot of slots) {
      const colors = slot.map((i) => state[i]).join('')
      // Potongan sah hanya kalau warnanya cocok dalam urutan siklik (sudut cermin tidak ada).
      let found = -1
      let o = 0
      for (; o < slot.length; o++) {
        found = known.indexOf(colors.slice(o) + colors.slice(0, o))
        if (found >= 0) break
      }
      if (found < 0)
        return { error: { message: `Potongan ${names(colors)} tidak ada di rubik. Cek stiker yang disorot.`, highlight: slot } }
      const prev = seen.get(found)
      if (prev)
        return { error: { message: `Potongan ${names(known[found])} muncul dua kali. Cek stiker yang disorot.`, highlight: [...prev, ...slot] } }
      seen.set(found, slot)
      perm.push(found)
      ori.push(o)
    }
    return { perm, sum: ori.reduce((a, b) => a + b, 0) }
  }

  const c = read(CORNERS, CORNER_COLORS)
  if ('error' in c) return { ok: false, kind: 'piece', ...c.error! }
  const e = read(EDGES, EDGE_COLORS)
  if ('error' in e) return { ok: false, kind: 'piece', ...e.error! }

  // Kalau ada masalah lain juga (edge terbalik, potongan tertukar), memutar sudut saja tidak cukup.
  if (c.sum % 3 && e.sum % 2 === 0 && isOdd(c.perm) === isOdd(e.perm)) {
    const fix = fixTwist(state, 3 - (c.sum % 3))
    return {
      ok: false, kind: 'twist', highlight: [], fix,
      message: `Satu sudut rubikmu terpelintir, jadi tidak bisa selesai dengan putaran biasa. Tidak perlu cari yang mana. Pelintir ${cornerName(fix.slot)} di tempatnya dengan jari, sampai ${cornerFacing(fix, (f) => COLOR_NAME[f].toLowerCase())}.`,
    }
  }
  if (c.sum % 3)
    return { ok: false, kind: 'twist', highlight: [], message: 'Ada sudut yang terpelintir dan potongan lain yang salah pasang. Cek lagi warnanya. Kalau sudah sama dengan rubikmu, rubik mungkin pernah dibongkar dan perlu dipasang ulang.' }
  if (e.sum % 2)
    return { ok: false, kind: 'flip', highlight: [], message: 'Sepertinya satu edge terbalik. Cek warna edge-edgenya. Kalau sudah sama dengan rubikmu, rubik mungkin pernah dibongkar.' }
  if (isOdd(c.perm) !== isOdd(e.perm))
    return { ok: false, kind: 'parity', highlight: [], message: 'Sepertinya dua potongan tertukar. Cek lagi warnanya. Kalau sudah sama, rubik mungkin pernah dibongkar dan salah pasang.' }
  return { ok: true }
}
