import { applyAlg, FACELETS, SOLVED, type State } from '../../cube/model'
import type { Method } from '../../solver'
import { HOLD } from '../../solver/lbl'
import type { CaseKind } from '../guide/CasePicture'
import { TARGETS } from '../guide/content'

export type Picture = { net: State } | { top: State; kind: CaseKind } | { moves: string[] }

export type Term = {
  term: string
  /** Kata di teks yang membuka penjelasan ini. */
  match?: RegExp
  def: string
  picture: Picture
  /** Tahap tempat istilah ini muncul. Kosong berarti semua tahap. */
  stages: [Method, number][]
}

const HELD = applyAlg(SOLVED, HOLD)
/** Hanya stiker yang lolos `test` yang diwarnai. `zeros` 2 = center, 1 = edge, 0 = sudut. */
const only = (test: (x: number, y: number, z: number, zeros: number, i: number) => boolean, from: State = HELD): State =>
  [...from]
    .map((s, i) => {
      const [x, y, z] = FACELETS[i].pos
      return test(x, y, z, [x, y, z].filter((v) => v === 0).length, i) ? s : '?'
    })
    .join('')
/** Kondisi sebelum `alg` dijalankan, untuk algoritma tanpa putaran seluruh rubik. */
const before = (alg: string) =>
  applyAlg(HELD, alg.split(' ').reverse().map((m) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : `${m}'`)).join(' '))
const SUNE = "R U R' U R U2 R'"
// Sudut depan-kanan-atas (stiker 8, 9, 20) dipelintir di tempatnya.
const TWISTED = [...HELD].map((s, i) => (i === 8 ? HELD[9] : i === 9 ? HELD[20] : i === 20 ? HELD[8] : s)).join('')
// Hanya edge atas-depan dan atas-kanan yang tertukar, kondisi yang mustahil lewat putaran.
const SWAPPED = [...HELD].map((s, i) => (i === 19 ? HELD[10] : i === 10 ? HELD[19] : s)).join('')

export const TERMS: Term[] = [
  { term: 'Algoritma', match: /\balgoritma\b/i, def: 'Urutan gerakan yang dihafal untuk satu tujuan. Dijalankan dari awal sampai akhir tanpa berhenti di tengah.', picture: { moves: SUNE.split(' ') }, stages: [] },
  { term: 'Case atau kasus', def: 'Satu pola tertentu yang bisa muncul di sebuah tahap. Tiap kasus punya algoritmanya sendiri.', picture: { top: before(SUNE), kind: 'oll' }, stages: [['cfop', 2], ['cfop', 3], ['cfop', 4]] },
  { term: 'Center', match: /\bcenter\b/i, def: 'Potongan di tengah tiap sisi, hanya punya satu warna. Center tidak pernah pindah terhadap center lain, jadi dia yang menentukan warna sisinya.', picture: { net: only((_x, _y, _z, zeros) => zeros === 2) }, stages: [] },
  { term: 'CFOP', match: /\bCFOP\b/, def: 'Metode cepat empat tahap: Cross, F2L, OLL, PLL. Dipakai hampir semua speedcuber.', picture: { net: TARGETS[3] }, stages: [['cfop', 1], ['cfop', 2], ['cfop', 3], ['cfop', 4]] },
  { term: 'Cross', match: /\bcross\b/i, def: 'Tanda plus: center dan keempat edge di satu sisi sewarna. Pada cross yang benar, warna samping tiap edge juga cocok dengan center di sebelahnya.', picture: { net: TARGETS[1] }, stages: [['lbl', 2], ['lbl', 5], ['cfop', 1]] },
  { term: 'Daisy', match: /\bdaisy\b/i, def: 'Empat edge putih mengelilingi center kuning, seperti bunga. Ini batu loncatan menuju cross putih.', picture: { net: TARGETS[0] }, stages: [['lbl', 1]] },
  { term: 'Edge', match: /\bedges?\b/i, def: 'Potongan di pinggir, di antara dua sudut. Punya dua warna. Ada 12.', picture: { net: only((_x, _y, _z, zeros) => zeros >= 1) }, stages: [] },
  { term: 'F2L', match: /\bF2L\b/, def: 'First two layers. Menyelesaikan dua lapis bawah sekaligus dengan memasukkan empat pasangan sudut dan edge.', picture: { net: TARGETS[3] }, stages: [['cfop', 2]] },
  { term: 'Layer atau lapis', match: /\blayer\b/i, def: 'Satu irisan rubik berisi sembilan potongan. Ada lapis bawah, tengah, dan atas.', picture: { net: TARGETS[2] }, stages: [] },
  { term: 'LBL', def: 'Layer by layer. Metode pemula yang menyelesaikan rubik lapis demi lapis, dari bawah ke atas.', picture: { net: TARGETS[2] }, stages: [1, 2, 3, 4, 5, 6, 7, 8].map((n): [Method, number] => ['lbl', n]) },
  { term: 'Notasi', def: 'Cara menulis gerakan rubik dengan huruf. Huruf menunjuk sisinya, tanda petik berarti arah sebaliknya, angka 2 berarti dua kali.', picture: { moves: ['R', "R'", 'R2'] }, stages: [] },
  { term: 'OLL', match: /\bOLL\b/, def: 'Orientation of the last layer. Membuat seluruh sisi atas kuning, belum peduli potongannya di tempat yang benar atau tidak.', picture: { top: before(SUNE), kind: 'oll' }, stages: [['cfop', 3]] },
  { term: 'Orientasi', def: 'Arah hadap sebuah potongan. Potongan bisa ada di tempat yang benar tetapi terpelintir atau terbalik.', picture: { net: only((x, y, z, zeros) => zeros === 2 || (x === 1 && y === 1 && z === 1), TWISTED) }, stages: [['lbl', 6], ['cfop', 3]] },
  { term: 'Parity', def: 'Kesesuaian antara cara potongan-potongan bertukar tempat. Di rubik 3x3 pertukaran sudut dan edge selalu seiring, jadi kalau hanya dua potongan yang tertukar, rubiknya pernah dibongkar. Dari sinilah nama aplikasi ini.', picture: { net: only((_x, y, _z, zeros) => zeros === 2 || (y === 1 && zeros === 1), SWAPPED) }, stages: [] },
  { term: 'Pasangan', match: /\bpasangan\b/i, def: 'Satu sudut putih dan satu edge tengah yang tempatnya bersebelahan. Di F2L keduanya disatukan dulu, lalu dimasukkan bersama.', picture: { net: only((x, y, z, zeros) => zeros === 2 || (x === 1 && z === 1 && y <= 0)) }, stages: [['cfop', 2]] },
  { term: 'Permutasi', def: 'Letak sebuah potongan, terlepas dari arah hadapnya.', picture: { top: before("R' F R' B2 R F' R' B2 R2"), kind: 'pll' }, stages: [['lbl', 7], ['lbl', 8], ['cfop', 4]] },
  { term: 'PLL', match: /\bPLL\b/, def: 'Permutation of the last layer. Memindahkan potongan atas ke tempatnya masing-masing setelah sisi atas kuning. Ini tahap terakhir CFOP.', picture: { top: before("R U' R U R U R U' R' U' R2"), kind: 'pll' }, stages: [['cfop', 4]] },
  { term: 'Scramble atau acak', def: 'Urutan gerakan untuk mengacak rubik dari keadaan selesai.', picture: { net: applyAlg(HELD, "R U2 F' L D R' B U' F2 L'") }, stages: [] },
  { term: 'Sexy move', match: /\bsexy move\b/i, def: "Sebutan untuk R U R' U'. Empat gerakan ini muncul di banyak algoritma, jadi layak dihafal paling awal.", picture: { moves: ['R', 'U', "R'", "U'"] }, stages: [['lbl', 3]] },
  { term: 'Sisi', def: 'Salah satu dari enam muka rubik: atas, bawah, depan, belakang, kiri, kanan.', picture: { net: only((_x, _y, _z, zeros, i) => zeros === 2 || Math.floor(i / 9) === 2) }, stages: [] },
  { term: 'Slot', match: /\bslot\b/i, def: 'Tempat kosong untuk satu pasangan F2L: satu posisi sudut di bawah dan posisi edge tepat di atasnya.', picture: { net: only((x, y, z, zeros) => zeros === 2 || !(x === 1 && z === 1 && y <= 0)) }, stages: [['cfop', 2]] },
  { term: 'Stiker', def: 'Satu kotak warna di permukaan rubik. Seluruhnya ada 54.', picture: { net: only((_x, _y, _z, zeros, i) => zeros === 2 || i === 20) }, stages: [] },
  { term: 'Sudut', match: /\bsudut\b(?! pandang)/i, def: 'Potongan di pojok rubik. Punya tiga warna. Ada 8.', picture: { net: only((_x, _y, _z, zeros) => zeros !== 1) }, stages: [['lbl', 3], ['lbl', 7], ['cfop', 2]] },
  { term: 'Sune', match: /\bSune\b/, def: "Algoritma R U R' U R U2 R'. Memelintir tiga sudut atas sekaligus.", picture: { top: before(SUNE), kind: 'oll' }, stages: [['lbl', 6], ['cfop', 3]] },
  { term: '2-look', match: /\b2-look\b/i, def: 'OLL atau PLL yang dipecah jadi dua langkah. Algoritma yang perlu dihafal jauh lebih sedikit, gerakannya sedikit lebih banyak.', picture: { net: TARGETS[4] }, stages: [['cfop', 3], ['cfop', 4]] },
  { term: 'Setup move', match: /\bsetup move\b/i, def: 'Gerakan persiapan sebelum algoritma, supaya potongannya ada di posisi yang dikenali algoritma itu.', picture: { moves: ['U'] }, stages: [['lbl', 4], ['cfop', 3], ['cfop', 4]] },
  { term: 'Trigger', match: /\btrigger\b/i, def: "Potongan pendek 3 atau 4 gerakan yang dihafal sebagai satu kesatuan, misalnya R U R'. Banyak algoritma tersusun dari beberapa trigger.", picture: { moves: ['R', 'U', "R'"] }, stages: [['lbl', 3], ['cfop', 2], ['cfop', 3]] },
]
