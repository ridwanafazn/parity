import { applyAlg, FACELETS, SOLVED, type State } from '../../cube/model'
import type { Method } from '../../solver'
import { HOLD } from '../../solver/lbl'

export const STAGES = [
  { name: 'Daisy', goal: 'Empat edge putih mengelilingi center kuning, seperti bunga.' },
  { name: 'Cross putih', goal: 'Tanda plus putih di bawah, dan warna samping tiap edge cocok dengan center.' },
  { name: 'Sudut putih', goal: 'Sisi putih penuh, dan baris bawah tiap sisi samping sewarna.' },
  { name: 'Edge tengah', goal: 'Dua baris bawah di semua sisi samping sudah sewarna.' },
  { name: 'Cross kuning', goal: 'Tanda plus kuning di atas. Warna sampingnya belum perlu cocok.' },
  { name: 'Muka kuning', goal: 'Seluruh sisi atas kuning.' },
  { name: 'Posisi sudut kuning', goal: 'Keempat sudut atas cocok dengan warna center sampingnya.' },
  { name: 'Posisi edge kuning', goal: 'Edge terakhir masuk, dan rubik selesai.' },
]

export const CFOP_STAGES = [
  { name: 'Cross', goal: 'Plus putih di bawah tanpa lewat daisy, warna samping cocok dengan center.' },
  { name: 'F2L', goal: 'Empat pasangan sudut putih dan edge masuk ke tempatnya, sampai dua layer bawah utuh.' },
  { name: 'OLL', goal: 'Seluruh sisi atas kuning. Warna sampingnya belum perlu cocok.' },
  { name: 'PLL', goal: 'Potongan atas pindah ke tempatnya masing-masing, dan rubik selesai.' },
]

const HELD = applyAlg(SOLVED, HOLD)
const keep = (test: (x: number, y: number, z: number, i: number, edges: number) => boolean): State =>
  [...HELD]
    .map((s, i) => {
      const [x, y, z] = FACELETS[i].pos
      const zeros = [x, y, z].filter((v) => v === 0).length
      return zeros === 2 || test(x, y, z, i, zeros) ? s : '?'
    })
    .join('')

const daisy = [...HELD].map((s, i) => (i % 9 === 4 ? s : [1, 3, 5, 7].includes(i) ? 'U' : '?')).join('')

/** Gambar target tiap tahap. Stiker yang belum relevan dibuat abu-abu. */
export const TARGETS: State[] = [
  daisy,
  keep((_x, y, _z, _i, zeros) => y === -1 && zeros === 1),
  keep((_x, y) => y === -1),
  keep((_x, y) => y <= 0),
  keep((_x, y, _z, i, zeros) => y <= 0 || (i < 9 && zeros === 1)),
  keep((_x, y, _z, i) => y <= 0 || i < 9),
  keep((_x, y, _z, i, zeros) => y <= 0 || i < 9 || zeros === 0),
  HELD,
]

export const stagesFor = (method: Method) =>
  method === 'cfop'
    ? { stages: CFOP_STAGES, targets: [TARGETS[1], TARGETS[3], TARGETS[5], TARGETS[7]] }
    : { stages: STAGES, targets: TARGETS }

const SENTENCES: Record<string, string> = {
  U: 'Putar sisi atas ke kiri', "U'": 'Putar sisi atas ke kanan', U2: 'Putar sisi atas dua kali',
  D: 'Putar sisi bawah ke kanan', "D'": 'Putar sisi bawah ke kiri', D2: 'Putar sisi bawah dua kali',
  R: 'Putar sisi kanan ke atas, menjauh dari kamu', "R'": 'Putar sisi kanan ke bawah, mendekati kamu', R2: 'Putar sisi kanan dua kali',
  L: 'Putar sisi kiri ke bawah, mendekati kamu', "L'": 'Putar sisi kiri ke atas, menjauh dari kamu', L2: 'Putar sisi kiri dua kali',
  F: 'Putar sisi depan searah jarum jam', "F'": 'Putar sisi depan berlawanan jarum jam', F2: 'Putar sisi depan dua kali',
  B: 'Putar sisi belakang berlawanan jarum jam, dilihat dari depan', "B'": 'Putar sisi belakang searah jarum jam, dilihat dari depan', B2: 'Putar sisi belakang dua kali',
  y: 'Putar seluruh rubik ke kiri. Kuning tetap di atas', "y'": 'Putar seluruh rubik ke kanan. Kuning tetap di atas', y2: 'Putar seluruh rubik dua kali, sisi belakang jadi depan',
  r: 'Putar dua lapis kanan sekaligus ke atas, menjauh dari kamu', "r'": 'Putar dua lapis kanan sekaligus ke bawah, mendekati kamu', r2: 'Putar dua lapis kanan sekaligus, dua kali',
  f: 'Putar dua lapis depan sekaligus, searah jarum jam', "f'": 'Putar dua lapis depan sekaligus, berlawanan jarum jam', f2: 'Putar dua lapis depan sekaligus, dua kali',
  M: 'Putar lapis tengah (di antara kiri dan kanan) ke bawah, mendekati kamu', "M'": 'Putar lapis tengah (di antara kiri dan kanan) ke atas, menjauh dari kamu', M2: 'Putar lapis tengah (di antara kiri dan kanan) dua kali',
  x: 'Putar seluruh rubik ke atas. Sisi depan naik jadi sisi atas', x2: 'Putar seluruh rubik ke atas dua kali', "x'": 'Putar seluruh rubik ke bawah. Sisi atas turun jadi sisi depan',
  z2: 'Balik seluruh rubik seperti memutar setir setengah lingkaran. Kuning ke atas, hijau tetap di depan',
}

export const sentence = (move: string) => SENTENCES[move] ?? move
