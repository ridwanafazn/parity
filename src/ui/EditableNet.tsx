import { useEffect } from 'react'
import { INITIAL, STICKER_HEX, STICKER_INK } from '../cube/colors'
import { FACES, type Face, type State } from '../cube/model'
import { COLOR_NAME } from '../cube/validate'
import { NET } from './Net'
import { useStore } from './store'

type Props = {
  state: State
  onPaint: (index: number, color: Face) => void
  highlight?: Set<number>
  unsure?: Set<number>
}

export function EditableNet({ state, onPaint, highlight, unsure }: Props) {
  const brush = useStore((s) => s.brush)
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {FACES.map((f, n) => (
        <div
          key={f}
          className="grid grid-cols-3 gap-[3px]"
          style={{ gridColumn: NET[f][0], gridRow: NET[f][1] }}
          role="group"
          aria-label={`Sisi dengan center ${COLOR_NAME[f].toLowerCase()}`}
        >
          {Array.from({ length: 9 }, (_, k) => {
            const i = n * 9 + k
            const s = state[i] as Face | '?'
            const center = k === 4
            const doubt = unsure?.has(i)
            return (
              <button
                key={k}
                type="button"
                disabled={center}
                onClick={() => onPaint(i, brush)}
                aria-label={center ? `Center ${COLOR_NAME[f].toLowerCase()}, terkunci` : `Stiker ${k + 1}: ${s === '?' ? 'kosong' : COLOR_NAME[s].toLowerCase()}${doubt ? ', kurang yakin' : ''}`}
                className={`relative grid aspect-square place-items-center rounded-[5px] border text-xs font-semibold ${
                  s === '?' ? 'border-border bg-empty hover:border-muted' : 'border-black/15'
                } ${center ? 'cursor-default' : ''} ${highlight?.has(i) ? 'outline-2 outline-offset-1 outline-text outline-dashed' : ''}`}
                style={s === '?' ? undefined : { background: STICKER_HEX[s], color: STICKER_INK[s] }}
              >
                {s === '?' ? '' : INITIAL[s]}
                {doubt && <span aria-hidden="true" className="absolute right-0.5 top-0 text-[9px] leading-none">?</span>}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function Palette({ state }: { state: State }) {
  const { brush, setBrush } = useStore()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as HTMLElement).closest?.('select')) return
      const face = FACES[Number(e.key) - 1]
      if (face) setBrush(face)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setBrush])
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-muted">Warna, atau tekan 1 sampai 6</legend>
      <div className="grid grid-cols-3 gap-2">
        {FACES.map((f, n) => (
          <label
            key={f}
            className={`flex h-12 cursor-pointer items-center gap-2 rounded-md border px-2 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-text has-[:focus-visible]:outline-offset-2 ${
              brush === f ? 'border-text bg-bg' : 'border-border hover:border-muted'
            }`}
          >
            <input type="radio" name="brush" className="sr-only" checked={brush === f} onChange={() => setBrush(f)} onClick={(e) => e.detail > 0 && e.currentTarget.blur()} />
            <span
              className="grid size-7 shrink-0 place-items-center rounded-[5px] border border-black/15 text-xs font-semibold"
              style={{ background: STICKER_HEX[f], color: STICKER_INK[f] }}
            >
              {n + 1}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-sm font-medium">{COLOR_NAME[f]}</span>
              <span className="block text-xs tabular-nums text-muted">{[...state].filter((s) => s === f).length} dari 9</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
