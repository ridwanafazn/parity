import { describe, expect, it } from 'vitest'
import { applyAlg, AXIALS, EDGES, FACE_VERTICES, FACES, formatMove, parseAlg, randomScramble, SOLVED, STICKERS, TIPS, VERTEX_POS, type State } from './model'
import { encode, EDGE_STATES, firstUnsolvedStage, optimalLength, solveBeginner, solveOptimal, STAGE_DONE, STATES, tableCoverage, TOP_ALGS } from './solver'
import { validate } from './validate'

let seed = 2026
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const MOVES = ['U', "U'", 'L', "L'", 'R', "R'", 'B', "B'", 'u', "u'", 'l', "l'", 'r', "r'", 'b', "b'"]
const swapAt = (s: State, from: number[], to: number[]) => {
  const out = [...s]
  from.forEach((i, k) => (out[i] = s[to[k]]))
  return out.join('')
}

describe('model', () => {
  it('36 stiker: 4 ujung, 4 pusat, 6 edge, tanpa tumpang tindih', () => {
    expect(new Set(STICKERS.map((b) => b.join())).size).toBe(36)
    const all = [...TIPS, ...AXIALS, ...EDGES].flat()
    expect(all).toHaveLength(36)
    expect(new Set(all).size).toBe(36)
  })

  it('urutan sudut tiap sisi berlawanan jarum jam dilihat dari luar', () => {
    for (const face of FACES) {
      const [t, l, r] = FACE_VERTICES[face].map((v) => VERTEX_POS[v])
      const a = l.map((x, i) => x - t[i])
      const b = r.map((x, i) => x - t[i])
      const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      expect(normal.reduce((sum, x, i) => sum + x * (t[i] + l[i] + r[i]), 0), face).toBeGreaterThan(0)
    }
  })

  it.each(MOVES)('%s tiga kali kembali ke awal, dan sekali mengubah sesuatu', (m) => {
    const s = applyAlg(SOLVED, randomScramble(20, random))
    expect(applyAlg(s, `${m} ${m} ${m}`)).toBe(s)
    expect(applyAlg(SOLVED, m)).not.toBe(SOLVED)
  })

  it('U searah jarum jam dilihat dari atas: sisi depan pindah ke kiri (WCA 12e)', () => {
    // Stiker ujung atas: indeks 0 (depan), 9 (kanan), 18 (kiri).
    const s = applyAlg(SOLVED, 'u')
    expect([s[0], s[9], s[18]]).toEqual(['R', 'L', 'F'])
  })

  it('ujung hanya mengubah 3 stiker, dua lapis mengubah stiker di tiga sisi saja', () => {
    expect([...applyAlg(SOLVED, 'u')].filter((c, i) => c !== SOLVED[i])).toHaveLength(3)
    expect(applyAlg(SOLVED, 'U').slice(27)).toBe(SOLVED.slice(27))
  })

  it('notasi bolak-balik, dan yang tidak dikenal ditolak', () => {
    expect(parseAlg(MOVES.join(' ')).map(formatMove)).toEqual(MOVES)
    for (const bad of ['F', 'U2', 'x']) expect(() => parseAlg(bad)).toThrow()
  })
})

describe('validasi', () => {
  it('kondisi dari scramble selalu lolos', () => {
    for (let n = 0; n < 3000; n++) expect(validate(applyAlg(SOLVED, randomScramble(20, random))).ok).toBe(true)
  })

  const kind = (s: State) => {
    const v = validate(s)
    return v.ok ? 'ok' : v.kind
  }
  it('menolak kondisi mustahil', () => {
    expect(kind('?' + SOLVED.slice(1))).toBe('incomplete')
    expect(kind('R' + SOLVED.slice(1))).toBe('count')
    // Ujung dengan warna tercermin.
    expect(kind(swapAt(SOLVED, [TIPS[0][0], TIPS[0][1]], [TIPS[0][1], TIPS[0][0]]))).toBe('piece')
    expect(kind(swapAt(SOLVED, [...EDGES[0]], [EDGES[0][1], EDGES[0][0]]))).toBe('flip')
    // Dua edge tertukar.
    expect(kind(swapAt(SOLVED, [...EDGES[0], ...EDGES[1]], [...EDGES[1], ...EDGES[0]]))).toBe('parity')
  })

  it('pesan menyebut nama warna yang dipakai pengguna', () => {
    const v = validate('R' + SOLVED.slice(1), { F: 'hijau', R: 'biru', L: 'merah', D: 'kuning' })
    expect(!v.ok && v.message).toContain('hijau ada 8, biru ada 10')
  })
})

describe('solusi terpendek', () => {
  it('tabel mencakup semua 933.120 kondisi, maksimal 11 gerakan, rata-rata 7,7955', () => {
    // optimalLength melempar error untuk kondisi yang tidak ada di tabel, jadi loop ini juga membuktikan cakupannya.
    expect(STATES).toBe(933_120)
    let total = 0
    let max = 0
    // Angka maksimum dan rata-rata dicocokkan dengan jaapsch.net/puzzles/pyraminx.htm.
    for (let i = 0; i < STATES; i++) {
      const length = optimalLength({ edge: Math.floor(i / 81), axial: i % 81 })
      total += length
      max = Math.max(max, length)
    }
    expect(max).toBe(11)
    expect(total / STATES).toBeCloseTo(7.7955, 3)
  })

  it('2000 scramble selesai, termasuk ujung', () => {
    for (let n = 0; n < 2000; n++) {
      const s = applyAlg(SOLVED, randomScramble(25, random))
      const moves = solveOptimal(s)
      expect(applyAlg(s, moves)).toBe(SOLVED)
      expect(moves.filter((m) => !m.tip).length).toBeLessThanOrEqual(11)
      expect(moves.filter((m) => m.tip).length).toBeLessThanOrEqual(4)
    }
  })
})

/** Jalankan solusi pemula dan pastikan tiap tahap mencapai targetnya. */
function follow(start: State) {
  const { chunks, firstStage } = solveBeginner(start)
  let s = start
  chunks.forEach((c, i) => {
    s = applyAlg(s, c.moves.join(' '))
    const last = chunks[i + 1]?.stage !== c.stage
    if (last && !STAGE_DONE[c.stage - 1](s)) throw new Error(`tahap ${c.stage} belum selesai: ${start}`)
  })
  if (s !== SOLVED) throw new Error(`belum selesai: ${start}`)
  return { chunks, firstStage }
}

describe('metode pemula', () => {
  it('algoritma atas hanya mengubah tiga edge atas', () => {
    for (const { alg } of TOP_ALGS) {
      const s = applyAlg(SOLVED, alg)
      expect(STAGE_DONE[2](s), alg).toBe(true)
      expect(s).not.toBe(SOLVED)
    }
  })

  // Ujung dan pusat diselesaikan lebih dulu, terpisah dari edge. Jadi cukup: semua kondisi edge, dan semua kondisi ujung + pusat.
  it('menyelesaikan semua 11.520 susunan edge', () => {
    // Satu contoh state untuk tiap susunan edge, dikumpulkan dengan menjalar dari kondisi selesai tanpa mengubah pusat.
    const seen = new Map<number, State>([[encode(SOLVED).edge, SOLVED]])
    const queue: State[] = [SOLVED]
    for (const s of queue)
      for (const alg of ["U", "R", "L", "B"]) {
        const t = applyAlg(s, alg)
        const { edge } = encode(t)
        if (seen.has(edge)) continue
        seen.set(edge, t)
        queue.push(t)
      }
    expect(seen.size).toBe(EDGE_STATES)
    for (const s of queue) {
      expect(validate(s).ok).toBe(true)
      follow(s)
    }
  }, 120_000)

  it('menyelesaikan semua kombinasi ujung dan pusat', () => {
    const power = (moves: string[], n: number) =>
      moves.flatMap((v, i) => Array<string>(Math.floor(n / 3 ** i) % 3).fill(v)).join(' ')
    for (let axial = 0; axial < 81; axial++)
      for (let tips = 0; tips < 81; tips++) {
        const s = applyAlg(SOLVED, `${power(['U', 'L', 'R', 'B'], axial)} ${power(['u', 'l', 'r', 'b'], tips)}`)
        expect(validate(s).ok).toBe(true)
        follow(s)
      }
  }, 120_000)

  // Tahap 1 dan 2 dihitung langsung. Tahap 3 dan 4 memakai tabel, jadi tabel yang penuh berarti semua 933.120 kondisi selesai.
  it('tiap tabel mencakup semua susunan yang bisa masuk ke tahapnya', () => {
    const { inserts, top } = tableCoverage()
    // Semua susunan edge dikali tiga arah pusat atas, untuk tiap kombinasi edge bawah yang dituju.
    expect(inserts).toEqual(Array(7).fill(EDGE_STATES * 3))
    // Lapis bawah beres: 3 susunan genap tiga edge atas dikali 4 pola terbalik.
    expect(top).toBe(12)
  }, 60_000)

  it('5000 scramble acak selesai, dan tahap awalnya dikenali', () => {
    for (let n = 0; n < 5000; n++) {
      const s = applyAlg(SOLVED, randomScramble(25, random))
      const { chunks, firstStage } = follow(s)
      expect(firstStage).toBe(firstUnsolvedStage(s))
      expect(chunks[0].stage).toBe(firstStage)
    }
  }, 120_000)

  it('panjang solusi tetap wajar untuk dipandu', () => {
    let total = 0
    let max = 0
    for (let n = 0; n < 2000; n++) {
      const length = solveBeginner(applyAlg(SOLVED, randomScramble(25, random))).chunks.flatMap((c) => c.moves).length
      total += length
      max = Math.max(max, length)
    }
    console.info(`metode pemula: rata-rata ${(total / 2000).toFixed(1)}, maksimal ${max} gerakan`)
    expect(max).toBeLessThanOrEqual(60)
  })

  it('rubik selesai tidak butuh gerakan', () => expect(solveBeginner(SOLVED)).toEqual({ chunks: [], firstStage: 5 }))
})
