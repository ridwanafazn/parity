/** Pembuat kasus latihan. Semua kondisi memakai pegangan kuning di atas, hijau di depan. */
import { applyAlg, FACELETS, normalize, randomScramble, SOLVED, type State } from '../cube/model'
import { faceMovesOnly } from '../cube/rotations'
import { COLOR_NAME } from '../cube/validate'
import { solveWith, type Method } from '../solver'
import { CFOP_DONE, f2lCaseNumber, f2lCases, simplify, solveCfop } from '../solver/cfop'
import { OLL, OLL_2LOOK_EDGES, PLL } from '../solver/cfop-algs'
import { HOLD, STAGE_DONE, type Chunk } from '../solver/lbl'
import type { Face } from '../cube/model'

export type Case = { id: string; name: string; group: string }

const HELD = applyAlg(SOLVED, HOLD)
const U = ['', 'U', 'U2', "U'"]
const turn = (s: State, alg: string) => (alg ? applyAlg(s, alg) : s)
const invert = (alg: string) =>
  alg.split(/\s+/).filter(Boolean).reverse().map((m) => (m.includes('2') ? m.replace("'", '') : m.endsWith("'") ? m.slice(0, -1) : m + "'")).join(' ')

export function casesFor(method: Method, stage: number): Case[] {
  if (method !== 'cfop') return []
  if (stage === 2) return Array.from({ length: 41 }, (_, i) => ({ id: `f2l:${i + 1}`, name: `Posisi ${i + 1}`, group: '41 posisi pasangan' }))
  if (stage === 3)
    return [
      ...OLL_2LOOK_EDGES.map((a) => ({ id: `edge:${a.name}`, name: a.name, group: '2-look, plus kuning' })),
      ...OLL.map((a) => ({ id: `oll:${a.name}`, name: a.name, group: 'Full, 57 kasus' })),
    ]
  if (stage === 4) return PLL.map((a) => ({ id: `pll:${a.name}`, name: a.name, group: '21 kasus' }))
  return []
}

const doneFor = (method: Method) => (method === 'cfop' ? CFOP_DONE : STAGE_DONE)

/** Target latihan: tahap penuh, atau hanya plus kuning untuk kasus 2-look edge. */
function goalFor(method: Method, stage: number, caseId: string | null) {
  return caseId?.startsWith('edge:') ? STAGE_DONE[4] : doneFor(method)[stage - 1]
}

/** Cek target tanpa peduli bagaimana pengguna memutar seluruh rubiknya. */
export function isGoal(state: State, method: Method, stage: number, caseId: string | null): boolean {
  return goalFor(method, stage, caseId)(applyAlg(normalize(state), HOLD))
}

let f2lPaths: Map<number, string> | null = null
function f2lSetup(n: number): string {
  if (!f2lPaths) {
    f2lPaths = new Map()
    for (const path of f2lCases().values()) {
      if (!path.length) continue
      const setup = invert(path.join(' '))
      const id = f2lCaseNumber(applyAlg(HELD, setup))
      if (!f2lPaths.has(id)) f2lPaths.set(id, setup)
    }
  }
  return f2lPaths.get(n)!
}

/** Algoritma F2L untuk kasus 1-41, beserta kondisi tepat sebelum dijalankan. */
export function f2lAlgs(): { n: number; alg: string; state: State }[] {
  return Array.from({ length: 41 }, (_, i) => {
    const setup = f2lSetup(i + 1)
    return { n: i + 1, alg: simplify(invert(setup)), state: applyAlg(HELD, setup) }
  })
}

const any = <T>(list: T[], random: () => number) => list[Math.floor(random() * list.length)]

function caseTarget(caseId: string, random: () => number): State {
  const [kind, key] = [caseId.slice(0, caseId.indexOf(':')), caseId.slice(caseId.indexOf(':') + 1)]
  if (kind === 'f2l') {
    // Acak layer atas dulu, baru keluarkan pasangannya, supaya posisi pasangan tidak ikut berubah.
    const top = applyAlg(HELD, `${any(OLL, random).alg} ${any(PLL, random).alg}`)
    return applyAlg(top, f2lSetup(Number(key)))
  }
  if (kind === 'pll') return turn(applyAlg(turn(HELD, any(U, random)), invert(PLL.find((a) => a.name === key)!.alg)), any(U, random))
  const list = kind === 'edge' ? OLL_2LOOK_EDGES : OLL
  const permuted = applyAlg(HELD, any(PLL, random).alg)
  return turn(applyAlg(turn(permuted, any(U, random)), invert(list.find((a) => a.name === key)!.alg)), any(U, random))
}

/** Kondisi acak dengan semua tahap sebelum `stage` sudah selesai. */
function stageTarget(method: Method, stage: number, random: () => number): State {
  const start = applyAlg(SOLVED, randomScramble(25, random))
  const { chunks } = solveWith(start, { method, fullOll: true, fullPll: true })
  let s = applyAlg(start, HOLD)
  for (const c of chunks.slice(1)) if (c.stage < stage) s = applyAlg(s, c.moves.join(' '))
  return s
}

export type Drill = {
  method: Method
  stage: number
  caseId: string | null
  /** Gerakan sisi dari rubik selesai (kuning di atas, hijau di depan) menuju `start`. */
  setup: string[]
  start: State
  solution: Chunk[]
}

function solutionFor(start: State, method: Method, stage: number, caseId: string | null): Chunk[] {
  if (caseId && !caseId.startsWith('f2l:')) {
    const name = caseId.slice(caseId.indexOf(':') + 1)
    const a = [...OLL, ...OLL_2LOOK_EDGES, ...PLL].find((x) => x.name === name)!
    const goal = goalFor(method, stage, caseId)
    for (const u of U)
      for (const end of U) {
        if (!goal(turn(applyAlg(turn(start, u), a.alg), end))) continue
        const out: Chunk[] = []
        if (u) out.push({ stage, caseName: name, moves: [u], why: 'Putar sisi atas dulu sampai polanya menghadap ke arah yang benar.' })
        out.push({ stage, caseName: name, moves: a.alg.split(' '), why: `Ini algoritma untuk ${name}.` })
        if (end) out.push({ stage, moves: [end], why: 'Terakhir, putar sisi atas sampai warnanya cocok dengan center.' })
        return out
      }
    throw new Error(`Algoritma ${name} tidak menyelesaikan kasusnya`)
  }
  const { chunks } = solveWith(normalize(start), { method, fullOll: false, fullPll: false })
  return chunks.slice(1).filter((c) => c.stage === stage)
}

export function makeDrill(method: Method, stage: number, caseId: string | null, random: () => number = Math.random): Drill {
  for (let attempt = 0; attempt < 200; attempt++) {
    let setup: string
    if (stage === 1) setup = randomScramble(20, random)
    else {
      const target = caseId ? caseTarget(caseId, random) : stageTarget(method, stage, random)
      // Kebalikan dari solusi target adalah jalan dari rubik selesai menuju target.
      const solution = solveCfop(normalize(target), { fullOll: true, fullPll: true }).chunks.flatMap((c) => c.moves)
      setup = simplify(faceMovesOnly(invert(solution.join(' '))))
      if (!setup) continue
    }
    const start = applyAlg(HELD, setup)
    if (goalFor(method, stage, caseId)(start)) continue
    if (stage > 1 && !caseId?.match(/^(oll|edge|pll|f2l):/) && !doneFor(method)[stage - 2](start)) throw new Error('Tahap sebelumnya belum selesai')
    return { method, stage, caseId, setup: setup.split(' '), start, solution: solutionFor(start, method, stage, caseId) }
  }
  throw new Error('Tidak bisa membuat kasus latihan')
}

// ---------- Petunjuk ----------

const pieceOf = (s: State, i: number) =>
  FACELETS.flatMap((f, j) => (f.pos.join() === FACELETS[i].pos.join() ? [s[j]] : [])).sort().join('')

function placed(s: State): Set<string> {
  const ok = new Map<string, boolean>()
  for (let i = 0; i < 54; i++) {
    if (i % 9 === 4) continue
    const key = pieceOf(s, i)
    ok.set(key, (ok.get(key) ?? true) && s[i] === s[Math.floor(i / 9) * 9 + 4])
  }
  return new Set([...ok].filter(([, v]) => v).map(([k]) => k))
}

const describePiece = (key: string) => {
  const colors = [...key].sort((a, b) => (a === 'U' ? -1 : b === 'U' ? 1 : 0)).map((c) => COLOR_NAME[c as Face].toLowerCase())
  return `${key.length === 3 ? 'sudut' : 'edge'} ${colors.join('-')}`
}

export type Hint = { text: string; /** Kondisi awal dengan hanya potongan terkait yang berwarna. */ focus: State | null }

export function hintFor(drill: Drill): Hint {
  const { method, stage, start, solution } = drill
  const lastLayer = method === 'cfop' ? stage >= 3 : stage >= 5
  if (lastLayer) {
    const name = solution.find((c) => c.caseName)?.caseName
    const text = name ? `Kenali polanya di sisi atas. Ini kasus ${name}. ${drill.caseId ? '' : (solution.find((c) => c.moves.length > 1)?.why ?? '')}` : (solution[0]?.why ?? '')
    return { text: text.trim(), focus: null }
  }
  if (method === 'cfop' && stage === 1)
    return { text: `Cari keempat edge putih, lalu rencanakan supaya turun bersamaan. Ini bisa selesai dalam ${solution.flatMap((c) => c.moves).length} gerakan.`, focus: null }

  let pieces: string[] = []
  if (method === 'lbl' && stage === 1) {
    let s = start
    const petals = (t: State) => new Set([1, 3, 5, 7].filter((i) => t[i] === 'U').map((i) => pieceOf(t, i)))
    const before = petals(s)
    s = applyAlg(s, solution[0].moves.join(' '))
    pieces = [...petals(s)].filter((p) => !before.has(p)).slice(0, 1)
  } else {
    const before = placed(start)
    let s = start
    for (const c of solution) {
      s = applyAlg(s, c.moves.join(' '))
      const fresh = [...placed(s)].filter((p) => !before.has(p) && !p.includes('D'))
      pieces = method === 'cfop' ? fresh.slice(0, 2) : fresh.filter((p) => p.length === (stage === 3 ? 3 : 2)).slice(0, 1)
      if (pieces.length) break
    }
  }
  if (!pieces.length) return { text: solution[0]?.why ?? '', focus: null }
  const focus = [...start].map((c, i) => (i % 9 === 4 || pieces.includes(pieceOf(start, i)) ? c : '?')).join('')
  const list = pieces.map(describePiece).join(' dan ')
  return { text: `Mulai dari ${list}. Cari dulu ${pieces.length > 1 ? 'keduanya' : 'potongan itu'} di rubikmu, lalu pikirkan cara membawanya ke tempatnya.`, focus }
}
