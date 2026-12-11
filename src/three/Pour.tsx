import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { productById } from '../data/catalog'
import type { Product } from '../data/types'
import { Vessel3D, type VesselAnim } from './Vessel3D'
import { PROFILES } from './profiles'
import { OUT, RIG, damp, smooth } from './rig'

/** Shared with the DOM meter: 0..1 of the receiving glass. */
export const POUR = { glass: 0 }

/* ------------------------------------------------------------------ */
/* Stream: a unit cylinder bent along a quadratic curve in the shader. */
/* ------------------------------------------------------------------ */
const streamVert = /* glsl */ `
  uniform vec3 uP0; uniform vec3 uP1; uniform vec3 uP2;
  uniform float uR; uniform float uTime;
  varying float vT; varying vec3 vN;
  void main() {
    float t = 0.5 - position.y;
    vec3 b = mix(mix(uP0, uP1, t), mix(uP1, uP2, t), t);
    float neck = 1.0 - 0.5 * smoothstep(0.0, 0.35, t);
    float ripple = 1.0 + 0.14 * sin(t * 46.0 - uTime * 28.0) + 0.06 * sin(t * 13.0 + uTime * 9.0);
    vec3 n = normalize(vec3(position.x, 0.0, position.z));
    vec3 p = b + n * uR * neck * ripple;
    vT = t;
    vN = normalize(mat3(viewMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`
const streamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uHead; uniform float uTail; uniform float uTime;
  varying float vT; varying vec3 vN;
  void main() {
    if (vT > uHead || vT < uTail) discard;
    float facing = clamp(vN.z, 0.0, 1.0);
    vec3 c = uColor * (0.62 + 0.45 * facing);
    // bright specular line down one side, and flowing streaks
    c += vec3(1.0) * smoothstep(0.82, 0.97, 1.0 - abs(vN.x + 0.45)) * 0.55;
    c += vec3(1.0) * smoothstep(0.86, 1.0, sin(vT * 70.0 - uTime * 32.0 + vN.x * 4.0)) * 0.18;
    float rim = pow(1.0 - facing, 2.0);
    gl_FragColor = vec4(c + rim * 0.15, 0.9 - rim * 0.25);
    #include <colorspace_fragment>
  }
`

function useStreamMaterial() {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: streamVert,
        fragmentShader: streamFrag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uP0: { value: new THREE.Vector3() },
          uP1: { value: new THREE.Vector3() },
          uP2: { value: new THREE.Vector3() },
          uR: { value: 0.05 },
          uTime: { value: 0 },
          uColor: { value: new THREE.Color() },
          uHead: { value: 0 },
          uTail: { value: 0 },
        },
      }),
    [],
  )
  useEffect(() => () => m.dispose(), [m])
  return m
}

/* ------------------------------------------------------------------ */
const DROPS = 22

/**
 * The pour stage: the main vessel (SwapVessel) tips over; this component
 * draws the falling stream, the glass that catches it, and the splash.
 */
export function Pour({ mobile }: { mobile: boolean }) {
  const viewport = useThree((s) => s.viewport)
  const glassG = useRef<THREE.Group>(null)
  const stream = useRef<THREE.Mesh>(null)
  const drops = useRef<THREE.InstancedMesh>(null)
  const anim = useRef<VesselAnim>({ fill: 0 }).current
  const mat = useStreamMaterial()
  const st = useRef({ x: 0, init: false, spawn: 0 })
  const streamGeo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 14, 48, true), [])
  const dropGeo = useMemo(() => new THREE.SphereGeometry(1, 10, 8), [])
  const dropMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.15, transparent: true, opacity: 0.9 }), [])
  const sim = useMemo(() => Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 0 })), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(
    () => () => {
      streamGeo.dispose()
      dropGeo.dispose()
      dropMat.dispose()
    },
    [streamGeo, dropGeo, dropMat],
  )

  // the glass: a plain version of the poured drink
  const [id, setId] = useState(RIG.pourId)
  const src = productById[id]
  const glassProduct = useMemo<Product>(() => ({ ...src, id: `${src.id}-glass`, vessel: 'glass', fizz: src.fizz * 0.6, garnish: [] }), [src])
  const prof = PROFILES.glass
  const bottom = prof.inner![0][1] + 0.02

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime
    if (RIG.pourId !== id) setId(RIG.pourId)
    const g = glassG.current
    if (!g) return
    const s = st.current
    const P = RIG.pour
    const present = smooth(0.35, 1, RIG.pourIn)
    g.visible = present > 0.01 && RIG.exit < 0.999
    if (stream.current) stream.current.visible = false
    if (drops.current) drops.current.visible = g.visible
    if (!g.visible) {
      POUR.glass = 0
      return
    }

    // ---- glass pose: sits under the lip once the vessel has tipped ----
    const S = OUT.scale
    const k = mobile ? 1 : RIG.pourK
    const GS = ((mobile ? 0.26 : 0.34 * k) * viewport.height) / 2
    // glass stands on the same floor whatever its size
    const baseY = mobile ? -viewport.height * 0.2 : -viewport.height * (0.36 - 0.17 * k)
    // under the lip while pouring; beside the bottle before and after
    const wantX =
      P > 0.04 && P < 0.85
        ? OUT.lip.x - S * 0.22
        : mobile && P >= 0.85
          ? s.x // phones: stay put, the bottle stands up beside it
          : OUT.center.x - S * 1.45
    if (!s.init) {
      s.x = wantX
      s.init = true
    }
    if (!Number.isFinite(s.x)) s.x = wantX
    s.x = damp(s.x, wantX, 3.2, dt)
    // leaving: rise with the page (the exit trigger spans 70% of the viewport)
    const lift = RIG.exit * viewport.height * 0.7
    g.position.set(s.x, baseY - (1 - present) * viewport.height * 0.6 + lift, 0.4)
    g.scale.setScalar(GS)
    g.rotation.set(0.12, Math.sin(t * 0.4) * 0.15, 0)

    // ---- fill ----
    anim.fill = smooth(0.13, 0.86, P) * 0.92
    POUR.glass = anim.fill

    // ---- stream ----
    const head = smooth(0.08, 0.15, P)
    const tail = smooth(0.84, 0.92, P)
    const on = head > 0.001 && tail < 0.999
    const st2 = stream.current
    if (st2 && on) {
      st2.visible = true
      const u = mat.uniforms
      const surfY = g.position.y + (bottom + (prof.fill - bottom) * Math.max(0.05, anim.fill)) * GS
      u.uP0.value.copy(OUT.lip)
      u.uP1.value.set(OUT.lip.x - S * 0.24, OUT.lip.y - S * 0.08, OUT.lip.z + 0.2)
      u.uP2.value.set(g.position.x, surfY, g.position.z)
      u.uR.value = S * (mobile ? 0.06 : 0.05)
      u.uTime.value = t
      u.uHead.value = head
      u.uTail.value = tail
      u.uColor.value.set(OUT.liquid)
    }

    // ---- splash droplets at the landing point ----
    const im = drops.current
    if (im) {
      dropMat.color.set(OUT.liquid)
      const landing = mat.uniforms.uP2.value
      const pouring = on && head > 0.99
      s.spawn += pouring ? dt * 38 : 0
      for (let i = 0; i < DROPS; i++) {
        const d = sim[i]
        if (d.life <= 0 && s.spawn >= 1) {
          s.spawn -= 1
          const a = Math.random() * Math.PI * 2
          const sp = (0.6 + Math.random() * 1.1) * GS
          d.p.copy(landing)
          d.v.set(Math.cos(a) * sp * 0.9, (1.4 + Math.random() * 1.4) * GS, Math.sin(a) * sp * 0.6)
          d.life = 0.35 + Math.random() * 0.3
          d.s = GS * (0.025 + Math.random() * 0.035)
        }
        if (d.life > 0) {
          d.life -= dt
          d.v.y -= 9 * GS * dt
          d.p.addScaledVector(d.v, dt)
        }
        dummy.position.copy(d.p)
        dummy.scale.setScalar(d.life > 0 ? d.s * Math.min(1, d.life * 6) : 0)
        dummy.updateMatrix()
        im.setMatrixAt(i, dummy.matrix)
      }
      s.spawn = Math.min(s.spawn, 3)
      im.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <group ref={glassG} visible={false}>
        <Vessel3D key={glassProduct.id} product={glassProduct} anim={anim} mobile={mobile} />
      </group>
      <mesh ref={stream} geometry={streamGeo} material={mat} frustumCulled={false} visible={false} renderOrder={9} />
      <instancedMesh ref={drops} args={[dropGeo, dropMat, DROPS]} frustumCulled={false} visible={false} />
    </>
  )
}
