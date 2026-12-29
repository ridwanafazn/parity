import { describe, expect, it } from 'vitest'
import { applyAlg, FACES, randomScramble, SOLVED, type Face } from '../cube/model'
import { EMPTY_RAW, readLevels } from './levels'

// Susunan tebal per sisi (urutan U R F D L B). Sengaja tidak berpasangan rapi.
const HEIGHTS = ['1', '3', '5', '6', '2', '4']
const paint = (state: string) => [...state].map((f) => HEIGHTS[FACES.indexOf(f as Face)]).join('')

describe('tebal mirror cube', () => {
  it('kondisi acak terbaca kembali persis, apa pun susunan tebalnya', () => {
    for (let n = 0; n < 500; n++) {
      const state = applyAlg(SOLVED, randomScramble())
      expect(readLevels(paint(state))).toEqual({ ok: true, state })
    }
  })

  it('awalnya hanya center atas yang terisi', () => {
    expect(EMPTY_RAW.replace(/\?/g, '')).toBe('1')
    expect(readLevels(EMPTY_RAW)).toMatchObject({ ok: false, message: 'Masih ada 53 stiker yang belum diisi.' })
  })

  it('center kembar ditolak dan disorot', () => {
    const raw = paint(SOLVED)
    const bad = raw.slice(0, 4) + '3' + raw.slice(5)
    expect(readLevels(bad)).toMatchObject({ ok: false, highlight: [4, 13] })
  })

  it('kondisi mustahil ditolak tanpa menyebut warna', () => {
    const swap = (s: string, i: number, j: number) => {
      const a = [...s]
      ;[a[i], a[j]] = [a[j], a[i]]
      return a.join('')
    }
    const twisted = swap(swap(SOLVED, 8, 9), 8, 20)
    expect(readLevels(paint(twisted))).toMatchObject({ ok: false, highlight: [8, 9, 20], message: expect.stringContaining('sampai tebal 1 menghadap atas') })
    for (const bad of [swap(SOLVED, 7, 19), swap(SOLVED, 8, 9), twisted]) {
      const r = readLevels(paint(bad))
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.message).not.toMatch(/warna|putih|merah/i)
    }
  })
})
