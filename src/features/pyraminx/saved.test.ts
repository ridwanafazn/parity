import { expect, it } from 'vitest'
import { paint } from '../../pyraminx/colors'
import { SOLVED } from '../../pyraminx/model'
import { INITIAL_SAVED, sanitize } from './saved'

it('data kosong atau rusak kembali ke awal', () => {
  for (const bad of [undefined, null, 'x', {}]) expect(sanitize(bad)).toEqual(INITIAL_SAVED)
  expect(sanitize({ raw: 'UUU', brush: 'z', puzzle: 'skewb', guide: { start: 'x' } })).toEqual(INITIAL_SAVED)
})

it('sesi yang sah dipertahankan', () => {
  const guide = { start: paint(SOLVED, { F: 'h', R: 'b', L: 'm', D: 'k' }), method: 'pemula', step: 3, checked: 0 }
  expect(sanitize({ puzzle: 'pyraminx', guide }).guide).toEqual(guide)
})
