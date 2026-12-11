import * as THREE from 'three'

/*
 * Detail parts for the vessels: can ends, ring-pull, ribbed caps.
 * All geometries are cached; dimensions are in vessel units (2 tall).
 */

const cache = new Map<string, THREE.BufferGeometry>()
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key)
  if (!g) {
    g = make()
    cache.set(key, g)
  }
  return g
}

/** Can top: shoulder, neck, double-seam rim, countersink and lid panel. */
export function canTopProfile(R: number): [number, number][] {
  const k = R / 0.58
  const pts: [number, number][] = [
    [0.58, 0.78],
    [0.579, 0.81],
    [0.574, 0.84],
    [0.562, 0.868],
    [0.542, 0.896],
    [0.517, 0.922],
    [0.497, 0.944],
    [0.487, 0.958],
    [0.484, 0.968],
    // double seam
    [0.489, 0.976],
    [0.497, 0.986],
    [0.498, 0.997],
    [0.492, 1.006],
    [0.481, 1.008],
    [0.472, 1.0],
    // inner wall down into the countersink
    [0.468, 0.982],
    [0.464, 0.958],
    [0.455, 0.949],
    [0.443, 0.952],
    [0.436, 0.962],
    // lid panel with a shallow step
    [0.33, 0.964],
    [0.3, 0.968],
    [0.001, 0.968],
  ]
  return pts.map(([r, y]) => [Math.max(0.001, r * k), y])
}

/** Can bottom: tapered heel and a domed base. */
export function canBottomProfile(R: number): [number, number][] {
  const k = R / 0.58
  const pts: [number, number][] = [
    [0.001, -0.93],
    [0.18, -0.935],
    [0.3, -0.955],
    [0.37, -0.98],
    [0.41, -0.997],
    [0.44, -1.0],
    [0.47, -0.997],
    [0.51, -0.98],
    [0.545, -0.95],
    [0.567, -0.915],
    [0.578, -0.885],
    [0.58, -0.86],
  ]
  return pts.map(([r, y]) => [Math.max(0.001, r * k), y])
}

/** Ring-pull tab lying flat, rivet at the origin, pointing toward -z. */
export function pullTabGeometry(R: number) {
  return cached(`tab:${R.toFixed(3)}`, () => {
    const k = R / 0.58
    const s = new THREE.Shape()
    const w = 0.085
    s.moveTo(-w, -0.06)
    s.lineTo(-w, 0.17)
    s.absarc(0, 0.17, w, Math.PI, 0, true)
    s.lineTo(w, -0.06)
    s.absarc(0, -0.06, w, 0, Math.PI, true)
    // finger hole
    const hole = new THREE.Path()
    hole.absellipse(0, 0.155, 0.052, 0.06, 0, Math.PI * 2, false, 0)
    s.holes.push(hole)
    // rivet slot
    const slot = new THREE.Path()
    slot.absarc(0, -0.03, 0.022, 0, Math.PI * 2, false)
    s.holes.push(slot)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 })
    g.rotateX(-Math.PI / 2)
    // y now points up; the shape's +y is now -z
    g.scale(k, 1, k)
    return g
  })
}

/** The scored opening on the lid: a thin raised teardrop outline. */
export function scoreGeometry(R: number) {
  return cached(`score:${R.toFixed(3)}`, () => {
    const k = R / 0.58
    const outline = (sc: number) => {
      const s = new THREE.Shape()
      s.moveTo(0, -0.11 * sc)
      s.bezierCurveTo(0.13 * sc, -0.1 * sc, 0.15 * sc, 0.1 * sc, 0, 0.13 * sc)
      s.bezierCurveTo(-0.15 * sc, 0.1 * sc, -0.13 * sc, -0.1 * sc, 0, -0.11 * sc)
      return s
    }
    const s = outline(1)
    const inner = outline(0.88)
    s.holes.push(new THREE.Path(inner.getPoints(24)))
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 24 })
    g.rotateX(-Math.PI / 2)
    g.scale(k, 1, k)
    return g
  })
}

/** Open cylinder with vertical ribs (bottle caps, jar lids). */
export function ribbedCylinder(r: number, h: number, ribs: number, depth: number, seg = 192) {
  return cached(`ribbed:${r}:${h}:${ribs}:${depth}:${seg}`, () => {
    const g = new THREE.CylinderGeometry(r, r, h, seg, 1, true)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const a = Math.atan2(z, x)
      // rounded ribs: flat tops, soft valleys
      const wave = Math.cos(a * ribs)
      const bump = Math.sign(wave) * Math.pow(Math.abs(wave), 0.4)
      const rr = r + depth * (bump * 0.5 + 0.5)
      p.setX(i, Math.cos(a) * rr)
      p.setZ(i, Math.sin(a) * rr)
    }
    g.computeVertexNormals()
    return g
  })
}
