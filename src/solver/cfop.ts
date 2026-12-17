/**
 * Solver CFOP. Pegangan sama dengan solver LBL: kuning di atas, putih di bawah.
 * Cross dicari optimal, F2L dari tabel 41 kasus yang dibangun sekali lewat BFS,
 * OLL dan PLL dari tabel algoritma.
 */
import { applyAlg, FACELETS, FACES, SOLVED, type Face, type State } from '../cube/model'
import {
  OLL, OLL_2LOOK_CORNERS, OLL_2LOOK_EDGES, PLL, PLL_2LOOK_CORNERS, PLL_2LOOK_EDGES, type Alg,
} from './cfop-algs'
import { HOLD, HOLD_WHY, STAGE_DONE, type Chunk, type Solution } from './lbl'

export type CfopOptions = { fullOll: boolean; fullPll: boolean }

const WHITE = 'U'
const OFF: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 }
const at = (s: State, f: Face, k: number) => s[OFF[f] + k]
const HELD = applyAlg(SOLVED, HOLD)

const crossDone = STAGE_DONE[1]
const f2lDone = STAGE_DONE[3]
const ollDone = STAGE_DONE[5]
const solved = STAGE_DONE[7]
export const CFOP_DONE = [crossDone, f2lDone, ollDone, solved]

export function firstUnsolvedCfopStage(s: State): number {
  for (let n = 4; n >= 1; n--) if (CFOP_DONE[n - 1](s)) return n + 1
  return 1
}

/** Semua stiker lain milik potongan yang sama dengan stiker i. */
const siblings = (i: number) =>
  FACELETS.flatMap((f, j) => (j !== i && f.pos.join() === FACELETS[i].pos.join() ? [j] : []))
const pieceSize = FACELETS.map((_, i) => siblings(i).length + 1)

/** Posisi stiker berwarna `color` pada potongan yang warna-warnanya persis `colors`. */
function findSticker(s: State, color: string, colors: string[]): number {
  const want = [...colors].sort().join('')
  for (let i = 0; i < 54; i++)
    if (s[i] === color && pieceSize[i] === colors.length && [i, ...siblings(i)].map((j) => s[j]).sort().join('') === want)
      return i
  throw new Error(`Potongan ${want} tidak ditemukan`)
}

// ---------- Cross: tabel jarak untuk semua posisi 4 edge putih ----------

const FACE_MOVES = ['U', 'R', 'F', 'L', 'B', 'D'].flatMap((f) => [f, f + "'", f + '2'])
const EDGE_STICKERS = FACES.flatMap((f) => [1, 3, 5, 7].map((k) => OFF[f] + k))
const EDGE_ID = new Map(EDGE_STICKERS.map((i, n) => [i, n]))
const EDGE_DEST: number[][] = FACE_MOVES.map((m) => {
  const ids = Array.from({ length: 54 }, (_, i) => String.fromCharCode(256 + i)).join('')
  const after = applyAlg(ids, m)
  const dest = Array<number>(24)
  for (const j of EDGE_STICKERS) dest[EDGE_ID.get(after.charCodeAt(j) - 256)!] = EDGE_ID.get(j)!
  return dest
})
const CROSS_COLORS = ['F', 'R', 'B', 'L']
const crossKey = (p: number[]) => ((p[0] * 24 + p[1]) * 24 + p[2]) * 24 + p[3]
const crossPositions = (s: State) => CROSS_COLORS.map((c) => EDGE_ID.get(findSticker(s, WHITE, [WHITE, c]))!)

let crossTable: Uint8Array | null = null
function crossDistances(): Uint8Array {
  if (crossTable) return crossTable
  const dist = new Uint8Array(24 ** 4).fill(255)
  let frontier = [crossPositions(HELD)]
  dist[crossKey(frontier[0])] = 0
  for (let d = 1; frontier.length; d++) {
    const next: number[][] = []
    for (const p of frontier)
      for (const dest of EDGE_DEST) {
        const q = [dest[p[0]], dest[p[1]], dest[p[2]], dest[p[3]]]
        const k = crossKey(q)
        if (dist[k] === 255) {
          dist[k] = d
          next.push(q)
        }
      }
    frontier = next
  }
  return (crossTable = dist)
}

function solveCross(s: State): string {
  const dist = crossDistances()
  let p = crossPositions(s)
  const out: string[] = []
  for (let d = dist[crossKey(p)]; d > 0; d--) {
    const m = EDGE_DEST.findIndex((dest) => dist[crossKey(p.map((i) => dest[i]))] === d - 1)
    out.push(FACE_MOVES[m])
    p = p.map((i) => EDGE_DEST[m][i])
  }
  return out.join(' ')
}

// ---------- F2L: 41 kasus untuk slot depan-kanan ----------

const Y_SETUPS = ['', 'y', 'y2', "y'"]
const U_SETUPS = ['', 'U', 'U2', "U'"]
const join = (...parts: string[]) => parts.filter(Boolean).join(' ')

// Setiap macro hanya menyentuh layer atas dan slot depan-kanan.
const F2L_MACROS = ['U', "U'", 'U2', "R U R'", "R U' R'", "R U2 R'", "F' U F", "F' U' F", "F' U2 F"]

const pairKey = (s: State) => {
  const f = at(s, 'F', 4)
  const r = at(s, 'R', 4)
  return `${findSticker(s, WHITE, [WHITE, f, r])},${findSticker(s, f, [f, r])}`
}

let f2lTable: Map<string, string[]> | null = null
export function f2lCases(): Map<string, string[]> {
  if (f2lTable) return f2lTable
  const inverse = (m: string) => (m.includes('2') ? m : m.includes("U'") ? m.replace("U'", 'U') : m.replace('U', "U'"))
  const table = new Map<string, string[]>([[pairKey(HELD), []]])
  let frontier = [{ s: HELD, path: [] as string[] }]
  while (frontier.length) {
    const next: typeof frontier = []
    for (const node of frontier)
      for (const m of F2L_MACROS) {
        const t = applyAlg(node.s, m)
        const k = pairKey(t)
        if (table.has(k)) continue
        const path = [inverse(m), ...node.path]
        table.set(k, path)
        next.push({ s: t, path })
      }
    frontier = next
  }
  return (f2lTable = table)
}

let f2lIds: Map<string, number> | null = null
/** Nomor kasus 1-41. Kondisi yang hanya beda putaran U dianggap kasus yang sama. */
export function f2lCaseNumber(s: State): number {
  if (!f2lIds) {
    f2lIds = new Map()
    const canon = new Map<string, number>()
    const solvedKey = pairKey(HELD)
    let n = 0
    const keys = [...f2lCases().keys()].sort()
    for (const k of keys) {
      if (k === solvedKey) continue
      let t = HELD
      // Bangun kondisi dengan kunci ini dengan membalik algoritmanya.
      for (const m of [...f2lCases().get(k)!].reverse()) {
        const inv = m.split(' ').reverse().map((x) => (x.endsWith('2') ? x : x.endsWith("'") ? x[0] : x + "'")).join(' ')
        t = applyAlg(t, inv)
      }
      const c = U_SETUPS.map((u) => (u ? pairKey(applyAlg(t, u)) : pairKey(t))).sort()[0]
      if (!canon.has(c)) canon.set(c, ++n)
      f2lIds.set(k, canon.get(c)!)
    }
  }
  return f2lIds.get(pairKey(s)) ?? 0
}

/** Gabungkan gerakan bersebelahan di sisi yang sama: R' R hilang, U U jadi U2. */
export function simplify(alg: string): string {
  const out: [string, number][] = []
  for (const token of alg.split(/\s+/).filter(Boolean)) {
    const base = token[0]
    const turns = token.includes('2') ? 2 : token.includes("'") ? 3 : 1
    const last = out[out.length - 1]
    if (last?.[0] === base) {
      last[1] = (last[1] + turns) % 4
      if (!last[1]) out.pop()
    } else out.push([base, turns])
  }
  return out.map(([b, t]) => b + ['', '', '2', "'"][t]).join(' ')
}

const slotSolved = (t: State) => {
  const f = at(t, 'F', 4)
  const r = at(t, 'R', 4)
  return at(t, 'D', 2) === WHITE && at(t, 'F', 8) === f && at(t, 'R', 6) === r && at(t, 'F', 5) === f && at(t, 'R', 3) === r
}
const UNDO_Y: Record<string, string> = { '': '', y: "y'", y2: 'y2', "y'": 'y' }

/** Gerakan terpendek (maksimal dua kali keluarkan slot) sampai satu pasangan bisa dikerjakan. */
function freePair(s: State): string | null {
  const frontier = [{ s, path: [] as string[] }]
  for (const node of frontier) {
    const ready = Y_SETUPS.some((y) => {
      const t = y ? applyAlg(node.s, y) : node.s
      return !slotSolved(t) && f2lCases().has(pairKey(t))
    })
    if (ready && node.path.length) return node.path.join(' ')
    if (node.path.length === 2) continue
    for (const y of Y_SETUPS) {
      if (slotSolved(y ? applyAlg(node.s, y) : node.s)) continue
      for (const u of U_SETUPS) {
        const alg = join(u, y, "R U R'", UNDO_Y[y])
        frontier.push({ s: applyAlg(node.s, alg), path: [...node.path, alg] })
      }
    }
  }
  return null
}

// ---------- Solver ----------

export function solveCfop(start: State, options: CfopOptions): Solution {
  let s = applyAlg(start, HOLD)
  const firstStage = firstUnsolvedCfopStage(s)
  const chunks: Chunk[] = []
  if (firstStage > 4) return { chunks, firstStage }

  let stage = firstStage
  const run = (why: string, alg: string, caseName?: string) => {
    const moves = alg.split(/\s+/).filter(Boolean)
    if (!moves.length) return
    chunks.push({ stage, why, moves, ...(caseName ? { caseName } : {}) })
    s = applyAlg(s, alg)
  }
  chunks.push({ stage, why: HOLD_WHY, moves: [HOLD] })

  if (firstStage <= 1) {
    stage = 1
    run('Ini jalan terpendek untuk memasang keempat edge putih di bawah sekaligus, dengan warna samping langsung cocok.', solveCross(s))
  }

  if (firstStage <= 2) {
    stage = 2
    for (let guard = 0; !f2lDone(s); guard++) {
      if (guard > 40) throw new Error('Solver macet di F2L')
      let best: { setup: string; alg: string; n: number } | null = null
      for (const y of Y_SETUPS) {
        const t = y ? applyAlg(s, y) : s
        const path = f2lCases().get(pairKey(t))
        if (path?.length === 0) continue
        if (path) {
          const alg = simplify(path.join(' '))
          const cost = alg.split(' ').length + (y ? 1 : 0)
          if (!best || cost < best.n) best = { setup: y, alg, n: cost }
        }
      }
      if (best) {
        if (best.setup) run('Putar rubik supaya slot yang mau diisi ada di depan kanan.', best.setup)
        const name = `F2L, pasangan ${Y_SETUPS.filter((y) => slotSolved(y ? applyAlg(s, y) : s)).length + 1} dari 4`
        run('Satukan sudut putih dengan edge pasangannya di layer atas, lalu masukkan keduanya sekaligus ke slot depan kanan.', best.alg, name)
      } else {
        // Semua pasangan yang tersisa punya potongan terjebak di slot lain: keluarkan dulu.
        const eject = freePair(s)
        if (!eject) throw new Error('Pasangan F2L tidak bisa dikeluarkan')
        run('Potongan yang dibutuhkan terjebak di slot yang salah. Keluarkan dulu ke layer atas.', eject)
      }
    }
  }

  /** Cari putaran U + satu algoritma (+ putaran U penutup) yang mencapai goal. */
  const lastLayer = (list: Alg[], goal: (t: State) => boolean, why: string, post: boolean) => {
    for (const a of list)
      for (const u of U_SETUPS) {
        const mid = applyAlg(s, join(u, a.alg))
        for (const end of post ? U_SETUPS : ['']) {
          if (!goal(end ? applyAlg(mid, end) : mid)) continue
          if (u) run('Putar sisi atas dulu sampai polanya menghadap ke arah yang sama dengan gambar kasus.', u, a.name)
          run(why, a.alg, a.name)
          if (end) run('Terakhir, putar sisi atas sampai warnanya cocok dengan center.', end)
          return true
        }
      }
    return false
  }
  const must = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`Kasus ${what} tidak dikenali`)
  }
  const aligned = (test: (t: State) => boolean) => (t: State) => U_SETUPS.some((u) => test(u ? applyAlg(t, u) : t))

  if (firstStage <= 3) {
    stage = 3
    const edgesYellow = STAGE_DONE[4]
    if (ollDone(s)) {
      // OLL skip: sisi atas sudah kuning begitu F2L selesai.
    } else if (options.fullOll) must(lastLayer(OLL, ollDone, 'Satu algoritma ini membuat seluruh sisi atas kuning.', false), 'OLL')
    else {
      if (!edgesYellow(s)) must(lastLayer(OLL_2LOOK_EDGES, edgesYellow, '2-look, bagian pertama: buat dulu tanda plus kuning di atas.', false), 'OLL edge')
      if (!ollDone(s)) must(lastLayer(OLL_2LOOK_CORNERS, ollDone, '2-look, bagian kedua: plusnya sudah jadi, sekarang hadapkan keempat sudut kuning ke atas.', false), 'OLL sudut')
    }
  }

  stage = 4
  if (!solved(s)) {
    const u = U_SETUPS.find((u) => u && solved(applyAlg(s, u)))
    if (u) run('Tinggal satu putaran sisi atas untuk mencocokkan warnanya.', u)
    else if (options.fullPll) must(lastLayer(PLL, solved, 'Satu algoritma ini menaruh semua potongan atas di tempatnya.', true), 'PLL')
    else {
      const cornersDone = STAGE_DONE[6]
      if (!aligned(cornersDone)(s)) must(lastLayer(PLL_2LOOK_CORNERS, aligned(cornersDone), '2-look, bagian pertama: taruh dulu keempat sudut di tempatnya.', false), 'PLL sudut')
      if (!aligned(solved)(s)) must(lastLayer(PLL_2LOOK_EDGES, aligned(solved), '2-look, bagian kedua: sudutnya sudah benar, sekarang geser edge yang tersisa.', true), 'PLL edge')
      const end = U_SETUPS.find((u) => u && solved(applyAlg(s, u)))
      if (end && !solved(s)) run('Terakhir, putar sisi atas sampai warnanya cocok dengan center.', end)
    }
  }

  return { chunks, firstStage }
}
