import { normalize, SOLVED, type State } from '../../cube/model'
import { COLOR_NAME } from '../../cube/validate'
import type { Face } from '../../cube/model'
import { Button } from '../../ui/Button'
import { Scanner } from '../scan/Scanner'

type Props = {
  /** Kondisi rubik menurut panduan, dalam pegangan panduan. */
  current: State
  onMatch: () => void
  onRecalculate: (state: State) => void
  onCancel: () => void
  onManual: () => void
}

const name = (f: string) => COLOR_NAME[f as Face].toLowerCase()

export function Checkpoint({ current, onMatch, onRecalculate, onCancel, onManual }: Props) {
  const expected = normalize(current)
  return (
    <Scanner
      title="Cek rubikmu"
      expected={expected}
      footer={
        <div className="flex flex-wrap gap-2">
          <Button onClick={onCancel}>Kembali ke panduan</Button>
          <Button onClick={onManual}>Betulkan lewat input manual</Button>
        </div>
      }
    >
      {({ state, validation }) => {
        const diff = [...state].filter((s, i) => s !== expected[i]).length
        if (state === expected)
          return (
            <>
              <div>
                <h2 className="text-xl font-semibold">Cocok dengan panduan</h2>
                <p className="mt-1 text-pretty text-muted">
                  Sebelum lanjut, pegang lagi rubikmu dengan center {name(current[4])} di atas dan center {name(current[22])} menghadap kamu.
                </p>
              </div>
              <Button className="!border-primary !bg-primary text-on-primary" onClick={onMatch}>Lanjut panduan</Button>
            </>
          )
        return (
          <>
            <div>
              <h2 className="text-xl font-semibold">{diff} stiker berbeda dari panduan</h2>
              <p className="mt-1 text-pretty text-muted">
                {validation.ok
                  ? state === SOLVED
                    ? 'Menurut scan, rubikmu malah sudah selesai.'
                    : 'Yang berbeda disorot. Kalau scan-nya benar, kita hitung ulang panduan dari rubikmu sekarang. Kalau salah baca, betulkan stikernya.'
                  : validation.message}
              </p>
            </div>
            {validation.ok && (
              <Button className="!border-primary !bg-primary text-on-primary" onClick={() => onRecalculate(state)}>
                {state === SOLVED ? 'Selesai' : 'Hitung ulang dari rubikku'}
              </Button>
            )}
          </>
        )
      }}
    </Scanner>
  )
}
