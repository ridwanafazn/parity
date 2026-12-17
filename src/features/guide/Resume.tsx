import { useMemo } from 'react'
import { EMPTY } from '../../cube/model'
import { solveWith } from '../../solver'
import { Button } from '../../ui/Button'
import { useStore } from '../../ui/store'
import { stagesFor } from './content'

export function Resume({ onContinue }: { onContinue: () => void }) {
  const { guide, endGuide, setCube } = useStore()
  const stage = useMemo(() => {
    if (!guide) return null
    const steps = solveWith(guide.start, guide).chunks.flatMap((c) => c.moves.map(() => c.stage))
    return steps[guide.step] ?? null
  }, [guide])
  return (
    <main className="grid flex-1 place-items-center p-6">
      <div className="max-w-[46ch] text-center">
        <h1 className="text-balance text-[28px] font-semibold tracking-tight">
          {stage ? `Lanjutkan dari tahap ${stage}, ${stagesFor(guide!.method).stages[stage - 1].name}?` : 'Panduan terakhirmu sudah sampai akhir'}
        </h1>
        <p className="mt-2 text-pretty text-muted">Ada panduan yang tersimpan di browser ini. Kalau rubikmu sudah berubah sejak itu, mulai baru saja.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button
            onClick={() => {
              setCube(EMPTY)
              endGuide()
              onContinue()
            }}
          >
            Mulai baru
          </Button>
          <Button className="!border-primary !bg-primary text-on-primary" onClick={onContinue}>Lanjutkan</Button>
        </div>
      </div>
    </main>
  )
}
