import { expect, it } from 'vitest'
import { paint, type Scheme } from '../../pyraminx/colors'
import { applyAlg, randomScramble, SOLVED } from '../../pyraminx/model'
import { sentence, stagesFor, walk } from './solution'

let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const scheme: Scheme = { F: 'h', R: 'b', L: 'm', D: 'k' }

it('tiap gerakan punya kalimat sendiri', () => {
  const moves = ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'].flatMap((m) => [m, `${m}'`])
  for (const m of moves) expect(sentence(m), m).not.toBe(m)
  expect(new Set(moves.map(sentence)).size).toBe(16)
})

it.each(['pemula', 'terpendek'] as const)('langkah panduan %s berakhir di Pyraminx selesai', (method) => {
  for (let n = 0; n < 300; n++) {
    const start = paint(applyAlg(SOLVED, randomScramble(20, random)), scheme)
    const { raws, steps, chunks } = walk(start, method)
    expect(raws).toHaveLength(steps.length + 1)
    expect(raws[raws.length - 1]).toBe(paint(SOLVED, scheme))
    for (const c of chunks) expect(stagesFor(method)[c.stage - 1]).toBeDefined()
  }
})
