import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { applyAlg, EMPTY, normalize, parseAlg, SOLVED, type State } from '../../cube/model'
import { METHOD_NAME, solveWith, type SolveConfig } from '../../solver'
import { CasePicture } from './CasePicture'
import { Button } from '../../ui/Button'
import { Net as CubeNet } from '../../ui/Net'
import { playMark } from '../../ui/motion'
import { WithTerms } from '../../ui/Terms'
import { useStore } from '../../ui/store'
import type { Animation } from '../../ui/CubeView'
import { Checkpoint as CubeCheckpoint } from './Checkpoint'
import { sentence, stagesFor } from './content'

const CubeView = lazy(() => import('../../ui/CubeView'))

type GuideStore = Pick<ReturnType<typeof useStore.getState>, 'setStep' | 'setChecked' | 'setCube' | 'setMode' | 'setGuideOptions' | 'startGuide' | 'endGuide'>

/** Bagian panduan yang berbeda untuk puzzle lain yang isinya 3x3 (mirror cube). */
export type Skin = {
  useStore: () => GuideStore
  View: ComponentType<{ state: State; dark: boolean; animation?: Animation }>
  Net: ComponentType<{ state: State; label: string }>
  Case: ComponentType<{ name: string; state: State }>
  Checkpoint: typeof CubeCheckpoint
  text: (s: string) => string
  checkLabel: string
}

const CUBE: Skin = { useStore, View: CubeView, Net: CubeNet, Case: CasePicture, Checkpoint: CubeCheckpoint, text: (s) => s, checkLabel: 'Cek dengan kamera' }

const SPEEDS = [0.5, 1, 1.5, 2]

type Guide = { start: State; step: number; checked: number } & SolveConfig

export function GuidePage({ guide, skin = CUBE }: { guide: Guide; skin?: Skin }) {
  const { View, Net, Case, Checkpoint, text } = skin
  const { start, step: index, checked = 0, method, fullOll = false, fullPll = false } = guide
  const { stages, targets } = stagesFor(method)
  const { theme, speed, setSpeed } = useStore()
  const { setStep, setChecked, setCube, setMode, setGuideOptions, startGuide, endGuide } = skin.useStore()
  const [replay, setReplay] = useState(0)
  const [scanning, setScanning] = useState(false)

  const { steps, states, chunks, firstStage } = useMemo(() => {
    const { chunks, firstStage } = solveWith(start, { method, fullOll, fullPll })
    const steps = chunks.flatMap((c, chunk) => c.moves.map((move, k) => ({ move, chunk, k })))
    const states = [start]
    for (const s of steps) states.push(applyAlg(states[states.length - 1], s.move))
    return { steps, states, chunks, firstStage }
  }, [start, method, fullOll, fullPll])

  const i = Math.min(Math.max(0, index), steps.length)
  const step = steps[i]
  const done = !step
  const stageAt = (n: number) => chunks[steps[n].chunk].stage
  // Berhenti sebentar di perbatasan tahap, untuk konfirmasi dan tawaran cek kamera.
  const atCheckpoint = !done && i > 0 && stageAt(i) !== stageAt(i - 1) && checked < i

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (scanning || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const target = e.target as HTMLElement
      if (target.closest('select, input')) return
      if (e.key === ' ' && target.closest('button, a')) return
      if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (atCheckpoint) setChecked(i)
        else setStep(Math.min(i + 1, steps.length))
      } else if (e.key === 'ArrowLeft') setStep(Math.max(i - 1, 0))
      else if (e.key.toLowerCase() === 'r') setReplay((n) => n + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [i, steps.length, setStep, setChecked, atCheckpoint, scanning])

  // Logo menyusun diri sekali, tepat saat gerakan terakhir selesai (bukan saat halaman dibuka lagi).
  const wasDone = useRef(done)
  useEffect(() => {
    if (done && !wasDone.current) playMark('Rubikmu selesai')
    wasDone.current = done
  }, [done])

  const stage = step ? chunks[step.chunk].stage : stages.length + 1
  const chunk = step && chunks[step.chunk]

  // Gambar kasus diambil dari kondisi tepat sebelum algoritmanya (setelah putaran U persiapan).
  const caseName = atCheckpoint ? undefined : chunk?.caseName
  let caseState: State | null = null
  if (step && caseName) {
    let last = step.chunk
    while (chunks[last + 1]?.caseName === caseName && chunks[last + 1].stage === stage) last++
    caseState = states[steps.findIndex((s) => s.chunk === last)]
  }

  // Varian 2-look / full hanya boleh diganti sebelum tahapnya mulai dikerjakan.
  const variant = method === 'cfop' && (stage === 3 ? 'fullOll' : stage === 4 ? 'fullPll' : null)
  const stageStart = step ? steps.findIndex((s) => chunks[s.chunk].stage === stage) : 0

  const switchMethod = () => {
    const other = method === 'cfop' ? 'lbl' : 'cfop'
    if (!window.confirm(text(`Panduan dihitung ulang dari kondisi rubikmu sekarang, dengan metode ${METHOD_NAME[other]}. Setelah ini, pegang lagi rubikmu dengan putih di atas dan hijau di depan. Lanjutkan?`))) return
    startGuide(normalize(states[i]), other)
  }
  const animation = useMemo(() => {
    if (!step || atCheckpoint) return undefined
    const move = parseAlg(step.move)[0]
    return { move, id: `${i}-${replay}`, durationMs: (move.turns === 2 ? 650 : 450) / speed }
  }, [step, atCheckpoint, i, replay, speed])

  const fixManually = () => {
    if (!window.confirm('Panduan ini ditutup, dan kamu bisa membetulkan warna di input manual. Lanjutkan?')) return
    setCube(normalize(states[i]))
    setMode('manual')
    endGuide()
  }

  const finish = () => {
    setCube(SOLVED)
    endGuide()
  }
  const quit = () => {
    if (!window.confirm('Keluar dari panduan ini? Progresnya akan hilang.')) return
    setCube(EMPTY)
    endGuide()
  }

  if (scanning)
    return (
      <Checkpoint
        current={states[i]}
        onCancel={() => setScanning(false)}
        onManual={fixManually}
        onMatch={() => {
          setChecked(i)
          setScanning(false)
        }}
        onRecalculate={(scanned) => {
          if (scanned === SOLVED) return finish()
          startGuide(scanned, method)
          setScanning(false)
        }}
      />
    )

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-w-0 flex-col lg:min-h-0">
        <ol className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-2" aria-label="Tahapan">
          {stages.map((s, n) => {
            const num = n + 1
            const current = num === stage
            return (
              <li
                key={s.name}
                aria-current={current ? 'step' : undefined}
                title={text(s.name)}
                className={`flex h-8 items-center gap-2 rounded-md px-2.5 text-sm font-medium tabular-nums ${
                  current ? 'bg-primary text-on-primary' : num < stage ? 'text-text' : 'text-muted'
                }`}
              >
                {num < stage ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={`${text(s.name)}, selesai`}>
                    <path d="M5 12.5 10 17.5 19 7" />
                  </svg>
                ) : (
                  <span>{num}</span>
                )}
                {current && <span>{text(s.name)}</span>}
              </li>
            )
          })}
        </ol>

        <div className="h-[min(240px,34dvh)] sm:h-[360px] lg:h-auto lg:min-h-0 lg:flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat kubus 3D…</p>}>
            <View state={states[i]} dark={theme === 'dark'} animation={animation} />
          </Suspense>
        </div>

        <div className="border-t border-border bg-surface px-4 py-3 sm:px-6 sm:py-4">
          {atCheckpoint ? (
            <div className="py-4" role="status">
              <h2 className="text-[28px] font-semibold tracking-tight">Tahap {stage - 1} selesai: {text(stages[stage - 2].name)}</h2>
              <p className="mt-2 max-w-[65ch] text-pretty text-muted">
                Rubikmu sekarang harusnya sama dengan yang di layar. Mau dicek dulu sebelum lanjut ke {text(stages[stage - 1].name)}?
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button disabled={i === 0} onClick={() => setStep(i - 1)}>Mundur</Button>
                <Button onClick={() => setScanning(true)}>{skin.checkLabel}</Button>
                <Button className="min-w-40 !border-primary !bg-primary text-on-primary" onClick={() => setChecked(i)} aria-keyshortcuts="Space">
                  Lanjut tanpa cek <span className="ml-2 font-normal opacity-70">Spasi</span>
                </Button>
              </div>
            </div>
          ) : step && chunk ? (
            <>
              <div className="flex min-h-[64px] items-center gap-3 sm:min-h-[76px] sm:gap-5" aria-live="polite">
                <span className="w-[72px] shrink-0 text-[48px] font-semibold leading-none tabular-nums sm:w-[104px] sm:text-[72px]">{step.move}</span>
                <p className="text-pretty text-base font-medium sm:text-xl">{text(sentence(step.move))}</p>
              </div>
              <ol className="mt-2 flex gap-1 overflow-x-auto pb-1" aria-label="Gerakan dalam langkah ini">
                {chunk.moves.map((m, k) => (
                  <li
                    key={k}
                    ref={k === step.k ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
                    aria-current={k === step.k ? 'step' : undefined}
                    className={`grid h-9 w-10 shrink-0 place-items-center rounded-md border text-base font-semibold tabular-nums ${
                      k === step.k ? 'border-text bg-bg' : k < step.k ? 'border-transparent text-muted' : 'border-border'
                    }`}
                  >
                    {m}
                  </li>
                ))}
              </ol>
              <p className="mt-2 min-h-[42px] max-w-[75ch] text-pretty text-sm text-muted">
                <strong className="font-semibold text-text">Kenapa? </strong>
                <WithTerms key={chunk.why} text={text(chunk.why)} />
              </p>
            </>
          ) : (
            <div className="py-6" role="status">
              <h1 className="text-[28px] font-semibold tracking-tight">Rubik kamu selesai</h1>
              <p className="mt-2 text-muted">{steps.length} gerakan, dari tahap {firstStage} sampai akhir.</p>
            </div>
          )}

          {!atCheckpoint && <div className="sticky bottom-0 -mx-4 mt-2 flex flex-wrap items-center gap-2 bg-surface px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-3 lg:p-0">
            <Button disabled={i === 0} onClick={() => setStep(i - 1)} aria-keyshortcuts="ArrowLeft">Mundur</Button>
            {done ? (
              <Button className="!border-primary !bg-primary text-on-primary" onClick={finish}>Selesaikan rubik lain</Button>
            ) : (
              <>
                <Button onClick={() => setReplay((n) => n + 1)} aria-keyshortcuts="R">Putar ulang</Button>
                <Button className="min-w-28 flex-1 !border-primary !bg-primary text-on-primary sm:min-w-40 sm:flex-none" onClick={() => setStep(i + 1)} aria-keyshortcuts="Space ArrowRight">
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
          </div>}
        </div>
      </section>

      <aside className="flex flex-col gap-3 border-t border-border bg-surface px-5 py-3.5 lg:overflow-y-auto lg:border-l lg:border-t-0">
        {step && (
          <div>
            <p className="text-sm text-muted tabular-nums">Tahap {stage} dari {stages.length}, gerakan {i + 1} dari {steps.length}</p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight">{text(stages[stage - 1].name)}</h1>
            {firstStage > 1 && stage === firstStage && (
              <p className="mt-2 text-pretty text-sm">
                {firstStage === 2 ? text(stages[0].name) : `Tahap 1 sampai ${firstStage - 1}`} sudah selesai di rubikmu, jadi kita mulai dari sini.
              </p>
            )}
            {caseName && caseState ? (
              <div className="mt-3">
                <h2 className="mb-2 text-sm font-medium">Kasus: {caseName}</h2>
                <Case name={caseName} state={caseState} />
              </div>
            ) : (
              <>
                <p className="mt-2 text-pretty text-[15px] text-muted"><WithTerms key={stage} text={text(stages[stage - 1].goal)} /></p>
                <div className="mt-2 max-w-[150px]">
                  <Net state={targets[stage - 1]} label={`Target tahap ${text(stages[stage - 1].name)}`} />
                </div>
              </>
            )}
            {variant && (
              <fieldset className="mt-4" disabled={i > stageStart}>
                <legend className="sr-only">Varian algoritma</legend>
                <div className="flex w-fit gap-1 rounded-lg border border-border p-1">
                  {[false, true].map((full) => (
                    <button
                      key={String(full)}
                      type="button"
                      aria-pressed={guide[variant] === full}
                      onClick={(e) => {
                        if (e.detail > 0) e.currentTarget.blur()
                        setGuideOptions({ [variant]: full })
                      }}
                      className="h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:bg-bg aria-pressed:text-text"
                    >
                      {full ? `Full, ${variant === 'fullOll' ? 57 : 21} kasus` : `2-look, ${variant === 'fullOll' ? 10 : 6} kasus`}
                    </button>
                  ))}
                </div>
                {i > stageStart && <p className="mt-1.5 text-xs text-muted">Bisa diganti di awal tahap ini. Mundur dulu kalau mau ganti.</p>}
              </fieldset>
            )}
          </div>
        )}
        <div className={caseName ? 'hidden' : undefined}>
          <h2 className="mb-3 text-sm font-medium">{step && !atCheckpoint ? 'Rubikmu setelah gerakan ini' : 'Rubikmu sekarang'}</h2>
          <div className="max-w-[180px]">
            <Net state={states[atCheckpoint ? i : Math.min(i + 1, steps.length)]} label="Kondisi rubik dalam jaring-jaring 2D" />
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-start gap-2">
          <Button onClick={() => setScanning(true)}>Rubikku beda dengan di layar</Button>
          {step && <Button onClick={switchMethod}>Ganti ke {METHOD_NAME[method === 'cfop' ? 'lbl' : 'cfop']}</Button>}
          {step && <Button onClick={quit}>Keluar panduan</Button>}
        </div>
      </aside>
    </main>
  )
}
