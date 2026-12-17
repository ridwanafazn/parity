/**
 * Solver Layer by Layer. Semua tahap dikerjakan dengan kuning di atas dan putih di bawah.
 * Huruf warna mengikuti model: U putih, R merah, F hijau, D kuning, L oranye, B biru.
 */
import { applyAlg, type Face, type State } from '../cube/model'

export type Chunk = { stage: number; why: string; moves: string[]; caseName?: string }
export type Solution = { chunks: Chunk[]; firstStage: number }

const WHITE = 'U'
const YELLOW = 'D'
const OFF: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 }
const at = (s: State, f: Face, k: number) => s[OFF[f] + k]
const center = (s: State, f: Face) => at(s, f, 4)
const SIDES: Face[] = ['F', 'R', 'B', 'L']

// Untuk tiap sisi samping: indeks edge atas di sisi U, dan indeks edge bawah di sisi D.
const TOP_EDGE: Record<string, number> = { F: 7, R: 5, B: 1, L: 3 }
const BOTTOM_EDGE: Record<string, number> = { F: 1, R: 5, B: 7, L: 3 }

const petals = (s: State) => [1, 3, 5, 7].filter((k) => at(s, 'U', k) === WHITE).length

const crossDone = (s: State) =>
  SIDES.every((f) => at(s, 'D', BOTTOM_EDGE[f]) === WHITE && at(s, f, 7) === center(s, f))
const layer1Done = (s: State) =>
  crossDone(s) &&
  [0, 2, 6, 8].every((k) => at(s, 'D', k) === WHITE) &&
  SIDES.every((f) => at(s, f, 6) === center(s, f) && at(s, f, 8) === center(s, f))
const layer2Done = (s: State) =>
  layer1Done(s) && SIDES.every((f) => at(s, f, 3) === center(s, f) && at(s, f, 5) === center(s, f))
const yellowCrossDone = (s: State) => layer2Done(s) && [1, 3, 5, 7].every((k) => at(s, 'U', k) === YELLOW)
const yellowFaceDone = (s: State) => layer2Done(s) && [...Array(9).keys()].every((k) => at(s, 'U', k) === YELLOW)
const cornersDone = (s: State) =>
  yellowFaceDone(s) && SIDES.every((f) => at(s, f, 0) === center(s, f) && at(s, f, 2) === center(s, f))
const solved = (s: State) => cornersDone(s) && SIDES.every((f) => at(s, f, 1) === center(s, f))

/** STAGE_DONE[n - 1](s): apakah tahap n (dan semua sebelumnya) sudah selesai. */
export const STAGE_DONE: ((s: State) => boolean)[] = [
  (s) => petals(s) === 4 || crossDone(s),
  crossDone, layer1Done, layer2Done, yellowCrossDone, yellowFaceDone, cornersDone, solved,
]

export function firstUnsolvedStage(s: State): number {
  // Dicek dari belakang: tahap yang lebih jauh mencakup tahap sebelumnya.
  for (let n = 8; n >= 1; n--) if (STAGE_DONE[n - 1](s)) return n + 1
  return 1
}

/** Cari deretan macro terpendek (BFS) sampai goal terpenuhi. */
function search(s: State, macros: string[], goal: (s: State) => boolean, maxDepth: number): string[] {
  let frontier: { s: State; path: string[] }[] = [{ s, path: [] }]
  for (let depth = 0; depth <= maxDepth; depth++) {
    for (const node of frontier) if (goal(node.s)) return node.path
    if (depth === maxDepth) break
    const next: typeof frontier = []
    for (const node of frontier)
      for (const m of macros) {
        const last = node.path[node.path.length - 1]
        if (last && !m.includes(' ') && !last.includes(' ') && last[0] === m[0]) continue
        next.push({ s: applyAlg(node.s, m), path: [...node.path, m] })
      }
    frontier = next
  }
  throw new Error('Solver tidak menemukan jalan')
}

const U_SETUPS = ['', 'U ', 'U2 ', "U' "]
const Y_SETUPS = ['', 'y ', 'y2 ', "y' "]
const FACE_MOVES = ['U', 'R', 'F', 'L', 'B', 'D'].flatMap((f) => [f, f + "'", f + '2'])

// DEST[m][i] = posisi baru stiker i setelah gerakan m. Dipakai pencarian daisy,
// yang cukup melacak 4 stiker putih alih-alih menyalin seluruh kondisi.
const DEST: number[][] = FACE_MOVES.map((m) => {
  const ids = Array.from({ length: 54 }, (_, i) => String.fromCharCode(256 + i)).join('')
  const after = applyAlg(ids, m)
  const dest = Array<number>(54)
  for (let j = 0; j < 54; j++) dest[after.charCodeAt(j) - 256] = j
  return dest
})
const EDGE_STICKERS = [0, 9, 18, 27, 36, 45].flatMap((o) => [1, 3, 5, 7].map((k) => o + k))

/** Deretan gerakan terpendek yang menambah jumlah kelopak daisy. */
function addPetal(s: State): string {
  const start = EDGE_STICKERS.filter((i) => s[i] === WHITE)
  const have = start.filter((i) => i < 9).length
  const path: number[] = []
  const dfs = (pos: number[], depth: number): boolean => {
    if (depth === 0) return pos.filter((i) => i < 9).length > have
    const last = path.length ? path[path.length - 1] : -3
    for (let m = 0; m < DEST.length; m++) {
      if (Math.floor(m / 3) === Math.floor(last / 3)) continue
      path.push(m)
      if (dfs(pos.map((i) => DEST[m][i]), depth - 1)) return true
      path.pop()
    }
    return false
  }
  for (let depth = 1; depth <= 7; depth++)
    if (dfs(start, depth)) return path.map((m) => FACE_MOVES[m]).join(' ')
  throw new Error('Kelopak tidak ditemukan')
}

const SEXY = "R U R' U'"
const INSERT_RIGHT = "U R U' R' U' F' U F"
const INSERT_LEFT = "U' L' U L U F U' F'"
const YELLOW_CROSS = "F R U R' U' F'"
const SUNE = "R U R' U R U2 R'"
const CORNER_CYCLE = "R' F R' B2 R F' R' B2 R2"
const EDGE_CYCLE = "R U' R U R U R U' R' U' R2"

export const HOLD = 'z2'
export const HOLD_WHY = 'Mulai dari pegangan putih di atas dan hijau di depan, lalu balik rubiknya. Semua langkah berikutnya dikerjakan dengan kuning di atas dan putih di bawah.'

/** `start` memakai posisi awal app: putih di atas, hijau di depan. */
export function solve(start: State): Solution {
  let s = applyAlg(start, HOLD)
  const firstStage = firstUnsolvedStage(s)
  const chunks: Chunk[] = []
  if (firstStage > 8) return { chunks, firstStage }

  let stage = 0
  const run = (why: string, alg: string) => {
    const moves = alg.trim().split(/\s+/).filter(Boolean)
    if (!moves.length) return
    chunks.push({ stage, why, moves })
    s = applyAlg(s, alg)
  }
  let guard = 0
  const loopUntil = (done: () => boolean, body: () => void) => {
    while (!done()) {
      if (++guard > 500) throw new Error(`Solver macet di tahap ${stage}`)
      body()
    }
  }

  stage = firstStage
  run(HOLD_WHY, HOLD)
  s = applyAlg(start, HOLD)

  if (firstStage <= 1) {
    stage = 1
    loopUntil(() => petals(s) === 4, () => {
      const alg = addPetal(s)
      run(`Bawa edge putih ke atas, di samping center kuning, tanpa mengurangi kelopak yang sudah ada. Setelah ini ada ${petals(applyAlg(s, alg))} dari 4 kelopak.`, alg)
    })
  }
  if (firstStage <= 2) {
    stage = 2
    loopUntil(() => crossDone(s), () => {
      for (const setup of U_SETUPS) {
        const t = setup ? applyAlg(s, setup) : s
        const f = SIDES.find((f) => at(t, 'U', TOP_EDGE[f]) === WHITE && at(t, f, 1) === center(t, f))
        if (f) {
          run(`Cocokkan warna samping kelopak dengan center di bawahnya, lalu putar sisi itu dua kali supaya edge putihnya turun ke tempat yang benar.`, `${setup}${f}2`)
          return
        }
      }
      // Kelopak habis tapi cross belum jadi (kondisi awal campuran): naikkan lagi edge yang salah.
      run('Edge putih ini belum di tempatnya. Naikkan dulu jadi kelopak.', addPetal(s))
    })
  }
  if (firstStage <= 3) {
    stage = 3
    const slotSolved = (t: State) =>
      at(t, 'D', 2) === WHITE && at(t, 'F', 8) === center(t, 'F') && at(t, 'R', 6) === center(t, 'R')
    loopUntil(() => layer1Done(s), () => {
      // Sudut putih di layer atas yang tempatnya di depan-kanan-bawah (setelah rotasi y).
      for (const y of Y_SETUPS)
        for (const u of U_SETUPS) {
          const t = applyAlg(s, y + u)
          const colors = [at(t, 'U', 8), at(t, 'F', 2), at(t, 'R', 0)]
          if ([WHITE, center(t, 'F'), center(t, 'R')].every((c) => colors.includes(c))) {
            run('Posisikan sudut putih tepat di atas tempatnya, di depan kanan.', y + u)
            let n = 0
            let probe = s
            while (!slotSolved(probe)) {
              probe = applyAlg(probe, SEXY)
              if (++n > 6) throw new Error('Sudut tidak masuk')
            }
            run(`Ulangi R U R' U' sebanyak ${n} kali. Gerakan ini keluar-masukkan sudut sambil memutarnya, sampai putihnya menghadap bawah.`, Array(n).fill(SEXY).join(' '))
            return
          }
        }
      for (const y of Y_SETUPS) {
        const t = y ? applyAlg(s, y) : s
        const colors = [at(t, 'D', 2), at(t, 'F', 8), at(t, 'R', 6)]
        if (colors.includes(WHITE) && !slotSolved(t)) {
          run("Ada sudut putih yang terjebak di bawah dengan posisi salah. Keluarkan dulu ke layer atas dengan R U R' U'.", y + SEXY)
          return
        }
      }
      throw new Error('Sudut putih tidak ditemukan')
    })
  }
  if (firstStage <= 4) {
    stage = 4
    loopUntil(() => layer2Done(s), () => {
      for (const y of Y_SETUPS)
        for (const u of U_SETUPS) {
          const t = applyAlg(s, y + u)
          if (at(t, 'F', 1) !== center(t, 'F')) continue
          const top = at(t, 'U', 7)
          if (top === center(t, 'R')) {
            run('Warna depan edge ini sudah cocok, dan warna atasnya milik sisi kanan. Masukkan ke kanan.', y + u + INSERT_RIGHT)
            return
          }
          if (top === center(t, 'L')) {
            run('Warna depan edge ini sudah cocok, dan warna atasnya milik sisi kiri. Masukkan ke kiri.', y + u + INSERT_LEFT)
            return
          }
        }
      for (const y of Y_SETUPS) {
        const t = y ? applyAlg(s, y) : s
        const a = at(t, 'F', 5)
        const b = at(t, 'R', 3)
        if (a !== YELLOW && b !== YELLOW && (a !== center(t, 'F') || b !== center(t, 'R'))) {
          run('Edge yang dibutuhkan terjebak di layer tengah. Keluarkan dulu dengan memasukkan edge lain ke tempatnya.', y + INSERT_RIGHT)
          return
        }
      }
      throw new Error('Edge tengah tidak ditemukan')
    })
  }
  if (firstStage <= 5) {
    stage = 5
    const path = search(s, U_SETUPS.map((u) => u + YELLOW_CROSS), yellowCrossDone, 4)
    for (const m of path) run("F R U R' U' F' mengubah pola kuning di atas: titik jadi L, L jadi garis, garis jadi plus. Gerakan U di depannya untuk menghadapkan pola dengan benar.", m)
  }
  if (firstStage <= 6) {
    stage = 6
    const path = search(s, U_SETUPS.map((u) => u + SUNE), yellowFaceDone, 5)
    for (const m of path) run('Algoritma Sune memutar tiga sudut kuning tanpa merusak dua layer di bawah. Diulang sampai seluruh sisi atas kuning.', m)
  }
  if (firstStage <= 7) {
    stage = 7
    const aligned = (t: State) => U_SETUPS.some((u) => cornersDone(u ? applyAlg(t, u) : t))
    const path = search(s, U_SETUPS.map((u) => u + CORNER_CYCLE), aligned, 4)
    for (const m of path) run('Algoritma ini menukar posisi tiga sudut kuning dan membiarkan yang keempat. Di tengah jalan rubik akan terlihat berantakan, itu normal.', m)
    const u = U_SETUPS.find((u) => cornersDone(u ? applyAlg(s, u) : s))!
    run('Keempat sudut sudah benar satu sama lain. Putar sisi atas sampai warnanya cocok dengan center.', u)
  }
  stage = 8
  const path = search(s, Y_SETUPS.map((y) => y + EDGE_CYCLE), solved, 4)
  for (const m of path) run('Algoritma ini menggeser tiga edge kuning terakhir. Putaran y di depannya memilih edge mana yang diam.', m)

  return { chunks, firstStage }
}
