import { lazy } from 'react'
import type { State } from '../../cube/model'
import { levelsOf } from '../../mirror/levels'
import type { Animation } from '../../ui/CubeView'
import { useMirror } from './store'

const CubeView = lazy(() => import('../../ui/CubeView'))

type Props = { state: State; dark: boolean; animation?: Animation; heights?: string }

/** Kubus 3D dengan bentuk mirror cube. Tanpa `heights`, memakai susunan milik panduan. */
export function MirrorView({ heights, ...props }: Props) {
  const stored = useMirror((s) => s.heights)
  return <CubeView {...props} levels={levelsOf(props.state, heights ?? stored)} />
}
