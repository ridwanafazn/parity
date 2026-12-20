/** Bentuk data Pyraminx yang disimpan di browser, dipisah dari store supaya bisa dites. */
import { COLORS, EMPTY_RAW, readColors, type Color, type Raw } from '../../pyraminx/colors'

export type Method = 'pemula' | 'terpendek'
export type Guide = { start: Raw; method: Method; step: number; checked: number }
export type Saved = {
  puzzle: '3x3' | 'pyraminx' | 'mirror'
  raw: Raw
  brush: Color
  mode: 'camera' | 'manual'
  method: Method
  guide: Guide | null
}

export const INITIAL_SAVED: Saved = { puzzle: '3x3', raw: EMPTY_RAW, brush: 'm', mode: 'camera', method: 'pemula', guide: null }

/** Data tersimpan yang bentuknya rusak tidak boleh membuat app blank. */
export function sanitize(saved: unknown): Saved {
  const s = { ...INITIAL_SAVED, ...(saved && typeof saved === 'object' ? (saved as Partial<Saved>) : {}) }
  if (s.puzzle !== 'pyraminx' && s.puzzle !== 'mirror') s.puzzle = '3x3'
  if (typeof s.raw !== 'string' || !/^[mhbk?]{36}$/.test(s.raw)) s.raw = EMPTY_RAW
  if (!COLORS.includes(s.brush)) s.brush = 'm'
  if (s.mode !== 'manual') s.mode = 'camera'
  if (s.method !== 'terpendek') s.method = 'pemula'
  const g = s.guide
  if (g && (typeof g.start !== 'string' || !readColors(g.start).ok || !Number.isInteger(g.step) || !['pemula', 'terpendek'].includes(g.method))) s.guide = null
  return s
}
