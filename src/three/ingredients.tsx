import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import type { Garnish } from '../data/types'

/*
 * Small procedural 3D ingredients. Every piece is about 1 unit across;
 * callers scale them. Geometries, textures and materials are shared.
 */

type Kind =
  | { k: 'citrus'; rind: string; flesh: string; pith: string; seeds?: boolean }
  | { k: 'leaf'; color: string }
  | { k: 'sphere'; color: string; rough?: number; squash?: number }
  | { k: 'strawberry' }
  | { k: 'chunk'; color: string }
  | { k: 'ice' }
  | { k: 'bean' }
  | { k: 'flower'; color: string }
  | { k: 'bolt' }

export const KIND: Record<Garnish, Kind> = {
  lemon: { k: 'citrus', rind: '#f2c40c', flesh: '#ffe55c', pith: '#fff8d6' },
  lime: { k: 'citrus', rind: '#3f9e22', flesh: '#b6e65a', pith: '#effad6' },
  orange: { k: 'citrus', rind: '#ff8200', flesh: '#ffa93a', pith: '#fff1dc' },
  grapefruit: { k: 'citrus', rind: '#ff7a58', flesh: '#ff8f86', pith: '#fff0ea' },
  yuzu: { k: 'citrus', rind: '#e6c21c', flesh: '#fff08a', pith: '#fffbe2' },
  cucumber: { k: 'citrus', rind: '#2a8a35', flesh: '#c9efae', pith: '#e8fbd8', seeds: true },
  banana: { k: 'citrus', rind: '#f6d64a', flesh: '#fff4c8', pith: '#fff9e4', seeds: true },
  mint: { k: 'leaf', color: '#2fb36a' },
  leaf: { k: 'leaf', color: '#43a85a' },
  berry: { k: 'sphere', color: '#3b3fa8', rough: 0.35 },
  cherry: { k: 'sphere', color: '#c8102e', rough: 0.2 },
  peach: { k: 'sphere', color: '#ffa07a', rough: 0.7 },
  strawberry: { k: 'strawberry' },
  mango: { k: 'chunk', color: '#ffad1a' },
  pineapple: { k: 'chunk', color: '#ffd23a' },
  ginger: { k: 'chunk', color: '#e2b56c' },
  ice: { k: 'ice' },
  coffee: { k: 'bean' },
  hibiscus: { k: 'flower', color: '#ff3f7f' },
  bolt: { k: 'bolt' },
}

/* ---------------- shared geometry ---------------- */
const G: Record<string, THREE.BufferGeometry> = {}
function geo(name: string, make: () => THREE.BufferGeometry) {
  return (G[name] ??= make())
}

const leafGeo = () =>
  geo('leaf', () => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.5)
    s.bezierCurveTo(0.34, -0.3, 0.34, 0.25, 0, 0.5)
    s.bezierCurveTo(-0.34, 0.25, -0.34, -0.3, 0, -0.5)
    const g = new THREE.ShapeGeometry(s, 16)
    // curl it a little so it catches light
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      p.setZ(i, x * x * 0.9 + y * y * 0.15)
    }
    g.computeVertexNormals()
    return g
  })

const diskGeo = () => geo('disk', () => new THREE.CylinderGeometry(0.5, 0.5, 0.1, 40))
const sphereGeo = () => geo('sphere', () => new THREE.SphereGeometry(0.5, 24, 16))
const beanGeo = () =>
  geo('bean', () => {
    const g = new THREE.SphereGeometry(0.5, 24, 16)
    g.scale(0.62, 0.9, 0.48)
    return g
  })
const berryCone = () =>
  geo('strawberry', () => {
    const pts: THREE.Vector2[] = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const r = Math.sin(Math.pow(t, 0.8) * Math.PI) * 0.42 * (0.55 + 0.45 * t)
      pts.push(new THREE.Vector2(Math.max(0.001, r), -0.5 + t * 0.95))
    }
    return new THREE.LatheGeometry(pts, 28)
  })
const boltGeo = () =>
  geo('bolt', () => {
    const s = new THREE.Shape()
    s.moveTo(0.1, 0.5)
    s.lineTo(-0.3, -0.05)
    s.lineTo(-0.02, -0.05)
    s.lineTo(-0.12, -0.5)
    s.lineTo(0.32, 0.1)
    s.lineTo(0.04, 0.1)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
    g.center()
    return g
  })

/* ---------------- citrus face texture ---------------- */
const texCache = new Map<string, THREE.CanvasTexture>()
function citrusTexture(rind: string, flesh: string, pith: string, seeds?: boolean) {
  const key = rind + flesh + pith + seeds
  let t = texCache.get(key)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const C = 128
  x.fillStyle = rind
  x.beginPath()
  x.arc(C, C, 128, 0, Math.PI * 2)
  x.fill()
  x.fillStyle = pith
  x.beginPath()
  x.arc(C, C, 112, 0, Math.PI * 2)
  x.fill()
  x.fillStyle = flesh
  x.beginPath()
  x.arc(C, C, 102, 0, Math.PI * 2)
  x.fill()
  if (seeds) {
    x.fillStyle = pith
    x.beginPath()
    x.arc(C, C, 52, 0, Math.PI * 2)
    x.fill()
    x.fillStyle = flesh
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      x.beginPath()
      x.ellipse(C + Math.cos(a) * 34, C + Math.sin(a) * 34, 5, 10, a, 0, Math.PI * 2)
      x.fill()
    }
  } else {
    x.strokeStyle = pith
    x.lineWidth = 6
    x.lineCap = 'round'
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      x.beginPath()
      x.moveTo(C, C)
      x.lineTo(C + Math.cos(a) * 100, C + Math.sin(a) * 100)
      x.stroke()
    }
    // juicy vesicles
    x.globalAlpha = 0.25
    x.fillStyle = '#ffffff'
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 20 + Math.random() * 78
      x.beginPath()
      x.ellipse(C + Math.cos(a) * r, C + Math.sin(a) * r, 1.5, 4, a, 0, Math.PI * 2)
      x.fill()
    }
    x.globalAlpha = 1
  }
  x.fillStyle = pith
  x.beginPath()
  x.arc(C, C, 8, 0, Math.PI * 2)
  x.fill()
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  texCache.set(key, t)
  return t
}

/* ---------------- materials (cached) ---------------- */
const M = new Map<string, THREE.Material | THREE.Material[]>()
function mat<T extends THREE.Material | THREE.Material[]>(key: string, make: () => T): T {
  let m = M.get(key)
  if (!m) {
    m = make()
    M.set(key, m)
  }
  return m as T
}

/** One ingredient piece, about 1 unit across. */
export function Ingredient({ kind, ...rest }: { kind: Garnish } & ThreeElements['group']) {
  const def = KIND[kind]
  const node = useMemo(() => {
    switch (def.k) {
      case 'citrus': {
        const face = mat(`citrus-face-${kind}`, () => new THREE.MeshPhysicalMaterial({ map: citrusTexture(def.rind, def.flesh, def.pith, def.seeds), roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }))
        const side = mat(`citrus-side-${kind}`, () => new THREE.MeshStandardMaterial({ color: def.rind, roughness: 0.55 }))
        return <mesh geometry={diskGeo()} material={[side, face, face]} rotation={[Math.PI / 2, 0, 0]} />
      }
      case 'leaf':
        return <mesh geometry={leafGeo()} material={mat(`leaf-${def.color}`, () => new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.45, side: THREE.DoubleSide }))} />
      case 'sphere':
        return <mesh geometry={sphereGeo()} scale={[0.8, 0.8, 0.8]} material={mat(`sph-${def.color}`, () => new THREE.MeshPhysicalMaterial({ color: def.color, roughness: def.rough ?? 0.4, clearcoat: 0.5 }))} />
      case 'strawberry':
        return (
          <group>
            <mesh geometry={berryCone()} rotation={[Math.PI, 0, 0]} material={mat('straw', () => new THREE.MeshPhysicalMaterial({ color: '#e8283c', roughness: 0.3, clearcoat: 0.8 }))} />
            <mesh geometry={leafGeo()} position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.6} material={mat('leaf-#2fa84a', () => new THREE.MeshStandardMaterial({ color: '#2fa84a', side: THREE.DoubleSide }))} />
          </group>
        )
      case 'chunk':
        return (
          <RoundedBox args={[0.7, 0.62, 0.66]} radius={0.12} smoothness={3}>
            <meshPhysicalMaterial color={def.color} roughness={0.35} clearcoat={0.7} />
          </RoundedBox>
        )
      case 'ice':
        return (
          <RoundedBox args={[0.8, 0.8, 0.8]} radius={0.14} smoothness={3}>
            <meshPhysicalMaterial color="#ffffff" roughness={0.08} transparent opacity={0.5} clearcoat={1} envMapIntensity={2.5} depthWrite={false} />
          </RoundedBox>
        )
      case 'bean':
        return <mesh geometry={beanGeo()} material={mat('bean', () => new THREE.MeshPhysicalMaterial({ color: '#5a3320', roughness: 0.4, clearcoat: 0.6 }))} />
      case 'flower':
        return (
          <group>
            {Array.from({ length: 5 }, (_, i) => (
              <mesh
                key={i}
                geometry={leafGeo()}
                rotation={[0, 0, (i / 5) * Math.PI * 2]}
                position={[Math.sin((i / 5) * Math.PI * 2) * -0.25, Math.cos((i / 5) * Math.PI * 2) * 0.25, 0]}
                scale={0.62}
                material={mat(`petal-${def.color}`, () => new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, side: THREE.DoubleSide }))}
              />
            ))}
            <mesh geometry={sphereGeo()} scale={0.2} material={mat('flower-c', () => new THREE.MeshStandardMaterial({ color: '#ffd34d' }))} />
          </group>
        )
      case 'bolt':
        return <mesh geometry={boltGeo()} material={mat('bolt', () => new THREE.MeshStandardMaterial({ color: '#d9ff3d', emissive: '#7aa300', emissiveIntensity: 0.4, roughness: 0.3 }))} />
    }
  }, [def, kind])
  return <group {...rest}>{node}</group>
}
