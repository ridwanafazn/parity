/** Klasifikasi warna stiker. Fungsi murni, tanpa DOM. */
import { FACES, type Face, type State } from '../cube/model'

export type RGB = [number, number, number]
export type Lab = [number, number, number]

export function toLab([r, g, b]: RGB): Lab {
  const lin = (v: number) => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047)
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B)
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

// Terang-gelap paling dipengaruhi bayangan, jadi bobotnya dikurangi.
export const distance = (p: Lab, q: Lab) => Math.hypot(0.6 * (p[0] - q[0]), p[1] - q[1], p[2] - q[2])

/** Referensi sebelum center sisi itu di-scan. */
const DEFAULT_REF: Record<Face, RGB> = {
  U: [225, 225, 220], R: [185, 30, 45], F: [30, 150, 70], D: [225, 195, 30], L: [240, 115, 30], B: [30, 75, 170],
}

/** Algoritma Hungarian: untuk tiap baris, kolom pasangannya dengan total biaya minimum. */
export function assign(cost: number[][]): number[] {
  const n = cost.length
  const m = cost[0]?.length ?? 0
  const u = Array(n + 1).fill(0)
  const v = Array(m + 1).fill(0)
  const p = Array(m + 1).fill(0)
  const way = Array(m + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    p[0] = i
    let j0 = 0
    const minv = Array(m + 1).fill(Infinity)
    const used = Array(m + 1).fill(false)
    do {
      used[j0] = true
      const i0 = p[j0]
      let delta = Infinity
      let j1 = 0
      for (let j = 1; j <= m; j++) {
        if (used[j]) continue
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j]
        if (cur < minv[j]) {
          minv[j] = cur
          way[j] = j0
        }
        if (minv[j] < delta) {
          delta = minv[j]
          j1 = j
        }
      }
      for (let j = 0; j <= m; j++) {
        if (used[j]) {
          u[p[j]] += delta
          v[j] -= delta
        } else minv[j] -= delta
      }
      j0 = j1
    } while (p[j0] !== 0)
    do {
      const j1 = way[j0]
      p[j0] = p[j1]
      j0 = j1
    } while (j0)
  }
  const out = Array<number>(n)
  for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1
  return out
}

/** 9 sampel warna per sisi, null kalau sisi itu belum di-scan. */
export type Samples = Record<Face, RGB[] | null>
export const NO_SAMPLES: Samples = { U: null, R: null, F: null, D: null, L: null, B: null }

function references(samples: Samples): Lab[] {
  return FACES.map((f) => toLab(samples[f]?.[4] ?? DEFAULT_REF[f]))
}

export function nearest(rgb: RGB, samples: Samples): Face {
  const lab = toLab(rgb)
  const d = references(samples).map((r) => distance(lab, r))
  return FACES[d.indexOf(Math.min(...d))]
}

/**
 * Susun kondisi rubik dari sampel. `pins` adalah stiker yang dikoreksi pengguna.
 * Setelah keenam sisi ada, tiap warna dipaksa tepat 9 stiker.
 */
export function classify(samples: Samples, pins: Record<number, Face> = {}): { state: State; unsure: Set<number> } {
  const refs = references(samples)
  const out = Array<string>(54).fill('?')
  const unsure = new Set<number>()
  const free: { i: number; d: number[] }[] = []
  FACES.forEach((f, n) => {
    out[n * 9 + 4] = f
    samples[f]?.forEach((rgb, k) => {
      const i = n * 9 + k
      if (k === 4) return
      if (pins[i]) out[i] = pins[i]
      else {
        const lab = toLab(rgb)
        free.push({ i, d: refs.map((r) => distance(lab, r)) })
      }
    })
  })

  const complete = FACES.every((f) => samples[f])
  const room = FACES.map((f) => 9 - out.filter((s) => s === f).length)
  const slots = room.flatMap((n, c) => Array<number>(Math.max(0, n)).fill(c))
  const balanced = complete && slots.length === free.length
  const picked = balanced && free.length ? assign(free.map((s) => slots.map((c) => s.d[c]))).map((j) => slots[j]) : null

  free.forEach((s, n) => {
    const sorted = [...s.d].sort((a, b) => a - b)
    const best = s.d.indexOf(sorted[0])
    const c = picked ? picked[n] : best
    out[s.i] = FACES[c]
    if (c !== best || sorted[1] - sorted[0] < 12) unsure.add(s.i)
  })
  return { state: out.join(''), unsure }
}
