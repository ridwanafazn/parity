import { useEffect, useState } from 'react'
import { Mark } from './Mark'
import { MOTION_EVENT, type MotionDetail } from './motion'

/** Logo yang menyusun diri, saat pindah halaman, mulai panduan, mulai latihan, dan rubik selesai. */
export function MarkTransition() {
  const [shown, setShown] = useState<(MotionDetail & { n: number }) | null>(null)

  useEffect(() => {
    let n = 0
    const onPlay = (e: Event) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      setShown({ ...(e as CustomEvent<MotionDetail>).detail, n: ++n })
    }
    window.addEventListener(MOTION_EVENT, onPlay)
    return () => window.removeEventListener(MOTION_EVENT, onPlay)
  }, [])

  useEffect(() => {
    if (!shown) return
    const close = () => setShown(null)
    // Tombol apa pun melewati animasinya, dan tidak diteruskan ke halaman di belakangnya.
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (!e.repeat) close()
    }
    const timer = setTimeout(close, shown.quick ? 820 : 1150)
    window.addEventListener('keydown', onKey, true)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [shown])

  if (!shown) return null
  return (
    <div key={shown.n} className={shown.quick ? 'mark-transition quick' : 'mark-transition'} role="status" onPointerDown={() => setShown(null)}>
      <Mark className="size-24" />
      <span className="text-lg font-semibold">{shown.label}</span>
    </div>
  )
}
