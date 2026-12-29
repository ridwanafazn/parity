import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react'
import { CanvasTexture, SRGBColorSpace, type Group, type PerspectiveCamera } from 'three'
import { BODY_HEX, STICKER_HEX } from '../cube/colors'
import { FACELETS, moveGeometry, type Face, type Move, type State } from '../cube/model'
import { Button } from './Button'
import { boxAt } from '../mirror/shape'

function stickerRotation([x, y, z]: number[]): [number, number, number] {
  if (y) return [(-y * Math.PI) / 2, 0, 0]
  if (x) return [0, (x * Math.PI) / 2, 0]
  return [0, z < 0 ? Math.PI : 0, 0]
}

const CUBIES = [-1, 0, 1].flatMap((x) =>
  [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as [number, number, number])),
)

/** Animasi satu gerakan, dimulai dari `state`. Ganti `id` untuk memutar ulang. */
export type Animation = { move: Move; id: string; durationMs: number; /** Jeda sebelum mulai berputar, default 250 ms. */ delayMs?: number }

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Panah lengkung penunjuk arah putar, pengganti animasi saat gerakan dikurangi. */
function Arrow({ move, color }: { move: Move; color: string }) {
  const { axis, layers, dir } = moveGeometry(move.base)
  const sign = dir * (move.turns === 3 ? -1 : 1)
  const side = layers.length === 3 ? 1 : Math.sign(layers.reduce((a, b) => a + b, 0))
  const radius = side ? 1.15 : 2.4
  const arc = Math.PI * (move.turns === 2 ? 1.5 : 0.9)
  const at: [number, number, number] = [0, 0, 0]
  at[axis] = side * 1.75
  const facing: [number, number, number] = axis === 0 ? [0, Math.PI / 2, 0] : axis === 1 ? [-Math.PI / 2, 0, 0] : [0, 0, 0]
  // Titik tengah busur diletakkan di bagian yang menghadap kamera bawaan.
  const middle = [(Math.PI * 3) / 4, -Math.PI / 2, Math.PI / 2][axis]
  const material = <meshBasicMaterial color={color} depthTest={false} transparent />
  return (
    <group position={at} rotation={facing}>
      <group rotation={[0, 0, middle - (sign * arc) / 2]}>
      <group scale={[1, sign, 1]}>
        <mesh renderOrder={10}>
          <torusGeometry args={[radius, 0.07, 10, 64, arc]} />
          {material}
        </mesh>
        <mesh renderOrder={10} position={[radius * Math.cos(arc), radius * Math.sin(arc), 0]} rotation={[0, 0, arc]}>
          <coneGeometry args={[0.26, 0.5, 20]} />
          {material}
        </mesh>
      </group>
      </group>
    </group>
  )
}

const SILVER = '#C9CCD1'

/** `levels` diisi untuk mirror cube: tebal tiap stiker, dan semuanya satu warna. */
function Cube({ state, levels, unset, ink, animation }: { state: State; levels?: string; unset: string; ink: string; animation?: Animation }) {
  const group = useRef<Group>(null)
  const elapsed = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  const geo = animation && moveGeometry(animation.move.base)
  const angle = geo ? (geo.dir * Math.PI * (animation.move.turns === 3 ? -1 : animation.move.turns)) / 2 : 0

  const id = animation?.id
  const delay = (animation?.delayMs ?? 250) / 1000
  useLayoutEffect(() => {
    // Jeda singkat sebelum berputar, supaya mata sempat melihat posisi awalnya.
    elapsed.current = -delay
    group.current?.rotation.set(0, 0, 0)
    invalidate()
  }, [id, delay, invalidate])

  useFrame((_, delta) => {
    if (!group.current || !geo || !animation) return
    elapsed.current += Math.min(delta, 1 / 30)
    // Gerakan yang dipandu diam di posisi awal (dengan panah), gerakan pengguna langsung jadi.
    const t = reducedMotion() ? (animation.delayMs === 0 ? 1 : 0) : Math.min(1, Math.max(0, (elapsed.current * 1000) / animation.durationMs))
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    group.current.rotation.set(0, 0, 0)
    group.current.rotation[(['x', 'y', 'z'] as const)[geo.axis]] = angle * eased
    if (t < 1 && !reducedMotion()) invalidate()
  })

  const moving = (pos: number[]) => !!geo && geo.layers.includes(pos[geo.axis])
  const cubie = (p: [number, number, number]) => {
    const box = levels ? boxAt(p, levels) : null
    return (
      <mesh key={p.join()} position={box ? (box.center as [number, number, number]) : p}>
        <boxGeometry args={box ? (box.size.map((v) => v - 0.02) as [number, number, number]) : [0.98, 0.98, 0.98]} />
        <meshLambertMaterial color={BODY_HEX} />
      </mesh>
    )
  }
  const sticker = (i: number) => {
    const { pos, normal } = FACELETS[i]
    let at = pos.map((v, k) => v + normal[k] * 0.495)
    let plane = [0.86, 0.86]
    let color = state[i] === '?' ? unset : STICKER_HEX[state[i] as Face]
    if (levels) {
      const { center, size } = boxAt(pos, levels)
      const axis = normal.findIndex((v) => v !== 0)
      at = center.map((v, k) => v + normal[k] * (size[k] / 2 - 0.005))
      // Sumbu dunia yang jadi lebar dan tinggi bidang setelah diputar menghadap normalnya.
      const [w, h] = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1]
      plane = [size[w] - 0.14, size[h] - 0.14]
      color = state[i] === '?' ? unset : SILVER
    }
    return (
      <mesh key={i} position={at as [number, number, number]} rotation={stickerRotation(normal)}>
        <planeGeometry args={plane as [number, number]} />
        <meshLambertMaterial color={color} />
      </mesh>
    )
  }
  const ids = FACELETS.map((_, i) => i)
  return (
    <>
      {animation && animation.delayMs !== 0 && reducedMotion() && <Arrow move={animation.move} color={ink} />}
      {CUBIES.filter((p) => !moving(p)).map(cubie)}
      {ids.filter((i) => !moving(FACELETS[i].pos)).map(sticker)}
      <group ref={group}>
        {CUBIES.filter(moving).map(cubie)}
        {ids.filter((i) => moving(FACELETS[i].pos)).map(sticker)}
      </group>
    </>
  )
}

const FOV = 34

/** Sudut pandang kamera itu vertikal. Di area yang lebih tinggi daripada lebar, lebarkan supaya kubus tetap utuh. */
export function FitToWidth() {
  const { camera, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan((FOV * Math.PI) / 360) / Math.min(1, aspect)
    cam.fov = (Math.atan(half) * 360) / Math.PI
    cam.updateProjectionMatrix()
    invalidate()
  }, [camera, size, invalidate])
  return null
}

/** Tulisan datar di lantai, menempel di sisi depan dan kanan, supaya jelas pemegang ada di mana. Tidak untuk mirror cube: lapisannya menembus lantai. */
function FloorText({ text, ink, side }: { text: string; ink: string; side?: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 160
    const ctx = canvas.getContext('2d')!
    ctx.font = '600 116px Figtree, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    ctx.fillText(text, 512, 84)
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [text, ink])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group rotation={[0, side ? Math.PI / 2 : 0, 0]}>
      <mesh position={[0, -1.55, 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 0.5]} />
        <meshBasicMaterial map={texture} transparent />
      </mesh>
    </group>
  )
}

export default function CubeView({ state, levels, dark, animation }: { state: State; levels?: string; dark: boolean; animation?: Animation }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  return (
    <div className="relative h-full w-full">
      <Canvas
        flat
        frameloop="demand"
        camera={{ position: [5.2, 4.4, 6.6], fov: FOV }}
        className="cursor-grab active:cursor-grabbing"
        role="img"
        aria-label="Tampilan 3D rubik, dilihat dari posisi pemegang sedikit dari kanan atas"
      >
        <FitToWidth />
        <ambientLight intensity={2.6} />
        <directionalLight position={[4, 8, 6]} intensity={0.7} />
        <Cube state={state} levels={levels} unset={dark ? '#3d3d39' : '#b9b9b2'} ink={dark ? '#f0f0ec' : '#171715'} animation={animation} />
        {!levels && <FloorText text="Depanmu" ink={dark ? '#f0f0ec' : '#171715'} />}
        {!levels && <FloorText text="Kananmu" ink={dark ? '#f0f0ec' : '#171715'} side />}
        <OrbitControls ref={controls} enablePan={false} enableZoom={false} />
      </Canvas>
      <Button className="absolute left-3 top-2 max-sm:!h-8 max-sm:!px-2 max-sm:!text-xs sm:left-4 sm:top-3" onClick={() => controls.current?.reset()}>
        Reset sudut pandang
      </Button>
    </div>
  )
}
