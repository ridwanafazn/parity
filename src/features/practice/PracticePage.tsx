import { useEffect, useMemo, useState } from 'react'
import { METHOD_NAME, type Method } from '../../solver'
import { casesFor, makeDrill, type Case, type Drill } from '../../practice/drill'
import { Button } from '../../ui/Button'
import { playMark } from '../../ui/motion'
import { useStore } from '../../ui/store'
import { stagesFor } from '../guide/content'
import { applyAlg } from '../../cube/model'
import { CasePicture } from '../guide/CasePicture'
import { Session } from './Session'

/** Tautan "Latih ini" dari glosarium: #/latihan?m=cfop&t=3&case=oll:... */
function fromHash() {
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  const m = q.get('m')
  const method: Method | null = m === 'lbl' || m === 'cfop' ? m : null
  const t = Number(q.get('t'))
  const stage = method && Number.isInteger(t) && t >= 1 && t <= stagesFor(method).stages.length ? t : 1
  const id = q.get('case')
  return { method, stage, caseId: method && casesFor(method, stage).some((c) => c.id === id) ? id : null }
}

function CasePreview({ method, stage, caseId }: { method: Method; stage: number; caseId: string }) {
  const { name, state } = useMemo(() => {
    let seed = 7
    const d = makeDrill(method, stage, caseId, () => (seed = (seed * 16807) % 2147483647) / 2147483647)
    if (caseId.startsWith('f2l:')) return { name: 'F2L', state: d.start }
    const [first, second] = d.solution
    const aligned = first.moves.length === 1 && second?.caseName ? applyAlg(d.start, first.moves[0]) : d.start
    return { name: (caseId.startsWith('pll:') ? '' : 'OLL ') + caseId.slice(caseId.indexOf(':') + 1), state: aligned }
  }, [method, stage, caseId])
  return (
    <div>
      <p className="mb-2 text-xs text-muted">{name === 'F2L' ? 'Letak sudut dan edge yang harus dipasangkan.' : 'Polanya, dilihat dari atas.'}</p>
      <CasePicture name={name} state={state} />
    </div>
  )
}

export type PracticeMode = 'virtual' | 'real'

const primary = '!border-primary !bg-primary text-on-primary'
const option = (active: boolean) =>
  `rounded-md border px-3 text-left transition-colors duration-150 ${active ? 'border-text bg-bg' : 'border-border hover:border-muted'}`

export function PracticePage() {
  const { method, setMethod, practice } = useStore()
  const [link] = useState(fromHash)
  useEffect(() => {
    if (link.method) setMethod(link.method)
  }, [link, setMethod])
  const [picked, setStage] = useState(link.stage)
  // Metode dari tautan baru masuk store setelah render pertama, jadi jaga tahapnya tetap valid.
  const stage = Math.min(picked, stagesFor(method).stages.length)
  const [mode, setMode] = useState<PracticeMode>('virtual')
  const [caseId, setCaseId] = useState<string | null>(link.caseId)
  const [drill, setDrill] = useState<{ drill: Drill; n: number } | null>(null)

  const { stages } = stagesFor(method)
  const cases = useMemo(() => casesFor(method, stage), [method, stage])
  const groups = useMemo(() => {
    const out = new Map<string, Case[]>()
    for (const c of cases) out.set(c.group, [...(out.get(c.group) ?? []), c])
    return [...out]
  }, [cases])

  if (drill)
    return (
      <Session
        key={drill.n}
        drill={drill.drill}
        mode={mode}
        onNew={() => setDrill({ drill: makeDrill(method, stage, caseId), n: drill.n + 1 })}
        onRepeat={() => setDrill({ drill: drill.drill, n: drill.n + 1 })}
        onExit={() => setDrill(null)}
      />
    )

  const pickMethod = (m: Method) => {
    setMethod(m)
    setStage(1)
    setCaseId(null)
  }

  return (
    <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_460px]">
      <section className="flex flex-col gap-5 p-6 lg:min-h-0 lg:overflow-y-auto">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Latihan per tahap</h1>
          <p className="mt-2 text-pretty text-[15px] text-muted">Pilih satu tahap. Kamu dapat rubik yang tahap-tahap sebelumnya sudah beres, jadi tinggal latih bagian itu.</p>
        </div>
        <div className="flex w-fit gap-1 rounded-lg border border-border p-1" role="group" aria-label="Metode">
          {(['lbl', 'cfop'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => pickMethod(m)}
              className="h-8 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-surface aria-pressed:text-text"
            >
              {METHOD_NAME[m]}
            </button>
          ))}
        </div>
        <div className="flex max-w-[640px] flex-col gap-1.5" role="group" aria-label="Tahap">
          {stages.map((s, i) => {
            const count = practice[`${method}:${i + 1}`] ?? 0
            return (
              <button
                key={s.name}
                type="button"
                aria-pressed={stage === i + 1}
                onClick={() => {
                  setStage(i + 1)
                  setCaseId(null)
                }}
                className={`${option(stage === i + 1)} flex min-h-11 items-center gap-3 py-1.5`}
              >
                <span className="w-4 text-sm font-medium tabular-nums text-muted">{i + 1}</span>
                <span className="text-sm font-medium">{s.name}</span>
                <span className="ml-auto text-xs tabular-nums text-muted">{count ? `${count}x selesai` : 'belum pernah'}</span>
              </button>
            )
          })}
        </div>
      </section>

      <aside className="flex flex-col border-t border-border bg-surface lg:min-h-0 lg:border-l lg:border-t-0">
        <div className="flex flex-1 flex-col gap-5 p-6 lg:min-h-0 lg:overflow-y-auto">
          <div>
            <h2 className="text-xl font-semibold">{stages[stage - 1].name}</h2>
            <p className="mt-1.5 text-pretty text-[15px] text-muted">{stages[stage - 1].goal}</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-muted">Latihan pakai apa?</legend>
            <div className="grid gap-2">
              {([
                ['virtual', 'Kubus virtual', 'Putar kubus 3D di layar dengan tombol atau keyboard. Tidak perlu rubik atau kamera.'],
                ['real', 'Rubik asli', 'Mulai dari rubikmu yang sudah selesai. App memberi gerakan untuk mengacaknya sampai awal tahap ini. Tiap kasus baru butuh rubik yang selesai lagi.'],
              ] as const).map(([value, title, body]) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={`${option(mode === value)} py-2.5`}>
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="mt-0.5 block text-pretty text-xs text-muted">{body}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {groups.length > 0 && (
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-muted">Kasus</span>
              <select
                value={caseId ?? ''}
                onChange={(e) => setCaseId(e.target.value || null)}
                className="h-10 w-full rounded-md border border-border bg-surface px-2 text-sm font-medium"
              >
                <option value="">Acak</option>
                {groups.map(([group, list]) => (
                  <optgroup key={group} label={group}>
                    {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {caseId && cases.some((c) => c.id === caseId) && <CasePreview method={method} stage={stage} caseId={caseId} />}
        </div>
        <div className="border-t border-border px-6 py-4">
          <Button className={`${primary} w-full`} onClick={() => {
              playMark('Menyiapkan kasus')
              setDrill({ drill: makeDrill(method, stage, caseId), n: 0 })
            }}>
            Mulai latihan
          </Button>
        </div>
      </aside>
    </main>
  )
}
