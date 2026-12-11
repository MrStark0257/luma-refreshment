import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { Product } from '../data/types'
import { PROFILES, innerRadiusAt, lathe } from './profiles'
import { labelTexture } from './labels'
import { bubbleGeometry, createBubbleMaterial, createGlassMaterial, createLiquidMaterial, createMetalMaterial } from './materials'
import { pullTabGeometry, ribbedCylinder, scoreGeometry } from './parts'
import { Ingredient } from './ingredients'
import { luminance, mix } from '../lib/color'
import { damp } from './rig'

/** Shared, mutable animation state a parent can drive every frame. */
export interface VesselAnim {
  /** 0..1 liquid amount (1 = resting fill) */
  fill: number
  /** 0..1 how far the cap is off (bottles being poured) */
  open?: number
}

interface Props {
  product: Product
  anim: VesselAnim
  mobile?: boolean
  /** override the profile's ice-cube count */
  ice?: number
}

const CITRUS_RIM = new Set(['lemon', 'lime', 'orange', 'grapefruit', 'yuzu', 'cucumber'])

const tmp = new THREE.Vector3()
const tmp2 = new THREE.Vector3()

export function Vessel3D({ product, anim, mobile = false, ice: iceCount }: Props) {
  const prof = PROFILES[product.vessel]
  const seg = mobile ? 48 : 72
  const c = product.colors
  const group = useRef<THREE.Group>(null)
  const liquid = useRef<THREE.Mesh>(null)
  const bubbles = useRef<THREE.Points>(null)
  const ice = useRef<THREE.Group>(null)
  const capRef = useRef<THREE.Group>(null)
  const motion = useRef({ prev: new THREE.Vector3(), wob: new THREE.Vector2(), wobV: new THREE.Vector2(), init: false })

  // ---------- materials (per product, disposed on change) ----------
  const mats = useMemo(() => {
    const light = luminance(c.liquid) > 0.72
    const liquidMat = createLiquidMaterial()
    liquidMat.uniforms.uTop.value.set(c.liquid)
    liquidMat.uniforms.uBottom.value.set(mix(c.liquid, c.deep, light ? 0.18 : 0.5))
    liquidMat.uniforms.uSurface.value.set(mix(c.liquid, '#ffffff', 0.55))
    if (light) {
      // water-like drinks: see-through liquid
      liquidMat.transparent = true
      liquidMat.uniforms.uOpacity.value = 0.5
      liquidMat.depthWrite = false
    }
    // clean, clear glass (no condensation: it read as noise)
    const glass = createGlassMaterial('#ffffff', product.vessel === 'cup' ? 0.08 : 0.025)
    const thick = createGlassMaterial('#ffffff', 0.2)
    const metal = createMetalMaterial()
    const bubble = createBubbleMaterial()
    const plastic = new THREE.MeshPhysicalMaterial({ color: c.deep, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15 })
    const tab = createMetalMaterial(mix(c.accent, '#d9dee4', 0.55))
    return { liquidMat, glass, thick, metal, bubble, plastic, tab }
  }, [c.liquid, c.deep, product.vessel])
  const isCoffeeCup = product.vessel === 'cup' && product.category === 'cold-coffee'
  const rimFruit = product.garnish.find((g) => CITRUS_RIM.has(g))
  const rimGarnish = (product.vessel === 'glass' || product.vessel === 'coupe') && !!rimFruit

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose())
    },
    [mats],
  )

  // ---------- label ----------
  const label = useMemo(() => {
    if (prof.opaque) {
      const b = prof.body!
      const tex = labelTexture(product, 'can', (Math.PI * 2 * b.r) / (b.y1 - b.y0), mobile)
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        metalness: 0.45,
        roughness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.15,
      })
    }
    if (isCoffeeCup) {
      const r0 = outerRadiusAt(prof.outer, SLEEVE.y0)
      const r1 = outerRadiusAt(prof.outer, SLEEVE.y1)
      const aspect = (Math.PI * (r0 + r1)) / (SLEEVE.y1 - SLEEVE.y0)
      return new THREE.MeshPhysicalMaterial({ map: labelTexture(product, 'sleeve', aspect, mobile), roughness: 0.85, side: THREE.FrontSide })
    }
    if (!prof.label) return null
    const L = prof.label
    const rMid = outerRadiusAt(prof.outer, (L.y0 + L.y1) / 2)
    const aspect = (rMid * L.arc) / (L.y1 - L.y0)
    const tex = labelTexture(product, 'band', aspect, mobile)
    return new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.4, side: THREE.FrontSide })
  }, [product, prof, mobile, isCoffeeCup])

  useEffect(() => () => label?.dispose(), [label])

  const bubbleGeo = useMemo(() => (product.fizz > 0 && !prof.opaque ? bubbleGeometry(Math.round(18 + product.fizz * (mobile ? 30 : 60))) : null), [product.fizz, prof.opaque, mobile])
  useEffect(() => () => bubbleGeo?.dispose(), [bubbleGeo])

  // ---------- geometry ----------
  const geos = useMemo(() => {
    const g: Record<string, THREE.BufferGeometry> = {}
    if (prof.opaque && prof.body) {
      const b = prof.body
      g.body = new THREE.CylinderGeometry(b.r, b.r, b.y1 - b.y0, seg, 1, true, Math.PI, Math.PI * 2)
      g.body.translate(0, (b.y0 + b.y1) / 2, 0)
      g.bottom = lathe(`${product.vessel}-bottom`, prof.bottom!, seg)
      g.top = lathe(`${product.vessel}-top`, prof.top!, seg)
    } else {
      g.outer = lathe(`${product.vessel}-outer`, prof.outer, seg)
      g.inner = lathe(`${product.vessel}-inner`, prof.inner!, seg)
      if (isCoffeeCup) {
        const r0 = outerRadiusAt(prof.outer, SLEEVE.y0) + 0.014
        const r1 = outerRadiusAt(prof.outer, SLEEVE.y1) + 0.014
        g.label = new THREE.CylinderGeometry(r1, r0, SLEEVE.y1 - SLEEVE.y0, 64, 1, true, Math.PI, Math.PI * 2)
        g.label.translate(0, (SLEEVE.y0 + SLEEVE.y1) / 2, 0)
      } else if (prof.label) {
        const L = prof.label
        const r0 = outerRadiusAt(prof.outer, L.y0) + 0.008
        const r1 = outerRadiusAt(prof.outer, L.y1) + 0.008
        g.label = new THREE.CylinderGeometry(r1, r0, L.y1 - L.y0, 48, 1, true, Math.PI - L.arc / 2 + Math.PI, L.arc)
        g.label.translate(0, (L.y0 + L.y1) / 2, 0)
      }
      if (prof.dome) g.dome = lathe(`${product.vessel}-dome`, prof.dome, seg)
      if (prof.foot) g.foot = lathe(`${product.vessel}-foot`, prof.foot, seg)
    }
    return g
  }, [prof, product.vessel, seg, isCoffeeCup])

  useEffect(
    () => () => {
      geos.body?.dispose()
      geos.label?.dispose()
    },
    [geos],
  )

  const nIce = iceCount ?? prof.ice
  const iceSpots = useMemo(() => {
    if (!nIce || prof.opaque) return []
    const y = prof.fill
    const r = innerRadiusAt(prof, y) * 0.45
    return Array.from({ length: nIce }, (_, i) => {
      const a = (i / nIce) * Math.PI * 2 + 0.6
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, rot: i * 1.3, s: Math.max(0.12, 0.2 - i * 0.02), ph: i * 1.7 }
    })
  }, [prof, nIce])

  // ---------- per-frame: liquid level, wobble, bubbles, ice ----------
  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime
    if (capRef.current) {
      // the cap comes off for pouring
      const o = anim.open ?? 0
      capRef.current.visible = o < 0.98
      capRef.current.position.y = o * 0.45
      capRef.current.rotation.z = o * 0.6
    }
    if (prof.opaque || !group.current || !liquid.current) return
    const bottom = prof.inner![0][1] + 0.02
    const fillLocal = bottom + (prof.fill - bottom) * Math.max(0, Math.min(1, anim.fill))

    group.current.updateWorldMatrix(true, false)
    const center = tmp.set(0, fillLocal, 0).applyMatrix4(group.current.matrixWorld)
    const scale = tmp2.setFromMatrixScale(group.current.matrixWorld).y
    const u = mats.liquidMat.uniforms

    // wobble: a damped spring kicked by the vessel's motion
    const m = motion.current
    if (!m.init) {
      m.prev.copy(center)
      m.init = true
    }
    const vx = (center.x - m.prev.x) / Math.max(dt, 1e-3)
    const vy = (center.y - m.prev.y) / Math.max(dt, 1e-3)
    m.prev.copy(center)
    const kick = Math.max(-1.5, Math.min(1.5, vx * 0.12))
    const kickZ = Math.max(-1.5, Math.min(1.5, vy * 0.06))
    m.wobV.x += (-m.wob.x * 60 - m.wobV.x * 4.5) * dt - kick * dt * 6
    m.wobV.y += (-m.wob.y * 60 - m.wobV.y * 4.5) * dt - kickZ * dt * 6
    m.wob.x += m.wobV.x * dt
    m.wob.y += m.wobV.y * dt
    m.wob.x = Math.max(-0.35, Math.min(0.35, m.wob.x))
    m.wob.y = Math.max(-0.35, Math.min(0.35, m.wob.y))

    u.uCenter.value.copy(center)
    u.uLevel.value = center.y
    u.uWobble.value.set(m.wob.x, m.wob.y)
    u.uTime.value = t
    u.uHeight.value = scale * 2
    liquid.current.visible = anim.fill > 0.01

    if (bubbles.current) {
      const bu = mats.bubble.uniforms
      bu.uTime.value = t
      bu.uY0.value = prof.bubbleY0
      bu.uY1.value = fillLocal - 0.02
      bu.uR.value = prof.bubbleR * 0.8
      bu.uSpeed.value = 0.22 + product.fizz * 0.2
      bu.uSize.value = mobile ? 0.07 : 0.06
      bubbles.current.visible = anim.fill > 0.3
    }
    if (ice.current) {
      ice.current.visible = anim.fill > 0.35
      ice.current.children.forEach((cube, i) => {
        const s = iceSpots[i]
        cube.position.y = damp(cube.position.y, fillLocal - 0.06 + Math.sin(t * 1.3 + s.ph) * 0.015, 6, dt)
        cube.rotation.y = s.rot + Math.sin(t * 0.5 + s.ph) * 0.2
      })
    }
  })

  // ---------- render ----------
  if (prof.opaque) {
    return (
      <group ref={group}>
        <mesh geometry={geos.body} material={label!} castShadow />
        <mesh geometry={geos.bottom} material={mats.metal} />
        <mesh geometry={geos.top} material={mats.metal} />
        {/* lid: scored opening, rivet and ring-pull */}
        <mesh geometry={scoreGeometry(prof.body!.r)} position={[0, lidY(prof), 0.19 * (prof.body!.r / 0.58)]} material={mats.metal} />
        <mesh position={[0, lidY(prof) + 0.008, 0]} material={mats.metal}>
          <cylinderGeometry args={[0.022 * (prof.body!.r / 0.58), 0.026 * (prof.body!.r / 0.58), 0.016, 16]} />
        </mesh>
        <mesh geometry={pullTabGeometry(prof.body!.r)} position={[0, lidY(prof) + 0.006, 0.03 * (prof.body!.r / 0.58)]} rotation={[0.03, 0, 0]} material={mats.tab} />
      </group>
    )
  }

  return (
    <group ref={group}>
      <mesh ref={liquid} geometry={geos.inner} material={mats.liquidMat} renderOrder={1} />
      {bubbleGeo && <points ref={bubbles} geometry={bubbleGeo} material={mats.bubble} renderOrder={2} frustumCulled={false} />}
      {iceSpots.length > 0 && (
        <group ref={ice}>
          {iceSpots.map((s, i) => (
            <RoundedBox key={i} args={[s.s, s.s, s.s]} radius={0.035} smoothness={2} position={[s.x, prof.fill, s.z]} renderOrder={3}>
              <meshPhysicalMaterial color="#ffffff" roughness={0.12} transparent opacity={0.45} clearcoat={1} envMapIntensity={2} depthWrite={false} />
            </RoundedBox>
          ))}
        </group>
      )}
      {geos.label && label && <mesh geometry={geos.label} material={label} renderOrder={4} />}
      {prof.cap && (
        <group ref={capRef}>
          {/* ribbed screw cap with a rounded crown */}
          <mesh geometry={ribbedCylinder(prof.cap.r, prof.cap.y1 - prof.cap.y0 - 0.02, 36, 0.01)} position={[0, (prof.cap.y0 + prof.cap.y1) / 2 - 0.01, 0]} material={mats.plastic} />
          <mesh geometry={lathe('cap-crown', capCrown(prof.cap.r, prof.cap.y1), 48)} material={mats.plastic} />
          {/* tamper ring and the glass bead under it */}
          <mesh position={[0, prof.cap.y0 - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.plastic}>
            <torusGeometry args={[prof.cap.r - 0.004, 0.014, 10, 48]} />
          </mesh>
          <mesh position={[0, prof.cap.y0 - 0.065, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.thick} renderOrder={5}>
            <torusGeometry args={[prof.cap.r - 0.012, 0.018, 10, 48]} />
          </mesh>
        </group>
      )}
      {prof.lidBand && (
        <group>
          <mesh geometry={ribbedCylinder(prof.lidBand.r, prof.lidBand.y1 - prof.lidBand.y0 - 0.012, 90, 0.006)} position={[0, (prof.lidBand.y0 + prof.lidBand.y1) / 2 - 0.006, 0]} material={mats.metal} />
          <mesh geometry={lathe('jar-lid', capCrown(prof.lidBand.r + 0.004, prof.lidBand.y1), 64)} material={mats.metal} />
          {/* shoulder bead in the glass */}
          <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.thick} renderOrder={5}>
            <torusGeometry args={[0.528, 0.014, 10, 64]} />
          </mesh>
        </group>
      )}
      {prof.straw && (
        <mesh position={[prof.straw.x, (prof.straw.y0 + prof.straw.y1) / 2, -0.05]} rotation={[0, 0, prof.straw.tilt]}>
          <cylinderGeometry args={[prof.straw.r, prof.straw.r, prof.straw.y1 - prof.straw.y0, 20]} />
          <meshStandardMaterial color={c.accent} roughness={0.3} />
        </mesh>
      )}
      {prof.stem && (
        <mesh position={[0, (prof.stem.y0 + prof.stem.y1) / 2, 0]} material={mats.glass} renderOrder={5}>
          <cylinderGeometry args={[prof.stem.r, prof.stem.r * 1.2, prof.stem.y1 - prof.stem.y0, 20]} />
        </mesh>
      )}
      {geos.foot && <mesh geometry={geos.foot} material={mats.glass} renderOrder={5} />}
      <mesh geometry={geos.outer} material={mats.glass} renderOrder={6} />
      {geos.dome && <mesh geometry={geos.dome} material={mats.glass} renderOrder={7} />}
      {/* heavy base on tumblers */}
      {product.vessel === 'glass' && (
        <mesh position={[0, -0.93, 0]} material={mats.thick} renderOrder={5}>
          <cylinderGeometry args={[0.425, 0.4, 0.13, 48]} />
        </mesh>
      )}
      {/* rolled rim on plastic cups */}
      {product.vessel === 'cup' && (
        <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.thick} renderOrder={8}>
          <torusGeometry args={[0.515, 0.022, 10, 64]} />
        </mesh>
      )}
      {/* a citrus wheel slotted on the rim */}
      {rimGarnish && (
        <Ingredient
          kind={rimFruit!}
          position={rimSpot(prof)}
          rotation={[0, -0.55, 0.12]}
          scale={product.vessel === 'coupe' ? 0.5 : 0.46}
        />
      )}
      {/* rim */}
      {(product.vessel === 'glass' || product.vessel === 'coupe') && (
        <mesh position={[0, prof.outer[prof.outer.length - 1][1], 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glass} renderOrder={8}>
          <torusGeometry args={[prof.outer[prof.outer.length - 1][0], 0.012, 8, 64]} />
        </mesh>
      )}
    </group>
  )
}

/** Kraft sleeve band on coffee cups (local y). */
const SLEEVE = { y0: -0.52, y1: 0.12 }

/** y of a can's lid panel. */
function lidY(p: { top?: [number, number][] }) {
  const t = p.top!
  return t[t.length - 1][1]
}

/** Rounded crown for caps and lids, sitting on the rib band. */
function capCrown(r: number, top: number): [number, number][] {
  return [
    [r + 0.002, top - 0.03],
    [r, top - 0.012],
    [r * 0.94, top - 0.002],
    [r * 0.82, top],
    [0.001, top],
  ]
}

/** Where the rim garnish sits: on the rim, toward the front right. */
function rimSpot(p: { outer: [number, number][] }): [number, number, number] {
  const [r, y] = p.outer[p.outer.length - 1]
  const a = 0.55
  return [Math.cos(a) * r, y - 0.02, Math.sin(a) * r]
}

function outerRadiusAt(pts: [number, number][], y: number) {
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1]
    const [r1, y1] = pts[i]
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0)
  }
  return pts[pts.length - 1][0]
}
