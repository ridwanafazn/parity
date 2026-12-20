import { describe, expect, it } from 'vitest'
import { normalize, applyAlg, SOLVED } from '../../cube/model'
import { sentence } from '../guide/content'
import { algGroups } from './algs'
import { NOTATION } from './notation'
import { TERMS } from './terms'

const rows = algGroups().flatMap((g) => g.rows)

describe('algoritma glosarium', () => {
  it('lengkap: 7 LBL, 41 F2L, 3 + 57 OLL, 21 PLL', () => expect(rows).toHaveLength(7 + 41 + 3 + 57 + 21))

  it.each(rows)('$name: gambar kasus diselesaikan algoritmanya', ({ alg, state }) => {
    expect(state[4]).toBe('D')
    expect(state[22]).toBe('F')
    expect(normalize(applyAlg(state, alg))).toBe(SOLVED)
  })
})

it('notasi mencakup sisi, dua lapis, slice M E S, dan rotasi x y z, semuanya punya kalimat', () => {
  const moves = NOTATION.flatMap((g) => g.moves)
  for (const m of 'UDLRFBudlrfbMESxyz') expect(moves).toEqual(expect.arrayContaining([m, `${m}'`, `${m}2`]))
  for (const m of moves) expect(sentence(m), m).not.toBe(m)
})

it('tiap istilah punya gambar dan tahap', () => {
  for (const t of TERMS) {
    expect(t.picture, t.term).toBeDefined()
    expect(t.stages, t.term).toBeDefined()
  }
  expect(TERMS.map((t) => t.term)).toEqual(expect.arrayContaining(['Trigger', 'Setup move']))
})
