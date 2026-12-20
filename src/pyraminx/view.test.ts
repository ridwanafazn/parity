import { describe, expect, it } from 'vitest'
import { alignTo, COLORS, paint, readColors, type Scheme } from './colors'
import { moveAngle, NET_VERTICES, faceOf, point2, point3, rotate, SCAN, scanPoints, stickerCorners, type Vec } from './geometry'
import { applyAlg, formatMove, inLayer, orientations, parseAlg, randomScramble, SOLVED, STICKERS, turnWhole, VERTEX_POS } from './model'
import { classifyPyraminx, NO_SAMPLES } from '../vision/pyraminx-color'
import type { RGB } from '../vision/color'

let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const schemes: Scheme[] = COLORS.flatMap((a) =>
  COLORS.flatMap((b) => COLORS.flatMap((c) => COLORS.map((d): Scheme => ({ F: a, R: b, L: c, D: d })))),
).filter((s) => new Set(Object.values(s)).size === 4)
const scrambled = () => applyAlg(SOLVED, randomScramble(20, random))
const nearestSticker = (p: Vec) => {
  const d = STICKERS.map((b) => Math.hypot(...point3(b).map((x, k) => x - p[k])))
  return d.indexOf(Math.min(...d))
}
const MARKS = Array.from({ length: 36 }, (_, i) => String.fromCharCode(256 + i)).join('')

it.each(['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'].flatMap((m) => [m, `${m}'`]))('tampilan 3D memutar %s sama dengan model', (name) => {
  const [move] = parseAlg(name)
  expect(formatMove(move)).toBe(name)
  const after = applyAlg(MARKS, [move])
  STICKERS.forEach((b, i) => {
    const to = inLayer(i, move) ? nearestSticker(rotate(point3(b), VERTEX_POS[move.vertex], moveAngle(move))) : i
    expect(after[to]).toBe(MARKS[i])
  })
})

describe('jaring-jaring', () => {
  it('36 stiker punya tempat sendiri, dan tiap stiker berada di tengah ketiga sudutnya', () => {
    const at = STICKERS.map((b, i) => point2(b, NET_VERTICES[faceOf(i)]))
    expect(new Set(at.map((p) => p.map((x) => x.toFixed(3)).join())).size).toBe(36)
    STICKERS.forEach((b, i) => {
      const corners = stickerCorners(i)
      b.forEach((value, v) => expect(corners.reduce((sum, c) => sum + c[v], 0) / 3).toBeCloseTo(value))
    })
  })
})

describe('warna asli', () => {
  it('susunan warna apa pun dikenali dari potongan pusat', () => {
    expect(schemes).toHaveLength(24)
    for (const scheme of schemes) {
      const state = scrambled()
      expect(readColors(paint(state, scheme))).toEqual({ ok: true, state, scheme })
    }
  })

  it('12 arah pegang semuanya sah, dan bisa diputar kembali ke arah semula', () => {
    const state = scrambled()
    const raw = paint(state, schemes[0])
    const all = orientations(raw)
    expect(new Set(all).size).toBe(12)
    for (const o of all) {
      expect(readColors(o).ok).toBe(true)
      expect(alignTo(o, schemes[0])).toBe(raw)
    }
  })

  it('pusat yang warnanya mustahil ditolak', () => {
    const v = readColors(paint(SOLVED, { F: 'h', R: 'h', L: 'm', D: 'k' }))
    expect(v.ok).toBe(false)
  })
})

describe('scan', () => {
  const area = (at: (typeof SCAN)[number]['at']) => {
    const [a, b, c] = Object.values(at)
    return (b![0] - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (b![1] - a![1])
  }

  it('tiap sisi dilihat dari luar (tidak tercermin)', () => {
    const inOrder: Record<string, string[]> = { F: ['U', 'L', 'R'], R: ['U', 'R', 'B'], L: ['U', 'B', 'L'], D: ['B', 'R', 'L'] }
    for (const step of SCAN) {
      const [a, b, c] = inOrder[step.face].map((v) => step.at[v as 'U']!)
      // Sumbu y layar ke bawah, jadi urutan berlawanan jarum jam bernilai negatif.
      expect((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), step.face).toBeLessThan(0)
      expect(Math.abs(area(step.at))).toBeGreaterThan(0.5)
    }
  })

  it('merebahkan sudut atas menjauhi kamera menampilkan sisi bawah sesuai overlay', () => {
    // Kamera di sumbu +z, sisi depan menghadapnya. Puzzle diputar pada sumbu x sampai sisi bawah menghadap +z.
    const centroid = (vs: ('U' | 'L' | 'R' | 'B')[]) => [0, 1, 2].map((a) => vs.reduce((s, v) => s + VERTEX_POS[v][a], 0) / 3) as Vec
    const bottom = centroid(['L', 'R', 'B'])
    const angle = Math.atan2(bottom[1], bottom[2])
    expect(rotate(bottom, [1, 0, 0], angle)[1]).toBeCloseTo(0)
    expect(rotate(bottom, [1, 0, 0], angle)[2]).toBeGreaterThan(0)
    expect(rotate(VERTEX_POS.U, [1, 0, 0], angle)[2]).toBeLessThan(0)
    const at = SCAN[3].at
    for (const v of ['L', 'R', 'B'] as const) {
      const p = rotate(VERTEX_POS[v], [1, 0, 0], angle)
      // x ke kanan sama. y di layar ke bawah.
      expect(Math.sign(Math.round(p[0] * 100))).toBe(Math.sign(Math.round((at[v]![0] - 0.5) * 100)))
      expect(Math.sign(-p[1])).toBe(Math.sign(at[v]![1] - 0.5))
    }
  })

  it('instruksi putar membawa sisi berikutnya ke depan dengan posisi yang sama seperti di overlay', () => {
    // "Sisi di kiri layar" = sisi kanan pada frame kamera. Memutar seluruh puzzle searah U membawanya ke depan.
    let held = MARKS
    for (const step of [1, 2]) {
      held = turnWhole(held, 'U')
      const front = Array.from({ length: 9 }, (_, k) => held[k]).join('')
      const points = scanPoints(step)
      const frontPoints = scanPoints(0)
      frontPoints.forEach((p, k) => {
        const same = points.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)
        expect(front[k], `langkah ${step}`).toBe(MARKS[['F', 'R', 'L', 'D'].indexOf(SCAN[step].face) * 9 + same])
      })
    }
  })

  const RGBS: Record<string, RGB> = { m: [170, 45, 55], h: [45, 140, 80], b: [40, 80, 150], k: [200, 180, 60] }
  it.each([1, 0.65])('simulasi scan empat sisi dengan kecerahan %s menghasilkan kondisi semula', (light) => {
    for (let n = 0; n < 200; n++) {
      const scheme = schemes[Math.floor(random() * 24)]
      const raw = paint(scrambled(), scheme)
      const samples = { ...NO_SAMPLES }
      ;(['F', 'R', 'L', 'D'] as const).forEach((face, f) => {
        samples[face] = Array.from({ length: 9 }, (_, k) => RGBS[raw[f * 9 + k]].map((c) => c * light * (0.9 + random() * 0.2)) as RGB)
      })
      expect(classifyPyraminx(samples).raw).toBe(raw)
    }
  })

  it('sisi yang belum di-scan tetap kosong, dan koreksi pengguna dipakai', () => {
    const samples = { ...NO_SAMPLES, F: Array<RGB>(9).fill(RGBS.m) }
    const { raw } = classifyPyraminx(samples, { 0: 'k' })
    expect(raw).toBe('k' + 'm'.repeat(8) + '?'.repeat(27))
  })
})
