import { expect, it } from 'vitest'
import { applyAlg, FACES, type Face } from '../../cube/model'
import { ORDER } from './order'

// Putar rubik virtual sesuai instruksi, lalu cek apa yang dilihat kamera di depan.
const ROTATION: Record<Face, string> = { F: '', R: 'y', B: 'y2', L: "y'", U: "x'", D: 'x' }
const ids = Array.from({ length: 54 }, (_, i) => String.fromCharCode(256 + i)).join('')
const faceAt = (s: string, position: Face) => FACES[Math.floor((s.charCodeAt(FACES.indexOf(position) * 9 + 4) - 256) / 9)]

it.each(ORDER)('pegangan untuk sisi $face sesuai urutan stiker di model', (o) => {
  const held = applyAlg(ids, ROTATION[o.face])
  const n = FACES.indexOf(o.face) * 9
  expect(held.slice(18, 27)).toBe(ids.slice(n, n + 9))
  expect({ top: faceAt(held, 'U'), left: faceAt(held, 'L'), right: faceAt(held, 'R'), bottom: faceAt(held, 'D') }).toEqual({
    top: o.top, left: o.left, right: o.right, bottom: o.bottom,
  })
})
