import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RIG, smooth } from './rig'
import { SwapVessel, type Pose } from './SwapVessel'
import { Lighting } from './Lighting'
import { FontGate } from './FontGate'
import { AdaptiveQuality } from './perf'
import { Burst } from './Burst'
import { Pour } from './Pour'
import { useStore } from '../store/useStore'

const POSES = {
  desktop: {
    hero: { x: 0.06, y: -0.01, s: 0.64, rx: 0.1, ry: 0, rz: -0.1 },
    spec: { x: 0.2, y: -0.04, s: 0.58, rx: 0.16, ry: 0, rz: 0.07 },
    burst: { x: 0.17, y: -0.03, s: 0.5, rx: 0.14, ry: 0, rz: -0.06 },
    pour: { x: 0.25, y: 0.13, s: 0.42, rx: 0.1, ry: 0, rz: 0 },
  },
  mobile: {
    hero: { x: 0, y: -0.05, s: 0.36, rx: 0.1, ry: 0, rz: -0.08 },
    spec: { x: 0, y: -0.17, s: 0.36, rx: 0.12, ry: 0, rz: 0.05 },
    burst: { x: 0, y: -0.15, s: 0.32, rx: 0.12, ry: 0, rz: -0.04 },
    pour: { x: 0.2, y: 0.02, s: 0.28, rx: 0.1, ry: 0, rz: 0 },
  },
}

const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  s: a.s + (b.s - a.s) * t,
  rx: a.rx + (b.rx - a.rx) * t,
  ry: a.ry + (b.ry - a.ry) * t,
  rz: a.rz + (b.rz - a.rz) * t,
})

/*
 * Pour layout on desktop-type screens: the glass must sit right of the copy
 * column, and the bottle may only run a little past the right edge. On
 * narrower windows the whole pour shrinks and slides right to fit.
 * Measurements of the 1440x900 layout, in viewport heights at full size:
 * glass half-width .095, glass centre to bottle centre .362, bottle centre
 * to its right edge .23.
 */
let pourCache = { key: '', x: 0.25, y: 0.13, k: 1 }
function pourFit() {
  const w = window.innerWidth
  const h = window.innerHeight
  const copy = document.querySelector('.pour .stage-copy')
  const right = copy ? copy.getBoundingClientRect().right : w * 0.42
  const key = `${w}x${h}x${Math.round(right)}`
  if (pourCache.key === key) return pourCache
  const gap = 28
  const k = Math.max(0.5, Math.min(1, (w - right - gap) / (0.66 * h)))
  // glass centre: at least clear of the copy
  const glassMin = right + gap + 0.095 * h * k
  const glassDefault = w * 0.75 - 0.362 * h // where the full-size layout puts it
  const glassX = Math.max(glassMin, glassDefault)
  const bottleX = glassX + 0.362 * h * k
  pourCache = {
    key,
    x: (bottleX - w / 2) / w,
    // keep the glass on the same floor, the bottle just above its rim
    y: -0.36 + 0.49 * k,
    k,
  }
  return pourCache
}

function getPose(): Pose {
  const P = RIG.isMobile ? POSES.mobile : POSES.desktop
  let p = mixPose(P.hero, P.spec, smooth(0, 1, RIG.story))
  p = mixPose(p, P.burst, smooth(0, 1, RIG.burstIn))
  let pour = P.pour
  if (!RIG.isMobile) {
    const f = pourFit()
    RIG.pourK = f.k
    pour = { ...pour, x: f.x, y: f.y, s: pour.s * f.k }
  } else RIG.pourK = 1
  p = mixPose(p, pour, smooth(0, 1, RIG.pourIn))
  // tip over to pour, then stand back up
  const tip = smooth(0.0, 0.12, RIG.pour) * (1 - smooth(0.86, 0.98, RIG.pour))
  p.rz += tip * (RIG.isMobile ? 1.95 : 2.0)
  p.rx -= tip * 0.1
  const e = smooth(0, 1, RIG.exit)
  p.y += e * 1.25
  p.rz += e * 0.6
  return p
}

function target() {
  if (RIG.story < 0.5) return RIG.heroId
  if (RIG.pourIn > 0.5) return RIG.pourId
  if (RIG.burstIn > 0.5) return RIG.burstId
  return RIG.zoneId
}

/** Sleeps the render loop when the vessel has left the screen. */
function Sleeper({ wrap }: { wrap: React.RefObject<HTMLDivElement | null> }) {
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => {
    let asleep = false
    const check = () => {
      const gone = RIG.exit >= 0.999
      if (gone !== asleep) {
        asleep = gone
        setFrameloop(gone ? 'never' : 'always')
        if (wrap.current) wrap.current.style.visibility = gone ? 'hidden' : 'visible'
      }
    }
    const id = window.setInterval(check, 150)
    window.addEventListener('scroll', check, { passive: true })
    return () => {
      window.clearInterval(id)
      window.removeEventListener('scroll', check)
    }
  }, [setFrameloop, wrap])
  return null
}

export default function HomeScene() {
  const wrap = useRef<HTMLDivElement>(null)
  const setGl = useStore((s) => s.setGl)
  const mobile = RIG.isMobile

  useEffect(() => () => setGl(false), [setGl])

  return createPortal(
    <div ref={wrap} className="scene3d" aria-hidden>
      <Canvas
        eventSource={document.getElementById('root')!}
        eventPrefix="client"
        dpr={[1, mobile ? 1.6 : 2]}
        camera={{ position: [0, 0.3, 10], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
        }}
      >
        <Lighting />
        <FontGate>
          <SwapVessel
            getTarget={target}
            getPose={getPose}
            liveliness={() => (1 - 0.6 * RIG.story) * (1 - 0.85 * smooth(0, 1, RIG.pourIn)) * (1 - RIG.exit)}
            getFill={() => (RIG.pourIn > 0.5 ? 1 - 0.8 * smooth(0.1, 0.86, RIG.pour) : 1)}
            getOpen={() => (RIG.pourIn > 0.5 ? smooth(0.0, 0.07, RIG.pour) * (1 - smooth(0.9, 0.98, RIG.pour)) : 0)}
            track
            mobile={mobile}
            onReady={() => setGl(true)}
          />
          <Burst mobile={mobile} />
          <Pour mobile={mobile} />
        </FontGate>
        <AdaptiveQuality max={mobile ? 1.6 : 2} />
        <Sleeper wrap={wrap} />
      </Canvas>
    </div>,
    document.body,
  )
}
