/** Daftar algoritma di glosarium, dengan gambar kasus tiap algoritma. Pegangan: kuning di atas. */
import { applyAlg, normalize, SOLVED, type State } from '../../cube/model'
import { f2lAlgs } from '../../practice/drill'
import type { Method } from '../../solver'
import { OLL, OLL_2LOOK_EDGES, PLL, type Alg } from '../../solver/cfop-algs'
import { HOLD } from '../../solver/lbl'
import type { CaseKind } from '../guide/CasePicture'

export type Row = { name: string; alg: string; method: Method; stage: number; caseId?: string; kind: CaseKind; state: State }

const HELD = applyAlg(SOLVED, HOLD)
const invert = (alg: string) =>
  alg.split(' ').reverse().map((m) => (m.includes('2') ? m.replace("'", '') : m.endsWith("'") ? m.slice(0, -1) : m + "'")).join(' ')

/** Kondisi yang diselesaikan oleh `alg`, dikembalikan ke pegangan standar kalau algoritmanya memutar seluruh rubik. */
const caseState = (alg: string) => applyAlg(normalize(applyAlg(HELD, invert(alg))), HOLD)

const lbl = (name: string, alg: string, stage: number, kind: CaseKind): Row => ({ name, alg, method: 'lbl', stage, kind, state: caseState(alg) })
const cfop = (list: Alg[], stage: number, prefix: string, kind: CaseKind): Row[] =>
  list.map((a) => ({ ...a, method: 'cfop', stage, caseId: `${prefix}:${a.name}`, kind, state: caseState(a.alg) }))

let cache: { group: string; rows: Row[] }[] | null = null
/** Dibuat saat pertama dibutuhkan, karena tabel F2L perlu dihitung dulu. */
export function algGroups() {
  return (cache ??= [
    {
      group: 'Layer by layer',
      rows: [
        lbl('Sexy move, untuk sudut putih', "R U R' U'", 3, 'slot'),
        lbl('Masukkan edge ke kanan', "U R U' R' U' F' U F", 4, 'slot'),
        lbl('Masukkan edge ke kiri', "U' L' U L U F U' F'", 4, 'slot-left'),
        lbl('Cross kuning', "F R U R' U' F'", 5, 'oll'),
        lbl('Sune, untuk muka kuning', "R U R' U R U2 R'", 6, 'oll'),
        lbl('Tukar sudut kuning', "R' F R' B2 R F' R' B2 R2", 7, 'pll'),
        lbl('Putar tiga edge kuning', "R U' R U R U R U' R' U' R2", 8, 'pll'),
      ],
    },
    {
      group: 'F2L',
      rows: f2lAlgs().map(({ n, alg, state }): Row => ({ name: `F2L posisi ${n}`, alg, method: 'cfop', stage: 2, caseId: `f2l:${n}`, kind: 'slot', state })),
    },
    { group: 'OLL 2-look, plus kuning', rows: cfop(OLL_2LOOK_EDGES, 3, 'edge', 'oll') },
    { group: 'OLL', rows: cfop(OLL, 3, 'oll', 'oll') },
    { group: 'PLL', rows: cfop(PLL, 4, 'pll', 'pll') },
  ])
}
