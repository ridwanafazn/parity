import { useState } from 'react'
import { FACES, normalize, SOLVED, type State } from '../../cube/model'
import { validate } from '../../cube/validate'
import { levelsOf, stateOf } from '../../mirror/levels'
import { Button } from '../../ui/Button'
import { LevelPalette, MirrorNet } from './Net'
import { useMirror } from './store'

type Props = {
  current: State
  onMatch: () => void
  onRecalculate: (state: State) => void
  onCancel: () => void
  /** Ada karena bentuk props sama dengan checkpoint 3x3. Di sini input manualnya sudah di halaman ini. */
  onManual: () => void
}

/** Cocokkan mirror cube asli dengan panduan: ubah stiker yang berbeda. */
export function MirrorCheckpoint({ current, onMatch, onRecalculate, onCancel }: Props) {
  const { brush, heights } = useMirror()
  const expected = levelsOf(current, heights)
  const [raw, setRaw] = useState(expected)
  const state = stateOf(raw, heights)
  const differs = new Set([...raw].flatMap((c, i) => (c !== expected[i] ? [i] : [])))
  const same = differs.size === 0
  // Center dicek dulu: center bisa ikut salah isi, dan normalize butuh keenamnya lengkap.
  const centers = new Set(FACES.map((_, n) => state[n * 9 + 4])).size === 6
  const fixed = centers ? normalize(state) : null
  const ok = !!fixed && validate(fixed).ok
  const front = heights[FACES.indexOf(current[22] as 'F')]
  const top = heights[FACES.indexOf(current[4] as 'U')]

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[520px]">
          <MirrorNet raw={raw} label="Kondisi mirror cube menurut panduan" onPaint={(i) => setRaw(raw.slice(0, i) + brush + raw.slice(i + 1))} highlight={differs} />
        </div>
      </section>
      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Cek kubusmu</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">
            Ini kondisi yang seharusnya, dengan center tebal {top} di atas dan tebal {front} menghadap kamu. Klik stiker yang berbeda dan beri tebal yang benar.
          </p>
        </div>
        <LevelPalette raw={raw} />
        <div role="status">
          <h2 className="text-xl font-semibold">{same ? 'Cocok dengan panduan' : `${differs.size} stiker berbeda`}</h2>
          {!same && (
            <p className="mt-1 text-pretty text-muted">
              {ok ? 'Kalau isiannya sudah benar, kita hitung ulang dari kubusmu.' : 'Susunan ini belum mungkin di kubus asli. Cek lagi stiker yang disorot.'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {same ? (
            <Button className="!border-primary !bg-primary text-on-primary" onClick={onMatch}>Lanjut panduan</Button>
          ) : (
            <Button className="!border-primary !bg-primary text-on-primary" disabled={!ok} onClick={() => onRecalculate(fixed!)}>
              {fixed === SOLVED ? 'Selesai' : 'Hitung ulang dari kubusku'}
            </Button>
          )}
          <Button onClick={onCancel}>Kembali ke panduan</Button>
        </div>
      </aside>
    </main>
  )
}
