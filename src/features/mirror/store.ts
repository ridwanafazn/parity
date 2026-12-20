import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { State } from '../../cube/model'
import { validate } from '../../cube/validate'
import { heightsOf, levelsOf, readLevels, type Level, type Raw } from '../../mirror/levels'
import type { Method, SolveConfig } from '../../solver'
import { INITIAL_SAVED, sanitize, type Saved } from './saved'

type Store = Saved & {
  setRaw: (raw: Raw) => void
  setBrush: (brush: Level) => void
  setMethod: (method: Method) => void
  /** Dari isian pengguna: catat susunan tebalnya, lalu mulai. */
  begin: (raw: Raw) => void
  // Nama di bawah sama dengan store 3x3, supaya GuidePage bisa memakainya.
  startGuide: (state: State, method?: Method) => void
  setStep: (step: number) => void
  setChecked: (checked: number) => void
  setGuideOptions: (options: Partial<SolveConfig>) => void
  setCube: (state: State) => void
  setMode: (mode: 'camera' | 'manual') => void
  endGuide: () => void
}

export const useMirror = create<Store>()(
  persist(
    (set, get) => ({
      ...INITIAL_SAVED,
      setRaw: (raw) => set({ raw }),
      setBrush: (brush) => set({ brush }),
      setMethod: (method) => set({ method }),
      begin: (raw) => {
        const reading = readLevels(raw)
        if (!reading.ok) return
        set({ raw, heights: heightsOf(raw) })
        get().startGuide(reading.state)
      },
      startGuide: (state, method) => {
        if (!validate(state).ok) return
        set((s) => ({
          raw: levelsOf(state, s.heights),
          method: method ?? s.method,
          guide: { start: state, step: 0, checked: 0, method: method ?? s.method, fullOll: false, fullPll: false },
        }))
      },
      setStep: (step) => set((s) => (s.guide ? { guide: { ...s.guide, step } } : {})),
      setChecked: (checked) => set((s) => (s.guide ? { guide: { ...s.guide, checked } } : {})),
      setGuideOptions: (options) => set((s) => (s.guide ? { guide: { ...s.guide, ...options } } : {})),
      // Keluar panduan mengirim kondisi kosong ('?'): kembali ke isian awal.
      setCube: (state) => set((s) => ({ raw: state.includes('?') ? INITIAL_SAVED.raw : levelsOf(state, s.heights) })),
      setMode: () => {}, // Mirror cube hanya punya input manual.
      endGuide: () => set({ guide: null }),
    }),
    { name: 'parity-mirror', merge: (saved, current) => ({ ...current, ...sanitize(saved) }) },
  ),
)
