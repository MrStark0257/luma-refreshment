import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CATEGORIES, ZONES, productById, productsInZone } from '../data/catalog'
import { useStore } from '../store/useStore'
import { RIG } from '../three/rig'
import { price } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'
import { Icon } from './Icon'
import { Bubbles } from './Liquid'

/**
 * Dual-tone zones: a deep shade of the zone's own colour replaces black for
 * text and buttons, and the background blends two related hues.
 * Charge is not listed: it keeps its dark stage.
 */
const DUO: Partial<Record<string, { deep: string; from: string; to: string }>> = {
  still: { deep: '#0d4a36', from: '#c4ecd3', to: '#e7f3b0' }, // mint → soft lime
  fresh: { deep: '#6b3200', from: '#ffd197', to: '#ffbfa8' }, // orange → coral peach
  fizz: { deep: '#7d0f26', from: '#ffc9d3', to: '#ffb3a3' }, // pink → cherry coral
  brew: { deep: '#4a2a0e', from: '#efd6b4', to: '#e9df9f' }, // latte → tea gold
  social: { deep: '#5a1320', from: '#ffc4b2', to: '#ffc3da' }, // coral → sunset rose
}

/** Stage background: two-hue blend for dual-tone zones, the zone's own wash otherwise. */
const zoneBg = (z: (typeof ZONES)[number]) => {
  const duo = DUO[z.id]
  if (duo)
    return `radial-gradient(55% 65% at 72% 55%, rgba(255, 255, 255, 0.45), transparent 70%), radial-gradient(70% 80% at 100% 100%, ${duo.to}, transparent 70%), linear-gradient(150deg, ${duo.from}, ${mix(duo.from, duo.to, 0.55)})`
  return `radial-gradient(60% 70% at 72% 55%, ${z.glow}, transparent 70%), linear-gradient(160deg, ${z.wash[0]}, ${z.wash[1]})`
}

/** Page accent while a zone is on stage. Still follows its featured drink's green, like its background. */
const zoneTheme = (z: (typeof ZONES)[number]) => {
  if (z.id !== 'still') return { accent: z.accent, deep: z.deep, liquid: z.liquid, glow: z.glow }
  const c = productById[ZONE_PRODUCT.still].colors
  return { accent: c.accent, deep: c.deep, liquid: c.liquid, glow: c.liquid }
}

/** The drink that represents each zone in 3D. One of each vessel shape. */
export const ZONE_PRODUCT: Record<string, string> = {
  still: 'cucumber-mint-still',
  fresh: 'mango-lassi-glow',
  fizz: 'cola-noir',
  brew: 'jasmine-lychee',
  charge: 'ultraviolet',
  social: 'sunset-spritz',
}

/**
 * A tall pinned stage. Scrolling through it moves the 3D vessel from the
 * hero to the right-hand side, then steps through the six zones; each step
 * swaps the drink and re-colours the room.
 */
export function Spectrum({ onActive }: { onActive: (on: boolean) => void }) {
  const ref = useRef<HTMLElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const [zi, setZi] = useState(0)
  const gl = useStore((s) => s.gl)
  const setTheme = useStore((s) => s.setTheme)
  const add = useStore((s) => s.add)
  const z = ZONES[zi]
  const product = productById[ZONE_PRODUCT[z.id]]

  // ---- scroll director for this stage ----
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let current = 0
    RIG.zoneId = ZONE_PRODUCT[ZONES[0].id]
    const triggers = [
      // hero -> stage: the vessel flies over to its spectrum pose
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'top top',
        onUpdate: (s) => (RIG.story = s.progress),
        onLeaveBack: () => (RIG.story = 0),
      }),
      // pinned: step through the six zones
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => {
          RIG.story = 1
          RIG.zoneP = s.progress * (ZONES.length - 1)
          const i = Math.min(ZONES.length - 1, Math.max(0, Math.round(RIG.zoneP)))
          if (fill.current) {
            fill.current.style.transform = `scaleY(${s.progress})`
            // phones draw the rail across, so they read the same progress as --p
            fill.current.style.setProperty('--p', String(s.progress))
          }
          if (i !== current) {
            current = i
            RIG.zoneId = ZONE_PRODUCT[ZONES[i].id]
            setZi(i)
          }
        },
      }),
    ]
    ScrollTrigger.refresh()
    return () => {
      triggers.forEach((t) => t.kill())
      RIG.story = 0
    }
  }, [])

  // zone colours drive the page theme while the stage is active
  const active = useRef(false)
  useEffect(() => {
    const check = () => {
      const r = ref.current?.getBoundingClientRect()
      const on = !!r && r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5
      if (on !== active.current) {
        active.current = on
        onActive(on)
      }
      if (on) setTheme(zoneTheme(z))
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [z, setTheme, onActive])

  const cats = CATEGORIES.filter((c) => c.zone === z.id)
  const dark = z.id === 'charge'

  return (
    <section
      ref={ref}
      className={`spec ${dark ? 'is-dark' : ''} ${DUO[z.id] ? 'is-duo' : ''}`}
      style={DUO[z.id] ? ({ '--duo-deep': DUO[z.id]!.deep } as React.CSSProperties) : undefined}
      aria-label="The refreshment spectrum"
    >
      <div className="spec-sticky">
        {ZONES.map((zz, k) => (
          <div
            key={zz.id}
            className="spec-bg"
            style={{ opacity: k === zi ? 1 : 0, background: zoneBg(zz) }}
          />
        ))}
        {(z.id === 'fizz' || z.id === 'charge') && <Bubbles key={`b${z.id}`} count={20} />}
        <div className="spec-giant display" key={`g${z.id}`} aria-hidden>
          {z.name}
        </div>

        <div className="container spec-ui">
          <div className="spec-copy" key={z.id}>
            <p className="eyebrow spec-eyebrow">
              <span>(02)</span> The spectrum · {z.index} / 06
            </p>
            <h2 className="display spec-title">
              {z.name}
              <span className="serif">.</span>
            </h2>
            <p className="spec-mood">{z.mood}</p>
            <p className="serif spec-line">{z.line}</p>
            <div className="spec-cats">
              {cats.map((c) => (
                <Link key={c.id} to={`/shop?cat=${c.id}`} className="chip">
                  {c.name}
                </Link>
              ))}
              <span className="spec-count">{productsInZone(z.id).length} drinks</span>
            </div>
            <div className="spec-feature glass">
              <div>
                <span className="eyebrow muted">Featured pour</span>
                <strong>{product.name}</strong>
                <span className="muted">
                  {product.tagline} · {price(product.sizes[0].price)}
                </span>
              </div>
              <button className="btn btn-primary btn-round" onClick={() => add(product.id)} aria-label={`Add ${product.name} to bag`}>
                <Icon name="plus" />
              </button>
            </div>
            <Link to={`/collections/${z.id}`} className="btn btn-ghost spec-explore">
              Explore {z.name} <Icon name="arrow" />
            </Link>
          </div>

          <ol className="spec-rail" aria-label="Zones">
            <span className="spec-rail-track">
              <span ref={fill} className="spec-rail-fill" />
            </span>
            {ZONES.map((zz, k) => (
              <li key={zz.id} className={k === zi ? 'is-on' : k < zi ? 'is-past' : ''} style={{ '--c': zz.accent } as React.CSSProperties}>
                <i />
                <span>{zz.name}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* 2D poster: shown until (or instead of) the 3D layer */}
        {!gl && <VesselArt key={product.id} product={product} className="spec-poster" />}
      </div>
    </section>
  )
}
