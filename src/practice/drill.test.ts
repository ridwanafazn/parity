import { describe, expect, it } from 'vitest'
import { applyAlg, normalize, randomScramble, SOLVED } from '../cube/model'
import { faceMovesOnly } from '../cube/rotations'
import { OLL, PLL } from '../solver/cfop-algs'
import type { Method } from '../solver'
import { HOLD, STAGE_DONE } from '../solver/lbl'
import { CFOP_DONE } from '../solver/cfop'
import { casesFor, hintFor, isGoal, makeDrill, type Drill } from './drill'

const HELD = applyAlg(SOLVED, HOLD)
let seed = 2026
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

it.each([...OLL, ...PLL])('faceMovesOnly setara dengan $name', ({ alg }) => {
  const s = applyAlg(SOLVED, randomScramble(25, random))
  const plain = faceMovesOnly(alg)
  expect(plain).toMatch(/^([URFDLB][2']? ?)+$/)
  expect(normalize(applyAlg(s, plain))).toBe(normalize(applyAlg(s, alg)))
})

function check(d: Drill) {
  // Urutan persiapan hanya memakai gerakan sisi, dan benar-benar menuju kondisi awal.
  expect(d.setup.join(' ')).toMatch(/^([URFDLB][2']? ?)+$/)
  expect(applyAlg(HELD, d.setup.join(' '))).toBe(d.start)
  expect(isGoal(d.start, d.method, d.stage, d.caseId)).toBe(false)
  // Solusi yang ditampilkan benar-benar mencapai target.
  const end = d.solution.reduce((s, c) => applyAlg(s, c.moves.join(' ')), d.start)
  expect(isGoal(end, d.method, d.stage, d.caseId)).toBe(true)
  expect(hintFor(d).text.length).toBeGreaterThan(10)
}

const stages: [Method, number][] = [
  ...Array.from({ length: 8 }, (_, i): [Method, number] => ['lbl', i + 1]),
  ...Array.from({ length: 4 }, (_, i): [Method, number] => ['cfop', i + 1]),
]

describe.each(stages)('%s tahap %i', (method, stage) => {
  it('60 kasus acak: tahap sebelumnya selesai, solusinya benar', () => {
    for (let n = 0; n < 60; n++) {
      const d = makeDrill(method, stage, null, random)
      if (stage > 1) expect((method === 'cfop' ? CFOP_DONE : STAGE_DONE)[stage - 2](d.start)).toBe(true)
      check(d)
    }
  }, 120_000)
})

const picked = [2, 3, 4].flatMap((stage) => casesFor('cfop', stage).map((c) => ({ ...c, stage })))

describe('kasus pilihan', () => {
  it('jumlahnya lengkap', () => expect(picked).toHaveLength(41 + 3 + 57 + 21))

  it.each(picked)('$id', ({ id, stage }) => {
    for (let n = 0; n < 3; n++) {
      const d = makeDrill('cfop', stage, id, random)
      expect(CFOP_DONE[0](d.start)).toBe(true)
      if (!id.startsWith('f2l:')) {
        expect(STAGE_DONE[3](d.start)).toBe(true)
        expect(d.solution.some((c) => c.caseName && id.endsWith(c.caseName))).toBe(true)
      }
      check(d)
    }
  }, 30_000)
})

it('target dikenali walaupun pengguna memutar seluruh rubiknya', () => {
  for (const r of ['x', 'y', "z'", 'x2 y']) expect(isGoal(applyAlg(HELD, r), 'cfop', 4, null)).toBe(true)
})
