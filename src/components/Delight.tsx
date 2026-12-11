import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { findProduct, useStore } from '../store/useStore'
import { playAdd, playBloop } from '../lib/sound'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ------------------------------------------------------------------ */
/* Page transition: two liquid layers (accent, then deep) lift away    */
/* from the new page with a wave edge. Covers the page before paint.   */
/* ------------------------------------------------------------------ */
export function PageWipe() {
  const { pathname } = useLocation()
  // only a real page change wipes (not the first load, which has the preloader)
  const prev = useRef(pathname)
  const [n, setN] = useState(0)

  useLayoutEffect(() => {
    if (prev.current === pathname) return
    prev.current = pathname
    if (reducedMotion()) return
    setN((k) => k + 1)
  }, [pathname])

  useEffect(() => {
    if (!n) return
    const t = window.setTimeout(() => setN(0), 1500)
    return () => window.clearTimeout(t)
  }, [n])

  if (!n) return null
  return (
    <div key={n} className="wipe" aria-hidden>
      {(['deep', 'accent'] as const).map((layer) => (
        <div key={layer} className={`wipe-layer wipe-${layer}`}>
          <svg className="wipe-edge" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path d="M0 0 H1440 V40 C1200 120 960 120 720 60 C480 0 240 0 0 60 Z" />
          </svg>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add to bag: a drop in the drink's colour flies from the click to    */
/* the bag, which then fills with that colour and drains.              */
/* ------------------------------------------------------------------ */
export function FlyToBag() {
  const bump = useStore((s) => s.bump)
  const ptr = useRef({ x: 0, y: 0, t: -1e9 })

  useEffect(() => {
    const on = (e: PointerEvent) => (ptr.current = { x: e.clientX, y: e.clientY, t: performance.now() })
    window.addEventListener('pointerdown', on, { capture: true, passive: true })
    return () => window.removeEventListener('pointerdown', on, { capture: true })
  }, [])

  useEffect(() => {
    if (!bump) return
    playAdd()
    const bag = document.querySelector<HTMLElement>('.nav-bag')
    if (!bag) return
    const id = useStore.getState().lastAdded
    const p = id ? findProduct(id) : undefined
    const color = p?.colors.accent ?? (getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#19c2a0')
    bag.style.setProperty('--fill', color)
    const fill = () => {
      bag.classList.remove('is-filling')
      void bag.offsetWidth // restart the animation
      bag.classList.add('is-filling')
    }
    // keyboard adds, or reduced motion: just fill the bag
    if (reducedMotion() || performance.now() - ptr.current.t > 1500) return fill()

    const target = (bag.querySelector('.nav-badge') ?? bag).getBoundingClientRect()
    const x0 = ptr.current.x
    const y0 = ptr.current.y
    const x1 = target.left + target.width / 2
    const y1 = target.top + target.height / 2
    const mx = (x0 + x1) / 2
    const my = Math.min(y0, y1) - Math.min(220, Math.abs(y0 - y1) * 0.4 + 80)
    const drop = document.createElement('div')
    drop.className = 'fly-drop'
    drop.style.setProperty('--c', color)
    document.body.appendChild(drop)
    const a = drop.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${x0}px, ${y0 - 26}px) scale(1.25)`, opacity: 1, offset: 0.14 },
        { transform: `translate(${(x0 + mx) / 2}px, ${(y0 - 26 + my) / 2 - 30}px) scale(1.1)`, offset: 0.36 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, offset: 0.56 },
        { transform: `translate(${(mx + x1) / 2}px, ${(my + y1) / 2 - 20}px) scale(0.8)`, offset: 0.78 },
        { transform: `translate(${x1}px, ${y1}px) scale(0.35)`, opacity: 0.9 },
      ],
      { duration: 820, easing: 'cubic-bezier(.45,0,.25,1)' },
    )
    const done = () => {
      drop.remove()
      fill()
    }
    a.onfinish = done
    a.oncancel = done
  }, [bump])

  return null
}

/* ------------------------------------------------------------------ */
/* Cursor companion (desktop mouse only). The system cursor stays; a   */
/* droplet trails it and turns into a label over things you can use.   */
/* ------------------------------------------------------------------ */
const LABEL: Record<string, string> = { drag: 'Drag', view: 'View', add: '+' }

function modeFor(t: EventTarget | null): string {
  const el = t instanceof Element ? t : null
  if (!el) return ''
  const own = el.closest<HTMLElement>('[data-cursor]')
  if (own) return own.dataset.cursor ?? ''
  if (el.closest('.pdp-visual canvas, .lab-stage canvas')) return 'drag'
  if (el.closest('.pcard-add, .hero-add')) return 'add'
  if (el.closest('.pcard-link')) return 'view'
  if (el.closest('a, button, select, input, textarea, label, [role="button"]')) return 'link'
  return ''
}

export function Cursor() {
  const [on] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion(),
  )
  const root = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!on || !root.current || !text.current) return
    const el = root.current
    const label = text.current
    let x = -100
    let y = -100
    let tx = -100
    let ty = -100
    let raf = 0
    let mode = '-'
    const setMode = (m: string) => {
      if (m === mode) return
      mode = m
      el.dataset.mode = m
      label.textContent = LABEL[m] ?? ''
    }
    const loop = () => {
      x += (tx - x) * 0.24
      y += (ty - y) * 0.24
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(loop) : 0
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX
      ty = e.clientY
      if (!el.classList.contains('is-on')) {
        x = tx
        y = ty
        el.classList.add('is-on')
      }
      setMode(modeFor(e.target))
      if (!raf) raf = requestAnimationFrame(loop)
    }
    const hide = () => el.classList.remove('is-on')
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    document.documentElement.addEventListener('mouseleave', hide)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('mouseleave', hide)
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={root} className="cursor" aria-hidden>
      <span ref={text} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sound on/off. Off by default; remembered in the browser.            */
/* ------------------------------------------------------------------ */
export function SoundToggle({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  return (
    <button
      type="button"
      className={`sound-toggle ${sound ? 'is-on' : ''} ${className}`}
      aria-pressed={sound}
      aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
      title={sound ? 'Sound on' : 'Sound off'}
      onClick={() => {
        setSound(!sound)
        if (!sound) window.setTimeout(() => playBloop(5), 0) // a little "hello" once it's on
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {sound ? (
          <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
      {withLabel && <span>{sound ? 'Sound on' : 'Sound off'}</span>}
    </button>
  )
}
