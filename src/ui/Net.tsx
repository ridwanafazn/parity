import { INITIAL, STICKER_HEX, STICKER_INK } from '../cube/colors'
import { FACES, type Face, type State } from '../cube/model'

// Posisi tiap sisi di jaring-jaring 4x3: [kolom, baris]
export const NET: Record<Face, [number, number]> = {
  U: [2, 1], L: [1, 2], F: [2, 2], R: [3, 2], B: [4, 2], D: [2, 3],
}

/** Jaring-jaring 2D untuk dilihat saja. Stiker '?' tampil abu-abu. */
export function Net({ state, label }: { state: State; label: string }) {
  return (
    <div className="grid grid-cols-4 gap-1" role="img" aria-label={label}>
      {FACES.map((f, n) => (
        <div key={f} className="grid grid-cols-3 gap-0.5" style={{ gridColumn: NET[f][0], gridRow: NET[f][1] }}>
          {Array.from({ length: 9 }, (_, k) => {
            const s = state[n * 9 + k] as Face | '?'
            return (
              <span
                key={k}
                className={`grid aspect-square place-items-center rounded-[3px] border text-[10px] font-semibold ${s === '?' ? 'border-border bg-empty' : 'border-black/15'}`}
                style={s === '?' ? undefined : { background: STICKER_HEX[s], color: STICKER_INK[s] }}
              >
                {s === '?' ? '' : INITIAL[s]}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
