import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { COLOR_INFO, type Color, type Raw } from '../../pyraminx/colors'
import { SCAN, scanPoints } from '../../pyraminx/geometry'
import { Button } from '../../ui/Button'
import type { RGB } from '../../vision/color'
import { classifyPyraminx, nearestColor, NO_SAMPLES, type Samples } from '../../vision/pyraminx-color'
import { PROBLEMS } from '../scan/Scanner'
import { useCamera } from '../scan/useCamera'
import { PyraNet, PyraPalette } from './Net'
import { usePyraminx } from './store'

const STEP_NAME = ['Depan', 'Kanan', 'Kiri', 'Bawah']

/** Bentuk segitiga seperti yang harus terlihat di layar, dengan panah arah memutar. */
function HoldDiagram({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 100 100" width="84" height="84" className="shrink-0" role="img" aria-label={`Sisi ${STEP_NAME[step].toLowerCase()} menghadap kamera`}>
      <polygon points={step === 3 ? '16,24 84,24 50,82' : '50,18 84,76 16,76'} fill="var(--color-empty)" stroke="var(--color-text)" strokeWidth="2.5" strokeLinejoin="round" />
      <g fill="none" stroke="var(--color-text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {(step === 1 || step === 2) && <path d="M26 91H74M65 84l9 7-9 7" />}
        {step === 3 && <path d="M50 4V16M44 11l6 6 6-6" />}
      </g>
      <text x="50" y={step === 3 ? 46 : 60} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--color-text)">{STEP_NAME[step]}</text>
    </svg>
  )
}

type Props = {
  title: string
  header?: ReactNode
  /** Petunjuk tambahan di langkah pertama. */
  hint?: string
  /** Kondisi yang diharapkan. Stiker yang berbeda disorot. */
  expected?: Raw
  /** Warna stiker yang salah dari kondisi terakhir, untuk disorot. */
  highlight?: (raw: Raw) => number[]
  /** Status dan tombol setelah keempat sisi masuk. */
  children: (raw: Raw) => ReactNode
  footer?: ReactNode
}

export function PyraScanner({ title, header, hint, expected, highlight, children, footer }: Props) {
  const { video, status, devices, deviceId, start, sample } = useCamera()
  const [samples, setSamples] = useState<Samples>(NO_SAMPLES)
  const [pins, setPins] = useState<Record<number, Color>>({})
  const [step, setStep] = useState<number | null>(0)
  const [live, setLive] = useState<RGB[] | null>(null)

  const brush = usePyraminx((s) => s.brush)

  useEffect(() => {
    if (status !== 'live' || step === null) return setLive(null)
    const timer = setInterval(() => setLive(sample(scanPoints(step))), 120)
    return () => clearInterval(timer)
  }, [status, step, sample])

  const capture = useCallback(() => {
    if (step === null) return
    const frame = sample(scanPoints(step))
    if (!frame) return
    const next = { ...samples, [SCAN[step].face]: frame }
    setSamples(next)
    setPins((p) => Object.fromEntries(Object.entries(p).filter(([i]) => Math.floor(+i / 9) !== step)))
    const missing = SCAN.findIndex((s) => !next[s.face])
    setStep(missing < 0 ? null : missing)
  }, [sample, samples, step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.repeat || status !== 'live' || step === null) return
      if ((e.target as HTMLElement).closest?.('button, a, select, input, [role=button]')) return
      e.preventDefault()
      capture()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [capture, status, step])

  const { raw, unsure } = classifyPyraminx(samples, pins)
  const complete = SCAN.every((s) => samples[s.face])
  const marked = new Set(
    expected ? [...raw].flatMap((c, i) => (c !== '?' && c !== expected[i] ? [i] : [])) : complete ? (highlight?.(raw) ?? []) : [],
  )
  const dark = live && live.reduce((sum, [r, g, b]) => sum + 0.2126 * r + 0.7152 * g + 0.0722 * b, 0) / 9 < 55
  const problem = status === 'idle' || status === 'starting' || status === 'live' ? null : PROBLEMS[status]
  const face = step === null ? null : SCAN[step]

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[440px_minmax(0,1fr)]">
      <section className="order-2 flex flex-col border-t border-border bg-surface lg:order-none lg:min-h-0 lg:border-r lg:border-t-0">
        <div className="flex flex-1 flex-col gap-5 p-6 lg:min-h-0 lg:overflow-y-auto">
          {header}
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
          {step !== null && face ? (
            <div className="flex items-center gap-4">
              <HoldDiagram step={step} />
              <p className="text-pretty font-medium">
                {face.how} {step === 0 && hint}
              </p>
            </div>
          ) : (
            <p className="text-pretty text-[15px] text-muted">
              Bandingkan dengan Pyraminx-mu. Kalau ada warna yang salah baca, pilih warna yang benar lalu klik stikernya. Tanda ? artinya app kurang yakin.
            </p>
          )}
          <div className="mx-auto w-full max-w-[300px]">
            <PyraNet raw={raw} label="Hasil scan" unsure={complete ? unsure : undefined} highlight={marked} onPaint={(i) => raw[i] !== '?' && setPins((q) => ({ ...q, [i]: brush }))} />
          </div>
          <div>
            <h2 className="mb-2 text-[13px] font-medium text-muted">Sisi, klik untuk scan atau scan ulang</h2>
            <div className="flex flex-wrap gap-1.5">
              {SCAN.map((s, n) => (
                <button
                  key={s.face}
                  type="button"
                  aria-pressed={step === n}
                  onClick={(e) => {
                    if (e.detail > 0) e.currentTarget.blur()
                    setStep(n)
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium transition-colors duration-150 hover:border-muted aria-pressed:border-text aria-pressed:bg-bg"
                >
                  {STEP_NAME[n]}
                  {samples[s.face] && <span aria-label="sudah di-scan">✓</span>}
                </button>
              ))}
            </div>
          </div>
          {complete && <PyraPalette raw={raw} />}
        </div>
        <div className="flex flex-col gap-3 border-t border-border px-6 py-4" role="status">
          {complete ? children(raw) : <p className="text-sm tabular-nums text-muted">{SCAN.filter((s) => samples[s.face]).length} dari 4 sisi sudah di-scan.</p>}
          {footer}
        </div>
      </section>

      <section className="order-1 flex flex-col items-center justify-center gap-4 p-6 lg:order-none lg:min-h-0" aria-label="Kamera">
        <div className="relative aspect-square w-full min-w-[240px] max-w-[min(100%,calc(100dvh-190px))] overflow-hidden rounded-lg border border-border bg-surface">
          <video ref={video} muted playsInline className={`h-full w-full -scale-x-100 object-cover ${status === 'live' ? '' : 'invisible'}`} />
          {status === 'live' && step !== null && face && (
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
              {/* Preview di-mirror, jadi posisi x di layar adalah kebalikan frame asli. */}
              {[
                { stroke: 'rgb(0 0 0 / 0.6)', width: 1.4 },
                { stroke: '#fff', width: 0.7 },
              ].map((line) => (
                <polygon
                  key={line.stroke}
                  points={Object.values(face.at).map(([x, y]) => `${(1 - x) * 100},${y * 100}`).join(' ')}
                  fill="none"
                  stroke={line.stroke}
                  strokeWidth={line.width}
                  strokeLinejoin="round"
                />
              ))}
              {scanPoints(step).map(([x, y], k) => {
                const color = live?.[k] && COLOR_INFO[nearestColor(live[k])]
                return (
                  <g key={k} transform={`translate(${(1 - x) * 100} ${y * 100})`}>
                    <circle r="4" fill={color ? color.hex : 'none'} stroke="#fff" strokeWidth="0.9" />
                    {color && (
                      <text textAnchor="middle" dominantBaseline="central" fontSize="3.6" fontWeight="600" fill={color.ink}>
                        {color.initial}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          )}
          {status === 'live' && step !== null && dark && (
            <p className="absolute inset-x-3 top-3 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium" role="alert">
              Terlalu gelap. Nyalakan lampu atau mendekat ke jendela.
            </p>
          )}
          {status !== 'live' && (
            <div className="absolute inset-0 grid place-items-center p-8 text-center">
              {problem ? (
                <div role="alert">
                  <h2 className="text-xl font-semibold">{problem.title}</h2>
                  <p className="mx-auto mt-2 max-w-[42ch] text-pretty text-muted">{problem.body}</p>
                  {status !== 'insecure' && <Button className="mt-5" onClick={() => void start()}>Coba lagi</Button>}
                </div>
              ) : status === 'starting' ? (
                <p className="text-muted">Menyalakan kamera… Kalau browser bertanya, pilih Izinkan.</p>
              ) : (
                <div>
                  <h2 className="text-xl font-semibold">Scan empat sisi Pyraminx</h2>
                  <p className="mx-auto mt-2 max-w-[36ch] text-pretty text-muted">
                    Tempatkan sisi Pyraminx pas di dalam garis segitiga. Gambar kamera tidak keluar dari perangkat ini.
                  </p>
                  <Button className="mt-5 !border-primary !bg-primary text-on-primary" onClick={() => void start()}>Mulai scan</Button>
                </div>
              )}
            </div>
          )}
        </div>
        {status === 'live' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {step !== null ? (
              <Button className="min-w-48 !border-primary !bg-primary text-on-primary" onClick={capture} aria-keyshortcuts="Space">
                Capture sisi {STEP_NAME[step].toLowerCase()} <span className="ml-2 font-normal opacity-70">Spasi</span>
              </Button>
            ) : (
              <p className="text-sm text-muted">Keempat sisi sudah masuk.</p>
            )}
            {devices.length > 1 && (
              <select
                aria-label="Pilih kamera"
                value={deviceId}
                onChange={(e) => {
                  void start(e.target.value)
                  e.target.blur()
                }}
                className="h-10 max-w-[220px] rounded-md border border-border bg-surface px-2 text-sm"
              >
                {devices.map((d, n) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Kamera ${n + 1}`}</option>)}
              </select>
            )}
          </div>
        )}
      </section>
    </main>
  )
}
