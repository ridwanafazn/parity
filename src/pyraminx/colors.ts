/**
 * Warna stiker asli. Model memakai huruf sisi, jadi warna diterjemahkan lewat potongan pusat:
 * pusat di sudut V memuat semua warna kecuali warna sisi di seberang V. Ini berlaku untuk
 * arah pegang apa pun dan susunan warna apa pun.
 */
import { AXIALS, FACES, orientations, VERTICES, type Face, type State, type Vertex } from './model'
import { validate } from './validate'

export type Color = 'm' | 'h' | 'b' | 'k'
export const COLORS: Color[] = ['m', 'h', 'b', 'k']
export const COLOR_INFO: Record<Color, { name: string; hex: string; ink: string; initial: string }> = {
  m: { name: 'Merah', hex: '#C8102E', ink: '#FFFFFF', initial: 'M' },
  h: { name: 'Hijau', hex: '#009A44', ink: '#000000', initial: 'H' },
  b: { name: 'Biru', hex: '#0046AD', ink: '#FFFFFF', initial: 'B' },
  k: { name: 'Kuning', hex: '#F5C800', ink: '#171715', initial: 'K' },
}

/** 36 karakter warna (`Color` atau '?'), urutan stiker sama dengan model. */
export type Raw = string
export const EMPTY_RAW: Raw = '?'.repeat(36)

export type Scheme = Record<Face, Color>
const OPPOSITE: Record<Vertex, Face> = { U: 'D', L: 'R', R: 'L', B: 'F' }

export const paint = (state: State, scheme: Scheme): Raw => [...state].map((f) => scheme[f as Face]).join('')

export type Reading =
  | { ok: true; state: State; scheme: Scheme }
  | { ok: false; kind: 'incomplete' | 'count' | 'piece' | 'flip' | 'parity'; message: string; highlight: number[] }

const lower = (c: Color) => COLOR_INFO[c].name.toLowerCase()

export function readColors(raw: Raw): Reading {
  const empty = [...raw].filter((c) => !COLORS.includes(c as Color)).length
  if (empty || raw.length !== 36) return { ok: false, kind: 'incomplete', message: `Masih ada ${empty} stiker yang belum diisi.`, highlight: [] }
  const wrong = COLORS.map((c) => [c, [...raw].filter((x) => x === c).length] as const).filter(([, n]) => n !== 9)
  if (wrong.length)
    return { ok: false, kind: 'count', highlight: [], message: `Tiap warna harus ada 9. Sekarang ${wrong.map(([c, n]) => `${lower(c)} ada ${n}`).join(', ')}.` }

  const scheme = {} as Scheme
  for (const [i, slot] of AXIALS.entries()) {
    const seen = new Set(slot.map((k) => raw[k]))
    if (seen.size !== 3)
      return { ok: false, kind: 'piece', highlight: slot, message: 'Potongan pusat harus punya tiga warna berbeda. Cek stiker yang disorot.' }
    scheme[OPPOSITE[VERTICES[i]]] = COLORS.find((c) => !seen.has(c))!
  }
  if (new Set(Object.values(scheme)).size !== 4)
    return { ok: false, kind: 'piece', highlight: AXIALS.flat(), message: 'Dua potongan pusat warnanya sama persis. Cek stiker yang disorot.' }

  const state = [...raw].map((c) => FACES.find((f) => scheme[f] === c)!).join('')
  const names = Object.fromEntries(FACES.map((f) => [f, lower(scheme[f])])) as Scheme & Record<Face, string>
  const result = validate(state, names)
  return result.ok ? { ok: true, state, scheme } : result
}

/**
 * Pyraminx yang sama, diputar ke arah pegang yang susunan warnanya `scheme`.
 * Kalau tidak ada (kondisi tidak sah, atau susunan warnanya memang beda), dikembalikan apa adanya.
 */
export function alignTo(raw: Raw, scheme: Scheme): Raw {
  return (
    orientations(raw).find((o) => {
      const r = readColors(o)
      return r.ok && FACES.every((f) => r.scheme[f] === scheme[f])
    }) ?? raw
  )
}
