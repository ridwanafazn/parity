import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applyAlg, EMPTY, normalize, parseAlg, type State } from '../../cube/model'
import { hintFor, isGoal, type Drill } from '../../practice/drill'
import { Button } from '../../ui/Button'
import { Net } from '../../ui/Net'
import { WithTerms } from '../../ui/Terms'
import { useStore } from '../../ui/store'
import type { Animation } from '../../ui/CubeView'
import { CasePicture } from '../guide/CasePicture'
import { sentence, stagesFor } from '../guide/content'
import { Scanner } from '../scan/Scanner'
import type { PracticeMode } from './PracticePage'

const CubeView = lazy(() => import('../../ui/CubeView'))

const primary = '!border-primary !bg-primary text-on-primary'
const PAD = [['U', 'R', 'F', 'D', 'L', 'B', 'y', 'x'], ["U'", "R'", "F'", "D'", "L'", "B'", "y'", "x'"]]
const EXTRA = [['r', 'f', 'M'], ["r'", "f'", "M'"]]
const KEYS: Record<string, string> = { u: 'U', r: 'R', f: 'F', d: 'D', l: 'L', b: 'B', y: 'y', x: 'x', m: 'M' }

type Help = 'none' | 'hint' | 'algorithm' | 'show'
type Props = { drill: Drill; mode: PracticeMode; onNew: () => void; onRepeat: () => void; onExit: () => void }

export function Session({ drill, mode, onNew, onRepeat, onExit }: Props) {
  const { theme, speed, addPractice, endGuide, setCube, setMode } = useStore()
  const { stages } = stagesFor(drill.method)
  const stage = stages[drill.stage - 1]

  // Rubik asli mulai dengan fase persiapan: mengacak rubik sampai kondisi awal.
  const [setupStep, setSetupStep] = useState(mode === 'real' ? 0 : drill.setup.length)
  const preparing = setupStep < drill.setup.length
  const [scanning, setScanning] = useState(false)
  const [help, setHelp] = useState<Help>('none')
  const [history, setHistory] = useState<State[]>([drill.start])
  const [anim, setAnim] = useState<{ before: State; animation: Animation } | null>(null)
  const [showStep, setShowStep] = useState(0)
  const [replay, setReplay] = useState(0)
  const [done, setDone] = useState(false)
  const assisted = useRef(false)
  const counter = useRef(0)

  const state = history[history.length - 1]
  // Setelah latihan dengan rubik asli (kecuali tahap terakhir), rubiknya belum selesai,
  // padahal kasus berikutnya disiapkan dari rubik yang sudah selesai.
  const needsSolve = mode === 'real' && drill.stage < stages.length
  const solveFirst = () => {
    endGuide()
    setCube(EMPTY)
    setMode('camera')
    window.location.hash = '#/'
  }
  const hint = useMemo(() => hintFor(drill), [drill])
  const demo = useMemo(() => {
    const moves = drill.solution.flatMap((c) => c.moves)
    const states = [drill.start]
    for (const m of moves) states.push(applyAlg(states[states.length - 1], m))
    return { moves, states }
  }, [drill])
  const setupStates = useMemo(() => {
    let s = applyAlg(drill.start, invert(drill.setup))
    const out = [s]
    for (const m of drill.setup) out.push((s = applyAlg(s, m)))
    return out
  }, [drill])

  const finish = useCallback(() => {
    setDone(true)
    // Latihan yang diselesaikan dengan melihat demonya tidak dihitung.
    if (!assisted.current) addPractice(`${drill.method}:${drill.stage}`)
  }, [addPractice, drill])

  const showing = help === 'show'
  const play = useCallback(
    (move: string) => {
      if (done) return
      const next = applyAlg(state, move)
      setAnim({ before: state, animation: { move: parseAlg(move)[0], id: `user-${++counter.current}`, durationMs: 220, delayMs: 0 } })
      setHistory((h) => [...h, next])
      if (isGoal(next, drill.method, drill.stage, drill.caseId)) finish()
    },
    [state, done, drill, finish],
  )
  const undo = useCallback(() => {
    if (done) return
    setAnim(null)
    setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))
  }, [done])

  const openHelp = (next: Help) => {
    if (next === 'show') {
      assisted.current = true
      setShowStep(0)
    }
    setHelp(help === next ? 'none' : next)
  }

  useEffect(() => {
    if (scanning) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.closest('select, input')) return
      if (e.key === ' ' && target.closest('button, a')) return
      const step = preparing || showing
      if (step) {
        if (e.repeat) return
        const set = preparing ? setSetupStep : setShowStep
        const max = preparing ? drill.setup.length : demo.moves.length
        if (e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault()
          set((n) => Math.min(n + 1, max))
        } else if (e.key === 'ArrowLeft') set((n) => Math.max(n - 1, 0))
        return
      }
      if (mode !== 'virtual' || e.repeat) return
      if (e.key === 'Backspace') return undo()
      const base = KEYS[e.key.toLowerCase()]
      if (base) play(base + (e.shiftKey ? "'" : ''))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scanning, preparing, showing, mode, play, undo, drill, demo])

  // Gerakan yang sedang ditunjukkan: langkah persiapan, atau langkah demo.
  const guided = preparing
    ? { move: drill.setup[setupStep], before: setupStates[setupStep], index: setupStep, total: drill.setup.length, set: setSetupStep }
    : showing
      ? { move: demo.moves[showStep] as string | undefined, before: demo.states[showStep], index: showStep, total: demo.moves.length, set: setShowStep }
      : null
  const guidedMove = guided?.move
  const guidedIndex = guided?.index
  const guidedAnimation = useMemo<Animation | undefined>(
    () => (guidedMove ? { move: parseAlg(guidedMove)[0], id: `${preparing ? 'setup' : 'show'}-${guidedIndex}-${replay}`, durationMs: 450 / speed } : undefined),
    [guidedMove, guidedIndex, preparing, replay, speed],
  )

  if (scanning) {
    const expected = normalize(drill.start)
    return (
      <Scanner title="Cek posisi awal" expected={expected} footer={<div><Button onClick={() => setScanning(false)}>Kembali ke latihan</Button></div>}>
        {({ state: scanned }) =>
          scanned === expected ? (
            <>
              <div>
                <h2 className="text-xl font-semibold">Posisinya sudah benar</h2>
                <p className="mt-1 text-pretty text-muted">Pegang lagi rubikmu dengan kuning di atas dan hijau menghadap kamu, lalu mulai.</p>
              </div>
              <Button className={primary} onClick={() => setScanning(false)}>Mulai mengerjakan</Button>
            </>
          ) : (
            <div>
              <h2 className="text-xl font-semibold">Posisinya belum sama</h2>
              <p className="mt-1 text-pretty text-muted">Stiker yang berbeda disorot. Kalau scan-nya salah baca, betulkan stikernya. Kalau rubikmu yang beda, selesaikan dulu lalu ulangi gerakan persiapannya.</p>
            </div>
          )
        }
      </Scanner>
    )
  }

  const shown = guided ? guided.before : anim ? anim.before : state
  const animation = guided ? guidedAnimation : anim?.animation
  const caseName = drill.solution.find((c) => c.caseName)?.caseName
  const picture = caseName ? <CasePicture name={caseName} state={drill.solution[0].moves.length === 1 && drill.solution.length > 1 && drill.solution[1].caseName ? applyAlg(drill.start, drill.solution[0].moves[0]) : drill.start} /> : null

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex min-w-0 flex-col lg:min-h-0">
        <div className="h-[min(240px,34dvh)] sm:h-[360px] lg:h-auto lg:min-h-0 lg:flex-1">
          <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat kubus 3D…</p>}>
            <CubeView state={shown} dark={theme === 'dark'} animation={animation} />
          </Suspense>
        </div>
        <div className="border-t border-border bg-surface px-4 py-3 sm:px-6 sm:py-4">
          {guided ? (
            guided.move ? (
              <>
                <div className="flex min-h-[64px] items-center gap-3 sm:min-h-[76px] sm:gap-5" aria-live="polite">
                  <span className="w-[72px] shrink-0 text-[48px] font-semibold leading-none tabular-nums sm:w-[104px] sm:text-[72px]">{guided.move}</span>
                  <p className="text-pretty text-base font-medium sm:text-xl">{sentence(guided.move)}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button disabled={guided.index === 0} onClick={() => guided.set(guided.index - 1)}>Mundur</Button>
                  <Button onClick={() => setReplay((n) => n + 1)}>Putar ulang</Button>
                  <Button className={`${primary} min-w-40`} onClick={() => guided.set(guided.index + 1)} aria-keyshortcuts="Space ArrowRight">
                    Lanjut <span className="ml-2 font-normal opacity-70">Spasi</span>
                  </Button>
                  <span className="ml-auto text-sm tabular-nums text-muted">Gerakan {guided.index + 1} dari {guided.total}</span>
                </div>
              </>
            ) : (
              <div className="flex min-h-[128px] flex-wrap items-center gap-3">
                <p className="min-w-[200px] flex-1 text-xl font-medium">Begitu cara menyelesaikannya. Sekarang coba sendiri.</p>
                <Button onClick={() => guided.set(guided.index - 1)}>Mundur</Button>
                <Button className={primary} onClick={onRepeat}>Coba sendiri</Button>
              </div>
            )
          ) : done ? (
            <div className="flex min-h-[128px] flex-wrap items-center gap-3" role="status">
              <div className="min-w-[220px] flex-1">
                <h2 className="text-[28px] font-semibold tracking-tight">{stage.name} selesai</h2>
                <p className="mt-1 text-muted">
                  {mode === 'virtual' ? `${history.length - 1} putaran. ` : ''}
                  {assisted.current ? 'Karena tadi melihat demonya, yang ini tidak dihitung.' : 'Tercatat di hitungan latihanmu.'}
                  {needsSolve ? ' Kasus berikutnya mulai dari rubik yang sudah selesai, jadi selesaikan dulu rubikmu.' : ''}
                </p>
              </div>
              <Button onClick={onRepeat}>Ulangi kasus ini</Button>
              <Button className={needsSolve ? '' : primary} onClick={onNew}>Kasus baru</Button>
              {needsSolve && <Button className={primary} onClick={solveFirst}>Selesaikan rubikku dulu</Button>}
            </div>
          ) : mode === 'virtual' ? (
            <div className="flex min-h-[128px] flex-col gap-2">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {[PAD, EXTRA].map((rows, g) => (
                  <div key={g} className={`grid w-full gap-1.5 sm:w-auto ${g ? 'grid-cols-3 sm:grid-cols-[repeat(3,44px)]' : 'grid-cols-4 sm:grid-cols-[repeat(8,44px)]'}`}>
                    {rows.flat().map((m) => (
                      <Button key={m} className="!h-11 !px-0 !text-base !font-semibold tabular-nums" onClick={() => play(m)} aria-label={sentence(m)} title={sentence(m)}>
                        {m}
                      </Button>
                    ))}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button disabled={history.length < 2} onClick={undo} aria-keyshortcuts="Backspace">Urungkan</Button>
                <p className="hidden text-xs text-muted sm:block">Keyboard: tekan hurufnya, tambah Shift untuk tanda ', dua kali untuk 2. Untuk memutar dua lapis dengan r dan f, pakai tombol di atas.</p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[128px] flex-wrap items-center gap-3">
              <div className="min-w-[220px] flex-1">
                <h2 className="text-xl font-semibold">Kerjakan di rubikmu</h2>
                <p className="mt-1 text-pretty text-muted">Pegang dengan kuning di atas dan hijau menghadap kamu. Kalau targetnya sudah tercapai, tandai selesai.</p>
              </div>
              <Button onClick={() => setScanning(true)}>Cek posisi awal pakai kamera</Button>
              <Button className={primary} onClick={finish}>Tandai selesai</Button>
            </div>
          )}
        </div>
      </section>

      <aside className="flex flex-col gap-4 border-t border-border bg-surface p-5 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div>
          <p className="text-sm text-muted">Latihan {drill.method === 'cfop' ? 'CFOP' : 'layer by layer'}, tahap {drill.stage}</p>
          <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight">{stage.name}</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">{preparing ? 'Mulai dari rubik yang sudah selesai, kuning di atas dan hijau menghadap kamu. Ikuti gerakannya satu per satu untuk menyiapkan kasus latihan.' : <WithTerms text={stage.goal} />}</p>
        </div>

        {preparing ? (
          <div>
            <h2 className="mb-2 text-sm font-medium">Gerakan persiapan</h2>
            <MoveList moves={drill.setup} current={setupStep} />
          </div>
        ) : (
          <div>
            <h2 className="mb-2 text-sm font-medium">Butuh bantuan?</h2>
            <div className="flex w-fit gap-1 rounded-lg border border-border p-1">
              {([['hint', 'Petunjuk'], ['algorithm', 'Algoritma'], ['show', 'Tunjukkan']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={help === value}
                  onClick={(e) => {
                    if (e.detail > 0) e.currentTarget.blur()
                    openHelp(value)
                  }}
                  className="h-8 rounded-md px-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-bg aria-pressed:text-text sm:px-3"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3" aria-live="polite">
              {help === 'hint' && (
                <>
                  <p className="text-pretty text-sm"><WithTerms text={hint.text} /></p>
                  <div className="mt-3 max-w-[220px]">{hint.focus ? <Net state={hint.focus} label="Potongan yang dikerjakan" /> : picture}</div>
                </>
              )}
              {help === 'algorithm' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted">Dari posisi awal kasus ini.</p>
                  {drill.solution.map((c, n) => (
                    <div key={n}>
                      {c.caseName && <p className="mb-1 text-xs font-medium">{c.caseName}</p>}
                      <MoveList moves={c.moves} />
                    </div>
                  ))}
                </div>
              )}
              {help === 'show' && <MoveList moves={demo.moves} current={showStep} />}
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-wrap gap-2">
          {preparing ? (
            <Button onClick={() => setSetupStep(drill.setup.length)}>Rubikku sudah siap</Button>
          ) : (
            <Button onClick={onRepeat}>Ulangi kasus ini</Button>
          )}
          <Button onClick={onNew}>Kasus baru</Button>
          <Button onClick={onExit}>Keluar latihan</Button>
        </div>
      </aside>
    </main>
  )
}

function invert(moves: string[]): string {
  return [...moves].reverse().map((m) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'")).join(' ')
}

function MoveList({ moves, current }: { moves: string[]; current?: number }) {
  return (
    <ol className="flex flex-wrap gap-1">
      {moves.map((m, k) => (
        <li
          key={k}
          aria-current={k === current ? 'step' : undefined}
          className={`grid h-8 min-w-9 place-items-center rounded-md border px-1 text-sm font-semibold tabular-nums ${
            k === current ? 'border-text bg-bg' : current !== undefined && k < current ? 'border-transparent text-muted' : 'border-border'
          }`}
        >
          {m}
        </li>
      ))}
    </ol>
  )
}
