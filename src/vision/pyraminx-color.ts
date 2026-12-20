/** Klasifikasi empat warna Pyraminx. Tanpa stiker center, jadi acuannya diperbaiki dari keempat sisi sekaligus. */
import type { Face } from '../pyraminx/model'
import { COLORS, type Color, type Raw } from '../pyraminx/colors'
import { assign, distance, toLab, type Lab, type RGB } from './color'

/** 9 sampel warna per sisi, urutan stiker model. null kalau sisi itu belum di-scan. */
export type Samples = Record<Face, RGB[] | null>
export const NO_SAMPLES: Samples = { F: null, R: null, L: null, D: null }
const ORDER: Face[] = ['F', 'R', 'L', 'D']

const DEFAULT_REF: Record<Color, RGB> = { m: [185, 30, 45], h: [30, 150, 70], b: [30, 75, 170], k: [225, 195, 30] }
const defaults = () => COLORS.map((c) => toLab(DEFAULT_REF[c]))
const closest = (lab: Lab, refs: Lab[]) => {
  const d = refs.map((r) => distance(lab, r))
  return { d, best: d.indexOf(Math.min(...d)) }
}

export const nearestColor = (rgb: RGB): Color => COLORS[closest(toLab(rgb), defaults()).best]

/** `pins` = stiker yang dikoreksi pengguna. Setelah keempat sisi ada, tiap warna dipaksa tepat 9. */
export function classifyPyraminx(samples: Samples, pins: Record<number, Color> = {}): { raw: Raw; unsure: Set<number> } {
  const out = Array<string>(36).fill('?')
  const free: { i: number; lab: Lab }[] = []
  ORDER.forEach((face, n) =>
    samples[face]?.forEach((rgb, k) => {
      const i = n * 9 + k
      if (pins[i]) out[i] = pins[i]
      else free.push({ i, lab: toLab(rgb) })
    }),
  )
  const slots = COLORS.flatMap((c, n) => Array<number>(Math.max(0, 9 - out.filter((x) => x === c).length)).fill(n))
  const balanced = ORDER.every((f) => samples[f]) && slots.length === free.length && free.length > 0

  let refs = defaults()
  let picked = free.map((s) => closest(s.lab, refs).best)
  // Beberapa putaran: bagikan 9 per warna, lalu geser acuan ke rata-rata kelompoknya (menyesuaikan dengan lampu).
  for (let round = 0; balanced && round < 4; round++) {
    picked = assign(free.map((s) => slots.map((c) => distance(s.lab, refs[c])))).map((j) => slots[j])
    refs = refs.map((ref, c) => {
      const mine = free.filter((_, n) => picked[n] === c)
      return mine.length ? (ref.map((_, a) => mine.reduce((sum, s) => sum + s.lab[a], 0) / mine.length) as Lab) : ref
    })
  }

  const unsure = new Set<number>()
  free.forEach((s, n) => {
    const { d, best } = closest(s.lab, refs)
    const sorted = [...d].sort((a, b) => a - b)
    out[s.i] = COLORS[picked[n]]
    if (picked[n] !== best || sorted[1] - sorted[0] < 12) unsure.add(s.i)
  })
  return { raw: out.join(''), unsure }
}
