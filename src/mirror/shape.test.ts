import { describe, expect, it } from 'vitest'
import { applyAlg, FACELETS, moveGeometry, parseAlg, randomScramble, SOLVED } from '../cube/model'
import { sentence, stagesFor } from '../features/guide/content'
import { solveWith } from '../solver'
import { levelsOf, retext, SAMPLE_HEIGHTS } from './levels'
import { boxAt } from './shape'

const POSITIONS = [...new Map(FACELETS.map((f) => [f.pos.join(), f.pos])).values()]
const key = ({ center, size }: { center: number[]; size: number[] }) => [...center, ...size].map((v) => String(Math.round(v * 1000) + 0)).join()

const turn = (v: number[], axis: number, angle: number) => {
  const [a, b] = [(axis + 1) % 3, (axis + 2) % 3]
  const out = [...v]
  out[a] = v[a] * Math.cos(angle) - v[b] * Math.sin(angle)
  out[b] = v[a] * Math.sin(angle) + v[b] * Math.cos(angle)
  return out
}

describe('bentuk mirror cube', () => {
  it('memutar balok seperti di layar sama dengan balok kondisi berikutnya, untuk 18 gerakan', () => {
    const state = applyAlg(SOLVED, randomScramble())
    for (const token of [...'URFDLB'].flatMap((f) => [f, `${f}'`, `${f}2`])) {
      const [move] = parseAlg(token)
      const { axis, layers, dir } = moveGeometry(move.base)
      const angle = (dir * Math.PI * (move.turns === 3 ? -1 : move.turns)) / 2
      const before = levelsOf(state, SAMPLE_HEIGHTS)
      const rotated = POSITIONS.map((p) => {
        const box = boxAt(p, before)
        if (!layers.includes(p[axis])) return key(box)
        return key({ center: turn(box.center, axis, angle), size: turn(box.size, axis, angle).map(Math.abs) })
      })
      const after = levelsOf(applyAlg(state, [move]), SAMPLE_HEIGHTS)
      expect(rotated.sort(), token).toEqual(POSITIONS.map((p) => key(boxAt(p, after))).sort())
    }
  })

  it('kubus selesai berbentuk kubus 57 mm', () => {
    const levels = levelsOf(SOLVED, SAMPLE_HEIGHTS)
    for (const axis of [0, 1, 2]) {
      const ends = POSITIONS.flatMap((p) => {
        const { center, size } = boxAt(p, levels)
        return [center[axis] - size[axis] / 2, center[axis] + size[axis] / 2]
      })
      expect((Math.max(...ends) - Math.min(...ends)) * 19).toBeCloseTo(57)
    }
  })
})

it('tidak ada kata warna yang tersisa di teks panduan mirror', () => {
  const colors = /putih|kuning|hijau|merah|oranye|biru|warna/i
  const texts = new Set<string>()
  for (const method of ['lbl', 'cfop'] as const) {
    for (const s of stagesFor(method).stages) texts.add(s.name).add(s.goal)
    for (let n = 0; n < 200; n++)
      for (const c of solveWith(applyAlg(SOLVED, randomScramble()), { method, fullOll: n % 2 === 0, fullPll: n % 2 === 0 }).chunks) {
        texts.add(c.why)
        for (const m of c.moves) texts.add(sentence(m))
      }
  }
  expect([...texts].map((t) => retext(t, SAMPLE_HEIGHTS)).filter((t) => colors.test(t))).toEqual([])
  expect(retext('Sudut putih di bawah, kuning di atas.', SAMPLE_HEIGHTS)).toBe('Sudut tebal 1 di bawah, tebal 6 di atas.')
})
