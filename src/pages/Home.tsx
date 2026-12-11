import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { Link } from 'react-router-dom'
import { CATEGORIES, PRODUCTS, ZONES, categoryById, productsInCategory, zoneById } from '../data/catalog'
import { useStore } from '../store/useStore'
import { useReveal } from '../lib/useReveal'
import { price, pad2 } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from '../components/VesselArt'
import { GarnishArt } from '../components/GarnishArt'
import { ProductCard } from '../components/ProductCard'
import { Icon } from '../components/Icon'
import { Spectrum } from '../components/Spectrum'
import { BurstStage, PourStage } from '../components/Stages'
import { Bubbles, WaveEdge } from '../components/Liquid'
import { RIG } from '../three/rig'
import { hasWebGL, isMobileView } from '../lib/webgl'

const HomeScene = lazy(() => import('../three/HomeScene'))

const HERO = ['glacier-spark', 'sunrise-orange', 'pink-hibiscus-lemonade', 'peach-oolong', 'volt-lime', 'blue-lagoon'].map(
  (id) => PRODUCTS.find((p) => p.id === id)!,
)

export default function Home() {
  usePageTitle(null)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const setTheme = useStore((s) => s.setTheme)
  const add = useStore((s) => s.add)
  const p = HERO[i]
  const touch = useRef<number | null>(null)
  const gl = useStore((s) => s.gl)
  const [webgl] = useState(hasWebGL)
  // which pinned stage (if any) owns the theme right now
  const [stage, setStage] = useState<string | null>(null)
  const inSpec = stage !== null
  const stageCb = useRef<Record<string, (on: boolean) => void>>({})
  const onStage = (name: string) =>
    (stageCb.current[name] ??= (on: boolean) => setStage((s) => (on ? name : s === name ? null : s)))
  const [tick, setTick] = useState(0)
  useReveal()

  // keep the rig in sync with the slider and the viewport
  useEffect(() => {
    RIG.heroId = p.id
  }, [p])
  useEffect(() => {
    const onResize = () => (RIG.isMobile = isMobileView())
    onResize()
    RIG.story = 0
    RIG.exit = 0
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (inSpec) return
    setTheme({ accent: p.colors.accent, deep: p.colors.deep, liquid: p.colors.liquid, glow: mix(p.colors.liquid, '#fff', 0.4) })
  }, [p, setTheme, inSpec])

  const go = useCallback((step: number) => {
    setDir(step)
    setI((n) => (n + step + HERO.length) % HERO.length)
  }, [])

  // keyboard + autoplay
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (window.scrollY > window.innerHeight * 0.6) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => {
      if (window.scrollY < window.innerHeight * 0.3) go(1)
      else setTick((n) => n + 1) // scrolled away: re-arm the timer
    }, 6500)
    return () => clearTimeout(t)
  }, [i, go, tick])

  const featured = PRODUCTS.filter((x) => x.featured).slice(0, 8)

  return (
    <>
      {webgl && (
        <Suspense fallback={null}>
          <HomeScene />
        </Suspense>
      )}

      {/* ================= HERO ================= */}
      <section
        className="hero noise"
        style={{ '--h-liquid': p.colors.liquid, '--h-accent': p.colors.accent, '--h-deep': p.colors.deep } as React.CSSProperties}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return
          const dx = e.changedTouches[0].clientX - touch.current
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
          touch.current = null
        }}
      >
        <div className="hero-wash" />
        <div className="hero-blob hero-blob-a" />
        <div className="hero-blob hero-blob-b" />
        {p.fizz >= 0.5 && <Bubbles key={`b${p.id}`} count={14} />}

        <div className="hero-name display" aria-hidden key={`n${p.id}`} style={{ '--dir': dir } as React.CSSProperties}>
          {p.name.split(' ')[0]}
        </div>

        <div className="hero-stage" key={`s${p.id}`} style={{ '--dir': dir } as React.CSSProperties}>
          {p.garnish.map((g, k) => (
            <GarnishArt key={k} kind={g} className={`hero-g hero-g${k}`} />
          ))}
          <VesselArt product={p} className={`hero-art ${gl ? 'is-hidden' : ''}`} />
        </div>

        <div className="container hero-ui">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="hero-chip">{pad2(i + 1)}</span> {categoryById[p.category].name}
            </p>
            <h1 className="hero-title display">
              Pour something <span className="serif">new.</span>
            </h1>
            <p className="hero-desc" key={`d${p.id}`}>
              <strong>{p.name}</strong> · {p.tagline}. {p.description.split('.')[0]}.
            </p>
            <div className="hero-actions">
              <Link to="/shop" className="btn btn-primary">
                Shop the spectrum <Icon name="arrow" />
              </Link>
              <Link to={`/product/${p.id}`} className="btn btn-ghost">
                View {p.name.split(' ')[0]}
              </Link>
            </div>
          </div>

          <div className="hero-side">
            <div className="hero-buy glass">
              <div>
                <span className="eyebrow muted">{p.sizes[0].ml} ml</span>
                <strong className="display">{price(p.sizes[0].price)}</strong>
              </div>
              <button className="btn btn-primary btn-round hero-add" onClick={() => add(p.id)} aria-label={`Add ${p.name} to bag`}>
                <Icon name="plus" />
              </button>
            </div>
          </div>

          <div className="hero-nav">
            <button className="btn btn-ghost btn-round" onClick={() => go(-1)} aria-label="Previous drink">
              <Icon name="arrow-left" />
            </button>
            <div className="hero-dots" role="tablist" aria-label="Featured drinks">
              {HERO.map((h, k) => (
                <button
                  key={h.id}
                  role="tab"
                  aria-selected={k === i}
                  aria-label={h.name}
                  className={k === i ? 'is-on' : ''}
                  onClick={() => {
                    setDir(k > i ? 1 : -1)
                    setI(k)
                  }}
                />
              ))}
            </div>
            <button className="btn btn-ghost btn-round" onClick={() => go(1)} aria-label="Next drink">
              <Icon name="arrow" />
            </button>
          </div>
        </div>

        <div className="hero-scroll eyebrow" aria-hidden>
          <span /> scroll the spectrum
        </div>
        {/* flows into the Spectrum, which opens on Still's mint */}
        <WaveEdge fill="#c4ecd3" />
      </section>

      {/* ================= SPECTRUM (pinned, 3D) ================= */}
      <Spectrum onActive={onStage('spec')} />

      {/* ================= INGREDIENT BURST + POUR (pinned, 3D) ================= */}
      <BurstStage onActive={onStage('burst')} />
      <PourStage onActive={onStage('pour')} />

      {/* ================= MARQUEE ================= */}
      <div className="home-marquee marquee" aria-hidden>
        <div className="marquee-track" style={{ '--dur': '40s' } as React.CSSProperties}>
          {[0, 1].map((k) => (
            <div key={k} className="home-marquee-row display">
              {CATEGORIES.map((c) => (
                <span key={c.id}>
                  {c.name} <i style={{ background: zoneById[c.zone].accent }} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ================= CATEGORIES ================= */}
      <section className="container home-cats">
        <div className="shead" data-reveal>
          <div>
            <p className="eyebrow muted">Ten ways to cool down</p>
            <h2 className="display">
              Pick your <span className="serif">pour</span>
            </h2>
          </div>
          <p className="muted">From still spring water to neon energy, every drink is made in small batches with real ingredients.</p>
        </div>
        <div className="cat-grid">
          {CATEGORIES.map((c, k) => {
            const sample = productsInCategory(c.id)[0]
            const z = zoneById[c.zone]
            return (
              <Link
                key={c.id}
                to={`/shop?cat=${c.id}`}
                className="cat-tile"
                data-reveal
                style={{ '--d': `${(k % 5) * 0.05}s`, '--c': sample.colors.liquid, '--a': sample.colors.accent } as React.CSSProperties}
              >
                <span className="cat-zone eyebrow" style={{ color: z.accent }}>
                  {z.name}
                </span>
                <VesselArt product={sample} className="cat-art" bubbles={false} />
                <span className="cat-name">{c.name}</span>
                <span className="cat-count">{productsInCategory(c.id).length}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ================= SPECTRUM PREVIEW ================= */}
      <section className="home-spectrum">
        <div className="container">
          <div className="shead" data-reveal>
            <div>
              <p className="eyebrow muted">The refreshment spectrum</p>
              <h2 className="display">
                Calm to <span className="serif">charged</span>
              </h2>
            </div>
            <p className="muted">Six climates, one scroll. Find your mood, then find your drink.</p>
          </div>
          <div className="spec-row">
            {ZONES.map((z, k) => (
              <Link
                key={z.id}
                to={`/collections/${z.id}`}
                className={`spec-tile ${z.id === 'charge' ? 'is-dark' : ''}`}
                data-reveal
                style={{ '--d': `${k * 0.06}s`, '--a': z.accent, '--w0': z.wash[0], '--w1': z.wash[1] } as React.CSSProperties}
              >
                <span className="spec-i">{z.index}</span>
                <span className="spec-name display">{z.name}</span>
                <span className="spec-mood">{z.mood}</span>
                <span className="spec-go">
                  <Icon name="arrow-up-right" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FEATURED ================= */}
      <section className="container home-featured">
        <div className="shead" data-reveal>
          <div>
            <p className="eyebrow muted">Most poured this week</p>
            <h2 className="display">
              The <span className="serif">line-up</span>
            </h2>
          </div>
          <Link to="/shop" className="btn btn-ghost">
            All {PRODUCTS.length} drinks <Icon name="arrow" />
          </Link>
        </div>
        <div className="pgrid">
          {featured.map((fp, k) => (
            <ProductCard key={fp.id} product={fp} index={k} />
          ))}
        </div>
      </section>

      {/* ================= PROMISE ================= */}
      <section className="container promise">
        {[
          ['0', 'artificial preservatives'],
          ['100%', 'recyclable packaging'],
          ['4°C', 'from our cold room to you'],
          ['31', 'drinks, one spectrum'],
        ].map(([n, t], k) => (
          <div key={t} className="promise-item" data-reveal style={{ '--d': `${k * 0.08}s` } as React.CSSProperties}>
            <strong className="display">{n}</strong>
            <span>{t}</span>
          </div>
        ))}
      </section>
    </>
  )
}
