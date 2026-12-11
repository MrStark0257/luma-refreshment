import * as THREE from 'three'
import type { Vessel } from '../data/types'
import { canBottomProfile, canTopProfile } from './parts'

/*
 * Every vessel is 2 units tall (y = -1 .. 1), built from lathe profiles.
 * `outer` is the visible shell. `inner` is the liquid volume (closed at
 * the bottom, open at the top; the open top is shaded as the surface).
 * `fill` is the resting liquid level (local y).
 */
export interface Profile {
  opaque: boolean
  outer: [number, number][]
  inner?: [number, number][]
  fill: number
  /** opaque cans: body cylinder */
  body?: { r: number; y0: number; y1: number }
  bottom?: [number, number][]
  top?: [number, number][]
  /** printed label band on clear vessels */
  label?: { r: number; y0: number; y1: number; arc: number }
  cap?: { r: number; y0: number; y1: number }
  lidBand?: { r: number; y0: number; y1: number }
  dome?: [number, number][]
  straw?: { x: number; tilt: number; y0: number; y1: number; r: number }
  stem?: { r: number; y0: number; y1: number }
  foot?: [number, number][]
  ice: number
  /** pour lip (local): x = -lipR, y = lipY when tipped toward -x */
  lipR: number
  lipY: number
  /** liquid radius at the surface, for bubbles */
  bubbleR: number
  bubbleY0: number
}

/** Smooth coupe bowl: a softened half-ellipse, sampled finely. */
function coupeBowl(): [number, number][] {
  const pts: [number, number][] = [[0.001, 0.08]]
  const n = 18
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const r = 0.66 * Math.pow(Math.sin((t * Math.PI) / 2), 0.75)
    const y = 0.08 + 0.7 * (1 - Math.cos((t * Math.PI) / 2)) ** 0.9
    pts.push([r, y])
  }
  return pts
}

/**
 * Round every corner of a profile with a small curve (a quadratic Bezier
 * fillet), so shoulders, necks and bases read as smooth curves instead of
 * straight pieces. Straight runs stay straight and the ends are kept, so
 * the shape never bulges past its original outline.
 */
function smooth(pts: [number, number][], k = 0.5, steps = 8): [number, number][] {
  if (pts.length < 3) return pts
  const out: [number, number][] = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const [cx, cy] = pts[i + 1]
    const la = Math.hypot(ax - bx, ay - by)
    const lc = Math.hypot(cx - bx, cy - by)
    // at most half of each neighbouring piece, so two curves never overlap
    const d = Math.min(la * k, lc * k, 0.12)
    if (d <= 1e-4) {
      out.push(pts[i])
      continue
    }
    const p0: [number, number] = [bx + ((ax - bx) / la) * d, by + ((ay - by) / la) * d]
    const p1: [number, number] = [bx + ((cx - bx) / lc) * d, by + ((cy - by) / lc) * d]
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const u = 1 - t
      out.push([u * u * p0[0] + 2 * u * t * bx + t * t * p1[0], u * u * p0[1] + 2 * u * t * by + t * t * p1[1]])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

const scaleR = (pts: [number, number][], k: number, dy = 0): [number, number][] =>
  pts.map(([r, y]) => [Math.max(0.001, r * k), y + dy])

export const PROFILES: Record<Vessel, Profile> = {
  can: {
    opaque: true,
    lipR: 0.3,
    lipY: 0.99,
    outer: [],
    fill: 0.7,
    body: { r: 0.58, y0: -0.86, y1: 0.78 },
    bottom: canBottomProfile(0.58),
    top: canTopProfile(0.58),
    ice: 0,
    bubbleR: 0,
    bubbleY0: 0,
  },
  slim: {
    opaque: true,
    lipR: 0.22,
    lipY: 0.99,
    outer: [],
    fill: 0.7,
    body: { r: 0.4, y0: -0.88, y1: 0.8 },
    bottom: canBottomProfile(0.4).map(([r, y]) => [r, y < -0.86 ? y : -0.88 + (y + 0.86)] as [number, number]),
    top: canTopProfile(0.4).map(([r, y]) => [r, y + 0.02] as [number, number]),
    ice: 0,
    bubbleR: 0,
    bubbleY0: 0,
  },
  bottle: {
    opaque: false,
    lipR: 0.12,
    lipY: 1.0,
    outer: [
      [0.001, -1],
      [0.46, -1],
      [0.52, -0.97],
      [0.54, -0.9],
      [0.54, 0.3],
      [0.5, 0.44],
      [0.36, 0.58],
      [0.24, 0.68],
      [0.2, 0.76],
      [0.2, 0.9],
    ],
    fill: 0.5,
    label: { r: 0.548, y0: -0.6, y1: 0.12, arc: 2.5 },
    cap: { r: 0.215, y0: 0.86, y1: 1.0 },
    ice: 0,
    bubbleR: 0.4,
    bubbleY0: -0.9,
  },
  glass: {
    opaque: false,
    lipR: 0.5,
    lipY: 1.0,
    outer: [
      [0.001, -1],
      [0.4, -1],
      [0.43, -0.98],
      [0.44, -0.92],
      [0.5, 1.0],
    ],
    fill: 0.62,
    ice: 3,
    bubbleR: 0.33,
    bubbleY0: -0.8,
  },
  cup: {
    opaque: false,
    lipR: 0.3,
    lipY: 0.99,
    outer: [
      [0.001, -1],
      [0.35, -1],
      [0.375, -0.97],
      [0.5, 0.7],
    ],
    fill: 0.5,
    label: { r: 0.0, y0: -0.55, y1: 0.1, arc: 1.9 },
    dome: [
      [0.53, 0.7],
      [0.535, 0.75],
      [0.5, 0.78],
      [0.42, 0.88],
      [0.28, 0.96],
      [0.12, 0.99],
      [0.001, 0.995],
    ],
    straw: { x: 0.12, tilt: -0.16, y0: -0.6, y1: 1.55, r: 0.045 },
    ice: 3,
    bubbleR: 0.3,
    bubbleY0: -0.85,
  },
  jar: {
    opaque: false,
    lipR: 0.45,
    lipY: 0.84,
    outer: [
      [0.001, -1],
      [0.44, -1],
      [0.51, -0.96],
      [0.53, -0.86],
      [0.53, 0.52],
      [0.48, 0.62],
      [0.45, 0.68],
      [0.45, 0.72],
    ],
    fill: 0.4,
    label: { r: 0.536, y0: -0.6, y1: 0.12, arc: 2.1 },
    lidBand: { r: 0.47, y0: 0.66, y1: 0.84 },
    straw: { x: -0.12, tilt: 0.18, y0: -0.6, y1: 1.5, r: 0.045 },
    ice: 3,
    bubbleR: 0.38,
    bubbleY0: -0.85,
  },
  coupe: {
    opaque: false,
    lipR: 0.66,
    lipY: 0.78,
    outer: coupeBowl(),
    fill: 0.62,
    stem: { r: 0.035, y0: -0.92, y1: 0.1 },
    foot: [
      [0.001, -1],
      [0.4, -1],
      [0.42, -0.985],
      [0.38, -0.965],
      [0.1, -0.93],
      [0.036, -0.9],
    ],
    ice: 0,
    bubbleR: 0.35,
    bubbleY0: 0.12,
  },
}

// round the corners of every clear vessel (before the liquid volumes are derived)
for (const key of ['bottle', 'glass', 'cup', 'jar'] as const) PROFILES[key].outer = smooth(PROFILES[key].outer)
PROFILES.cup.dome = smooth(PROFILES.cup.dome!)
PROFILES.coupe.foot = smooth(PROFILES.coupe.foot!)

// liquid volumes: the shell pulled in a little
PROFILES.bottle.inner = scaleR(PROFILES.bottle.outer, 0.93, 0.03)
PROFILES.glass.inner = scaleR(PROFILES.glass.outer, 0.9, 0.08)
PROFILES.cup.inner = scaleR(PROFILES.cup.outer, 0.93, 0.03)
PROFILES.jar.inner = scaleR(PROFILES.jar.outer, 0.93, 0.03)
PROFILES.coupe.inner = scaleR(PROFILES.coupe.outer, 0.94, 0.015)

const cache = new Map<string, THREE.BufferGeometry>()

/** Cached lathe geometry for a profile. */
export function lathe(key: string, pts: [number, number][], segments = 64) {
  const k = `${key}:${segments}`
  let g = cache.get(k)
  if (!g) {
    g = new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      segments,
    )
    // v by arc length (not point index), so surface detail isn't stretched
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const total = cum[cum.length - 1] || 1
    const uv = g.attributes.uv
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j < pts.length; j++) uv.setY(i * pts.length + j, cum[j] / total)
    }
    uv.needsUpdate = true
    cache.set(k, g)
  }
  return g
}

/** Radius of the inner profile at height y (for ice/bubbles). */
export function innerRadiusAt(p: Profile, y: number) {
  const pts = p.inner ?? []
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1]
    const [r1, y1] = pts[i]
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0)
  }
  return pts.length ? pts[pts.length - 1][0] : 0.4
}
