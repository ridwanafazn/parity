/** Letak stiker di ruang dan di jaring-jaring. Dipakai tampilan 3D, jaring-jaring, dan scan. */
import { FACE_VERTICES, STICKERS, VERTEX_POS, VERTICES, type Bary, type Face, type Move, type Vertex } from './model'

export type Vec = [number, number, number]
export type Point = [number, number]

export const faceOf = (i: number): Face => (['F', 'R', 'L', 'D'] as const)[Math.floor(i / 9)]

/** Tiga sudut segitiga kecil stiker `i`, dalam barisentrik per-sembilan. */
export function stickerCorners(i: number): Bary[] {
  const at = FACE_VERTICES[faceOf(i)].map((v) => VERTICES.indexOf(v))
  const own = at.map((k) => STICKERS[i][k])
  const up = own[0] % 3 === 1
  const base = own.map((n) => Math.floor(n / 3))
  return [0, 1, 2].map((corner) => {
    const b: Bary = [0, 0, 0, 0]
    // Segitiga tegak: satu koordinat naik. Segitiga terbalik: dua koordinat naik.
    at.forEach((k, j) => (b[k] = 3 * (base[j] + (up === (j === corner) ? 1 : 0))))
    return b
  })
}

/** Titik barisentrik pada segitiga yang sudutnya diberikan. Sudut yang tidak dipakai boleh kosong kalau bobotnya 0. */
export function point2(b: Bary, at: Partial<Record<Vertex, Point>>): Point {
  return VERTICES.reduce<Point>((p, v, k) => (b[k] ? [p[0] + (b[k] / 9) * at[v]![0], p[1] + (b[k] / 9) * at[v]![1]] : p), [0, 0])
}

export const point3 = (b: Bary, scale = 1): Vec =>
  VERTICES.reduce<Vec>((p, v, k) => p.map((x, a) => x + (b[k] / 9) * VERTEX_POS[v][a] * scale) as Vec, [0, 0, 0])

const H = Math.sqrt(3) / 2
/** Jaring-jaring: segitiga besar terbalik, sisi depan di tengah, L kiri, R kanan, D di bawah. */
export const NET_VERTICES: Record<Face, Partial<Record<Vertex, Point>>> = {
  F: { U: [0, 0], L: [-0.5, H], R: [0.5, H] },
  R: { U: [0, 0], R: [0.5, H], B: [1, 0] },
  L: { U: [0, 0], B: [-1, 0], L: [-0.5, H] },
  D: { L: [-0.5, H], R: [0.5, H], B: [0, 2 * H] },
}

/** Sudut putaran (radian) terhadap sumbu yang keluar dari sudut itu. Searah jarum jam dari luar = negatif. */
export const moveAngle = ({ turns }: Pick<Move, 'turns'>) => (turns === 1 ? -1 : 1) * ((2 * Math.PI) / 3)

/** Rumus Rodrigues. `axis` harus vektor satuan. */
export function rotate(p: Vec, axis: Vec, angle: number): Vec {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const dot = p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]
  const cross: Vec = [axis[1] * p[2] - axis[2] * p[1], axis[2] * p[0] - axis[0] * p[2], axis[0] * p[1] - axis[1] * p[0]]
  return p.map((x, i) => x * c + cross[i] * s + axis[i] * dot * (1 - c)) as Vec
}

// ---------- Scan kamera ----------

const TOP: Point = [0.5, 0.12]
const LEFT: Point = [0.07, 0.86]
const RIGHT: Point = [0.93, 0.86]

/**
 * Empat langkah scan, mulai dari sisi depan. `at` = posisi tiap sudut pada frame kamera (tidak di-mirror),
 * yaitu seperti sisi itu dilihat dari luar.
 */
export const SCAN: { face: Face; at: Partial<Record<Vertex, Point>>; how: string }[] = [
  { face: 'F', at: { U: TOP, L: LEFT, R: RIGHT }, how: 'Pilih satu sisi sebagai depan. Hadapkan ke kamera, dengan satu sudut di atas dan sisi datar di bawah.' },
  { face: 'R', at: { U: TOP, R: LEFT, B: RIGHT }, how: 'Sudut atas tetap di atas. Putar sampai sisi yang terlihat di kiri layar menghadap kamera.' },
  { face: 'L', at: { U: TOP, B: LEFT, L: RIGHT }, how: 'Sudut atas tetap di atas. Putar sekali lagi ke arah yang sama.' },
  { face: 'D', at: { L: [0.07, 0.14], R: [0.93, 0.14], B: [0.5, 0.88] }, how: 'Putar sekali lagi supaya sisi depan kembali menghadap kamera, lalu rebahkan sudut atas ke arahmu sampai sisi bawah menghadap kamera.' },
]

/** Titik tengah kesembilan stiker pada frame, untuk satu langkah scan. */
export function scanPoints(step: number): Point[] {
  const { face, at } = SCAN[step]
  const first = ['F', 'R', 'L', 'D'].indexOf(face) * 9
  return Array.from({ length: 9 }, (_, k) => point2(STICKERS[first + k], at))
}
