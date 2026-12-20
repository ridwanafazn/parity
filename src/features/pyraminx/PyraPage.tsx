import { lazy, Suspense, useState } from 'react'
import { COLOR_INFO, EMPTY_RAW, paint, readColors, type Raw, type Scheme } from '../../pyraminx/colors'
import { applyAlg, randomScramble, SOLVED } from '../../pyraminx/model'
import { Button } from '../../ui/Button'
import { playMark } from '../../ui/motion'
import { useStore } from '../../ui/store'
import { PyraGuide, PyraResume } from './Guide'
import { PyraNet, PyraPalette } from './Net'
import { PyraScanner } from './Scanner'
import { METHOD_NAME } from './solution'
import { usePyraminx } from './store'

const View3D = lazy(() => import('./View3D'))

// Susunan contoh. Susunan asli dibaca dari potongan pusat, jadi merek apa pun diterima.
const SAMPLE_SCHEME: Scheme = { F: 'h', R: 'b', L: 'm', D: 'k' }

const tab = 'h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-bg aria-pressed:text-text'

// Pertanyaan "lanjutkan?" hanya muncul untuk panduan yang tersimpan dari kunjungan sebelumnya.
let resumed = false

export function PyraPage() {
  const { guide } = usePyraminx()
  const [ask, setAsk] = useState(() => !resumed && !!usePyraminx.getState().guide?.step)
  const proceed = () => {
    resumed = true
    setAsk(false)
  }
  if (guide && ask) return <PyraResume guide={guide} onContinue={proceed} />
  resumed = true
  return guide ? <PyraGuide guide={guide} /> : <PyraInput />
}

function ModeSwitch() {
  const { mode, setMode } = usePyraminx()
  return (
    <div className="flex gap-1 rounded-lg border border-border p-1" role="group" aria-label="Cara mengisi kondisi Pyraminx">
      {(['camera', 'manual'] as const).map((m) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={tab}>
          {m === 'camera' ? 'Kamera' : 'Input manual'}
        </button>
      ))}
    </div>
  )
}

/** Pilihan metode dan tombol mulai, atau alasan belum bisa mulai. */
function Start({ raw }: { raw: Raw }) {
  const { method, setMethod, startGuide } = usePyraminx()
  const reading = readColors(raw)
  const solved = reading.ok && reading.state === SOLVED
  return (
    <>
      <div>
        <h2 className="text-xl font-semibold">
          {reading.ok ? (solved ? 'Pyraminx ini sudah selesai' : 'Kondisi Pyraminx valid') : reading.kind === 'incomplete' ? 'Isi warna Pyraminx-mu' : 'Ada yang belum cocok'}
        </h2>
        <p className="mt-1 max-w-[65ch] text-pretty text-muted">
          {solved ? 'Tidak ada yang perlu diselesaikan. Acak dulu Pyraminx-mu.' : reading.ok ? 'Pilih metode, lalu kita pandu satu gerakan setiap kali.' : reading.message}
        </p>
      </div>
      {reading.ok && !solved && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-lg border border-border p-1" role="group" aria-label="Metode">
            {(['pemula', 'terpendek'] as const).map((m) => (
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
              startGuide(raw)
            }}
          >
            Mulai panduan
          </Button>
        </div>
      )}
    </>
  )
}

const highlighted = (raw: Raw) => {
  const reading = readColors(raw)
  return reading.ok ? [] : reading.highlight
}

function PyraInput() {
  const { raw, brush, mode, setRaw } = usePyraminx()
  const theme = useStore((s) => s.theme)

  const replace = (next: Raw) => {
    const painted = raw !== EMPTY_RAW && raw !== paint(SOLVED, SAMPLE_SCHEME)
    if (!painted || window.confirm('Warna yang sudah kamu isi akan diganti. Lanjutkan?')) setRaw(next)
  }

  if (mode === 'camera')
    return (
      <PyraScanner title="Scan Pyraminx-mu" header={<ModeSwitch />} highlight={highlighted}>
        {(scanned) => <Start raw={scanned} />}
      </PyraScanner>
    )

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_460px]">
      <section className="flex min-h-[420px] flex-col lg:min-h-0">
        <div className="min-h-0 flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat Pyraminx 3D…</p>}>
            <View3D raw={raw} dark={theme === 'dark'} />
          </Suspense>
        </div>
        <div role="status" className="flex min-h-[104px] flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-5">
          <Start raw={raw} />
        </div>
      </section>

      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <ModeSwitch />
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Input manual Pyraminx</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">
            Pilih satu sisi sebagai depan, dengan satu sudut di atas dan sisi datar di bawah. Segitiga tengah di bawah ini adalah sisi depan, diapit sisi kiri, kanan, dan bawah.
          </p>
        </div>
        <PyraNet raw={raw} label="Jaring-jaring Pyraminx" onPaint={(i) => setRaw(raw.slice(0, i) + brush + raw.slice(i + 1))} highlight={new Set(highlighted(raw))} />
        <PyraPalette raw={raw} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={raw === EMPTY_RAW} onClick={() => replace(EMPTY_RAW)}>Kosongkan</Button>
          <Button onClick={() => replace(paint(SOLVED, SAMPLE_SCHEME))}>Isi Pyraminx selesai</Button>
          <Button onClick={() => replace(paint(applyAlg(SOLVED, randomScramble()), SAMPLE_SCHEME))}>Contoh acak</Button>
        </div>
        <p className="text-xs text-muted">Contoh memakai {Object.values(SAMPLE_SCHEME).map((c) => COLOR_INFO[c].name.toLowerCase()).join(', ')}.</p>
      </aside>
    </main>
  )
}
