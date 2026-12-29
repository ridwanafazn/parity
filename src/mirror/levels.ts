/**
 * Mirror cube: tebal lapisan menggantikan warna. Tingkat 1 paling tipis, 6 paling tebal.
 * Huruf sisi ditentukan dari tingkat tiap center di tangan pengguna, jadi susunan antar merek boleh beda.
 */
import { FACES, type Face, type State } from '../cube/model'
import { cornerFacing, FACE_NAME, validate } from '../cube/validate'

export const LEVELS = ['1', '2', '3', '4', '5', '6'] as const
export type Level = (typeof LEVELS)[number]
/** 54 karakter tingkat ('1' sampai '6') atau '?', urutan stiker sama dengan model 3x3. */
export type Raw = string

export { FACE_NAME }
/** Center atas selalu tingkat 1: lapisan tipis berperan sebagai putih, jadi pegangan awalnya sama dengan 3x3. */
export const EMPTY_RAW: Raw = FACES.map((f) => `????${f === 'U' ? '1' : '?'}????`).join('')
/** Tingkat tiap sisi, urutan U R F D L B. Di mirror cube standar, sisi berseberangan berjumlah 7. */
export const SAMPLE_HEIGHTS = '154623'

/** Kondisi 3x3 (huruf sisi) menjadi tingkat tebal. '?' dibiarkan. */
export const levelsOf = (state: State, heights: string): Raw => [...state].map((f) => (f === '?' ? '?' : heights[FACES.indexOf(f as Face)])).join('')
/** Kebalikannya. */
export const stateOf = (raw: Raw, heights: string): State => [...raw].map((l) => (l === '?' ? '?' : FACES[heights.indexOf(l)])).join('')
export const heightsOf = (raw: Raw) => FACES.map((_, n) => raw[n * 9 + 4]).join('')

const COLOR_WORD: [string, Face][] = [['putih', 'U'], ['merah', 'R'], ['hijau', 'F'], ['kuning', 'D'], ['oranye', 'L'], ['biru', 'B']]

/** Teks panduan 3x3 menyebut warna. Untuk mirror cube, diganti tebal lapisan yang bersangkutan. */
export function retext(text: string, heights: string): string {
  return COLOR_WORD.reduce(
    (s, [word, face]) =>
      s.replace(new RegExp(`${word}(nya)?`, 'gi'), (found, nya) => {
        const name = `tebal ${heights[FACES.indexOf(face)]}${nya ? '-nya' : ''}`
        return found[0] === found[0].toUpperCase() ? name[0].toUpperCase() + name.slice(1) : name
      }),
    text,
  )
    .replace(/sewarna/g, 'sama tebal')
    .replace(/warna-warnanya/g, 'tebalnya')
    .replace(/warna/g, 'tebal')
    .replace(/Warna/g, 'Tebal')
}

export type Reading = { ok: true; state: State } | { ok: false; message: string; highlight: number[] }

const centerIndex = (n: number) => n * 9 + 4

export function readLevels(raw: Raw): Reading {
  const empty = [...raw].filter((c) => !(LEVELS as readonly string[]).includes(c)).length
  if (empty) return { ok: false, message: `Masih ada ${empty} stiker yang belum diisi.`, highlight: [] }

  const centers = FACES.map((_, n) => raw[centerIndex(n)])
  if (new Set(centers).size !== 6)
    return {
      ok: false,
      message: 'Keenam center harus beda tebal. Cek center yang disorot.',
      highlight: centers.flatMap((c, n) => (centers.indexOf(c) !== centers.lastIndexOf(c) ? [centerIndex(n)] : [])),
    }

  const wrong = LEVELS.map((l) => [l, [...raw].filter((c) => c === l).length] as const).filter(([, n]) => n !== 9)
  if (wrong.length)
    return { ok: false, highlight: [], message: `Tiap tebal harus ada 9. Sekarang ${wrong.map(([l, n]) => `tebal ${l} ada ${n}`).join(', ')}.` }

  const state = [...raw].map((c) => FACES[centers.indexOf(c)]).join('')
  const result = validate(state)
  if (result.ok) return { ok: true, state }
  // Pesan 3x3 menyebut warna, jadi diganti.
  const message = {
    incomplete: 'Masih ada stiker yang belum diisi.',
    count: 'Tiap tebal harus ada 9.',
    piece: 'Ada potongan yang susunan tebalnya tidak mungkin, atau muncul dua kali. Cek stiker yang disorot.',
    twist: result.fix
      ? `Satu sudut terpelintir. Tidak perlu cari yang mana. Pelintir sudut yang disorot sampai ${cornerFacing(result.fix, (f) => `tebal ${centers[FACES.indexOf(f)]}`)}, lalu isi ulang ketiga stikernya.`
      : 'Ada sudut yang terpelintir dan potongan lain yang salah pasang. Cek lagi tebalnya.',
    flip: 'Sepertinya satu edge terbalik. Cek tebal edge-edgenya.',
    parity: 'Sepertinya dua potongan tertukar. Cek lagi tebalnya.',
  }[result.kind]
  return { ok: false, message, highlight: result.fix?.slot ?? result.highlight }
}
