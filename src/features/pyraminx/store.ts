import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { readColors, type Color, type Raw } from '../../pyraminx/colors'
import { INITIAL_SAVED, sanitize, type Method, type Saved } from './saved'

type Store = Saved & {
  setPuzzle: (puzzle: Saved['puzzle']) => void
  setRaw: (raw: Raw) => void
  setBrush: (brush: Color) => void
  setMode: (mode: Saved['mode']) => void
  setMethod: (method: Method) => void
  startGuide: (start: Raw, method?: Method) => void
  setStep: (step: number) => void
  setChecked: (checked: number) => void
  endGuide: () => void
}

// Disimpan terpisah dari data 3x3 (`rubik-live-guide`), supaya sesi 3x3 tidak ikut tersentuh.
export const usePyraminx = create<Store>()(
  persist(
    (set) => ({
      ...INITIAL_SAVED,
      setPuzzle: (puzzle) => set({ puzzle }),
      setRaw: (raw) => set({ raw }),
      setBrush: (brush) => set({ brush }),
      setMode: (mode) => set({ mode }),
      setMethod: (method) => set({ method }),
      startGuide: (start, method) => {
        if (!readColors(start).ok) return
        set((s) => ({ raw: start, method: method ?? s.method, guide: { start, method: method ?? s.method, step: 0, checked: 0 } }))
      },
      setStep: (step) => set((s) => (s.guide ? { guide: { ...s.guide, step } } : {})),
      setChecked: (checked) => set((s) => (s.guide ? { guide: { ...s.guide, checked } } : {})),
      endGuide: () => set({ guide: null }),
    }),
    { name: 'parity-pyraminx', merge: (saved, current) => ({ ...current, ...sanitize(saved) }) },
  ),
)
