import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { hasWebGL } from '../lib/webgl'
import { lockScroll } from '../lib/smoothScroll'

const KEY = 'luma-poured'
const MIN_MS = 1300
const MAX_MS = 4500

/**
 * First-visit intro: a big glass fills while fonts (and, on the home page,
 * the 3D layer) get ready. Then a wave of liquid sweeps up and away.
 * Shown once per browser session.
 */
export function Preloader() {
  const [show] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY)
    } catch {
      return false
    }
  })
  const [phase, setPhase] = useState<'fill' | 'out' | 'done'>(show ? 'fill' : 'done')
  const num = useRef<HTMLSpanElement>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!show) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    const waitFor3D = hasWebGL() && (location.hash === '' || location.hash === '#/' || location.hash === '#')
    let fonts = false
    let loaded = document.readyState === 'complete'
    document.fonts?.ready.then(() => (fonts = true))
    const onLoad = () => (loaded = true)
    window.addEventListener('load', onLoad)
    lockScroll(true)

    let shown = 0
    let raf = 0
    let finished = false
    const tick = () => {
      const now = performance.now()
      const el = now - t0
      // real readiness, smoothed and paced so it never jumps
      const ready = (fonts ? 0.35 : 0) + (loaded ? 0.25 : 0) + (!waitFor3D || useStore.getState().gl ? 0.4 : 0)
      const cap = Math.min(1, el / MIN_MS)
      const goal = el > MAX_MS ? 1 : Math.min(ready, cap, 0.97 + (ready >= 1 ? 0.03 : 0))
      shown += (goal - shown) * (reduce ? 1 : 0.08)
      if (goal >= 1 && shown > 0.995) shown = 1
      root.current?.style.setProperty('--p', shown.toFixed(4))
      if (num.current) num.current.textContent = String(Math.round(shown * 100)).padStart(2, '0')
      if (shown >= 1 && !finished) {
        finished = true
        setPhase('out')
        try {
          sessionStorage.setItem(KEY, '1')
        } catch {
          /* private mode: show again next time */
        }
        window.setTimeout(
          () => {
            setPhase('done')
            lockScroll(false)
          },
          reduce ? 200 : 1100,
        )
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('load', onLoad)
      lockScroll(false)
    }
  }, [show])

  if (phase === 'done') return null
  return (
    <div ref={root} className={`preload ${phase === 'out' ? 'is-out' : ''}`} aria-hidden>
      <div className="preload-inner">
        <svg className="preload-glass" viewBox="0 0 120 160">
          <defs>
            <clipPath id="pl-clip">
              <path d="M14 10h92l-9 132a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9z" />
            </clipPath>
          </defs>
          <g clipPath="url(#pl-clip)">
            <g className="preload-liquid">
              <path d="M-120 8 Q-90 0 -60 8 T0 8 T60 8 T120 8 T180 8 T240 8 V200 H-120 Z" />
            </g>
            <g className="preload-bubbles">
              {[18, 40, 62, 84, 30, 72].map((x, i) => (
                <circle key={i} cx={x + 8} cy={150} r={i % 2 ? 2.2 : 3} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </g>
          </g>
          <path d="M14 10h92l-9 132a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9z" className="preload-outline" />
        </svg>
        <div className="preload-meta">
          <span className="preload-num display">
            <span ref={num}>00</span>
            <small>%</small>
          </span>
          <span className="eyebrow">Chilling the spectrum</span>
        </div>
      </div>
      <svg className="preload-wave" viewBox="0 0 1440 200" preserveAspectRatio="none">
        <path d="M0 100 Q180 30 360 100 T720 100 T1080 100 T1440 100 V200 H0 Z" />
      </svg>
    </div>
  )
}
