import { STICKER_HEX } from '../../cube/colors'
import { FACELETS, type Face, type State } from '../../cube/model'
import { Net } from '../../ui/Net'

const OFF: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 }

// Sisi atas dilihat dari atas, dengan baris stiker samping di sekelilingnya (grid 5x5).
const TOP_VIEW: (number | null)[] = [
  null, OFF.B + 2, OFF.B + 1, OFF.B, null,
  OFF.L, 0, 1, 2, OFF.R + 2,
  OFF.L + 1, 3, 4, 5, OFF.R + 1,
  OFF.L + 2, 6, 7, 8, OFF.R,
  null, OFF.F, OFF.F + 1, OFF.F + 2, null,
]

function TopView({ state, label }: { state: State; label: string }) {
  return (
    <div className="grid w-[168px] grid-cols-[12px_repeat(3,1fr)_12px] grid-rows-[12px_repeat(3,44px)_12px] gap-1" role="img" aria-label={label}>
      {TOP_VIEW.map((i, n) => {
        if (i === null) return <span key={n} />
        const s = state[i] as Face | '?'
        return (
          <span
            key={n}
            className={`rounded-[3px] border ${s === '?' ? 'border-border bg-empty' : 'border-black/15'}`}
            style={s === '?' ? undefined : { background: STICKER_HEX[s] }}
          />
        )
      })}
    </div>
  )
}

/** Hanya stiker milik pasangan F2L (dan center) yang diwarnai. */
function pairOnly(state: State, side: 'R' | 'L'): State {
  const f = state[OFF.F + 4]
  const r = state[OFF[side] + 4]
  const wanted = new Set([['U', f, r].sort().join(''), [f, r].sort().join('')])
  return [...state]
    .map((s, i) => {
      if (i % 9 === 4) return s
      const colors = FACELETS.flatMap((o, j) => (o.pos.join() === FACELETS[i].pos.join() ? [state[j]] : []))
      return wanted.has(colors.sort().join('')) ? s : '?'
    })
    .join('')
}

/** 'slot' = pasangan di slot depan, 'oll' = hanya stiker kuning dari atas, 'pll' = semua warna dari atas. */
export type CaseKind = 'slot' | 'slot-left' | 'oll' | 'pll'

/** Gambar pola kasus. `state` adalah kondisi tepat sebelum algoritmanya dijalankan. */
export function CasePicture({ name, state, kind }: { name: string; state: State; kind?: CaseKind }) {
  const shown = kind ?? (name.startsWith('F2L') ? 'slot' : name.startsWith('PLL') ? 'pll' : 'oll')
  if (shown === 'slot' || shown === 'slot-left')
    return (
      <div className="max-w-[230px]">
        <Net state={pairOnly(state, shown === 'slot' ? 'R' : 'L')} label={`Posisi pasangan untuk ${name}`} />
      </div>
    )
  const orientationOnly = shown === 'oll'
  return (
    <TopView
      label={`Pola ${name}, dilihat dari atas`}
      state={orientationOnly ? [...state].map((s) => (s === 'D' ? s : '?')).join('') : state}
    />
  )
}
