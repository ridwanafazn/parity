import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { applyAlg, parseAlg, SOLVED } from '../../cube/model'
import { HOLD } from '../../solver/lbl'
import type { Animation } from '../../ui/CubeView'
import { Button } from '../../ui/Button'
import { useStore } from '../../ui/store'
import { Net } from '../../ui/Net'
import { CasePicture } from '../guide/CasePicture'
import { sentence, stagesFor } from '../guide/content'
import { algGroups, type Row } from './algs'
import { NOTATION } from './notation'
import { TERMS, type Term } from './terms'

const CubeView = lazy(() => import('../../ui/CubeView'))

const HELD = applyAlg(SOLVED, HOLD)
const invert = (moves: string[]) =>
  [...moves].reverse().map((m) => (m.includes('2') ? m.replace("'", '') : m.endsWith("'") ? m.slice(0, -1) : m + "'"))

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
  const algs = (tab === 'Algoritma' ? algGroups() : []).map((g) => ({ ...g, rows: g.rows.filter((r) => !q || `${g.group} ${r.name} ${r.alg}`.toLowerCase().includes(q)) })).filter((g) => g.rows.length)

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
              className="h-10 min-w-[180px] flex-1 rounded-md border border-border bg-surface px-3 text-sm placeholder:text-muted sm:max-w-72"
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
                        title={notationSentence(m)}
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
                  <div key={t.term} className="grid gap-2 py-4 sm:grid-cols-[180px_1fr] sm:gap-x-6">
                    <dt className="font-semibold">{t.term}</dt>
                    <dd className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                      <div className="min-w-[200px] max-w-[60ch] flex-1 text-pretty">
                        <p className="text-[15px] text-muted">{t.def}</p>
                        <p className="mt-1.5 text-[13px] font-medium">{stageLabel(t)}</p>
                      </div>
                      <TermPicture term={t} />
                    </dd>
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
                          <div className="grid w-[140px] shrink-0 place-items-center">
                            <div className={r.kind.startsWith('slot') ? 'w-[230px] [zoom:0.6]' : '[zoom:0.55]'}>
                              <CasePicture name={r.name} state={r.state} kind={r.kind} />
                            </div>
                          </div>
                          <div className="min-w-[160px] flex-1">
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
                  <p className="text-pretty text-sm font-medium sm:text-lg">{notationSentence(play.title)}</p>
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

/** Kalimat z2 di panduan menyebut warna pegangan awal, yang tidak berlaku untuk kubus glosarium. */
const notationSentence = (m: string) => (m === 'z2' ? 'Putar seluruh rubik setengah lingkaran seperti memutar setir' : sentence(m))

const stageLabel = ({ stages }: Term) =>
  stages.length
    ? stages.map(([method, n]) => `${method === 'cfop' ? 'CFOP' : 'LBL'} ${n}: ${stagesFor(method).stages[n - 1].name}`).join(' · ')
    : 'Muncul di semua tahap'

function TermPicture({ term: { term, picture } }: { term: Term }) {
  if ('moves' in picture)
    return (
      <ol className="flex flex-wrap gap-1" aria-label={`Contoh ${term}`}>
        {picture.moves.map((m, k) => (
          <li key={k} className="grid h-8 min-w-9 place-items-center rounded-md border border-border px-1 text-sm font-semibold tabular-nums">{m}</li>
        ))}
      </ol>
    )
  return 'net' in picture ? (
    <div className="w-[230px] [zoom:0.65]">
      <Net state={picture.net} label={`Gambar ${term}`} />
    </div>
  ) : (
    <div className="[zoom:0.6]">
      <CasePicture name={term} state={picture.top} kind={picture.kind} />
    </div>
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
