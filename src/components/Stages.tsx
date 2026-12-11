import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { productById } from '../data/catalog'
import { useStore } from '../store/useStore'
import { RIG } from '../three/rig'
import { WIND } from '../three/Burst'
import { POUR } from '../three/Pour'
import { price } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'
import { Icon } from './Icon'

type OnActive = (on: boolean) => void

/** Sets the page theme from a product while a stage is centred on screen. */
function useStageTheme(ref: React.RefObject<HTMLElement | null>, productId: string, onActive: OnActive) {
  const setTheme = useStore((s) => s.setTheme)
  const active = useRef(false)
  useEffect(() => {
    const p = productById[productId]
    const check = () => {
      const r = ref.current?.getBoundingClientRect()
      const on = !!r && r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5
      if (on !== active.current) {
        active.current = on
        onActive(on)
      }
      if (on) setTheme({ accent: p.colors.accent, deep: p.colors.deep, liquid: p.colors.liquid, glow: mix(p.colors.liquid, '#fff', 0.4) })
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [ref, productId, setTheme, onActive])
}

/** rAF loop for small DOM readouts that follow 3D state. */
function useTicker(fn: () => void) {
  const f = useRef(fn)
  f.current = fn
  useEffect(() => {
    let id = 0
    const loop = () => {
      f.current()
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [])
}

/* ================================================================== */
/* (03) Ingredient burst                                                */
/* ================================================================== */
const BURST_IDS = ['virgin-mojito', 'berry-bliss', 'velvet-cold-brew', 'citrus-riot']

export function BurstStage({ onActive }: { onActive: OnActive }) {
  const ref = useRef<HTMLElement>(null)
  const gauge = useRef<HTMLSpanElement>(null)
  const [id, setId] = useState(BURST_IDS[0])
  const [step, setStep] = useState(0)
  const gl = useStore((s) => s.gl)
  const add = useStore((s) => s.add)
  const p = productById[id]
  useStageTheme(ref, id, onActive)

  useEffect(() => {
    RIG.burstId = id
  }, [id])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const n = 4
    const tr = [
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'top top',
        onUpdate: (s) => (RIG.burstIn = s.progress),
        onLeaveBack: () => (RIG.burstIn = 0),
      }),
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => {
          RIG.burstIn = 1
          RIG.burst = s.progress
          setStep(Math.min(n, Math.floor(s.progress * (n + 0.6))))
        },
      }),
    ]
    return () => {
      tr.forEach((t) => t.kill())
      RIG.burstIn = 0
      RIG.burst = 0
    }
  }, [])

  useTicker(() => {
    if (gauge.current) gauge.current.style.transform = `scaleX(${Math.min(1, (WIND.value - 1) / 0.9)})`
  })

  return (
    <section ref={ref} className="stage burst" aria-label="What's inside" style={{ '--c': p.colors.liquid, '--a': p.colors.accent, '--d': p.colors.deep } as React.CSSProperties}>
      <div className="stage-sticky">
        <div className="burst-bg" />
        <div className="stage-giant display" aria-hidden>
          Inside
        </div>
        <div className="container stage-ui">
          <div className="stage-copy">
            <p className="eyebrow stage-eyebrow">
              <span>(03)</span> What's inside
            </p>
            <h2 className="display stage-title">
              Nothing <span className="serif">hidden.</span>
            </h2>
            <p className="stage-line">Every drink is a short list of real things. Pick one and watch it come apart.</p>
            <div className="stage-pick" role="tablist" aria-label="Choose a drink">
              {BURST_IDS.map((b) => (
                <button key={b} role="tab" aria-selected={b === id} className={`chip ${b === id ? 'is-on' : ''}`} onClick={() => setId(b)}>
                  {productById[b].name}
                </button>
              ))}
            </div>
            <ol className="burst-list" key={id}>
              {p.ingredients.map((ing, k) => (
                <li key={ing} className={k < step ? 'is-on' : ''} style={{ '--k': k } as React.CSSProperties}>
                  <span className="burst-n">{String(k + 1).padStart(2, '0')}</span>
                  <span className="burst-ing">{ing}</span>
                </li>
              ))}
            </ol>
            <div className="burst-foot">
              <div className="burst-wind">
                <span className="eyebrow">Scroll faster to stir</span>
                <span className="burst-gauge">
                  <span ref={gauge} />
                </span>
              </div>
              <button className="btn btn-primary" onClick={() => add(p.id)}>
                Add · {price(p.sizes[0].price)}
              </button>
            </div>
          </div>
        </div>
        {!gl && <VesselArt key={p.id} product={p} className="stage-poster" />}
      </div>
    </section>
  )
}

/* ================================================================== */
/* (04) The pour                                                       */
/* ================================================================== */
const POUR_IDS = ['sunrise-orange', 'ruby-beet', 'green-garden', 'pineapple-gold']

export function PourStage({ onActive }: { onActive: OnActive }) {
  const ref = useRef<HTMLElement>(null)
  const ml = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const [id, setId] = useState(POUR_IDS[0])
  const [full, setFull] = useState(false)
  const gl = useStore((s) => s.gl)
  const add = useStore((s) => s.add)
  const p = productById[id]
  const size = p.sizes[0]
  useStageTheme(ref, id, onActive)

  useEffect(() => {
    RIG.pourId = id
  }, [id])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const tr = [
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'top top',
        onUpdate: (s) => (RIG.pourIn = s.progress),
        onLeaveBack: () => (RIG.pourIn = 0),
      }),
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => {
          RIG.pourIn = 1
          RIG.pour = s.progress
          setFull(s.progress > 0.86)
        },
        onLeaveBack: () => (RIG.pour = 0),
      }),
      // leaving: the vessel lifts out of frame and the 3D layer sleeps
      ScrollTrigger.create({
        trigger: el,
        start: 'bottom bottom',
        end: 'bottom 30%',
        onUpdate: (s) => (RIG.exit = s.progress),
        onLeave: () => (RIG.exit = 1),
        onLeaveBack: () => (RIG.exit = 0),
      }),
    ]
    ScrollTrigger.refresh()
    return () => {
      tr.forEach((t) => t.kill())
      RIG.pourIn = 0
      RIG.pour = 0
      RIG.exit = 0
    }
  }, [])

  // without 3D, the meter follows scroll directly
  useTicker(() => {
    const f = gl ? POUR.glass / 0.92 : Math.min(1, Math.max(0, (RIG.pour - 0.13) / 0.73))
    if (ml.current) ml.current.textContent = String(Math.round(f * size.ml))
    if (bar.current) bar.current.style.transform = `scaleY(${f})`
  })

  return (
    <section ref={ref} className="stage pour" aria-label="The pour" style={{ '--c': p.colors.liquid, '--a': p.colors.accent, '--d': p.colors.deep } as React.CSSProperties}>
      <div className="stage-sticky">
        <div className="pour-bg" />
        <div className="stage-giant display" aria-hidden>
          Pour
        </div>
        <div className="container stage-ui">
          <div className="stage-copy">
            <p className="eyebrow stage-eyebrow">
              <span>(04)</span> The pour
            </p>
            <h2 className="display stage-title">
              Cold, <span className="serif">poured slow.</span>
            </h2>
            <p className="stage-line">
              Bottled at 4°C the day it's pressed. Keep scrolling and pour yourself a {p.name.split(' ')[0].toLowerCase()}.
            </p>
            <div className="stage-pick" role="tablist" aria-label="Choose a juice">
              {POUR_IDS.map((b) => (
                <button key={b} role="tab" aria-selected={b === id} className={`chip ${b === id ? 'is-on' : ''}`} onClick={() => setId(b)}>
                  {productById[b].name}
                </button>
              ))}
            </div>
            <div className={`pour-done ${full ? 'is-on' : ''}`}>
              <div>
                <span className="eyebrow muted">Poured · {size.ml} ml</span>
                <strong>{p.name}</strong>
                <span className="muted">{p.tagline}</span>
              </div>
              <button className="btn btn-primary" onClick={() => add(p.id)}>
                Add · {price(size.price)}
              </button>
              <Link to={`/product/${p.id}`} className="btn btn-ghost btn-round" aria-label={`View ${p.name}`}>
                <Icon name="arrow-up-right" />
              </Link>
            </div>
          </div>

          <div className="pour-meter" aria-hidden>
            <span className="pour-tube">
              <span ref={bar} />
            </span>
            <span className="pour-ml display">
              <span ref={ml}>0</span>
              <small>ml</small>
            </span>
          </div>
        </div>
        {!gl && <VesselArt key={p.id} product={p} className="stage-poster" />}
      </div>
    </section>
  )
}
