import { describe, expect, it } from 'vitest'
import { applyAlg, FACES, randomScramble, SOLVED, type Face, type State } from '../cube/model'
import { assign, classify, NO_SAMPLES, type RGB, type Samples } from './color'

const BASE: Record<Face, RGB> = {
  U: [215, 218, 210], R: [175, 35, 50], F: [40, 140, 75], D: [215, 190, 45], L: [230, 110, 40], B: [35, 70, 155],
}

function photograph(state: State, light: RGB, noise: number, seed: number): Samples {
  let x = seed
  const rand = () => (x = (x * 16807) % 2147483647) / 2147483647
  const out = { ...NO_SAMPLES }
  FACES.forEach((f, n) => {
    out[f] = [...state.slice(n * 9, n * 9 + 9)].map(
      (s) => BASE[s as Face].map((v, c) => Math.max(0, Math.min(255, v * light[c] + (rand() * 2 - 1) * noise))) as RGB,
    )
  })
  return out
}

describe('klasifikasi warna', () => {
  it('assign mencari total biaya minimum, bukan pilihan rakus', () => {
    expect(assign([[1, 2], [1, 10]])).toEqual([1, 0])
  })

  it.each<[string, RGB]>([
    ['netral', [1, 1, 1]],
    ['lampu hangat', [1.1, 0.95, 0.75]],
    ['lampu dingin', [0.88, 0.97, 1.12]],
    ['agak redup', [0.65, 0.65, 0.65]],
  ])('200 rubik acak terbaca tepat di %s', (_, light) => {
    for (let n = 1; n <= 200; n++) {
      const state = applyAlg(SOLVED, randomScramble())
      expect(classify(photograph(state, light, 12, n)).state).toBe(state)
    }
  })

  // Webcam mengatur ulang exposure dan white balance tiap kali sisinya ganti.
  it('minimal 50 dari 54 stiker benar saat tiap sisi punya exposure dan tint sendiri', () => {
    let x = 99
    const rand = () => (x = (x * 16807) % 2147483647) / 2147483647
    let worst = 54
    let perfect = 0
    for (let n = 1; n <= 200; n++) {
      const state = applyAlg(SOLVED, randomScramble(25, rand))
      const samples = { ...NO_SAMPLES }
      for (const f of FACES) {
        const gain = 0.75 + rand() * 0.5
        const tint = (rand() * 2 - 1) * 0.08
        samples[f] = photograph(state, [gain * (1 + tint), gain, gain * (1 - tint)], 12, n * 7 + FACES.indexOf(f) + 1)[f]
      }
      const read = classify(samples).state
      const correct = [...read].filter((s, i) => s === state[i]).length
      worst = Math.min(worst, correct)
      if (correct === 54) perfect++
    }
    console.log(`exposure per sisi: ${perfect}/200 rubik terbaca sempurna, terburuk ${worst}/54`)
    expect(worst).toBeGreaterThanOrEqual(50)
  })

  it('tiap warna tetap 9 walaupun satu stiker terbaca mirip warna lain', () => {
    const samples = photograph(SOLVED, [1, 1, 1], 0, 1)
    samples.R![0] = [210, 85, 43] // merah yang condong ke oranye
    const { state, unsure } = classify(samples)
    expect(state).toBe(SOLVED)
    expect(unsure.has(9)).toBe(true)
  })

  it('koreksi pengguna tidak pernah ditimpa', () => {
    const { state } = classify(photograph(SOLVED, [1, 1, 1], 0, 1), { 0: 'R' })
    expect(state[0]).toBe('R')
    for (const f of FACES) expect([...state].filter((s) => s === f)).toHaveLength(9)
  })

  it('sisi yang belum di-scan tetap kosong', () => {
    const samples = { ...NO_SAMPLES, F: photograph(SOLVED, [1, 1, 1], 0, 1).F }
    const { state } = classify(samples)
    expect(state.slice(18, 27)).toBe('FFFFFFFFF')
    expect(state.slice(0, 9)).toBe('????U????')
  })
})
