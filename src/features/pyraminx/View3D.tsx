import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, Quaternion, Vector3, type Group } from 'three'
import { BODY_HEX } from '../../cube/colors'
import { COLOR_INFO, type Color, type Raw } from '../../pyraminx/colors'
import { faceOf, moveAngle, point3, stickerCorners, type Vec } from '../../pyraminx/geometry'
import { FACE_VERTICES, inLayer, STICKERS, VERTEX_POS, VERTICES, type Bary, type Move } from '../../pyraminx/model'
import { Button } from '../../ui/Button'
import { FitToWidth } from '../../ui/CubeView'

export type Animation = { move: Move; id: string; durationMs: number }

const SCALE = 2.5
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function triangle(points: Vec[]): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3))
  g.computeVertexNormals()
  return g
}

/** Stiker dan alas hitamnya. Alas ikut berputar, jadi tidak ada celah tembus pandang. */
const PIECES = STICKERS.map((bary, i) => {
  const opposite = VERTICES.find((v) => !FACE_VERTICES[faceOf(i)].includes(v))!
  const out = VERTEX_POS[opposite].map((x) => -x) as Vec
  const center = point3(bary, SCALE)
  const corners = stickerCorners(i).map((c) => point3(c, SCALE))
  // Urutkan supaya normalnya menghadap keluar.
  const [a, b, c] = corners
  const u = b.map((x, k) => x - a[k])
  const v = c.map((x, k) => x - a[k])
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const ordered = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0 ? corners : [a, c, b]
  const lift = ordered.map((p) => p.map((x, k) => center[k] + (x - center[k]) * 0.88 + out[k] * 0.012) as Vec)
  return { base: triangle(ordered), sticker: triangle(lift) }
})

/** Penampang pada bidang potong sudut `axis`, dipakai menutup bagian dalam saat berputar. */
function cut(axis: number, depth: number): BufferGeometry {
  return triangle(
    [0, 1, 2, 3]
      .filter((w) => w !== axis)
      .map((w) => {
        const b: Bary = [0, 0, 0, 0]
        b[axis] = depth
        b[w] = 9 - depth
        return point3(b, SCALE)
      }),
  )
}

/** Panah lengkung penunjuk arah putar, pengganti animasi saat gerakan dikurangi. */
function Arrow({ move, color }: { move: Move; color: string }) {
  const axis = new Vector3(...VERTEX_POS[move.vertex])
  const facing = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), axis)
  const sign = Math.sign(moveAngle(move))
  const arc = Math.PI * 1.3
  const radius = move.tip ? 0.8 : 1.5
  const material = <meshBasicMaterial color={color} depthTest={false} transparent />
  return (
    <group position={axis.clone().multiplyScalar(SCALE * (move.tip ? 0.8 : 0.45))} quaternion={facing}>
      <group scale={[1, sign, 1]}>
        <mesh renderOrder={10}>
          <torusGeometry args={[radius, 0.06, 10, 64, arc]} />
          {material}
        </mesh>
        <mesh renderOrder={10} position={[radius * Math.cos(arc), radius * Math.sin(arc), 0]} rotation={[0, 0, arc]}>
          <coneGeometry args={[0.2, 0.4, 20]} />
          {material}
        </mesh>
      </group>
    </group>
  )
}

function Puzzle({ raw, unset, ink, animation }: { raw: Raw; unset: string; ink: string; animation?: Animation }) {
  const group = useRef<Group>(null)
  const elapsed = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  const move = animation?.move
  const id = animation?.id

  useLayoutEffect(() => {
    // Jeda singkat sebelum berputar, supaya mata sempat melihat posisi awalnya.
    elapsed.current = -0.25
    group.current?.quaternion.identity()
    invalidate()
  }, [id, invalidate])

  useFrame((_, delta) => {
    if (!group.current || !animation || !move || reducedMotion()) return
    elapsed.current += Math.min(delta, 1 / 30)
    const t = Math.min(1, Math.max(0, (elapsed.current * 1000) / animation.durationMs))
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    group.current.quaternion.setFromAxisAngle(new Vector3(...VERTEX_POS[move.vertex]), moveAngle(move) * eased)
    if (t < 1) invalidate()
  })

  const cap = useMemo(() => (move ? cut(VERTICES.indexOf(move.vertex), move.tip ? 6 : 3) : null), [move?.vertex, move?.tip])
  const piece = (i: number) => (
    <group key={i}>
      <mesh geometry={PIECES[i].base}>
        <meshLambertMaterial color={BODY_HEX} side={DoubleSide} />
      </mesh>
      <mesh geometry={PIECES[i].sticker}>
        <meshLambertMaterial color={raw[i] === '?' ? unset : COLOR_INFO[raw[i] as Color].hex} />
      </mesh>
    </group>
  )
  const inside = cap && (
    <mesh geometry={cap}>
      <meshLambertMaterial color={BODY_HEX} side={DoubleSide} />
    </mesh>
  )
  const ids = STICKERS.map((_, i) => i)
  return (
    <>
      {move && reducedMotion() && <Arrow move={move} color={ink} />}
      {ids.filter((i) => !move || !inLayer(i, move)).map(piece)}
      {inside}
      <group ref={group}>
        {ids.filter((i) => move && inLayer(i, move)).map(piece)}
        {inside}
      </group>
    </>
  )
}

export default function View3D({ raw, dark, animation }: { raw: Raw; dark: boolean; animation?: Animation }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  return (
    <div className="relative h-full w-full">
      <Canvas flat frameloop="demand" camera={{ position: [6.2, 2.6, 5.6], fov: 34 }} className="cursor-grab active:cursor-grabbing" role="img" aria-label="Tampilan 3D Pyraminx">
        <FitToWidth />
        <ambientLight intensity={2.6} />
        <directionalLight position={[4, 8, 6]} intensity={0.7} />
        <Puzzle raw={raw} unset={dark ? '#3d3d39' : '#b9b9b2'} ink={dark ? '#f0f0ec' : '#171715'} animation={animation} />
        <OrbitControls ref={controls} enablePan={false} enableZoom={false} />
      </Canvas>
      <Button className="absolute bottom-2 left-3 max-sm:!h-8 max-sm:!px-2 max-sm:!text-xs sm:bottom-3 sm:left-4" onClick={() => controls.current?.reset()}>
        Reset sudut pandang
      </Button>
    </div>
  )
}
