import { describe, expect, it } from 'vitest'
import { applyAlg, normalize, randomScramble, SOLVED, type State } from '../cube/model'
import { OLL, OLL_2LOOK_CORNERS, OLL_2LOOK_EDGES, PLL, PLL_2LOOK_CORNERS, PLL_2LOOK_EDGES, type Alg } from './cfop-algs'
import { CFOP_DONE, f2lCaseNumber, f2lCases, solveCfop, type CfopOptions } from './cfop'
import { HOLD, STAGE_DONE } from './lbl'

const HELD = applyAlg(SOLVED, HOLD)
const U = ['', 'U', 'U2', "U'"]
const turn = (s: State, a: string) => (a ? applyAlg(s, a) : s)
const invert = (alg: string) =>
  alg.split(' ').reverse().map((m) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'")).join(' ')

// Pola OLL: di mana saja stiker kuning berada. PLL: seluruh kondisi, bebas putaran U di awal dan akhir.
const yellowMask = (s: State) => [...s].map((c) => (c === 'D' ? '1' : '0')).join('')
const ollClass = (s: State) => U.map((u) => yellowMask(turn(s, u))).sort()[0]

function closure(generators: string[], key: (s: State) => string) {
  const seen = new Map<string, State>([[key(HELD), HELD]])
  const queue = [HELD]
  for (const s of queue)
    for (const g of generators) {
      const t = applyAlg(s, g)
      if (!seen.has(key(t))) {
        seen.set(key(t), t)
        queue.push(t)
      }
    }
  return [...seen.values()]
}

describe('tabel kasus', () => {
  it.each([...OLL, ...PLL])('$name tidak merusak dua layer pertama', ({ alg }) => {
    expect(STAGE_DONE[3](applyAlg(HELD, alg))).toBe(true)
  })

  it.each(PLL)('$name tidak mengubah orientasi', ({ alg }) => {
    expect(STAGE_DONE[5](applyAlg(HELD, alg))).toBe(true)
  })

  it('57 algoritma OLL mencakup 57 kasus yang berbeda', () => {
    const classes = new Map<string, string>()
    for (const a of OLL) {
      const c = ollClass(applyAlg(HELD, invert(a.alg)))
      expect(classes.get(c), `${a.name} sama dengan ${classes.get(c)}`).toBeUndefined()
      classes.set(c, a.name)
    }
    expect(classes.has(ollClass(HELD))).toBe(false)
    expect(classes.size).toBe(57)
  })

  it('21 algoritma PLL mencakup 21 kasus yang berbeda', () => {
    const owner = new Map<State, string>()
    for (const a of PLL) {
      const base = applyAlg(HELD, invert(a.alg))
      expect(STAGE_DONE[7](base), a.name).toBe(false)
      for (const pre of U)
        for (const post of U) {
          // Konjugasi dan AUF dari kasus yang sama.
          const s = turn(applyAlg(turn(HELD, pre), invert(a.alg)), post)
          expect(owner.get(s) ?? a.name, `${a.name} bentrok`).toBe(a.name)
          owner.set(s, a.name)
        }
    }
    expect(new Set(owner.values()).size).toBe(21)
    // 288 kondisi last layer yang sudah terorientasi, dikurangi 4 yang tinggal putar U.
    expect(owner.size).toBe(284)
  })

  it('F2L: 150 posisi pasangan, 41 kasus', () => {
    expect(f2lCases().size).toBe(150)
    const numbers = new Set<number>()
    for (const path of f2lCases().values()) {
      if (!path.length) continue
      let s = HELD
      for (const m of [...path].reverse()) s = applyAlg(s, invert(m))
      numbers.add(f2lCaseNumber(s))
      expect(STAGE_DONE[3](applyAlg(s, path.join(' ')))).toBe(true)
    }
    expect([...numbers].sort((a, b) => a - b)).toEqual(Array.from({ length: 41 }, (_, i) => i + 1))
  })

  it('jumlah kasus 2-look: 10 OLL dan 6 PLL', () => {
    expect(OLL_2LOOK_EDGES.length + OLL_2LOOK_CORNERS.length).toBe(10)
    expect(PLL_2LOOK_CORNERS.length + PLL_2LOOK_EDGES.length).toBe(6)
  })
})

const algs = (list: Alg[]) => list.map((a) => a.alg)
const full: CfopOptions = { fullOll: true, fullPll: true }
const twoLook: CfopOptions = { fullOll: false, fullPll: false }
const finish = (start: State, o: CfopOptions) =>
  solveCfop(start, o).chunks.reduce((s, c) => applyAlg(s, c.moves.join(' ')), start)

describe.each([['2-look', twoLook], ['full', full]])('solver CFOP %s', (label, options) => {
  it('semua 216 kondisi orientasi last layer selesai', () => {
    const states = closure([...algs(OLL), 'U'], yellowMask)
    expect(states).toHaveLength(216)
    for (const s of states) expect(normalize(finish(normalize(s), options))).toBe(SOLVED)
  }, 120_000)

  it('semua 288 kondisi permutasi last layer selesai', () => {
    const states = closure([...algs(PLL), 'U'], (s) => s)
    expect(states).toHaveLength(288)
    for (const s of states) expect(normalize(finish(normalize(s), options))).toBe(SOLVED)
  }, 120_000)

  it('10.000 scramble acak selesai, dan tiap tahap mencapai targetnya', () => {
    let seed = 12345
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let moves = 0
    let slowest = 0
    for (let i = 0; i < 10_000; i++) {
      const start = applyAlg(SOLVED, randomScramble(25, random))
      const t0 = performance.now()
      const { chunks } = solveCfop(start, options)
      if (i > 0) slowest = Math.max(slowest, performance.now() - t0)
      let s = start
      chunks.forEach((c, k) => {
        s = applyAlg(s, c.moves.join(' '))
        moves += c.moves.length
        if (c.stage === 1 && c.moves[0] !== HOLD && c.moves.length > 8) throw new Error(`cross ${c.moves.length} gerakan`)
        if (k > 0 && chunks[k + 1]?.stage !== c.stage && !CFOP_DONE[c.stage - 1](s))
          throw new Error(`scramble ${i}: tahap ${c.stage} belum selesai di akhir tahapnya`)
      })
      if (!CFOP_DONE[3](s)) throw new Error(`scramble ${i}: belum selesai`)
    }
    console.log(`${label}: rata-rata ${Math.round(moves / 10_000)} gerakan, paling lambat ${Math.round(slowest)} ms`)
  }, 300_000)

  it('bisa dihitung ulang dari tengah panduan', () => {
    let seed = 777
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 25; i++) {
      let s = applyAlg(SOLVED, randomScramble(25, random))
      for (const move of solveCfop(s, options).chunks.flatMap((c) => c.moves)) {
        s = applyAlg(s, move)
        expect(normalize(finish(normalize(s), options))).toBe(SOLVED)
      }
    }
  }, 180_000)
})
