import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Cached view values: per-frame code reads these, never window.scrollY. */
export const VIEW = { y: 0, vel: 0, height: typeof window !== 'undefined' ? window.innerHeight : 800 }

let lenis: Lenis | null = null

export function startSmoothScroll() {
  if (lenis) return lenis
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lenis = new Lenis({ lerp: reduce ? 1 : 0.09, wheelMultiplier: 0.95, smoothWheel: !reduce, syncTouch: false })
  lenis.on('scroll', (l: Lenis) => {
    VIEW.y = l.scroll
    VIEW.vel = l.velocity
    ScrollTrigger.update()
  })
  if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  const onResize = () => (VIEW.height = window.innerHeight)
  window.addEventListener('resize', onResize, { passive: true })
  return lenis
}

export const getLenis = () => lenis

export function scrollToTop(immediate = true) {
  if (lenis) lenis.scrollTo(0, { immediate, force: true })
  else window.scrollTo(0, 0)
}

export function lockScroll(locked: boolean) {
  if (!lenis) return
  if (locked) lenis.stop()
  else lenis.start()
}
