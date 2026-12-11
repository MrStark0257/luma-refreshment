import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Vessel3D } from './Vessel3D'
import { Lighting } from './Lighting'
import { loadLabelFonts } from './labels'
import { findProduct } from '../store/useStore'
import { nextShot, putShot, useShotQueue } from '../lib/shots'

/*
 * Hidden "photo studio": renders one product at a time into a small
 * off-screen canvas and saves it as an image. Sleeps when the queue is empty.
 */

const W = 450
const H = 600
const FOV = 18
const box = new THREE.Box3()
const size = new THREE.Vector3()
const center = new THREE.Vector3()

function Shooter({ id, onDone }: { id: string; onDone: () => void }) {
  const product = useMemo(() => findProduct(id), [id])
  const group = useRef<THREE.Group>(null)
  const frames = useRef(0)
  const done = useRef(false)
  const anim = useRef({ fill: 1 }).current
  const { camera, gl, scene } = useThree()

  useEffect(() => {
    frames.current = 0
    done.current = false
    if (!product) {
      putShot(id, null)
      onDone()
    }
  }, [id, product, onDone])

  // priority 1: this callback renders the frame itself
  useFrame(() => {
    const g = group.current
    if (g && frames.current === 1) {
      // frame the product: fit its bounds in the 3:4 picture
      box.setFromObject(g)
      box.getSize(size)
      box.getCenter(center)
      const need = Math.max(size.y, size.x * (H / W)) * 1.04
      const dist = need / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
      camera.position.set(center.x, center.y + dist * 0.05, center.z + dist)
      camera.lookAt(center)
      camera.updateProjectionMatrix()
    }
    gl.render(scene, camera)
    frames.current++
    if (!done.current && frames.current >= 8) {
      done.current = true
      gl.domElement.toBlob(
        (b) => {
          putShot(id, b)
          onDone()
        },
        'image/webp',
        0.9,
      )
    }
  }, 1)

  if (!product) return null
  return (
    <group ref={group} rotation={[0.05, -0.32, 0.02]}>
      <Vessel3D key={id} product={product} anim={anim} mobile />
    </group>
  )
}

function idle(fn: () => void) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 400 })
  else setTimeout(fn, 60)
}

export default function ShotStudio() {
  const pending = useShotQueue()
  const [fonts, setFonts] = useState(false)
  const [id, setId] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    const t = setTimeout(() => live && setFonts(true), 2500)
    loadLabelFonts().then(() => live && setFonts(true))
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [])

  // pick up the next job when idle
  useEffect(() => {
    if (fonts && !id && pending > 0) setId(nextShot() ?? null)
  }, [fonts, id, pending])

  // pause between photos so the page stays smooth
  const onDone = useMemo(() => () => idle(() => setId(null)), [])

  return (
    <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, width: W, height: H, pointerEvents: 'none' }}>
      <Canvas
        frameloop={id ? 'always' : 'never'}
        dpr={Math.min(2, window.devicePixelRatio || 1)}
        camera={{ position: [0, 0, 12], fov: FOV }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
        }}
      >
        <Lighting />
        {id && <Shooter id={id} onDone={onDone} />}
      </Canvas>
    </div>
  )
}
