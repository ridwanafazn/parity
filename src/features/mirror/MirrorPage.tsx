import { Suspense, useState } from 'react'
import { applyAlg, randomScramble, SOLVED, type State } from '../../cube/model'
import { EMPTY_RAW, heightsOf, levelsOf, readLevels, retext, SAMPLE_HEIGHTS, stateOf, type Raw } from '../../mirror/levels'
import { METHOD_NAME, solveWith } from '../../solver'
import { Button } from '../../ui/Button'
import { playMark } from '../../ui/motion'
import { useStore } from '../../ui/store'
import { stagesFor } from '../guide/content'
import { GuidePage, type Skin } from '../guide/GuidePage'
import { MirrorCheckpoint } from './Checkpoint'
import { LevelPalette, MirrorNet } from './Net'
import { useMirror } from './store'
import { MirrorView } from './View'

function StateNet({ state, label }: { state: State; label: string }) {
  const heights = useMirror((s) => s.heights)
  return <MirrorNet raw={levelsOf(state, heights)} label={label} />
}

/** Gambar kasus. Untuk OLL hanya sisi seberang (pengganti kuning) yang ditampilkan. */
function Case({ name, state }: { name: string; state: State }) {
  if (name.startsWith('F2L') || name.startsWith('PLL')) return <StateNet state={state} label={`Posisi untuk ${name}`} />
  return <StateNet state={[...state].map((f, i) => (f === 'D' || i % 9 === 4 ? f : '?')).join('')} label={`Pola ${name}`} />
}

// Pertanyaan "lanjutkan?" hanya muncul untuk panduan yang tersimpan dari kunjungan sebelumnya.
let resumed = false

export function MirrorPage() {
  const { guide, endGuide, heights } = useMirror()
  const [ask, setAsk] = useState(() => !resumed && !!useMirror.getState().guide?.step)
  const proceed = () => {
    resumed = true
    setAsk(false)
  }

  if (guide && ask) {
    const { chunks } = solveWith(guide.start, guide)
    const stage = chunks.flatMap((c) => c.moves.map(() => c.stage))[guide.step]
    return (
      <main className="grid flex-1 place-items-center p-6">
        <div className="max-w-[46ch] text-center">
          <h1 className="text-balance text-[28px] font-semibold tracking-tight">
            {stage ? `Lanjutkan mirror cube dari tahap ${stage}, ${retext(stagesFor(guide.method).stages[stage - 1].name, heights)}?` : 'Panduan mirror cube terakhirmu sudah sampai akhir'}
          </h1>
          <p className="mt-2 text-pretty text-muted">Ada panduan yang tersimpan di browser ini. Kalau kubusmu sudah berubah sejak itu, mulai baru saja.</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button
              onClick={() => {
                endGuide()
                proceed()
              }}
            >
              Mulai baru
            </Button>
            <Button className="!border-primary !bg-primary text-on-primary" onClick={proceed}>Lanjutkan</Button>
          </div>
        </div>
      </main>
    )
  }
  resumed = true
  if (!guide) return <MirrorInput />
  const skin: Skin = { useStore: useMirror, View: MirrorView, Net: StateNet, Case, Checkpoint: MirrorCheckpoint, text: (s) => retext(s, heights), checkLabel: 'Cek kubusku' }
  return <GuidePage guide={guide} skin={skin} />
}

const tab = 'h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-bg aria-pressed:text-text'

function MirrorInput() {
  const { raw, brush, method, setRaw, setMethod, begin } = useMirror()
  const theme = useStore((s) => s.theme)
  const reading = readLevels(raw)
  const solved = reading.ok && reading.state === SOLVED
  const centers = heightsOf(raw)
  const known = !centers.includes('?') && new Set(centers).size === 6

  const replace = (next: Raw) => {
    if (raw === EMPTY_RAW || window.confirm('Isian yang ada akan diganti. Lanjutkan?')) setRaw(next)
  }

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_460px]">
      <section className="flex min-h-[420px] flex-col lg:min-h-0">
        <div className="min-h-0 flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat mirror cube 3D…</p>}>
            {/* Sebelum keenam center terisi, tampilkan kubus selesai sebagai contoh bentuk. */}
            <MirrorView state={known ? stateOf(raw, centers) : SOLVED} heights={known ? centers : SAMPLE_HEIGHTS} dark={theme === 'dark'} />
          </Suspense>
        </div>
        <div role="status" className="flex min-h-[104px] flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold">{reading.ok ? (solved ? 'Kubus ini sudah selesai' : 'Kondisi valid') : 'Isi tebal mirror cube-mu'}</h2>
            <p className="mt-1 max-w-[65ch] text-pretty text-muted">
              {reading.ok ? (solved ? 'Tidak ada yang perlu diselesaikan. Acak dulu kubusmu.' : 'Pilih metode, lalu kita pandu satu gerakan setiap kali.') : reading.message}
            </p>
          </div>
          {reading.ok && !solved && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-1 rounded-lg border border-border p-1" role="group" aria-label="Metode">
                {(['lbl', 'cfop'] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={tab}>
                    {METHOD_NAME[m]}
                  </button>
                ))}
              </div>
              <Button
                className="!border-primary !bg-primary text-on-primary"
                onClick={() => {
                  resumed = true
                  playMark('Menyusun langkahmu')
                  begin(raw)
                }}
              >
                Mulai panduan
              </Button>
            </div>
          )}
        </div>
      </section>

      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-4 sm:p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Input mirror cube</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">
            Pegang kubus dengan center paling tipis di atas, sisi mana pun di depan. Isi tebal tiap stiker, mulai dari kelima center lain.
          </p>
        </div>
        <MirrorNet raw={raw} label="Jaring-jaring mirror cube" onPaint={(i) => setRaw(raw.slice(0, i) + brush + raw.slice(i + 1))} highlight={new Set(reading.ok ? [] : reading.highlight)} />
        <LevelPalette raw={raw} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={raw === EMPTY_RAW} onClick={() => replace(EMPTY_RAW)}>Kosongkan</Button>
          <Button onClick={() => replace(levelsOf(applyAlg(SOLVED, randomScramble()), SAMPLE_HEIGHTS))}>Contoh acak</Button>
        </div>
        <p className="text-xs text-muted">Bentuk 3D memakai ukuran mirror cube 57 mm yang umum. Punyamu bisa sedikit beda.</p>
      </aside>
    </main>
  )
}
