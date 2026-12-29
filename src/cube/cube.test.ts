import { describe, expect, it } from 'vitest'
import { applyAlg, EMPTY, parseAlg, randomScramble, SOLVED } from './model'
import { validate } from './validate'

const repeat = (alg: string, n: number) => Array(n).fill(alg).join(' ')
const swap = (s: string, pairs: [number, number][]) => {
  const a = s.split('')
  for (const [i, j] of pairs) [a[i], a[j]] = [a[j], a[i]]
  return a.join('')
}

describe('gerakan', () => {
  it.each([...'URFDLBMESxyzurfdlb'])('%s empat kali kembali ke awal', (m) => {
    expect(applyAlg(SOLVED, m)).toHaveLength(54)
    const s = applyAlg(SOLVED, "R U F'")
    expect(applyAlg(s, repeat(m, 4))).toBe(s)
    expect(applyAlg(s, `${m} ${m}'`)).toBe(s)
    expect(applyAlg(s, `${m}2`)).toBe(applyAlg(s, `${m} ${m}`))
  })

  // Arah putaran dicek terhadap stiker yang diketahui, bukan hanya siklus.
  it('arah R, U, F benar', () => {
    const at = (alg: string, i: number) => applyAlg(SOLVED, alg)[i]
    expect(at('R', 2)).toBe('F') // depan naik ke atas
    expect(at('U', 18)).toBe('R') // kanan pindah ke depan
    expect(at('F', 9)).toBe('U') // atas pindah ke kanan
    expect(at('D', 24)).toBe('L')
    expect(at('L', 18)).toBe('U')
    expect(at('B', 0)).toBe('R')
  })

  it('slice, wide, dan rotasi konsisten', () => {
    expect(applyAlg(SOLVED, 'x')).toBe(applyAlg(SOLVED, "R M' L'"))
    expect(applyAlg(SOLVED, 'y')).toBe(applyAlg(SOLVED, "U E' D'"))
    expect(applyAlg(SOLVED, 'z')).toBe(applyAlg(SOLVED, "F S B'"))
    expect(applyAlg(SOLVED, 'Rw')).toBe(applyAlg(SOLVED, "R M'"))
  })

  it('identitas yang dikenal', () => {
    expect(applyAlg(SOLVED, repeat("R U R' U'", 6))).toBe(SOLVED)
    expect(applyAlg(SOLVED, repeat("R U R' U R U2 R'", 6))).toBe(SOLVED)
  })

  it('menolak notasi asing', () => {
    expect(() => parseAlg('R Q')).toThrow()
  })
})

describe('validasi', () => {
  it('rubik selesai valid', () => expect(validate(SOLVED)).toEqual({ ok: true }))

  it('2.000 scramble acak valid', () => {
    for (let i = 0; i < 2000; i++) expect(validate(applyAlg(SOLVED, randomScramble()))).toEqual({ ok: true })
  })

  const cases: [string, string, string][] = [
    ['kosong', EMPTY, 'incomplete'],
    ['jumlah warna salah', 'R' + SOLVED.slice(1), 'count'],
    ['sudut terpelintir', swap(SOLVED, [[8, 9], [8, 20]]), 'twist'],
    ['edge terbalik', swap(SOLVED, [[7, 19]]), 'flip'],
    ['dua edge tertukar', swap(SOLVED, [[10, 19]]), 'parity'],
    ['potongan cermin', swap(SOLVED, [[9, 20]]), 'piece'],
  ]
  it.each(cases)('%s', (_, state, kind) => {
    expect(validate(state)).toMatchObject({ ok: false, kind })
  })
})

describe('kondisi mustahil', () => {
  const twist = (s: string) => swap(s, [[8, 9], [8, 20]]) // pelintir sudut URF
  const flip = (s: string) => swap(s, [[7, 19]]) // balik edge UF
  const swapEdges = (s: string) => swap(s, [[5, 7], [10, 19]]) // tukar edge UR dan UF

  // Dari semua cara memasang ulang potongan, hanya 1 dari 12 kelas yang bisa diselesaikan.
  it('1.000 scramble x 12 cara bongkar pasang: hanya yang utuh dinyatakan valid', () => {
    for (let n = 0; n < 1000; n++) {
      const scramble = randomScramble()
      for (let t = 0; t < 3; t++)
        for (let f = 0; f < 2; f++)
          for (let p = 0; p < 2; p++) {
            let s = SOLVED
            for (let k = 0; k < t; k++) s = twist(s)
            if (f) s = flip(s)
            if (p) s = swapEdges(s)
            expect(validate(applyAlg(s, scramble)).ok).toBe(t + f + p === 0)
          }
    }
  }, 30_000)

  it('sudut terpelintir: satu sudut dipilihkan, dan memutarnya membuat rubik valid', () => {
    for (let n = 0; n < 500; n++)
      for (const start of [twist(SOLVED), twist(twist(SOLVED))]) {
        const s = applyAlg(start, randomScramble())
        const v = validate(s)
        if (v.ok || !v.fix) throw new Error('harus ada saran')
        const { state, slot } = v.fix
        expect(validate(state)).toEqual({ ok: true })
        expect([...s].flatMap((c, i) => (c !== state[i] ? [i] : []))).toEqual([...slot].sort((a, b) => a - b))
      }
    // Pelintiran di rubik yang selain itu selesai: sudut itulah yang dipilih.
    expect(validate(twist(SOLVED))).toMatchObject({ fix: { state: SOLVED } })
    // Kalau edge juga terbalik, memutar sudut saja tidak cukup.
    expect(validate(flip(twist(SOLVED)))).not.toHaveProperty('fix')
  })

  it('rubik nyata dengan sudut terpelintir', () => {
    const v = validate('UUUUUUUUURRRRRBDDFFFFFFFDLBLDRBDFDDDLLLBLLLLFBBBDBRRRB')
    expect(v).toMatchObject({ kind: 'twist', fix: { slot: [29, 26, 15] } })
    expect(!v.ok && v.message).toContain('sudut depan-kanan-bawah di tempatnya dengan jari, sampai biru menghadap bawah, kuning menghadap depan, merah menghadap kanan.')
  })

  it('potongan yang muncul dua kali', () => {
    // UF dibuat jadi putih-merah (sama dengan UR), DR jadi kuning-hijau: jumlah warna tetap 9.
    const a = SOLVED.split('')
    a[19] = 'R'
    a[16] = 'F'
    expect(validate(a.join(''))).toMatchObject({ ok: false, kind: 'piece', message: expect.stringContaining('dua kali') })
  })
})
