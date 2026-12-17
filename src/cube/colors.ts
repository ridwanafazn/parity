import type { Face } from './model'

export const STICKER_HEX: Record<Face, string> = {
  U: '#F5F5F0', R: '#C8102E', F: '#009A44', D: '#F5C800', L: '#FF6A13', B: '#0046AD',
}
/** Warna huruf di atas stiker, dipilih supaya kontrasnya cukup. */
export const STICKER_INK: Record<Face, string> = {
  U: '#171715', R: '#FFFFFF', F: '#000000', D: '#171715', L: '#171715', B: '#FFFFFF',
}
export const INITIAL: Record<Face, string> = { U: 'P', R: 'M', F: 'H', D: 'K', L: 'O', B: 'B' }
export const BODY_HEX = '#1A1A1A'
