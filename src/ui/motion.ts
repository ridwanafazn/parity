export const MOTION_EVENT = 'parity:motion'

export type MotionDetail = { label: string; /** Versi singkat untuk pindah halaman: langsung menutup layar, lalu memudar. */ quick: boolean }

export const playMark = (label: string, quick = false) =>
  window.dispatchEvent(new CustomEvent<MotionDetail>(MOTION_EVENT, { detail: { label, quick } }))
