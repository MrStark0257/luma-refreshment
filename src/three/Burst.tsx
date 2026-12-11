import { useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { productById } from '../data/catalog'
import type { Garnish } from '../data/types'
import { OUT, RIG, clamp01, smooth } from './rig'
import { Ingredient } from './ingredients'
import { VIEW } from '../lib/smoothScroll'

const easeOutBack = (x: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

interface Piece {
  kind: Garnish
  orbit: boolean
  a0: number
  r: number
  h: number
  size: number
  speed: number
  delay: number
  spin: THREE.Vector3
  rise: number
  y0: number
  z: number
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** Shared state the DOM gauge reads (wind strength). */
export const WIND = { value: 1 }

/**
 * The drink's ingredients burst out of the vessel: a tight orbit hugging it
 * and a wider storm drifting upward. Scroll speed is the wind.
 */
export function Burst({ mobile }: { mobile: boolean }) {
  const [id, setId] = useState(RIG.burstId)
  const product = productById[id]
  const refs = useRef<(THREE.Group | null)[]>([])
  const wind = useRef({ v: 1, phase: 0, spin: 0, burst: 0 })
  const viewport = useThree((s) => s.viewport)

  const pieces = useMemo<Piece[]>(() => {
    if (!product) return []
    const r = rng(id.length * 97 + 11)
    const kinds = product.garnish
    const nOrbit = mobile ? 6 : 9
    const nStorm = mobile ? 7 : 16
    const list: Piece[] = []
    for (let i = 0; i < nOrbit + nStorm; i++) {
      const orbit = i < nOrbit
      list.push({
        kind: kinds[i % kinds.length],
        orbit,
        a0: (i / (orbit ? nOrbit : nStorm)) * Math.PI * 2 + r() * 0.5,
        r: orbit ? 0.95 + r() * 0.6 : 0.35 + r() * 0.75,
        h: orbit ? (r() - 0.5) * 1.6 : 0,
        size: orbit ? 0.36 + r() * 0.16 : 0.26 + r() * 0.2,
        speed: 0.6 + r() * 0.6,
        delay: orbit ? (i / nOrbit) * 0.35 : 0.25 + r() * 0.4,
        spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2.4),
        rise: 0.12 + r() * 0.2,
        y0: r(),
        z: (r() - 0.5) * 3,
      })
    }
    return list
  }, [id, product, mobile])

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    if (RIG.burstId !== id) setId(RIG.burstId)
    const t = state.clock.elapsedTime
    const present = smooth(0, 1, RIG.burstIn) * (1 - smooth(0, 0.55, RIG.pourIn))

    // wind from scroll speed: a gentle, capped boost that eases in and out
    const target = 1 + Math.min(0.9, Math.abs(VIEW.vel) / 40)
    const w = wind.current
    w.v += (target - w.v) * (1 - Math.exp(-(target > w.v ? 2.2 : 1.1) * dt))
    w.phase += w.v * dt * 0.45
    // rotation is integrated, so a change in wind never makes pieces jump
    w.spin += w.v * dt
    // scroll progress, smoothed so fast scrolling can't whip the orbit around
    w.burst += (RIG.burst - w.burst) * (1 - Math.exp(-3 * dt))
    WIND.value = w.v

    const halfW = viewport.width / 2
    const halfH = viewport.height / 2
    const S = OUT.scale // world units per vessel-local unit (half the vessel height)

    pieces.forEach((p, i) => {
      const g = refs.current[i]
      if (!g) return
      const appear = clamp01(RIG.burstIn * 1.5 - p.delay)
      const k = appear > 0 ? easeOutBack(appear) * present : 0
      g.visible = k > 0.01
      if (!g.visible) return
      if (p.orbit) {
        const a = p.a0 + w.phase * p.speed + w.burst * Math.PI * 0.8
        const rad = S * p.r * (0.25 + 0.75 * k)
        g.position.set(OUT.center.x + Math.cos(a) * rad, OUT.center.y + p.h * S * k, OUT.center.z + Math.sin(a) * rad * 0.9)
        g.scale.setScalar(S * p.size * k)
      } else {
        const storm = k * smooth(0.05, 0.4, w.burst + RIG.burstIn * 0.2)
        const a = p.a0 + w.phase * p.speed * 0.5
        const span = halfH * 2.4
        const y = ((((p.y0 + w.phase * p.rise) % 1) + 1) % 1) * span - span / 2
        const edge = Math.min(1, (span / 2 - Math.abs(y)) / (span * 0.12)) // shrink near the wrap
        // desktop: keep the storm off the copy column on the left
        const u = (Math.cos(a) * p.r * 1.4 + 1) / 2
        const x = mobile ? (u * 2 - 1) * halfW : (-0.08 + 1.12 * Math.min(1, Math.max(0, u))) * halfW
        g.position.set(x, y, Math.max(-4, Math.min(2.2, Math.sin(a) * 3 + p.z)))
        g.scale.setScalar(S * p.size * storm * Math.max(0, edge))
        g.visible = storm > 0.01
      }
      g.rotation.set(p.spin.x * w.spin * 0.5, p.spin.y * w.spin * 0.5, p.spin.z * t * 0.3)
    })
  })

  return (
    <group>
      {pieces.map((p, i) => (
        <Ingredient key={`${id}-${i}`} kind={p.kind} ref={(el: THREE.Group | null) => (refs.current[i] = el)} visible={false} />
      ))}
    </group>
  )
}
