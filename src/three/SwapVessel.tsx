import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type * as THREE from 'three'
import { productById } from '../data/catalog'
import { Vessel3D, type VesselAnim } from './Vessel3D'
import { OUT, damp, smooth } from './rig'
import { PROFILES } from './profiles'

export interface Pose {
  /** fraction of viewport width from centre */
  x: number
  /** fraction of viewport height from centre */
  y: number
  /** vessel height as a fraction of viewport height */
  s: number
  rx: number
  ry: number
  rz: number
}

interface Props {
  /** returns the product id to show; read every frame */
  getTarget: () => string
  /** returns the pose to damp toward; read every frame */
  getPose: (t: number) => Pose
  /** idle sway + pointer parallax amount (0..1) */
  liveliness?: () => number
  /** extra multiplier for the liquid level (0..1), read every frame */
  getFill?: () => number
  /** 0..1: cap off (pouring) */
  getOpen?: () => number
  /** write centre / scale / lip world positions to OUT */
  track?: boolean
  mobile?: boolean
  onReady?: () => void
}

const SWAP = 1.15 // seconds

/**
 * Shows one product's vessel. When the target product changes it plays a
 * swap: the liquid drains, the vessel spins and dips, the shape changes at
 * the midpoint, then the new drink pours back in.
 */
export function SwapVessel({ getTarget, getPose, liveliness = () => 1, getFill, getOpen, track, mobile, onReady }: Props) {
  const [shown, setShown] = useState(getTarget)
  const anim = useRef<VesselAnim>({ fill: 0 }).current
  const holder = useRef<THREE.Group>(null)
  const st = useRef({ to: shown, t0: -10, intro: 0, spin: 0, ready: false, cur: null as null | Pose })
  const viewport = useThree((s) => s.viewport)
  const pointer = useThree((s) => s.pointer)

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime
    const s = st.current
    const g = holder.current
    if (!g) return

    if (!s.ready) {
      s.ready = true
      onReady?.()
    }

    // ----- swap state machine -----
    const target = getTarget()
    if (target !== s.to) {
      // start a new swap unless one is already past its midpoint toward a different product
      const p = (t - s.t0) / SWAP
      if (p >= 1 || p < 0) s.t0 = t
      else if (p > 0.45) s.t0 = t - 0.2 * SWAP // re-drain quickly
      s.to = target
    }
    const p = Math.min(1, Math.max(0, (t - s.t0) / SWAP))
    const swapping = p < 1
    if (swapping && p >= 0.45 && shown !== s.to) setShown(s.to)

    // intro pour on first show
    s.intro = Math.min(1, s.intro + dt / 1.6)
    const introE = 1 - Math.pow(1 - s.intro, 3)

    // fill: drain to 0 by 40%, refill from 55% to 100%
    let fill = 1
    if (swapping) fill = p < 0.45 ? 1 - smooth(0, 0.4, p) : smooth(0.55, 1, p)
    anim.fill = Math.min(fill, smooth(0.25, 1, s.intro)) * (getFill ? getFill() : 1)
    anim.open = getOpen ? getOpen() : 0

    // spin + dip during swap
    const bump = swapping ? Math.sin(Math.PI * p) : 0
    const spinE = swapping ? smooth(0, 1, p) : 1
    const spinTarget = swapping ? spinE * Math.PI * 2 : 0
    const spin = swapping ? spinTarget : 0

    // ----- pose -----
    const target3 = getPose(t)
    if (!s.cur) s.cur = { ...target3 }
    const c = s.cur
    const k = 6
    c.x = damp(c.x, target3.x, k, dt)
    c.y = damp(c.y, target3.y, k, dt)
    c.s = damp(c.s, target3.s, k, dt)
    c.rx = damp(c.rx, target3.rx, k, dt)
    c.ry = damp(c.ry, target3.ry, k, dt)
    c.rz = damp(c.rz, target3.rz, k, dt)

    const live = liveliness()
    const px = pointer.x * live
    const py = pointer.y * live
    const sway = Math.sin(t * 0.6) * 0.35 * live

    g.position.set(
      c.x * viewport.width + px * 0.12,
      c.y * viewport.height + py * 0.06 + Math.sin(t * 0.9) * 0.04 * live - (1 - introE) * viewport.height * 0.8,
      0,
    )
    const sc = ((c.s * viewport.height) / 2) * (1 - 0.28 * bump)
    g.scale.setScalar(Math.max(0.0001, sc))
    g.rotation.set(c.rx - py * 0.12, c.ry + sway + px * 0.3 + spin + (1 - introE) * -2.4, c.rz + bump * 0.25)

    if (track) {
      g.updateWorldMatrix(true, false)
      OUT.center.setFromMatrixPosition(g.matrixWorld)
      OUT.scale = sc
      const shp = PROFILES[productById[shown]?.vessel ?? 'can']
      OUT.lip.set(-shp.lipR, shp.lipY, 0).applyMatrix4(g.matrixWorld)
      OUT.liquid = productById[shown]?.colors.liquid ?? '#ffffff'
    }
  })

  const product = productById[shown]
  if (!product) return null
  return (
    <group ref={holder}>
      <Vessel3D key={product.id} product={product} anim={anim} mobile={mobile} />
    </group>
  )
}
