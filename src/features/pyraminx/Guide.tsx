import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { alignTo, COLOR_INFO, paint, readColors, type Raw, type Scheme } from '../../pyraminx/colors'
import { parseAlg, SOLVED } from '../../pyraminx/model'
import { Button } from '../../ui/Button'
import { playMark } from '../../ui/motion'
import { useStore } from '../../ui/store'
import { PyraNet, PyraPalette } from './Net'
import type { Guide } from './saved'
import { PyraScanner } from './Scanner'
import { METHOD_NAME, sentence, stagesFor, walk } from './solution'
import { usePyraminx } from './store'

const View3D = lazy(() => import('./View3D'))

const SPEEDS = [0.5, 1, 1.5, 2]
const primary = '!border-primary !bg-primary text-on-primary'

const holdText = (scheme: Scheme) =>
  `Pegang dengan sisi ${COLOR_INFO[scheme.F].name.toLowerCase()} menghadap kamu, sisi ${COLOR_INFO[scheme.D].name.toLowerCase()} di bawah, dan satu sudut menunjuk ke atas.`

/** Cocokkan Pyraminx asli dengan panduan lewat input manual. */
function Checkpoint({ expected, scheme, onMatch, onRecalculate, onCancel }: { expected: Raw; scheme: Scheme; onMatch: () => void; onRecalculate: (raw: Raw) => void; onCancel: () => void }) {
  const { brush, mode, setMode } = usePyraminx()
  const [raw, setRaw] = useState(expected)
  const aligned = alignTo(raw, scheme)
  const reading = readColors(aligned)
  const differs = new Set([...raw].flatMap((c, i) => (c !== expected[i] ? [i] : [])))
  const same = aligned === expected

  const actions = (scanned: Raw) => {
    const at = alignTo(scanned, scheme)
    const result = readColors(at)
    const match = at === expected
    return (
      <>
        <div>
          <h2 className="text-xl font-semibold">{match ? 'Cocok dengan panduan' : 'Belum cocok dengan panduan'}</h2>
          {!match && <p className="mt-1 text-pretty text-muted">{result.ok ? 'Kalau warnanya sudah benar, kita hitung ulang dari Pyraminx-mu.' : result.message}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {match ? (
            <Button className={primary} onClick={onMatch}>Lanjut panduan</Button>
          ) : (
            <Button className={primary} disabled={!result.ok} onClick={() => onRecalculate(at)}>Hitung ulang dari Pyraminx-ku</Button>
          )}
        </div>
      </>
    )
  }
  const switchMode = (
    <div className="flex flex-wrap gap-2">
      <Button onClick={onCancel}>Kembali ke panduan</Button>
      <Button onClick={() => setMode(mode === 'camera' ? 'manual' : 'camera')}>{mode === 'camera' ? 'Cek manual saja' : 'Cek pakai kamera'}</Button>
    </div>
  )

  if (mode === 'camera')
    return (
      <PyraScanner title="Cek Pyraminx-mu" expected={expected} hint={holdText(scheme)} footer={switchMode}>
        {actions}
      </PyraScanner>
    )

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[520px]">
          <PyraNet raw={raw} label="Kondisi Pyraminx menurut panduan" onPaint={(i) => setRaw(raw.slice(0, i) + brush + raw.slice(i + 1))} highlight={differs} />
        </div>
      </section>
      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Cek Pyraminx-mu</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">
            Ini kondisi yang seharusnya. Bandingkan dengan punyamu, lalu klik stiker yang berbeda dan beri warna yang benar. {holdText(scheme)}
          </p>
        </div>
        <PyraPalette raw={raw} />
        <div role="status">
          <h2 className="text-xl font-semibold">{same ? 'Cocok dengan panduan' : `${differs.size} stiker berbeda`}</h2>
          {!same && <p className="mt-1 text-pretty text-muted">{reading.ok ? 'Kalau warnanya sudah benar, kita hitung ulang dari Pyraminx-mu.' : reading.message}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {same ? (
            <Button className={primary} onClick={onMatch}>Lanjut panduan</Button>
          ) : (
            <Button className={primary} disabled={!reading.ok} onClick={() => onRecalculate(aligned)}>Hitung ulang dari Pyraminx-ku</Button>
          )}
        </div>
        {switchMode}
      </aside>
    </main>
  )
}

export function PyraGuide({ guide }: { guide: Guide }) {
  const { start, method, step: index, checked } = guide
  const { setStep, setChecked, setRaw, startGuide, endGuide, setMethod } = usePyraminx()
  const { theme, speed, setSpeed } = useStore()
  const [replay, setReplay] = useState(0)
  const [checking, setChecking] = useState(false)
  const { chunks, steps, raws, scheme, firstStage } = useMemo(() => walk(start, method), [start, method])
  const stages = stagesFor(method)

  const i = Math.min(Math.max(0, index), steps.length)
  const step = steps[i]
  const done = !step
  const stageAt = (n: number) => chunks[steps[n].chunk].stage
  const atCheckpoint = !done && i > 0 && stageAt(i) !== stageAt(i - 1) && checked < i
  const stage = step ? stageAt(i) : stages.length + 1
  const chunk = step && chunks[step.chunk]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (checking || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const target = e.target as HTMLElement
      if (target.closest?.('select, input')) return
      if (e.key === ' ' && target.closest?.('button, a')) return
      if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (atCheckpoint) setChecked(i)
        else setStep(Math.min(i + 1, steps.length))
      } else if (e.key === 'ArrowLeft') setStep(Math.max(i - 1, 0))
      else if (e.key.toLowerCase() === 'r') setReplay((n) => n + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [i, steps.length, setStep, setChecked, atCheckpoint, checking])

  const wasDone = useRef(done)
  useEffect(() => {
    if (done && !wasDone.current) playMark('Pyraminx-mu selesai')
    wasDone.current = done
  }, [done])

  const animation = useMemo(() => {
    if (!step || atCheckpoint) return undefined
    return { move: parseAlg(step.move)[0], id: `${i}-${replay}`, durationMs: 450 / speed }
  }, [step, atCheckpoint, i, replay, speed])

  const finish = () => {
    setRaw(paint(SOLVED, scheme))
    endGuide()
  }
  const quit = () => {
    if (window.confirm('Keluar dari panduan ini? Progresnya akan hilang.')) endGuide()
  }
  const other = method === 'pemula' ? 'terpendek' : 'pemula'
  const switchMethod = () => {
    if (!window.confirm(`Panduan dihitung ulang dari kondisi sekarang dengan metode ${METHOD_NAME[other].toLowerCase()}. Lanjutkan?`)) return
    setMethod(other)
    startGuide(raws[i], other)
  }

  if (checking)
    return (
      <Checkpoint
        expected={raws[i]}
        scheme={scheme}
        onCancel={() => setChecking(false)}
        onMatch={() => {
          setChecked(i)
          setChecking(false)
        }}
        onRecalculate={(raw) => {
          if (raw === paint(SOLVED, scheme)) finish()
          else startGuide(raw, method)
          setChecking(false)
        }}
      />
    )

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-w-0 flex-col lg:min-h-0">
        <ol className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-2" aria-label="Tahapan">
          {stages.map((s, n) => (
            <li
              key={s.name}
              aria-current={n + 1 === stage ? 'step' : undefined}
              title={s.name}
              className={`flex h-8 items-center gap-2 rounded-md px-2.5 text-sm font-medium tabular-nums ${n + 1 === stage ? 'bg-primary text-on-primary' : n + 1 < stage ? 'text-text' : 'text-muted'}`}
            >
              {n + 1 < stage ? <span aria-label={`${s.name}, selesai`}>✓</span> : <span>{n + 1}</span>}
              {n + 1 === stage && <span>{s.name}</span>}
            </li>
          ))}
        </ol>

        <div className="h-[min(240px,34dvh)] sm:h-[360px] lg:h-auto lg:min-h-0 lg:flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat Pyraminx 3D…</p>}>
            <View3D raw={raws[i]} dark={theme === 'dark'} animation={animation} />
          </Suspense>
        </div>

        <div className="border-t border-border bg-surface px-4 py-3 sm:px-6 sm:py-4">
          {atCheckpoint ? (
            <div className="py-4" role="status">
              <h2 className="text-[28px] font-semibold tracking-tight">Tahap {stage - 1} selesai: {stages[stage - 2].name}</h2>
              <p className="mt-2 max-w-[65ch] text-pretty text-muted">Mau dicek dulu sebelum lanjut ke {stages[stage - 1].name}? {holdText(scheme)}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button onClick={() => setStep(i - 1)}>Mundur</Button>
                <Button onClick={() => setChecking(true)}>Cek Pyraminx-ku</Button>
                <Button className={`min-w-40 ${primary}`} onClick={() => setChecked(i)} aria-keyshortcuts="Space">
                  Lanjut tanpa cek <span className="ml-2 font-normal opacity-70">Spasi</span>
                </Button>
              </div>
            </div>
          ) : step && chunk ? (
            <>
              <div className="flex min-h-[64px] items-center gap-3 sm:min-h-[76px] sm:gap-5" aria-live="polite">
                <span className="w-[72px] shrink-0 text-[48px] font-semibold leading-none tabular-nums sm:w-[104px] sm:text-[72px]">{step.move}</span>
                <p className="text-pretty text-base font-medium sm:text-xl">{sentence(step.move)}</p>
              </div>
              <ol className="mt-2 flex gap-1 overflow-x-auto pb-1" aria-label="Gerakan dalam langkah ini">
                {chunk.moves.map((m, k) => (
                  <li
                    key={k}
                    ref={k === step.k ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
                    aria-current={k === step.k ? 'step' : undefined}
                    className={`grid h-9 w-10 shrink-0 place-items-center rounded-md border text-base font-semibold tabular-nums ${k === step.k ? 'border-text bg-bg' : k < step.k ? 'border-transparent text-muted' : 'border-border'}`}
                  >
                    {m}
                  </li>
                ))}
              </ol>
              <p className="mt-2 min-h-[42px] max-w-[75ch] text-pretty text-sm text-muted">
                <strong className="font-semibold text-text">Kenapa? </strong>
                {chunk.why}
              </p>
            </>
          ) : (
            <div className="py-6" role="status">
              <h1 className="text-[28px] font-semibold tracking-tight">Pyraminx kamu selesai</h1>
              <p className="mt-2 text-muted">{steps.length} gerakan.</p>
            </div>
          )}

          {!atCheckpoint && (
            <div className="sticky bottom-0 -mx-4 mt-2 flex flex-wrap items-center gap-2 bg-surface px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-3 lg:p-0">
              <Button disabled={i === 0} onClick={() => setStep(i - 1)} aria-keyshortcuts="ArrowLeft">Mundur</Button>
              {done ? (
                <Button className={primary} onClick={finish}>Selesaikan Pyraminx lain</Button>
              ) : (
                <>
                  <Button onClick={() => setReplay((n) => n + 1)} aria-keyshortcuts="R">Putar ulang</Button>
                  <Button className={`min-w-28 flex-1 sm:min-w-40 sm:flex-none ${primary}`} onClick={() => setStep(i + 1)} aria-keyshortcuts="Space ArrowRight">
                    Lanjut <span className="ml-2 font-normal opacity-70">Spasi</span>
                  </Button>
                  <label className="ml-auto flex items-center gap-2 text-sm text-muted">
                    Kecepatan
                    <select
                      value={speed}
                      onChange={(e) => {
                        setSpeed(Number(e.target.value))
                        e.target.blur()
                      }}
                      className="h-10 rounded-md border border-border bg-surface px-2 font-medium text-text"
                    >
                      {SPEEDS.map((v) => <option key={v} value={v}>{v}x</option>)}
                    </select>
                  </label>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <aside className="flex flex-col gap-3 border-t border-border bg-surface px-5 py-3.5 lg:overflow-y-auto lg:border-l lg:border-t-0">
        {step && (
          <div>
            <p className="text-sm tabular-nums text-muted">Tahap {stage} dari {stages.length}, gerakan {i + 1} dari {steps.length}</p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight">{stages[stage - 1].name}</h1>
            {i === 0 && <p className="mt-2 text-pretty text-sm font-medium">{holdText(scheme)}</p>}
            {method === 'pemula' && firstStage > 1 && stage === firstStage && <p className="mt-2 text-pretty text-sm">Tahap sebelumnya sudah selesai, jadi kita mulai dari sini.</p>}
            <p className="mt-2 text-pretty text-[15px] text-muted">{stages[stage - 1].goal}</p>
            {method === 'pemula' && (
              <div className="mt-2 max-w-[170px]">
                <PyraNet raw={[...stages[stage - 1].target].map((f) => (f === '?' ? '?' : scheme[f as keyof Scheme])).join('')} label={`Target tahap ${stages[stage - 1].name}`} />
              </div>
            )}
          </div>
        )}
        <div>
          <h2 className="mb-2 text-sm font-medium">{step && !atCheckpoint ? 'Setelah gerakan ini' : 'Pyraminx-mu sekarang'}</h2>
          <div className="max-w-[200px]">
            <PyraNet raw={raws[atCheckpoint ? i : Math.min(i + 1, steps.length)]} label="Kondisi Pyraminx dalam jaring-jaring" />
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-start gap-2">
          <Button onClick={() => setChecking(true)}>Pyraminx-ku beda dengan di layar</Button>
          {step && <Button onClick={switchMethod}>Ganti ke metode {METHOD_NAME[other].toLowerCase()}</Button>}
          {step && <Button onClick={quit}>Keluar panduan</Button>}
        </div>
      </aside>
    </main>
  )
}

export function PyraResume({ guide, onContinue }: { guide: Guide; onContinue: () => void }) {
  const endGuide = usePyraminx((s) => s.endGuide)
  const stage = useMemo(() => {
    const { chunks, steps } = walk(guide.start, guide.method)
    return steps[guide.step] ? chunks[steps[guide.step].chunk].stage : null
  }, [guide])
  return (
    <main className="grid flex-1 place-items-center p-6">
      <div className="max-w-[46ch] text-center">
        <h1 className="text-balance text-[28px] font-semibold tracking-tight">
          {stage ? `Lanjutkan Pyraminx dari tahap ${stage}, ${stagesFor(guide.method)[stage - 1].name}?` : 'Panduan Pyraminx terakhirmu sudah sampai akhir'}
        </h1>
        <p className="mt-2 text-pretty text-muted">Ada panduan yang tersimpan di browser ini. Kalau Pyraminx-mu sudah berubah sejak itu, mulai baru saja.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button
            onClick={() => {
              endGuide()
              onContinue()
            }}
          >
            Mulai baru
          </Button>
          <Button className={primary} onClick={onContinue}>Lanjutkan</Button>
        </div>
      </div>
    </main>
  )
}
