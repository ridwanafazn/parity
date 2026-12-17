import { applyAlg, FACES, SOLVED, type Face, type State } from './model'

// Gerakan wide dan slice ditulis sebagai gerakan sisi + rotasi seluruh rubik.
const DECOMPOSE: Record<string, string> = {
  r: 'L x', l: "R x'", u: 'D y', d: "U y'", f: 'B z', b: "F z'",
  M: "R L' x'", E: "U D' y'", S: "F' B z",
}

const turnsOf = (token: string) => (token.includes('2') ? 2 : token.includes("'") ? 3 : 1)

/**
 * Ubah algoritma apa pun menjadi gerakan sisi saja (U R F D L B), seolah rubik tidak pernah diputar utuh.
 * Hasilnya sama dengan algoritma aslinya, kecuali putaran seluruh rubik di akhir.
 */
export function faceMovesOnly(alg: string): string {
  const out: string[] = []
  let frame: State = SOLVED
  const visit = (base: string, turns: number) => {
    if ((FACES as string[]).includes(base)) {
      const physical = frame[FACES.indexOf(base as Face) * 9 + 4]
      out.push(physical + ['', '', '2', "'"][turns])
    } else if ('xyz'.includes(base)) {
      for (let t = 0; t < turns; t++) frame = applyAlg(frame, base)
    } else {
      for (let t = 0; t < turns; t++)
        for (const part of DECOMPOSE[base].split(' ')) visit(part[0], turnsOf(part))
    }
  }
  for (const token of alg.split(/\s+/).filter(Boolean)) visit(token[0], turnsOf(token))
  return out.join(' ')
}
