import { useEffect } from 'react'
import { COLOR_INFO, COLORS, type Color, type Raw } from '../../pyraminx/colors'
import { NET_VERTICES, faceOf, point2, stickerCorners, type Point } from '../../pyraminx/geometry'
import { STICKERS } from '../../pyraminx/model'
import { usePyraminx } from './store'

const FACE_NAME = { F: 'depan', R: 'kanan', L: 'kiri', D: 'bawah' }
const CELLS = STICKERS.map((bary, i) => {
  const at = NET_VERTICES[faceOf(i)]
  const [x, y] = point2(bary, at)
  const corners = stickerCorners(i).map((c) => point2(c, at))
  // Dikecilkan sedikit ke titik tengah supaya ada celah antar stiker.
  const shrunk = corners.map(([cx, cy]): Point => [x + (cx - x) * 0.9, y + (cy - y) * 0.9])
  return { x, y, points: shrunk.map((p) => p.join()).join(' ') }
})

type Props = { raw: Raw; label: string; onPaint?: (index: number) => void; highlight?: Set<number>; unsure?: Set<number> }

/** Jaring-jaring segitiga. Dengan `onPaint`, tiap stiker bisa diklik atau dipilih lewat keyboard. */
export function PyraNet({ raw, label, onPaint, highlight, unsure }: Props) {
  return (
    <svg viewBox="-1.02 -0.02 2.04 1.78" className="h-auto w-full" role={onPaint ? 'group' : 'img'} aria-label={label}>
      {CELLS.map((cell, i) => {
        const color = raw[i] === '?' ? null : COLOR_INFO[raw[i] as Color]
        const doubt = unsure?.has(i)
        const marked = highlight?.has(i)
        return (
          <g
            key={i}
            {...(onPaint && {
              role: 'button',
              tabIndex: 0,
              'aria-label': `Sisi ${FACE_NAME[faceOf(i)]}, stiker ${(i % 9) + 1}: ${color ? color.name.toLowerCase() : 'kosong'}${doubt ? ', kurang yakin' : ''}`,
              onClick: () => onPaint(i),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                e.stopPropagation()
                onPaint(i)
              },
              className: 'cursor-pointer focus-visible:outline-2 focus-visible:outline-text',
            })}
          >
            <polygon
              points={cell.points}
              fill={color?.hex ?? 'var(--color-empty)'}
              stroke={marked ? 'var(--color-text)' : 'rgb(0 0 0 / 0.2)'}
              strokeWidth={marked ? 0.022 : 0.006}
              strokeDasharray={marked ? '0.05 0.03' : undefined}
            />
            {color && (
              <text x={cell.x} y={cell.y} textAnchor="middle" dominantBaseline="central" fontSize="0.09" fontWeight="600" fill={color.ink} aria-hidden="true">
                {color.initial}
                {doubt ? '?' : ''}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export function PyraPalette({ raw }: { raw: Raw }) {
  const { brush, setBrush } = usePyraminx()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('select')) return
      const color = COLORS[Number(e.key) - 1]
      if (color) setBrush(color)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setBrush])
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-muted">Warna, atau tekan 1 sampai 4</legend>
      <div className="grid grid-cols-2 gap-2">
        {COLORS.map((c, n) => (
          <label
            key={c}
            className={`flex h-12 cursor-pointer items-center gap-2 rounded-md border px-2 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-text has-[:focus-visible]:outline-offset-2 ${
              brush === c ? 'border-text bg-bg' : 'border-border hover:border-muted'
            }`}
          >
            <input type="radio" name="pyra-brush" className="sr-only" checked={brush === c} onChange={() => setBrush(c)} onClick={(e) => e.detail > 0 && e.currentTarget.blur()} />
            <span className="grid size-7 shrink-0 place-items-center rounded-[5px] border border-black/15 text-xs font-semibold" style={{ background: COLOR_INFO[c].hex, color: COLOR_INFO[c].ink }}>
              {n + 1}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-sm font-medium">{COLOR_INFO[c].name}</span>
              <span className="block text-xs tabular-nums text-muted">{[...raw].filter((x) => x === c).length} dari 9</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
