import { describe, expect, it } from 'vitest'
import { applyAlg, normalize, randomScramble, SOLVED } from '../cube/model'
import { firstUnsolvedStage, HOLD, solve, STAGE_DONE } from './lbl'

function mulberry32(a: number) {
  return () => {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const N = 10_000

describe('solver LBL', () => {
  it('rubik selesai tidak diberi langkah', () => {
    expect(solve(SOLVED).chunks).toEqual([])
  })

  it('10.000 scramble acak selesai, dan tiap tahap mencapai targetnya', () => {
    const random = mulberry32(42)
    let slowest = 0
    let moves = 0
    for (let i = 0; i < N; i++) {
      const start = applyAlg(SOLVED, randomScramble(25, random))
      const t0 = performance.now()
      const { chunks } = solve(start)
      slowest = Math.max(slowest, performance.now() - t0)
      let s = start
      chunks.forEach((c, k) => {
        s = applyAlg(s, c.moves.join(' '))
        moves += c.moves.length
        if (chunks[k + 1]?.stage !== c.stage && !STAGE_DONE[c.stage - 1](s))
          throw new Error(`scramble ${i}: tahap ${c.stage} belum selesai di akhir tahapnya`)
      })
      if (!STAGE_DONE[7](s)) throw new Error(`scramble ${i}: belum selesai`)
    }
    console.log(`rata-rata ${Math.round(moves / N)} gerakan, paling lambat ${Math.round(slowest)} ms`)
  }, 600_000)

  it('bisa dihitung ulang dari titik mana pun di tengah panduan', () => {
    const random = mulberry32(7)
    for (let i = 0; i < 200; i++) {
      let s = applyAlg(SOLVED, randomScramble(25, random))
      for (const move of solve(s).chunks.flatMap((c) => c.moves)) {
        s = applyAlg(s, move)
        const from = normalize(s)
        const end = solve(from).chunks.reduce((t, c) => applyAlg(t, c.moves.join(' ')), from)
        if (normalize(end) !== SOLVED) throw new Error(`gagal dari ${from}`)
      }
    }
  }, 180_000)

  it('mendeteksi tahap dari kondisi setengah jadi', () => {
    const at = (alg: string) => firstUnsolvedStage(applyAlg(applyAlg(SOLVED, HOLD), alg))
    expect(at('')).toBe(9)
    expect(at("R U' R U R U R U' R' U' R2")).toBe(8)
    expect(at("R' F R' B2 R F' R' B2 R2")).toBe(7)
    expect(at("R U R' U R U2 R'")).toBe(6)
    expect(at("F R U R' U' F'")).toBe(5)
  })
})
