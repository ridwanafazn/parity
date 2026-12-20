import { useCallback, useEffect, useRef, useState } from 'react'
import type { RGB } from '../../vision/color'

export type CameraStatus = 'idle' | 'starting' | 'live' | 'denied' | 'busy' | 'missing' | 'insecure' | 'failed'

/** Porsi sisi preview yang dipakai grid 3x3. */
export const GRID = 0.7

let deviceId: string | undefined
let allowed = false

function statusFor(error: unknown): CameraStatus {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing'
  return 'failed'
}

export function useCamera() {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const request = useRef(0)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  const stop = useCallback(() => {
    request.current++
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }, [])

  const start = useCallback(async (id = deviceId) => {
    stop()
    if (!navigator.mediaDevices?.getUserMedia) return setStatus('insecure')
    const mine = request.current
    setStatus('starting')
    try {
      const open = (exact?: string) =>
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...(exact ? { deviceId: { exact } } : {}) },
        })
      const s = await open(id).catch((e) => {
        if (id && statusFor(e) === 'missing') return open()
        throw e
      })
      if (mine !== request.current) return s.getTracks().forEach((t) => t.stop())
      stream.current = s
      allowed = true
      deviceId = s.getVideoTracks()[0]?.getSettings().deviceId
      s.getVideoTracks()[0]?.addEventListener('ended', () => mine === request.current && setStatus('failed'))
      if (video.current) {
        video.current.srcObject = s
        await video.current.play().catch(() => {})
      }
      setStatus('live')
      const all = (await navigator.mediaDevices.enumerateDevices?.().catch(() => [])) ?? []
      setDevices(all.filter((d) => d.kind === 'videoinput'))
    } catch (e) {
      if (mine === request.current) setStatus(statusFor(e))
    }
  }, [stop])

  useEffect(() => {
    // Sudah pernah diizinkan di sesi ini: langsung nyalakan, misalnya saat checkpoint.
    if (allowed) void start()
    return stop
  }, [start, stop])

  /** Warna median tiap sel grid, dari frame asli (tidak di-mirror). */
  const read = useCallback((): RGB[] | null => {
    const v = video.current
    if (!v || v.readyState < 2 || !v.videoWidth) return null
    const size = 120
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    const crop = Math.min(v.videoWidth, v.videoHeight) * GRID
    ctx.drawImage(v, (v.videoWidth - crop) / 2, (v.videoHeight - crop) / 2, crop, crop, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)
    const cell = size / 3
    return Array.from({ length: 9 }, (_, k) => {
      const ch: number[][] = [[], [], []]
      const x0 = Math.round(((k % 3) + 0.3) * cell)
      const y0 = Math.round((Math.floor(k / 3) + 0.3) * cell)
      for (let y = y0; y < y0 + cell * 0.4; y++)
        for (let x = x0; x < x0 + cell * 0.4; x++)
          for (let c = 0; c < 3; c++) ch[c].push(data[(y * size + x) * 4 + c])
      return ch.map((values) => values.sort((a, b) => a - b)[values.length >> 1]) as RGB
    })
  }, [])

  /** Warna median di sekitar tiap titik (0..1) pada persegi tengah frame asli (tidak di-mirror). */
  const sample = useCallback((points: [number, number][]): RGB[] | null => {
    const v = video.current
    if (!v || v.readyState < 2 || !v.videoWidth) return null
    const size = 240
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    const crop = Math.min(v.videoWidth, v.videoHeight)
    ctx.drawImage(v, (v.videoWidth - crop) / 2, (v.videoHeight - crop) / 2, crop, crop, 0, 0, size, size)
    return points.map(([x, y]) => {
      const half = 6
      const { data } = ctx.getImageData(Math.round(x * size) - half, Math.round(y * size) - half, half * 2, half * 2)
      return [0, 1, 2].map((c) => {
        const values = Array.from({ length: data.length / 4 }, (_, k) => data[k * 4 + c]).sort((a, b) => a - b)
        return values[values.length >> 1]
      }) as RGB
    })
  }, [])

  return { video, status, devices, deviceId, start, read, sample }
}
