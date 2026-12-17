import type { State } from '../cube/model'
import { solveCfop, type CfopOptions } from './cfop'
import { solve as solveLbl, type Solution } from './lbl'

export type Method = 'lbl' | 'cfop'
export type SolveConfig = { method: Method } & CfopOptions

export const METHOD_NAME: Record<Method, string> = { lbl: 'Layer by layer', cfop: 'CFOP' }

export function solveWith(start: State, config: SolveConfig): Solution {
  return config.method === 'cfop' ? solveCfop(start, config) : solveLbl(start)
}
