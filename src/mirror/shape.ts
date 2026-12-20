/** Ukuran potongan mirror cube. Satu satuan 3D = lapisan tengah. */
import { FACELETS } from '../cube/model'

/**
 * Mirror cube standar 57 mm (hjreggel.net/fun/fc_mods.html): lapisan tengah 19 mm, lapisan luar
 * 9, 13, 17, 21, 25, 29 mm. Merek lain bisa sedikit beda, ini hanya memengaruhi gambar 3D.
 */
export const thickness = (level: string) => (9 + 4 * ((level === '?' ? 3.5 : Number(level)) - 1)) / 19

const AT = new Map<string, number>(FACELETS.map((f, i) => [`${f.pos.join()}|${f.normal.join()}`, i]))

/** Balok milik potongan di posisi `pos`: tiap sisi luarnya setebal stiker yang menghadap ke sana. */
export function boxAt(pos: number[], levels: string): { center: number[]; size: number[] } {
  const span = pos.map((p, axis) => {
    if (!p) return [-0.5, 0.5]
    const normal = [0, 0, 0]
    normal[axis] = p
    const out = 0.5 + thickness(levels[AT.get(`${pos.join()}|${normal.join()}`)!])
    return p > 0 ? [0.5, out] : [-out, -0.5]
  })
  return { center: span.map(([a, b]) => (a + b) / 2), size: span.map(([a, b]) => b - a) }
}
