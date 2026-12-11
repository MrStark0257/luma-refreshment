import { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { SwapVessel } from './SwapVessel'
import { Lighting } from './Lighting'
import { FontGate } from './FontGate'
import { AdaptiveQuality, useVisibleFrameloop } from './perf'

interface Drag {
  angle: number
  vel: number
  tilt: number
  down: boolean
  lastX: number
  lastY: number
  lastT: number
}

/** Rotates its children from the shared drag state, with momentum. */
function Spinner({ drag, children }: { drag: Drag; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    if (!drag.down) {
      drag.angle += drag.vel * dt
      drag.vel *= Math.exp(-2.6 * dt) // friction
      drag.tilt *= Math.exp(-4 * dt) // tilt springs back
    }
    if (g.current) {
      g.current.rotation.y += (drag.angle - g.current.rotation.y) * (1 - Math.exp(-14 * dt))
      g.current.rotation.x += (drag.tilt - g.current.rotation.x) * (1 - Math.exp(-10 * dt))
    }
  })
  return <group ref={g}>{children}</group>
}

/**
 * Product-page viewer: its own small canvas inside the visual panel.
 * Drag (mouse or touch) to spin the drink; it coasts to a stop.
 */
export default function ProductViewer({ productId, mobile, onReady }: { productId: string; mobile: boolean; onReady: () => void }) {
  const idRef = useRef(productId)
  const box = useRef<HTMLDivElement>(null)
  const frameloop = useVisibleFrameloop(box)
  const drag = useRef<Drag>({ angle: 0, vel: 0, tilt: 0, down: false, lastX: 0, lastY: 0, lastT: 0 }).current
  useEffect(() => {
    idRef.current = productId
  }, [productId])

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.down = true
    drag.lastX = e.clientX
    drag.lastY = e.clientY
    drag.lastT = performance.now()
    drag.vel = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.down) return
    const now = performance.now()
    const dx = e.clientX - drag.lastX
    const dy = e.clientY - drag.lastY
    const dts = Math.max(1, now - drag.lastT) / 1000
    const k = 0.011
    drag.angle += dx * k
    drag.vel = (dx * k) / dts
    drag.tilt = Math.max(-0.3, Math.min(0.3, drag.tilt + dy * 0.004))
    drag.lastX = e.clientX
    drag.lastY = e.clientY
    drag.lastT = now
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.down = false
    if (performance.now() - drag.lastT > 80) drag.vel = 0 // held still before release
    drag.vel = Math.max(-14, Math.min(14, drag.vel))
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  return (
    <div ref={box} className="pdp-canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <Canvas
        frameloop={frameloop}
        dpr={[1, mobile ? 1.6 : 2]}
        camera={{ position: [0, 0.4, 10], fov: 28 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
        }}
      >
        <AdaptiveQuality max={mobile ? 1.6 : 2} />
        <Lighting />
        <Spinner drag={drag}>
          <FontGate>
            <SwapVessel
              getTarget={() => idRef.current}
              getPose={() => ({ x: 0, y: -0.03, s: 0.64, rx: 0.06, ry: 0, rz: -0.04 })}
              liveliness={() => (drag.down ? 0 : 0.5)}
              mobile={mobile}
              onReady={onReady}
            />
          </FontGate>
        </Spinner>
        <ContactShadows position={[0, -1.75, 0]} opacity={0.35} scale={6} blur={2.6} far={3} resolution={256} frames={1} />
      </Canvas>
    </div>
  )
}
