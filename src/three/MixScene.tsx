import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { Garnish, Product } from '../data/types'
import { Vessel3D, type VesselAnim } from './Vessel3D'
import { Ingredient } from './ingredients'
import { Lighting } from './Lighting'
import { FontGate } from './FontGate'
import { AdaptiveQuality, useVisibleFrameloop } from './perf'
import { PROFILES, innerRadiusAt } from './profiles'
import { damp } from './rig'

interface Props {
  product: Product
  flavours: Garnish[]
  ice: number
  /** bumps whenever the base changes: the glass tops up */
  pourKey: number
  mobile: boolean
  onReady: () => void
}

const bounce = (x: number) => {
  const n1 = 7.5625
  const d1 = 2.75
  if (x < 1 / d1) return n1 * x * x
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375
  return n1 * (x -= 2.625 / d1) * x + 0.984375
}

/** The glass, its fill, and the flavour pieces that drop in. */
function MixGlass({ product, flavours, ice, pourKey, mobile, onReady, drag }: Props & { drag: Drag }) {
  const prof = PROFILES[product.vessel]
  const g = useRef<THREE.Group>(null)
  const anim = useRef<VesselAnim>({ fill: 0 }).current
  const pieceRefs = useRef<(THREE.Group | null)[]>([])
  const st = useRef({ ready: false, bump: 0, spawn: new Map<string, number>(), lastPour: pourKey, vessel: product.vessel })
  const clock = useRef(0)

  // vessel change: pour from empty
  if (st.current.vessel !== product.vessel) {
    st.current.vessel = product.vessel
    anim.fill = 0
    st.current.spawn.clear()
  }

  const pieces = useMemo(
    () =>
      flavours.flatMap((f, k) =>
        [0, 1].map((j) => ({
          key: `${f}-${j}`,
          kind: f,
          a: k * 2.1 + j * Math.PI + 0.4,
          rr: j ? 0.55 : 0.3,
          s: f === 'mint' || f === 'leaf' ? 0.3 : 0.25,
          delay: j * 0.18,
        })),
      ),
    [flavours],
  )

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    clock.current = state.clock.elapsedTime
    const t = clock.current
    const s = st.current
    if (!s.ready) {
      s.ready = true
      onReady()
    }
    if (s.lastPour !== pourKey) {
      s.lastPour = pourKey
      anim.fill = Math.min(anim.fill, 0.45)
    }
    anim.fill = damp(anim.fill, 1, anim.fill < 0.2 ? 1.6 : 2.4, dt)

    // drag spin with momentum, plus a slow idle turn
    if (!drag.down) {
      drag.angle += (drag.vel + 0.18) * dt
      drag.vel *= Math.exp(-2.6 * dt)
    }
    s.bump = damp(s.bump, 0, 5, dt)
    if (g.current) {
      g.current.rotation.y = damp(g.current.rotation.y, drag.angle, 12, dt)
      g.current.rotation.x = 0.08
      g.current.position.y = (mobile ? -0.02 : -0.2) - s.bump * 0.06 + Math.sin(t * 0.9) * 0.02
    }

    // pieces drop in, bounce on the surface, then bob
    const bottom = prof.inner![0][1] + 0.02
    const surf = bottom + (prof.fill - bottom) * anim.fill
    pieces.forEach((p, i) => {
      const o = pieceRefs.current[i]
      if (!o) return
      if (!s.spawn.has(p.key)) s.spawn.set(p.key, t + p.delay)
      const age = t - s.spawn.get(p.key)!
      const e = age < 0 ? 0 : bounce(Math.min(1, age / 0.9))
      if (age > 0.25 && age < 0.25 + dt * 1.5) s.bump = 1
      const r = innerRadiusAt(prof, surf) * p.rr
      const top = 2.4
      o.visible = age >= 0 && anim.fill > 0.15
      o.position.set(Math.cos(p.a + t * 0.12) * r, top + (surf + 0.035 - top) * e + Math.sin(t * 1.4 + p.a) * 0.015, Math.sin(p.a + t * 0.12) * r)
      o.rotation.set(Math.sin(t * 0.7 + p.a) * 0.4 + (1 - e) * 4, p.a + t * 0.2, 0.3)
      o.scale.setScalar(p.s)
    })
  })

  const scale = mobile ? 1.0 : 1.0
  return (
    <group ref={g} scale={scale}>
      <Vessel3D key={product.vessel} product={product} anim={anim} mobile={mobile} ice={ice} />
      {pieces.map((p, i) => (
        <Ingredient key={p.key} kind={p.kind} ref={(el: THREE.Group | null) => (pieceRefs.current[i] = el)} visible={false} />
      ))}
    </group>
  )
}

interface Drag {
  angle: number
  vel: number
  down: boolean
  lastX: number
  lastT: number
}

export default function MixScene(props: Props) {
  const drag = useRef<Drag>({ angle: 0, vel: 0, down: false, lastX: 0, lastT: 0 }).current
  const wrap = useRef<HTMLDivElement>(null)
  const frameloop = useVisibleFrameloop(wrap)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const down = (e: PointerEvent) => {
      drag.down = true
      drag.lastX = e.clientX
      drag.lastT = performance.now()
      drag.vel = 0
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag.down) return
      const now = performance.now()
      const dx = e.clientX - drag.lastX
      drag.angle += dx * 0.011
      drag.vel = (dx * 0.011) / Math.max(0.001, (now - drag.lastT) / 1000)
      drag.lastX = e.clientX
      drag.lastT = now
    }
    const up = () => {
      drag.down = false
      if (performance.now() - drag.lastT > 80) drag.vel = 0
      drag.vel = Math.max(-12, Math.min(12, drag.vel))
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [drag])

  return (
    <div ref={wrap} className="lab-canvas">
      <Canvas
        frameloop={frameloop}
        dpr={[1, props.mobile ? 1.6 : 2]}
        camera={{ position: [0, 0.5, 10], fov: 26 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
        }}
      >
        <AdaptiveQuality max={props.mobile ? 1.6 : 2} />
        <Lighting />
        <FontGate>
          <MixGlass {...props} drag={drag} />
        </FontGate>
        <ContactShadows position={[0, props.mobile ? -1.2 : -1.22, 0]} opacity={0.3} scale={6} blur={2.6} far={3} resolution={256} />
      </Canvas>
    </div>
  )
}
