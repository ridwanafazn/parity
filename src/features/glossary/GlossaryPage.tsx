import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { applyAlg, parseAlg, SOLVED } from '../../cube/model'
import { OLL, OLL_2LOOK_EDGES, PLL } from '../../solver/cfop-algs'
import { HOLD } from '../../solver/lbl'
import type { Method } from '../../solver'
import type { Animation } from '../../ui/CubeView'
import { Button } from '../../ui/Button'
import { useStore } from '../../ui/store'
import { sentence } from '../guide/content'
import { TERMS } from './terms'

const CubeView = lazy(() => import('../../ui/CubeView'))

const HELD = applyAlg(SOLVED, HOLD)
const invert = (moves: string[]) =>
  [...moves].reverse().map((m) => (m.includes('2') ? m.replace("'", '') : m.endsWith("'") ? m.slice(0, -1) : m + "'"))

const NOTATION = [
  { group: 'Sisi', moves: ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2'] },
  { group: 'Dua lapis dan lapis tengah', moves: ['r', "r'", 'r2', 'f', "f'", 'f2', 'M', "M'", 'M2'] },
  { group: 'Putar seluruh rubik', moves: ['x', "x'", 'y', "y'", 'y2', 'z2'] },
]

type Row = { name: string; alg: string; method: Method; stage: number; caseId?: string }
const lbl = (name: string, alg: string, stage: number): Row => ({ name, alg, method: 'lbl', stage })
const ALGS: { group: string; rows: Row[] }[] = [
  {
    group: 'Layer by layer',
    rows: [
      lbl('Sexy move, untuk sudut putih', "R U R' U'", 3),
      lbl('Masukkan edge ke kanan', "U R U' R' U' F' U F", 4),
      lbl('Masukkan edge ke kiri', "U' L' U L U F U' F'", 4),
      lbl('Cross kuning', "F R U R' U' F'", 5),
      lbl('Sune, untuk muka kuning', "R U R' U R U2 R'", 6),
      lbl('Tukar sudut kuning', "R' F R' B2 R F' R' B2 R2", 7),
      lbl('Putar tiga edge kuning', "R U' R U R U R U' R' U' R2", 8),
    ],
  },
  { group: 'OLL 2-look, plus kuning', rows: OLL_2LOOK_EDGES.map((a) => ({ ...a, method: 'cfop', stage: 3, caseId: `edge:${a.name}` })) },
  { group: 'OLL', rows: OLL.map((a) => ({ ...a, method: 'cfop', stage: 3, caseId: `oll:${a.name}` })) },
  { group: 'PLL', rows: PLL.map((a) => ({ ...a, method: 'cfop', stage: 4, caseId: `pll:${a.name}` })) },
]

const practiceHref = (r: Row) =>
  `#/latihan?m=${r.method}&t=${r.stage}${r.caseId ? `&case=${encodeURIComponent(r.caseId)}` : ''}`

const TABS = ['Notasi', 'Istilah', 'Algoritma'] as const
type Tab = (typeof TABS)[number]

export function GlossaryPage() {
  const { theme, speed } = useStore()
  const [tab, setTab] = useState<Tab>('Notasi')
  const [query, setQuery] = useState('')
  const [play, setPlay] = useState<{ title: string; moves: string[]; alg: boolean; step: number; n: number }>({ title: 'R', moves: ['R'], alg: false, step: 0, n: 0 })

  const states = useMemo(() => {
    const out = [play.alg ? applyAlg(HELD, invert(play.moves).join(' ')) : HELD]
    for (const m of play.moves) out.push(applyAlg(out[out.length - 1], m))
    return out
  }, [play.moves, play.alg])

  const move = play.moves[play.step]
  const duration = 550 / speed
  const animation = useMemo<Animation | undefined>(
    () => (move ? { move: parseAlg(move)[0], id: `${play.n}-${play.step}`, durationMs: duration, delayMs: play.step ? 120 : 300 } : undefined),
    [move, play.n, play.step, duration],
  )

  // Algoritma diputar gerakan demi gerakan. Tanpa animasi, pengguna melangkah sendiri.
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!play.alg || reduced || play.step >= play.moves.length) return
    const t = setTimeout(() => setPlay((p) => ({ ...p, step: p.step + 1 })), duration + (play.step ? 320 : 500))
    return () => clearTimeout(t)
  }, [play, duration, reduced])

  const show = (title: string, moves: string[], alg: boolean) => setPlay((p) => ({ title, moves, alg, step: 0, n: p.n + 1 }))

  const q = query.trim().toLowerCase()
  const terms = TERMS.filter((t) => !q || `${t.term} ${t.def}`.toLowerCase().includes(q))
  const algs = ALGS.map((g) => ({ ...g, rows: g.rows.filter((r) => !q || `${g.group} ${r.name} ${r.alg}`.toLowerCase().includes(q)) })).filter((g) => g.rows.length)

  const finished = play.step >= play.moves.length

  return (
    <main className={`grid flex-1 lg:min-h-0 ${tab === 'Istilah' ? '' : 'lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)]'}`}>
      <section className="flex flex-col lg:min-h-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-3">
          <h1 className="sr-only">Glosarium</h1>
          <div className="flex w-fit gap-1 rounded-lg border border-border p-1" role="group" aria-label="Bagian glosarium">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t)
                  setQuery('')
                }}
                className="h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-surface aria-pressed:text-text"
              >
                {t}
              </button>
            ))}
          </div>
          {tab !== 'Notasi' && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'Istilah' ? 'Cari istilah' : 'Cari nama atau gerakan'}
              aria-label={tab === 'Istilah' ? 'Cari istilah' : 'Cari algoritma'}
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm placeholder:text-muted sm:max-w-72"
            />
          )}
        </div>

        <div className="flex-1 px-6 py-5 lg:min-h-0 lg:overflow-y-auto">
          {tab === 'Notasi' && (
            <div className="max-w-[640px] space-y-6">
              <p className="max-w-[65ch] text-pretty text-[15px] text-muted">
                Huruf menunjuk sisinya. Tanda ' berarti arah sebaliknya, angka 2 berarti dua kali. Klik satu gerakan untuk melihatnya di kubus.
              </p>
              {NOTATION.map((g) => (
                <div key={g.group}>
                  <h2 className="mb-2 text-sm font-semibold">{g.group}</h2>
                  <div className="grid grid-cols-[repeat(3,minmax(0,96px))] gap-1.5">
                    {g.moves.map((m) => (
                      <Button
                        key={m}
                        aria-pressed={!play.alg && play.title === m}
                        title={sentence(m)}
                        className="!text-base !font-semibold aria-pressed:!border-text aria-pressed:!bg-bg"
                        onClick={() => show(m, [m], false)}
                      >
                        {m}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'Istilah' && (
            terms.length ? (
              <dl className="mx-auto max-w-[720px] divide-y divide-border">
                {terms.map((t) => (
                  <div key={t.term} className="grid gap-1 py-4 sm:grid-cols-[180px_1fr] sm:gap-6">
                    <dt className="font-semibold">{t.term}</dt>
                    <dd className="max-w-[65ch] text-pretty text-[15px] text-muted">{t.def}</dd>
                  </div>
                ))}
              </dl>
            ) : <Empty query={query} onClear={() => setQuery('')} />
          )}

          {tab === 'Algoritma' && (
            algs.length ? (
              <div className="space-y-7">
                {algs.map((g) => (
                  <div key={g.group}>
                    <h2 className="mb-1 text-sm font-semibold">{g.group}</h2>
                    <ul className="divide-y divide-border">
                      {g.rows.map((r) => (
                        <li key={g.group + r.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                          <div className="min-w-[200px] flex-1">
                            <p className="text-sm font-medium">{r.name}</p>
                            <p className="text-[13px] tabular-nums text-muted">{r.alg}</p>
                          </div>
                          <Button aria-label={`Lihat ${r.name}`} onClick={() => show(r.name, r.alg.split(/\s+/), true)}>Lihat</Button>
                          <a
                            href={practiceHref(r)}
                            aria-label={`Latih ini: ${r.name}`}
                            className="inline-flex h-10 items-center rounded-md border border-border bg-surface px-3 text-sm font-medium transition-colors duration-150 hover:border-muted"
                          >
                            Latih ini
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : <Empty query={query} onClear={() => setQuery('')} />
          )}
        </div>
      </section>

      {tab !== 'Istilah' && (
        <aside className="sticky top-0 z-10 order-first flex flex-col border-b border-border bg-surface lg:static lg:order-none lg:min-h-0 lg:border-b-0 lg:border-l">
          <div className="h-[min(200px,28dvh)] sm:h-[280px] lg:h-auto lg:min-h-0 lg:flex-1">
            <Suspense fallback={<p className="grid h-full place-items-center text-muted">Memuat kubus 3D…</p>}>
              <CubeView state={states[Math.min(play.step, states.length - 1)]} dark={theme === 'dark'} animation={animation} />
            </Suspense>
          </div>
          <div className="border-t border-border px-4 py-3 sm:px-6 sm:py-4 lg:min-h-[150px]" aria-live="polite">
            {play.alg ? (
              <>
                <p className="text-sm font-medium">{play.title}</p>
                <ol className="mt-2 flex flex-wrap gap-1">
                  {play.moves.map((m, k) => (
                    <li key={k} aria-current={k === play.step ? 'step' : undefined} className={`grid h-8 min-w-9 place-items-center rounded-md border px-1 text-sm font-semibold tabular-nums ${k === play.step ? 'border-text bg-bg' : k < play.step ? 'border-transparent text-muted' : 'border-border'}`}>
                      {m}
                    </li>
                  ))}
                </ol>
                <div className="mt-3 flex gap-2">
                  {reduced && !finished && <Button onClick={() => setPlay((p) => ({ ...p, step: p.step + 1 }))}>Gerakan berikutnya</Button>}
                  <Button onClick={() => show(play.title, play.moves, true)}>Putar ulang</Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-5">
                  <span className="min-w-[56px] text-[40px] font-semibold leading-none sm:min-w-[72px] sm:text-[56px]">{play.title}</span>
                  <p className="text-pretty text-sm font-medium sm:text-lg">{sentence(play.title)}</p>
                </div>
                <Button className="mt-3" onClick={() => show(play.title, play.moves, false)}>Putar ulang</Button>
              </>
            )}
          </div>
        </aside>
      )}
    </main>
  )
}

function Empty({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="py-10 text-center">
      <p className="text-muted">Tidak ada yang cocok dengan "{query}".</p>
      <Button className="mt-4" onClick={onClear}>Hapus pencarian</Button>
    </div>
  )
}
