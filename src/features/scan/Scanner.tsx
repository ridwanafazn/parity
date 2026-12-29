import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { INITIAL, STICKER_HEX, STICKER_INK } from '../../cube/colors'
import { FACES, type Face, type State } from '../../cube/model'
import { COLOR_NAME, validate, type Validation } from '../../cube/validate'
import { Button } from '../../ui/Button'
import { EditableNet, Palette } from '../../ui/EditableNet'
import { classify, nearest, NO_SAMPLES, type RGB, type Samples } from '../../vision/color'
import { ORDER } from './order'
import { GRID, useCamera, type CameraStatus } from './useCamera'

export const PROBLEMS: Record<Exclude<CameraStatus, 'idle' | 'starting' | 'live'>, { title: string; body: string }> = {
  denied: { title: 'Izin kamera ditolak', body: 'Klik ikon di kiri alamat situs, ubah Kamera menjadi Izinkan, lalu coba lagi. Atau pakai input manual.' },
  busy: { title: 'Kamera sedang dipakai', body: 'Tutup aplikasi lain yang memakai kamera, misalnya Zoom, Meet, atau OBS, lalu coba lagi.' },
  missing: { title: 'Kamera tidak ditemukan', body: 'Sambungkan webcam lalu coba lagi, atau pakai input manual.' },
  insecure: { title: 'Kamera tidak bisa dibuka di alamat ini', body: 'Browser hanya mengizinkan kamera di localhost atau HTTPS. Buka app dari localhost, atau pakai input manual.' },
  failed: { title: 'Kamera terputus', body: 'Cek sambungan kameranya, lalu coba lagi.' },
}

function HoldDiagram({ step }: { step: (typeof ORDER)[number] }) {
  const side = (f: Face, className: string) => (
    <span className={`grid place-items-center rounded-[5px] border border-black/15 text-xs font-semibold ${className}`} style={{ background: STICKER_HEX[f], color: STICKER_INK[f] }}>
      {INITIAL[f]}
    </span>
  )
  return (
    <div
      className="grid w-[84px] shrink-0 grid-rows-[18px_84px_18px] gap-1"
      role="img"
      aria-label={`Sisi ${COLOR_NAME[step.face]} menghadap kamera. Di atasnya ${COLOR_NAME[step.top]}, di bawahnya ${COLOR_NAME[step.bottom]}.`}
    >
      {side(step.top, '')}
      {side(step.face, '!text-2xl')}
      {side(step.bottom, '')}
    </div>
  )
}

export type ScanResult = { state: State; validation: Validation }

type Props = {
  title: string
  /** Di atas judul, misalnya pilihan Kamera / Input manual. */
  header?: ReactNode
  /** Kondisi yang diharapkan. Stiker yang berbeda disorot. */
  expected?: State
  /** Status dan tombol setelah keenam sisi masuk. */
  children: (result: ScanResult) => ReactNode
  /** Tombol yang selalu ada. */
  footer?: ReactNode
}

export function Scanner({ title, header, expected, children, footer }: Props) {
  const { video, status, devices, deviceId, start, read } = useCamera()
  const [samples, setSamples] = useState<Samples>(NO_SAMPLES)
  const [pins, setPins] = useState<Record<number, Face>>({})
  const [selected, setSelected] = useState<Face | null>(ORDER[0].face)
  const [live, setLive] = useState<RGB[] | null>(null)

  useEffect(() => {
    if (status !== 'live' || !selected) return setLive(null)
    const timer = setInterval(() => setLive(read()), 120)
    return () => clearInterval(timer)
  }, [status, selected, read])

  const capture = useCallback(() => {
    const frame = read()
    if (!frame || !selected) return
    const next = { ...samples, [selected]: frame }
    setSamples(next)
    const n = FACES.indexOf(selected) * 9
    setPins((p) => Object.fromEntries(Object.entries(p).filter(([i]) => +i < n || +i >= n + 9)))
    setSelected(ORDER.find((o) => !next[o.face])?.face ?? null)
  }, [read, samples, selected])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.repeat || status !== 'live' || !selected) return
      if ((e.target as HTMLElement).closest?.('button, a, select, input')) return
      e.preventDefault()
      capture()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [capture, status, selected])

  const { state, unsure } = classify(samples, pins)
  const complete = FACES.every((f) => samples[f])
  const validation = validate(state)
  const differs = expected ? new Set([...state].flatMap((s, i) => (s !== '?' && s !== expected[i] ? [i] : []))) : null
  const highlight = differs ?? new Set(complete && !validation.ok ? (validation.fix?.slot ?? validation.highlight) : [])

  const step = ORDER.find((o) => o.face === selected)
  const centerSeen = live && nearest(live[4], samples)
  const dark = live && live.reduce((sum, [r, g, b]) => sum + 0.2126 * r + 0.7152 * g + 0.0722 * b, 0) / 9 < 55
  const warning = dark
    ? 'Terlalu gelap. Nyalakan lampu atau mendekat ke jendela.'
    : step && centerSeen && centerSeen !== step.face
      ? `Center terbaca ${COLOR_NAME[centerSeen].toLowerCase()}. Pastikan sisi ${COLOR_NAME[step.face].toLowerCase()} yang menghadap kamera.`
      : null
  const problem = status === 'idle' || status === 'starting' || status === 'live' ? null : PROBLEMS[status]

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[440px_minmax(0,1fr)]">
      <section className="order-2 flex flex-col border-t border-border bg-surface lg:order-none lg:min-h-0 lg:border-r lg:border-t-0">
        <div className="flex flex-1 flex-col gap-5 p-6 lg:min-h-0 lg:overflow-y-auto">
          {header}
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
          {step ? (
            <div className="flex items-center gap-5">
              <HoldDiagram step={step} />
              <p className="text-pretty text-lg font-medium">{step.how}</p>
            </div>
          ) : (
            <p className="text-pretty text-[15px] text-muted">
              Bandingkan dengan rubikmu. Kalau ada warna yang salah baca, pilih warna yang benar lalu klik stikernya. Tanda ? artinya app kurang yakin.
            </p>
          )}
          <div className="mx-auto w-full max-w-[340px]">
            <EditableNet state={state} unsure={complete ? unsure : undefined} highlight={highlight} onPaint={(i, c) => samples[FACES[Math.floor(i / 9)]] && setPins((p) => ({ ...p, [i]: c }))} />
          </div>
          <div>
            <h2 className="mb-2 text-[13px] font-medium text-muted">Sisi, klik untuk scan atau scan ulang</h2>
            <div className="flex flex-wrap gap-1.5">
              {ORDER.map((o) => (
                <button
                  key={o.face}
                  type="button"
                  aria-pressed={selected === o.face}
                  onClick={(e) => {
                    if (e.detail > 0) e.currentTarget.blur()
                    setSelected(o.face)
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-border px-2 text-xs font-medium transition-colors duration-150 hover:border-muted aria-pressed:border-text aria-pressed:bg-bg"
                >
                  <span className="size-3.5 rounded-[3px] border border-black/15" style={{ background: STICKER_HEX[o.face] }} />
                  {COLOR_NAME[o.face]}
                  {samples[o.face] && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="sudah di-scan">
                      <path d="M5 12.5 10 17.5 19 7" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
          {complete && <Palette state={state} />}
        </div>
        <div className="flex flex-col gap-3 border-t border-border px-6 py-4" role="status">
          {complete ? children({ state, validation }) : (
            <p className="text-sm text-muted tabular-nums">{FACES.filter((f) => samples[f]).length} dari 6 sisi sudah di-scan.</p>
          )}
          {footer}
        </div>
      </section>

      <section className="order-1 flex flex-col items-center justify-center gap-4 p-6 lg:order-none lg:min-h-0" aria-label="Kamera">
        <div className="relative aspect-square w-full max-w-[min(100%,calc(100dvh-190px))] min-w-[240px] overflow-hidden rounded-lg border border-border bg-surface">
          <video ref={video} muted playsInline className={`h-full w-full -scale-x-100 object-cover ${status === 'live' ? '' : 'invisible'}`} />
          {status === 'live' && step && (
            <div className="absolute grid grid-cols-3 grid-rows-3" style={{ inset: `${((1 - GRID) / 2) * 100}%` }} aria-hidden="true">
              {Array.from({ length: 9 }, (_, shown) => {
                // Preview di-mirror, jadi kolom tampilan adalah kebalikan kolom frame asli.
                const rgb = live?.[Math.floor(shown / 3) * 3 + 2 - (shown % 3)]
                const f = rgb && nearest(rgb, samples)
                return (
                  <span key={shown} className="flex items-end justify-end border-2 border-white p-1.5 outline outline-1 outline-black/60">
                    {f && (
                      <span className="grid size-7 place-items-center rounded-[5px] border-2 border-white text-xs font-semibold" style={{ background: STICKER_HEX[f], color: STICKER_INK[f] }}>
                        {INITIAL[f]}
                      </span>
                    )}
                  </span>
                )
              })}
            </div>
          )}
          {status === 'live' && step && warning && (
            <p className="absolute inset-x-3 top-3 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium" role="alert">{warning}</p>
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
                <div className="text-left">
                  <h2 className="text-xl font-semibold">Scan rubikmu dalam 3 langkah</h2>
                  <ol className="mt-3 max-w-[38ch] list-decimal space-y-1.5 pl-5 text-muted">
                    <li>Tunjukkan tiap sisi ke kamera, ikuti gambar pegangannya.</li>
                    <li>Cek warnanya, klik stiker yang salah baca.</li>
                    <li>Mulai panduan, satu gerakan setiap kali.</li>
                  </ol>
                  <p className="mt-3 text-sm text-muted">Gambar kamera tidak keluar dari laptop ini. Untuk rubik dengan warna standar.</p>
                  <Button className="mt-5 !border-primary !bg-primary text-on-primary" onClick={() => void start()}>Mulai scan</Button>
                </div>
              )}
            </div>
          )}
        </div>
        {status === 'live' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {step ? (
              <Button className="min-w-48 !border-primary !bg-primary text-on-primary" onClick={capture} aria-keyshortcuts="Space">
                Capture sisi {COLOR_NAME[step.face].toLowerCase()} <span className="ml-2 font-normal opacity-70">Spasi</span>
              </Button>
            ) : (
              <p className="text-sm text-muted">Keenam sisi sudah masuk.</p>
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
