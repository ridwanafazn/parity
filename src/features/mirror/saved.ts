import type { State } from '../../cube/model'
import { validate } from '../../cube/validate'
import { EMPTY_RAW, LEVELS, SAMPLE_HEIGHTS, type Level, type Raw } from '../../mirror/levels'
import type { Method, SolveConfig } from '../../solver'

export type Saved = {
  raw: Raw
  brush: Level
  method: Method
  /** Tingkat tiap sisi (urutan U R F D L B) milik kubus yang sedang dipandu. */
  heights: string
  guide: ({ start: State; step: number; checked: number } & SolveConfig) | null
}

export const INITIAL_SAVED: Saved = { raw: EMPTY_RAW, brush: '1', method: 'lbl', heights: SAMPLE_HEIGHTS, guide: null }

/** Data tersimpan yang bentuknya rusak tidak boleh membuat app blank. */
export function sanitize(saved: unknown): Saved {
  const s = { ...INITIAL_SAVED, ...(saved && typeof saved === 'object' ? (saved as Partial<Saved>) : {}) }
  if (typeof s.raw !== 'string' || !/^[1-6?]{54}$/.test(s.raw)) s.raw = EMPTY_RAW
  if (!LEVELS.includes(s.brush)) s.brush = '1'
  if (s.method !== 'cfop') s.method = 'lbl'
  const heightsOk = typeof s.heights === 'string' && [...s.heights].sort().join('') === '123456'
  if (!heightsOk) s.heights = SAMPLE_HEIGHTS
  const g = s.guide
  if (g && (!heightsOk || typeof g.start !== 'string' || !validate(g.start).ok || !Number.isInteger(g.step))) s.guide = null
  return s
}
