/** Solusi untuk panduan, beserta kalimat dan gambar target tiap tahap. */
import type { Method } from './saved'
import { readColors, paint, type Raw } from '../../pyraminx/colors'
import { applyAlg, AXIALS, EDGES, formatMove, SOLVED, TIPS, type State } from '../../pyraminx/model'
import { PYRAMINX_STAGES, solveBeginner, solveOptimal } from '../../pyraminx/solver'
import type { Solution } from '../../solver/lbl'

export const METHOD_NAME: Record<Method, string> = { pemula: 'Pemula', terpendek: 'Terpendek' }

const GOALS = [
  'Tiap ujung warnanya cocok dengan potongan pusat di bawahnya.',
  'Keempat sudut, ujung beserta pusatnya, warnanya cocok dengan sisinya.',
  'Tiga edge di sekeliling sisi bawah sudah pada tempatnya.',
  'Tiga edge atas masuk, dan Pyraminx selesai.',
]

const only = (pieces: number[][]) => {
  const keep = new Set(pieces.flat())
  return [...SOLVED].map((c, i) => (keep.has(i) ? c : '?')).join('')
}
const corners = only([...TIPS, ...AXIALS])
/** Stiker yang belum relevan dibuat abu-abu ('?'). */
const TARGETS: State[] = [corners, corners, only([...TIPS, ...AXIALS, ...EDGES.slice(3)]), SOLVED]

export const stagesFor = (method: Method) =>
  method === 'terpendek'
    ? [{ name: 'Solusi terpendek', goal: 'Seluruh Pyraminx selesai lewat jalan terpendek.', target: SOLVED }]
    : PYRAMINX_STAGES.map((name, i) => ({ name, goal: GOALS[i], target: TARGETS[i] }))

export function solve(state: State, method: Method): Solution {
  if (method === 'pemula') return solveBeginner(state)
  const moves = solveOptimal(state).map(formatMove)
  const why = 'Jalan paling pendek untuk menyelesaikan seluruh Pyraminx. Urutannya tidak dibuat untuk dihafal.'
  return { chunks: moves.length ? [{ stage: 1, why, moves }] : [], firstStage: moves.length ? 1 : 2 }
}

/** Semua langkah panduan dari warna awal: gerakan, dan warna Pyraminx sebelum tiap gerakan. */
export function walk(start: Raw, method: Method) {
  const reading = readColors(start)
  if (!reading.ok) throw new Error(reading.message)
  const { chunks, firstStage } = solve(reading.state, method)
  const steps = chunks.flatMap((c, chunk) => c.moves.map((move, k) => ({ move, chunk, k })))
  let state = reading.state
  const raws = [start]
  for (const s of steps) raws.push(paint((state = applyAlg(state, s.move)), reading.scheme))
  return { chunks, firstStage, steps, raws, scheme: reading.scheme }
}

const SIDE: Record<string, string> = { u: 'atas', l: 'kiri', r: 'kanan', b: 'belakang' }

/** Kalimat untuk satu gerakan. */
export function sentence(move: string): string {
  const back = move.endsWith("'")
  const letter = move[0]
  const side = SIDE[letter.toLowerCase()]
  if (!side) return move
  const tip = letter === letter.toLowerCase()
  const what = tip ? `ujung ${side} saja` : letter === 'U' ? 'lapis atas' : `sudut ${side} beserta lapisnya`
  if (side === 'atas') return `Putar ${what} ke ${back ? 'kanan' : 'kiri'}`
  return `Putar ${what} ${back ? 'berlawanan' : 'searah'} jarum jam, dilihat dari sudut itu`
}
