import { useEffect } from 'react'
import { FACES } from '../../cube/model'
import { FACE_NAME, LEVELS, type Level, type Raw } from '../../mirror/levels'
import { NET } from '../../ui/Net'
import { useMirror } from './store'

/** Balok setinggi tingkatnya, supaya tebal terbaca tanpa warna. */
const Bar = ({ level }: { level: Level }) => (
  <span aria-hidden="true" className="flex h-3 w-[3px] shrink-0 items-end">
    <span className="w-full rounded-[1px] bg-muted" style={{ height: `${(Number(level) / 6) * 100}%` }} />
  </span>
)

type Props = { raw: Raw; label: string; onPaint?: (index: number) => void; highlight?: Set<number> }

/** Jaring-jaring 3x3 berisi tingkat tebal. Center atas terkunci di tingkat 1. */
export function MirrorNet({ raw, label, onPaint, highlight }: Props) {
  return (
    <div className={`grid grid-cols-4 ${onPaint ? 'gap-1.5' : 'gap-1'}`} role={onPaint ? 'group' : 'img'} aria-label={label}>
      {FACES.map((f, n) => (
        <div key={f} className="grid grid-cols-3 gap-0.5" style={{ gridColumn: NET[f][0], gridRow: NET[f][1] }}>
          {Array.from({ length: 9 }, (_, k) => {
            const i = n * 9 + k
            const level = raw[i] === '?' ? null : (raw[i] as Level)
            const cell = `flex aspect-square min-w-0 items-center justify-center gap-px rounded-[3px] border font-semibold ${k === 4 ? 'border-muted' : 'border-border'} ${
              level ? 'bg-surface' : 'bg-empty'
            } ${highlight?.has(i) ? 'outline-2 outline-offset-1 outline-text outline-dashed' : ''}`
            if (!onPaint)
              return (
                <span key={k} className={`${cell} text-[10px]`}>
                  {level}
                </span>
              )
            return (
              <button
                key={k}
                type="button"
                disabled={i === 4}
                onClick={() => onPaint(i)}
                aria-label={`Sisi ${FACE_NAME[f]}, ${k === 4 ? 'center' : `stiker ${k + 1}`}: ${level ? `tebal ${level}` : 'kosong'}`}
                className={`${cell} text-sm`}
              >
                {level}
                {level && <Bar level={level} />}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function LevelPalette({ raw }: { raw: Raw }) {
  const { brush, setBrush } = useMirror()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('select')) return
      const level = LEVELS[Number(e.key) - 1]
      if (level) setBrush(level)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setBrush])
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-muted">Tebal, 1 paling tipis. Bisa juga tekan 1 sampai 6</legend>
      <div className="grid grid-cols-3 gap-2">
        {LEVELS.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={brush === l}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur()
              setBrush(l)
            }}
            className="flex h-14 flex-col items-center justify-center rounded-md border border-border text-sm font-semibold hover:border-muted aria-pressed:border-text aria-pressed:bg-bg"
          >
            <span className="flex items-center gap-1.5">
              {l}
              <Bar level={l} />
            </span>
            <span className="text-xs font-normal tabular-nums text-muted">{[...raw].filter((c) => c === l).length} dari 9</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
