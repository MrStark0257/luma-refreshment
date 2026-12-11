/**
 * The rig: one plain mutable object that scroll code writes and the
 * render loop reads (and damps toward). Nothing else talks to the scene.
 */
export const RIG = {
  // pose of the hero vessel: x/y as fractions of the viewport from centre,
  // s = vessel height / viewport height, r* in radians
  x: 0,
  y: 0,
  s: 0.7,
  rx: 0,
  ry: 0,
  rz: -0.08,

  /** 0 = hero, 1 = spectrum stage */
  story: 0,
  /** 0..5 float position through the six zones */
  zoneP: 0,
  /** 0..1 entering the ingredient-burst stage, then 0..1 through it */
  burstIn: 0,
  burst: 0,
  /** 0..1 entering the pour stage, then 0..1 through the pour */
  pourIn: 0,
  pour: 0,
  /** 0..1 vessel leaving after the last stage */
  exit: 0,

  /** product the hero slider shows / the spectrum zone shows */
  heroId: 'glacier-spark',
  zoneId: 'cucumber-mint-still',
  burstId: 'virgin-mojito',
  pourId: 'sunrise-orange',

  /** viewport width / height */
  aspect: 16 / 9,

  /** -1..1 pointer, smoothed in the loop */
  px: 0,
  py: 0,
  /** scroll velocity px/s */
  vel: 0,

  isMobile: false,

  /** pour scene size (1 = full) so it fits beside the copy on narrower screens */
  pourK: 1,
}

export type Rig = typeof RIG

import { Vector3 } from 'three'
/** Written by the scene each frame for other 3D pieces to follow. */
export const OUT = {
  center: new Vector3(),
  /** world units per vessel-local unit */
  scale: 1,
  lip: new Vector3(),
  /** current vessel liquid colour */
  liquid: '#ffffff',
}

export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
