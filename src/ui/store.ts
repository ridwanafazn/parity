import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { EMPTY, FACES, type Face, type State } from '../cube/model'
import { validate } from '../cube/validate'
import type { Method, SolveConfig } from '../solver'

type Store = {
  cube: State
  brush: Face
  theme: 'light' | 'dark'
  speed: number
  /** Panduan yang sedang berjalan. Solusinya dihitung ulang dari `start`. */
  guide: ({ start: State; step: number; checked: number } & SolveConfig) | null
  method: Method
  /** Jumlah latihan selesai, per "metode:tahap". */
  practice: Record<string, number>
  addPractice: (key: string) => void
  setMethod: (method: Method) => void
  setGuideOptions: (options: Partial<SolveConfig>) => void
  mode: 'camera' | 'manual'
  setMode: (mode: 'camera' | 'manual') => void
  startGuide: (state: State, method?: Method) => void
  setChecked: (checked: number) => void
  setStep: (step: number) => void
  endGuide: () => void
  setSpeed: (speed: number) => void
  setCube: (cube: State) => void
  setBrush: (brush: Face) => void
  paint: (index: number, color: Face) => void
  toggleTheme: () => void
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      cube: EMPTY,
      brush: 'U',
      theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      speed: 1,
      guide: null,
      mode: 'camera',
      setMode: (mode) => set({ mode }),
      method: 'lbl',
      practice: {},
      addPractice: (key) => set((s) => ({ practice: { ...s.practice, [key]: (s.practice[key] ?? 0) + 1 } })),
      setMethod: (method) => set({ method }),
      setGuideOptions: (options) => set((s) => (s.guide ? { guide: { ...s.guide, ...options } } : {})),
      startGuide: (state, method) => {
        if (!validate(state).ok) return
        set((s) => ({
          cube: state,
          method: method ?? s.method,
          guide: { start: state, step: 0, checked: 0, method: method ?? s.method, fullOll: false, fullPll: false },
        }))
      },
      setChecked: (checked) => set((s) => (s.guide ? { guide: { ...s.guide, checked } } : {})),
      setStep: (step) => set((s) => (s.guide ? { guide: { ...s.guide, step } } : {})),
      endGuide: () => set({ guide: null }),
      setSpeed: (speed) => set({ speed }),
      setCube: (cube) => set({ cube }),
      setBrush: (brush) => set({ brush }),
      paint: (index, color) =>
        set((s) => ({ cube: s.cube.slice(0, index) + color + s.cube.slice(index + 1) })),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: 'rubik-live-guide',
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<Store>) }
        // Data tersimpan yang bentuknya rusak tidak boleh membuat app blank.
        if (typeof s.cube !== 'string' || !/^[URFDLB?]{54}$/.test(s.cube)) s.cube = EMPTY
        if (!FACES.includes(s.brush)) s.brush = 'U'
        if (![0.5, 1, 1.5, 2].includes(s.speed)) s.speed = 1
        if (s.mode !== 'manual') s.mode = 'camera'
        if (s.method !== 'cfop') s.method = 'lbl'
        if (!s.practice || typeof s.practice !== 'object') s.practice = {}
        // Panduan yang tersimpan sebelum ada pilihan metode adalah LBL.
        if (s.guide && s.guide.method !== 'cfop') s.guide = { ...s.guide, method: 'lbl' }
        if (s.guide && (typeof s.guide.start !== 'string' || !validate(s.guide.start).ok || !Number.isInteger(s.guide.step)))
          s.guide = null
        return s
      },
    },
  ),
)
