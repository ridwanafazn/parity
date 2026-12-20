import { lazy, Suspense, useState } from 'react'
import { applyAlg, EMPTY, randomScramble, SOLVED, type State } from '../../cube/model'
import { validate, type Validation } from '../../cube/validate'
import { Button } from '../../ui/Button'
import { EditableNet, Palette } from '../../ui/EditableNet'
import { playMark } from '../../ui/motion'
import { useStore } from '../../ui/store'
import { METHOD_NAME } from '../../solver'
import { sentence } from '../guide/content'
import { Scanner } from '../scan/Scanner'

function MethodPicker() {
  const { method, setMethod } = useStore()
  return (
    <fieldset className="w-full">
      <legend className="mb-2 text-[13px] font-medium text-muted">Metode</legend>
      <div className="flex gap-2">
        {(['lbl', 'cfop'] as const).map((m) => (
          <label
            key={m}
            className={`flex-1 cursor-pointer rounded-md border px-3 py-2 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-text has-[:focus-visible]:outline-offset-2 ${
              method === m ? 'border-text bg-bg' : 'border-border hover:border-muted'
            }`}
          >
            <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} onClick={(e) => e.detail > 0 && e.currentTarget.blur()} />
            <span className="block text-sm font-medium">{METHOD_NAME[m]}</span>
            <span className="block text-xs text-muted">{m === 'lbl' ? 'Pemula, sekitar 160 gerakan' : 'Lebih cepat, sekitar 80 gerakan'}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const CubeView = lazy(() => import('../../ui/CubeView'))

function ModeSwitch() {
  const { mode, setMode } = useStore()
  return (
    <div className="flex w-fit gap-1 rounded-lg border border-border p-1" role="group" aria-label="Cara mengisi kondisi rubik">
      {(['camera', 'manual'] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={(e) => {
            if (e.detail > 0) e.currentTarget.blur()
            setMode(m)
          }}
          className="h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-bg aria-pressed:text-text"
        >
          {m === 'camera' ? 'Kamera' : 'Input manual'}
        </button>
      ))}
    </div>
  )
}

function Status({ state, validation }: { state: State; validation: Validation }) {
  const solved = state === SOLVED
  return (
    <div role="status" className="min-w-[240px] flex-1">
      <h2 className="text-xl font-semibold">
        {solved ? 'Rubik ini sudah selesai' : validation.ok ? 'Kondisi rubik valid' : validation.kind === 'incomplete' ? 'Isi warna rubikmu' : 'Ada yang belum cocok'}
      </h2>
      <p className="mt-1 max-w-[65ch] text-pretty text-muted">
        {solved
          ? 'Tidak ada yang perlu diselesaikan. Acak dulu rubikmu, atau latih satu tahap saja.'
          : validation.ok
            ? 'Rubik ini bisa diselesaikan. Pilih metode, lalu kita pandu satu gerakan setiap kali.'
            : validation.message}
      </p>
    </div>
  )
}

const primary = '!border-primary !bg-primary text-on-primary'

/** Tawaran saat rubik sudah selesai: urutan acak untuk rubik asli, atau pindah ke Latihan. */
function SolvedOffer({ onScrambled }: { onScrambled: (state: State) => void }) {
  const [scramble, setScramble] = useState<string | null>(null)
  return (
    <div className="flex w-full flex-col gap-3">
      {scramble && (
        <>
          <p className="text-pretty text-sm">Pegang rubik dengan putih di atas dan hijau di depan, lalu lakukan gerakan ini dari kiri ke kanan.</p>
          <ol className="flex flex-wrap gap-1" aria-label="Urutan acak">
            {scramble.split(' ').map((m, k) => (
              <li key={k} title={sentence(m)} className="grid h-8 min-w-9 place-items-center rounded-md border border-border px-1 text-sm font-semibold tabular-nums">{m}</li>
            ))}
          </ol>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {scramble ? (
          <Button className={primary} onClick={() => onScrambled(applyAlg(SOLVED, scramble))}>Sudah diacak, mulai panduan</Button>
        ) : (
          <Button className={primary} onClick={() => setScramble(randomScramble(15))}>Acak rubikku</Button>
        )}
        <a href="#/latihan" className="inline-flex h-10 items-center rounded-md border border-border bg-surface px-3 text-sm font-medium transition-colors duration-150 hover:border-muted">
          Ke Latihan
        </a>
      </div>
    </div>
  )
}

export function InputPage() {
  const { mode, cube, theme, setCube, paint, startGuide } = useStore()

  const begin = (state: State) => {
    playMark('Menyusun langkahmu')
    startGuide(state)
  }

  if (mode === 'camera')
    return (
      <Scanner title="Scan rubikmu" header={<ModeSwitch />}>
        {({ state, validation }) => (
          <>
            <Status state={state} validation={validation} />
            {state === SOLVED && <SolvedOffer onScrambled={begin} />}
            {validation.ok && state !== SOLVED && (
              <>
                <MethodPicker />
                <Button className={primary} onClick={() => begin(state)}>Mulai panduan</Button>
              </>
            )}
          </>
        )}
      </Scanner>
    )

  const result = validate(cube)
  const replace = (next: string) => {
    const painted = cube !== EMPTY && cube !== SOLVED
    if (!painted || window.confirm('Warna yang sudah kamu isi akan diganti. Lanjutkan?')) setCube(next)
  }

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_460px]">
      <section className="flex min-h-[420px] flex-col lg:min-h-0">
        <div className="min-h-0 flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat kubus 3D…</p>}>
            <CubeView state={cube} dark={theme === 'dark'} />
          </Suspense>
        </div>
        <div className="flex min-h-[104px] flex-wrap items-center gap-4 border-t border-border px-6 py-5">
          <Status state={cube} validation={result} />
          {cube === SOLVED && <SolvedOffer onScrambled={begin} />}
          {result.ok && cube !== SOLVED && (
            <div className="flex w-full max-w-[640px] flex-wrap items-end gap-3">
              <div className="w-full flex-1 sm:w-auto sm:min-w-[300px]"><MethodPicker /></div>
              <Button className={`${primary} !h-[54px]`} onClick={() => begin(cube)}>Mulai panduan</Button>
            </div>
          )}
        </div>
      </section>

      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <ModeSwitch />
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Input manual</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">
            Pegang rubik dengan center putih di atas dan center hijau menghadap kamu. Pilih warna, lalu klik stikernya.
          </p>
        </div>
        <EditableNet state={cube} onPaint={paint} highlight={new Set(result.ok ? [] : result.highlight)} />
        <Palette state={cube} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={cube === EMPTY} onClick={() => replace(EMPTY)}>Kosongkan</Button>
          <Button onClick={() => replace(SOLVED)}>Isi rubik selesai</Button>
          <Button onClick={() => replace(applyAlg(SOLVED, randomScramble()))}>Contoh acak</Button>
        </div>
      </aside>
    </main>
  )
}
