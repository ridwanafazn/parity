/**
 * Dua solver Pyraminx: metode pemula per tahap, dan solusi terpendek.
 * Keduanya memakai tabel BFS atas koordinat (edge, pusat). Ujung berdiri sendiri, jadi dihitung terpisah.
 */
import type { Chunk, Solution } from '../solver/lbl'
import { applyAlg, AXIALS, formatMove, parseAlg, simplify, SOLVED, TIPS, VERTICES, type Move, type State } from './model'
import { isOdd, readEdges, twistOf } from './validate'

// ---------- Koordinat ----------

const permutations = (items: number[]): number[][] =>
  items.length ? items.flatMap((x) => permutations(items.filter((y) => y !== x)).map((rest) => [x, ...rest])) : [[]]
const PERMS = permutations([0, 1, 2, 3, 4, 5]).filter((p) => !isOdd(p))
const PERM_RANK = new Map(PERMS.map((p, i) => [p.join(), i]))

export const EDGE_STATES = PERMS.length * 32
export const STATES = EDGE_STATES * 81

/** Flip edge ke-6 ditentukan lima lainnya, karena jumlahnya selalu genap. */
const flipsOf = (bits: number) => {
  const flips = [0, 1, 2, 3, 4].map((i) => (bits >> i) & 1)
  return [...flips, flips.reduce((a, b) => a + b, 0) % 2]
}
const edgeIndex = (perm: number[], flips: number[]) => PERM_RANK.get(perm.join())! * 32 + flips.slice(0, 5).reduce((n, f, i) => n + (f << i), 0)
const digits = (n: number) => [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9) % 3, Math.floor(n / 27)]
const number = (d: number[]) => d[0] + 3 * d[1] + 9 * d[2] + 27 * d[3]

export type Coords = { edge: number; axial: number; tips: number }

/** Hanya untuk kondisi yang lolos `validate`. */
export function encode(state: State): Coords {
  const edges = readEdges(state).map((e) => e!)
  return {
    edge: edgeIndex(edges.map((e) => e.piece), edges.map((e) => e.flip)),
    axial: number(AXIALS.map((slot) => twistOf(state, slot))),
    tips: number(TIPS.map((slot) => twistOf(state, slot))),
  }
}

// ---------- Efek gerakan pada koordinat ----------

type Macro = { moves: Move[]; edge: Int32Array; axial: Int32Array }

const moveEffects = new Map<string, Macro>()
function single(move: Move): Macro {
  const name = formatMove(move)
  let effect = moveEffects.get(name)
  if (effect) return effect
  const after = applyAlg(SOLVED, [move])
  const from = readEdges(after).map((e) => e!)
  const edge = new Int32Array(EDGE_STATES)
  for (let e = 0; e < EDGE_STATES; e++) {
    const perm = PERMS[e >> 5]
    const flips = flipsOf(e & 31)
    edge[e] = edgeIndex(from.map((s) => perm[s.piece]), from.map((s) => flips[s.piece] ^ s.flip))
  }
  const turn = AXIALS.map((slot) => twistOf(after, slot))
  const axial = Int32Array.from({ length: 81 }, (_, n) => number(digits(n).map((d, i) => (d + turn[i]) % 3)))
  moveEffects.set(name, (effect = { moves: [move], edge, axial }))
  return effect
}

function macro(alg: string): Macro {
  const moves = simplify(parseAlg(alg))
  const parts = moves.map(single)
  return {
    moves,
    edge: Int32Array.from({ length: EDGE_STATES }, (_, e) => parts.reduce((x, p) => p.edge[x], e)),
    axial: Int32Array.from({ length: 81 }, (_, a) => parts.reduce((x, p) => p.axial[x], a)),
  }
}

// ---------- Tabel BFS ----------

const UNSEEN = 255
const DONE = 254

/** Untuk tiap kondisi: macro mana yang membawanya selangkah lebih dekat ke tujuan. Dibangun mundur dari tujuan. */
function buildTable(macros: Macro[], isGoal: (edge: number, axial: number) => boolean) {
  const next = new Uint8Array(STATES).fill(UNSEEN)
  const queue = new Int32Array(STATES)
  let size = 0
  for (let edge = 0; edge < EDGE_STATES; edge++)
    for (let axial = 0; axial < 81; axial++)
      if (isGoal(edge, axial)) {
        next[edge * 81 + axial] = DONE
        queue[size++] = edge * 81 + axial
      }
  const inverse = macros.map((m) => {
    const edge = new Int32Array(EDGE_STATES)
    const axial = new Int32Array(81)
    m.edge.forEach((to, from) => (edge[to] = from))
    m.axial.forEach((to, from) => (axial[to] = from))
    return { edge, axial }
  })
  for (let head = 0; head < size; head++) {
    const e = Math.floor(queue[head] / 81)
    const a = queue[head] % 81
    for (let m = 0; m < macros.length; m++) {
      const before = inverse[m].edge[e] * 81 + inverse[m].axial[a]
      if (next[before] !== UNSEEN) continue
      next[before] = m
      queue[size++] = before
    }
  }
  return { next }
}

/** Macro berurutan dari `c` sampai tujuan tabel. */
function path(table: Uint8Array, macros: Macro[], c: { edge: number; axial: number }): number[] {
  let { edge, axial } = c
  const out: number[] = []
  for (let m = table[edge * 81 + axial]; m !== DONE; m = table[edge * 81 + axial]) {
    if (m === UNSEEN) throw new Error('Solver macet')
    out.push(m)
    edge = macros[m].edge[edge]
    axial = macros[m].axial[axial]
  }
  return out
}

// ---------- Metode pemula ----------

export const PYRAMINX_STAGES = ['Ujung', 'Pusat', 'Lapis bawah', 'Tiga edge atas']

/** Edge di slot `s` sudah benar. Slot 3, 4, 5 = LR, RB, BL (lapis bawah). */
const edgeSolved = (edge: number, s: number) => PERMS[edge >> 5][s] === s && flipsOf(edge & 31)[s] === 0
const bottomMask = (edge: number) => [3, 4, 5].reduce((mask, s, i) => (edgeSolved(edge, s) ? mask | (1 << i) : mask), 0)
const SOLVED_EDGE = 0

/** Apakah tahap 1..4 (dan semua sebelumnya) sudah selesai. */
export const STAGE_DONE: ((s: State) => boolean)[] = [
  (s) => { const c = encode(s); return c.tips === c.axial },
  (s) => { const c = encode(s); return c.tips === 0 && c.axial === 0 },
  (s) => { const c = encode(s); return c.tips === 0 && c.axial === 0 && bottomMask(c.edge) === 7 },
  (s) => s === SOLVED,
]

export const firstUnsolvedStage = (s: State) => {
  for (let n = 4; n >= 1; n--) if (STAGE_DONE[n - 1](s)) return n + 1
  return 1
}

// Trigger lapis bawah, semuanya tidak menggeser pusat L, R, B:
// `X U X'` mengangkat satu sudut, menggeser lapis atas, lalu menurunkannya lagi.
// `X' Y X Y'` menukar tiga edge lewat dua sudut. Tanpa ini hanya separuh susunan yang terjangkau.
const SIDES = ['L', 'R', 'B']
export const INSERT_ALGS = [
  'U',
  "U'",
  ...SIDES.flatMap((x) => [`${x} U ${x}'`, `${x} U' ${x}'`]),
  ...SIDES.flatMap((x) => SIDES.filter((y) => y !== x).map((y) => `${x}' ${y} ${x} ${y}'`)),
]
let insertMacros: Macro[] | null = null
const inserts = () => (insertMacros ??= INSERT_ALGS.map(macro))

const insertTables = new Map<number, Uint8Array>()
function insertTable(mask: number): Uint8Array {
  let table = insertTables.get(mask)
  if (!table) {
    table = buildTable(inserts(), (edge, axial) => axial === 0 && (bottomMask(edge) & mask) === mask).next
    insertTables.set(mask, table)
  }
  return table
}

/** Algoritma tiga edge atas. Lapis bawah, pusat, dan ujung tidak berubah. */
export const TOP_ALGS = [
  { name: 'Putar tiga edge', alg: "R U R' U R U R'" },
  { name: 'Putar tiga edge, arah balik', alg: "R' U' R U' R' U' R" },
  { name: 'Balik dua edge', alg: "R' L R L' U L' U' L" },
]
const SETUPS = ['', 'U', "U'"]
const undo = (setup: string) => (setup === 'U' ? "U'" : setup ? 'U' : '')

let topTable: { table: Uint8Array; macros: Macro[]; cases: { setup: string; name: string; alg: string }[] } | null = null
function top() {
  if (topTable) return topTable
  const cases = SETUPS.flatMap((setup) => TOP_ALGS.map((a) => ({ ...a, setup })))
  const macros = cases.map((c) => macro(`${c.setup} ${c.alg} ${undo(c.setup)}`))
  return (topTable = { cases, macros, table: buildTable(macros, (edge, axial) => edge === SOLVED_EDGE && axial === 0).next })
}

export function solveBeginner(start: State): Solution {
  let s = start
  const chunks: Chunk[] = []
  const firstStage = firstUnsolvedStage(start)
  if (firstStage > 4) return { chunks, firstStage }

  const run = (stage: number, why: string, alg: string, caseName?: string) => {
    const moves = alg.split(' ').filter(Boolean)
    if (!moves.length) return
    chunks.push({ stage, why, moves, ...(caseName ? { caseName } : {}) })
    s = applyAlg(s, alg)
  }
  /** Gerakan untuk memutar sudut `v` sebanyak `turns` kali. */
  const turn = (v: string, turns: number) => (turns % 3 === 1 ? v : turns % 3 === 2 ? `${v}'` : '')

  VERTICES.forEach((v, i) => {
    const c = encode(s)
    run(1, 'Putar ujungnya saja sampai warnanya cocok dengan potongan di bawahnya.', turn(v.toLowerCase(), digits(c.axial)[i] - digits(c.tips)[i] + 3))
  })
  VERTICES.forEach((v, i) => {
    run(2, 'Putar sudut ini sampai warna pusatnya cocok dengan sisinya. Ujungnya ikut.', turn(v, 3 - digits(encode(s).axial)[i]))
  })

  while (!STAGE_DONE[2](s)) {
    const { edge, axial } = encode(s)
    const mask = bottomMask(edge)
    // Pilih edge bawah berikutnya yang paling cepat dipasang tanpa membongkar yang sudah benar.
    const best = [0, 1, 2]
      .filter((i) => !(mask & (1 << i)))
      .map((i) => path(insertTable(mask | (1 << i)), inserts(), { edge, axial }))
      .sort((a, b) => a.length - b.length)[0]
    run(3, 'Trigger pendek ini memindahkan edge tanpa menggeser pusat, sampai edge ini duduk di lapis bawah.', formatAll(simplify(best.flatMap((m) => inserts()[m].moves))))
  }

  const { table, macros, cases } = top()
  for (const m of path(table, macros, encode(s))) {
    const { setup, name, alg } = cases[m]
    run(4, 'Putar lapis atas dulu supaya edge-nya ada di posisi yang dikenali algoritma.', setup, name)
    run(4, `Algoritma "${name}". Hanya tiga edge atas yang berubah.`, alg, name)
    run(4, 'Kembalikan lapis atas.', undo(setup), name)
  }
  return { chunks, firstStage }
}

const formatAll = (moves: Move[]) => moves.map(formatMove).join(' ')

/** Jumlah kondisi yang dijangkau tiap tabel metode pemula: lapis bawah untuk mask 1-7, lalu tiga edge atas. Dipakai test. */
export function tableCoverage() {
  const count = (table: Uint8Array) => table.reduce((n, m) => n + (m === UNSEEN ? 0 : 1), 0)
  return { inserts: [1, 2, 3, 4, 5, 6, 7].map((mask) => count(insertTable(mask))), top: count(top().table) }
}

// ---------- Solusi terpendek ----------

const FULL_MOVES = VERTICES.flatMap((v) => [v, `${v}'`])
let optimal: { next: Uint8Array; macros: Macro[] } | null = null
function optimalTable() {
  if (!optimal) {
    const macros = FULL_MOVES.map(macro)
    optimal = { next: buildTable(macros, (edge, axial) => edge === SOLVED_EDGE && axial === 0).next, macros }
  }
  return optimal
}

/** Jumlah putaran dua lapis paling sedikit untuk satu koordinat. */
export function optimalLength(c: { edge: number; axial: number }): number {
  const { next, macros } = optimalTable()
  return path(next, macros, c).length
}

/** Solusi terpendek: paling banyak 11 putaran dua lapis, lalu paling banyak 4 putaran ujung. */
export function solveOptimal(start: State): Move[] {
  const { next, macros } = optimalTable()
  const body = path(next, macros, encode(start)).flatMap((m) => macros[m].moves)
  const tips = digits(encode(applyAlg(start, body)).tips)
  const fix = VERTICES.flatMap((vertex, i): Move[] => (tips[i] ? [{ vertex, tip: true, turns: (3 - tips[i]) as 1 | 2 }] : []))
  return [...body, ...fix]
}
